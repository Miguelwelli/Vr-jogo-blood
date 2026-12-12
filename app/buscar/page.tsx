'use client'

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Loader2, Mic, Play, Search, X } from 'lucide-react'
import { Footer } from '@/components/Footer'
import { useStore } from '@/lib/store'
import { useAsync, useDebounced } from '@/lib/hooks'
import { useToast } from '@/components/Toast'
import { CINEMETA_URL, fetchCatalog, interleave, searchMetas } from '@/lib/addons'
import { cn, genrePt } from '@/lib/utils'
import type { MetaPreview } from '@/lib/types'

interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  start: () => void
  onresult: ((event: { results?: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
}

const GENRE_TILES = [
  { genre: 'Action', label: 'Ação' },
  { genre: 'Sci-Fi', label: 'Ficção científica' },
  { genre: 'Thriller', label: 'Suspense' },
  { genre: 'Comedy', label: 'Comédia' },
  { genre: 'Drama', label: 'Drama' },
  { genre: 'Horror', label: 'Terror' },
  { genre: 'Romance', label: 'Romance' },
  { genre: 'Documentary', label: 'Documentários' },
  { genre: 'Animation', label: 'Animação' },
  { genre: 'Mystery', label: 'Mistério' },
]

const FILTERS = [
  { id: 'all', label: 'Tudo' },
  { id: 'movie', label: 'Filmes' },
  { id: 'series', label: 'Séries' },
] as const

function thumbFor(meta: MetaPreview): string | undefined {
  return meta.background ?? meta.poster
}

function MetaRow({ meta }: { meta: MetaPreview }) {
  const href = `/titulo/${meta.type}/${encodeURIComponent(meta.id)}`
  return (
    <div className="flex items-center gap-3.5 py-3">
      <Link href={href} className="shrink-0">
        <span className="block h-[78px] w-[138px] overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.04]">
          {thumbFor(meta) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbFor(meta)}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-[10px] text-ink-ghost">
              sem arte
            </span>
          )}
        </span>
      </Link>
      <Link href={href} className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold leading-5 text-ink">{meta.name}</span>
        {(meta.releaseInfo || meta.year) && (
          <span className="mt-1 block text-[11.5px] text-ink-faint">
            {meta.type === 'series' ? 'Série' : 'Filme'} · {meta.releaseInfo ?? meta.year}
          </span>
        )}
      </Link>
      <Link
        href={`${href}?assistir=1`}
        aria-label={`Assistir ${meta.name}`}
        className="flex size-10 shrink-0 items-center justify-center rounded-full border border-white/[0.14] text-ink transition hover:border-amber-200/50 hover:bg-amber-300/10 hover:text-amber-100"
      >
        <Play size={15} fill="currentColor" />
      </Link>
    </div>
  )
}

function SearchView() {
  const router = useRouter()
  const params = useSearchParams()
  const { push } = useToast()
  const { addons, profile, searches, addRecentSearch, removeRecentSearch, clearSearches } = useStore()
  const initial = params.get('q') ?? ''
  const [query, setQuery] = useState(initial)
  const [filter, setFilter] = useState<'all' | 'movie' | 'series'>('all')
  const [listening, setListening] = useState(false)
  const debounced = useDebounced(query, 400)
  const inputRef = useRef<HTMLInputElement>(null)
  const recent = profile ? searches[profile.id] ?? [] : []

  const signature = addons.map((addon) => `${addon.url}:${addon.enabled}:${!!addon.manifest}`).join('|')

  // Resultados vão aparecendo conforme cada addon responde — antes a tela
  // ficava em "Buscando…" até o addon mais lento terminar (ou desistir).
  const [results, setResults] = useState<{ data: MetaPreview[]; loading: boolean }>({
    data: [],
    loading: false,
  })

  useEffect(() => {
    const term = debounced.trim()
    if (term.length < 2) {
      setResults({ data: [], loading: false })
      return
    }
    let cancelled = false
    setResults({ data: [], loading: true })
    searchMetas(addons, term, filter, profile?.kids, (partial) => {
      if (!cancelled) setResults({ data: partial, loading: true })
    })
      .then((final) => {
        if (!cancelled) setResults({ data: final, loading: false })
      })
      .catch(() => {
        if (!cancelled) setResults({ data: [], loading: false })
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced, filter, signature, profile?.kids])

  // Vitrine da tela inicial da busca: o que está em alta no Cinemeta.
  const trending = useAsync(
    async () => {
      const [movies, series] = await Promise.all([
        fetchCatalog({ addonUrl: CINEMETA_URL, type: 'movie', apiType: 'movie', catalogId: 'top' }).catch(() => []),
        fetchCatalog({ addonUrl: CINEMETA_URL, type: 'series', apiType: 'series', catalogId: 'top' }).catch(() => []),
      ])
      return interleave(movies, series).slice(0, 8)
    },
    [signature],
  )

  useEffect(() => {
    setQuery(params.get('q') ?? '')
  }, [params])

  useEffect(() => {
    if (debounced.trim().length >= 2 && (results.data?.length ?? 0) > 0) {
      addRecentSearch(debounced)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced, results.data])

  useEffect(() => {
    if (window.innerWidth >= 768) inputRef.current?.focus()
  }, [])

  const voiceSupported = useMemo(() => {
    if (typeof window === 'undefined') return false
    const scope = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }
    return Boolean(scope.SpeechRecognition || scope.webkitSpeechRecognition)
  }, [])

  const startVoice = useCallback(() => {
    const scope = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike
      webkitSpeechRecognition?: new () => SpeechRecognitionLike
    }
    const Recognition = scope.SpeechRecognition ?? scope.webkitSpeechRecognition
    if (!Recognition) {
      push({ title: 'Sem busca por voz', description: 'Este navegador não tem ditado. Digite o título.' })
      return
    }
    try {
      const recognition = new Recognition()
      recognition.lang = 'pt-BR'
      recognition.interimResults = false
      recognition.maxAlternatives = 1
      recognition.onresult = (event) => {
        const said = event.results?.[0]?.[0]?.transcript ?? ''
        if (said) setQuery(said)
      }
      recognition.onend = () => setListening(false)
      recognition.onerror = () => setListening(false)
      setListening(true)
      recognition.start()
    } catch {
      setListening(false)
      push({ title: 'Não deu para ouvir', description: 'Permita o microfone e tente de novo.' })
    }
  }, [push])

  const count = results.data?.length ?? 0
  const showResults = debounced.trim().length >= 2
  const genres = useMemo(() => GENRE_TILES.map((item) => ({ ...item, label: genrePt(item.genre) })), [])

  return (
    <div className="page-glow min-h-screen">
      <div className="mx-auto max-w-[820px] px-4 pb-16 pt-20 sm:pt-24">
        {/* Campo de busca */}
        <div className="flex h-14 items-center gap-3 rounded-2xl border border-white/[0.12] bg-white/[0.05] px-4 transition-colors focus-within:border-amber-300/40 focus-within:bg-white/[0.07]">
          <Search size={18} className="shrink-0 text-ink-faint" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                router.replace(`/buscar?q=${encodeURIComponent(query)}`)
                if (query.trim()) addRecentSearch(query.trim())
              }
            }}
            placeholder="Busque por título, pessoa, franquia..."
            className="min-w-0 flex-1 bg-transparent text-[14.5px] text-ink placeholder:text-ink-ghost focus:outline-none"
            aria-label="Buscar no catálogo"
          />
          {voiceSupported && (
            <button
              type="button"
              onClick={startVoice}
              aria-label="Buscar por voz"
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-full transition',
                listening ? 'bg-amber-300 text-noir-950' : 'text-ink-faint hover:bg-white/[0.08] hover:text-ink',
              )}
            >
              <Mic size={16} />
            </button>
          )}
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                router.replace('/buscar')
                inputRef.current?.focus()
              }}
              className="flex size-7 shrink-0 items-center justify-center rounded-full text-ink-ghost transition hover:bg-white/10 hover:text-ink"
              aria-label="Limpar busca"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Filtros */}
        <div className="mt-4 flex gap-2">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={cn(
                'rounded-full px-5 py-2.5 text-[13px] font-medium transition',
                filter === item.id
                  ? 'bg-ink text-noir-950'
                  : 'border border-white/[0.12] text-ink-dim hover:border-white/25 hover:text-ink',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Buscas recentes */}
        {!showResults && recent.length > 0 && (
          <section className="mt-8">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[16px] font-semibold text-ink-dim">Buscas recentes</h2>
              <button
                type="button"
                onClick={clearSearches}
                className="text-[12.5px] text-ink-faint transition hover:text-ink"
              >
                Limpar tudo
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {recent.map((term) => (
                <span
                  key={term}
                  className="flex items-center gap-2 rounded-full border border-white/[0.12] py-2 pl-4 pr-2.5 text-[12.5px] text-ink-dim"
                >
                  <button type="button" onClick={() => setQuery(term)} className="transition hover:text-ink">
                    {term}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeRecentSearch(term)}
                    aria-label={`Remover ${term}`}
                    className="flex size-5 items-center justify-center rounded-full text-ink-ghost transition hover:bg-white/10 hover:text-ink"
                  >
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Resultados ou principais buscas */}
        {showResults ? (
          <section className="mt-8">
            <h2 className="flex items-center gap-2 text-[16px] font-semibold text-ink-dim">
              {count > 0 ? (
                <>
                  <span>
                    {count} {count === 1 ? 'resultado' : 'resultados'} para “{debounced}”
                  </span>
                  {results.loading && (
                    <Loader2 size={13} className="animate-spin text-ink-ghost" aria-hidden="true" />
                  )}
                </>
              ) : results.loading ? (
                <span className="flex items-center gap-2 text-ink-faint">
                  <Loader2 size={13} className="animate-spin" /> Buscando por “{debounced}”…
                </span>
              ) : (
                <>{count} resultados para “{debounced}”</>
              )}
            </h2>

            {!results.loading && count === 0 ? (
              <p className="mt-6 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-4 py-5 text-[12.5px] leading-5 text-ink-faint">
                Nada encontrado para “{debounced}”. Tente outro nome, ou confira se o addon de catálogo
                está ativo em <Link href="/addons" className="text-ink-dim underline underline-offset-4">Addons</Link>.
              </p>
            ) : (
              <div className="mt-2 animate-fade-in divide-y divide-white/[0.06]">
                {(results.data ?? []).map((meta) => (
                  <MetaRow key={`${meta.type}:${meta.id}`} meta={meta} />
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            <section className="mt-8">
              <h2 className="text-[16px] font-semibold text-ink-dim">Principais buscas</h2>
              {trending.loading && !trending.data ? (
                <div className="mt-3 space-y-3">
                  {[0, 1, 2, 3].map((index) => (
                    <div key={index} className="flex items-center gap-3.5 py-3">
                      <span className="h-[78px] w-[138px] animate-pulse rounded-xl bg-white/[0.05]" />
                      <span className="h-4 flex-1 animate-pulse rounded bg-white/[0.05]" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-1 animate-fade-in divide-y divide-white/[0.06]">
                  {(trending.data ?? []).map((meta) => (
                    <MetaRow key={`${meta.type}:${meta.id}`} meta={meta} />
                  ))}
                </div>
              )}
            </section>

            <section className="mt-9">
              <h2 className="text-[16px] font-semibold text-ink-dim">Navegue por gênero</h2>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {genres.map((item, index) => (
                  <Link
                    key={item.genre}
                    style={{ '--d': `${index * 26}ms` } as CSSProperties}
                    href={`/explorar?type=movie&catalog=top&genre=${encodeURIComponent(item.genre)}&title=${encodeURIComponent(item.label)}`}
                    className="stagger-item group relative overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.025] px-4 py-4 transition hover:-translate-y-0.5 hover:border-amber-300/30 hover:bg-white/[0.05]"
                  >
                    <span className="relative text-[12.5px] font-medium text-ink-dim transition group-hover:text-ink">
                      {item.label}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          </>
        )}
      </div>

      <Footer addons={addons} />
    </div>
  )
}

export default function BuscarPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 size={20} className="animate-spin text-ink-faint" />
        </div>
      }
    >
      <SearchView />
    </Suspense>
  )
}
