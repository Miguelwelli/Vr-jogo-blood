'use client'

import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowUpRight, Loader2, Search, Sparkles, X } from 'lucide-react'
import { PosterCard } from '@/components/TitleRow'
import { Footer } from '@/components/Footer'
import { useStore } from '@/lib/store'
import { useAsync, useDebounced } from '@/lib/hooks'
import { searchMetas } from '@/lib/addons'
import { cn, genrePt } from '@/lib/utils'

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

function SearchView() {
  const router = useRouter()
  const params = useSearchParams()
  const { addons, profile, searches, addRecentSearch, clearSearches } = useStore()
  const initial = params.get('q') ?? ''
  const [query, setQuery] = useState(initial)
  const [filter, setFilter] = useState<'all' | 'movie' | 'series'>('all')
  const debounced = useDebounced(query, 400)
  const inputRef = useRef<HTMLInputElement>(null)
  const recent = profile ? searches[profile.id] ?? [] : []

  const signature = addons.map((addon) => `${addon.url}:${addon.enabled}:${!!addon.manifest}`).join('|')

  const results = useAsync(
    () => searchMetas(addons, debounced, filter, profile?.kids),
    [debounced, filter, signature, profile?.kids],
    { enabled: debounced.trim().length >= 2 },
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

  const count = results.data?.length ?? 0
  const showResults = debounced.trim().length >= 2
  const genres = useMemo(() => GENRE_TILES.map((item) => ({ ...item, label: genrePt(item.genre) })), [])

  return (
    <div className="page-glow min-h-screen">
      <div className="mx-auto max-w-[1360px] px-4 pb-10 pt-24 sm:px-6 sm:pt-28 lg:px-10">
        <p className="eyebrow">Busca</p>
        <h1 className="mt-2 max-w-2xl font-serif text-[36px] leading-[1.05] tracking-tight text-ink sm:text-[46px]">
          O que vamos <em className="text-amber-300">assistir</em> hoje?
        </h1>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="group relative flex h-12 w-full items-center gap-3 rounded-full border border-white/[0.1] bg-white/[0.04] px-5 transition-colors focus-within:border-amber-300/40 focus-within:bg-white/[0.07] sm:max-w-xl">
            <Search size={17} className="shrink-0 text-ink-faint" />
            <input
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  router.replace(`/buscar?q=${encodeURIComponent(query)}`)
                  addRecentSearch(query)
                }
              }}
              placeholder="Título, pessoa, franquia…"
              className="min-w-0 flex-1 bg-transparent text-[14px] text-ink placeholder:text-ink-ghost focus:outline-none"
              aria-label="Buscar no catálogo"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  router.replace('/buscar')
                  inputRef.current?.focus()
                }}
                className="flex size-6 items-center justify-center rounded-full text-ink-ghost transition hover:bg-white/10 hover:text-ink"
                aria-label="Limpar busca"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="flex gap-1 rounded-full border border-white/[0.08] bg-white/[0.025] p-1">
            {FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={cn(
                  'rounded-full px-4 py-2 text-[12px] font-medium transition',
                  filter === item.id
                    ? 'bg-ink text-noir-950'
                    : 'text-ink-faint hover:bg-white/[0.06] hover:text-ink',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {!showResults && recent.length > 0 && (
          <div className="mt-7">
            <div className="flex items-center gap-3">
              <p className="eyebrow">Buscas recentes</p>
              <button
                type="button"
                onClick={clearSearches}
                className="text-[10.5px] text-ink-ghost transition hover:text-ink-dim"
              >
                Limpar
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {recent.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 py-1.5 text-[12px] text-ink-dim transition hover:border-white/20 hover:text-ink"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}

        {!showResults ? (
          <div className="mt-10">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="section-title">Navegue por gênero</h2>
                <p className="mt-1 text-[12px] text-ink-faint">
                  Catálogo do Cinemeta, direto dos seus addons.
                </p>
              </div>
              <Link
                href="/explorar?type=movie&catalog=top&title=Filmes"
                className="hidden items-center gap-1 text-[12px] text-ink-faint transition hover:text-ink sm:flex"
              >
                Ver catálogo completo <ArrowUpRight size={13} />
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {genres.map((item) => (
                <Link
                  key={item.genre}
                  href={`/explorar?type=movie&catalog=top&genre=${encodeURIComponent(item.genre)}&title=${encodeURIComponent(item.label)}`}
                  className="group relative overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.025] px-4 py-5 transition hover:border-amber-300/30 hover:bg-white/[0.05]"
                >
                  <span className="absolute -right-6 -top-6 size-16 rounded-full bg-amber-400/10 blur-2xl transition group-hover:bg-amber-400/20" />
                  <span className="relative text-[12.5px] font-medium text-ink-dim transition group-hover:text-ink">
                    {item.label}
                  </span>
                  <span className="relative mt-1 block text-[10.5px] text-ink-ghost">Explorar</span>
                </Link>
              ))}
            </div>

            <div className="mt-10 flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-5 py-5">
              <Sparkles size={16} className="shrink-0 text-amber-300/80" />
              <p className="text-[12px] leading-5 text-ink-faint">
                A busca consulta todos os addons ativos que suportam pesquisa. Adicione novos
                catálogos em <Link href="/addons" className="text-ink-dim underline decoration-white/20 underline-offset-4 hover:text-ink">Addons</Link>.
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-8">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[12px] text-ink-faint">
                {results.loading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 size={13} className="animate-spin" /> Buscando por “{debounced}”…
                  </span>
                ) : (
                  <>
                    <span className="text-ink">{count}</span>{' '}
                    {count === 1 ? 'resultado' : 'resultados'} para “{debounced}”
                  </>
                )}
              </p>
            </div>

            {results.loading && !results.data ? (
              <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
                {Array.from({ length: 14 }).map((_, index) => (
                  <div key={index}>
                    <div className="shine aspect-[2/3] w-full overflow-hidden rounded-[10px] bg-white/[0.05]" />
                    <div className="shine mt-2.5 h-2.5 w-3/4 overflow-hidden rounded-full bg-white/[0.04]" />
                  </div>
                ))}
              </div>
            ) : count === 0 ? (
              <div className="mt-6 flex flex-col items-start gap-2 rounded-2xl border border-dashed border-white/[0.1] px-5 py-10 sm:items-center sm:text-center">
                <p className="text-[14px] font-medium text-ink">Nada encontrado por aqui</p>
                <p className="max-w-md text-[12px] leading-5 text-ink-faint">
                  Tente outro termo, remova o filtro de tipo ou verifique se o addon de catálogo está
                  ativo. Títulos recentes podem ainda não constar no catálogo.
                </p>
                <Link href="/addons" className="btn-ghost mt-2 h-9 px-4 text-[12px]">
                  Ver addons
                </Link>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
                {results.data?.map((meta) => (
                  <PosterCard key={`${meta.type}:${meta.id}`} meta={meta} fluid />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <Footer addons={addons} />
    </div>
  )
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-screen pt-28" />}>
      <SearchView />
    </Suspense>
  )
}
