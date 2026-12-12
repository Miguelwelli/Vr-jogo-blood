'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft, Loader2, RefreshCw } from 'lucide-react'
import { PosterCard } from '@/components/TitleRow'
import { Footer } from '@/components/Footer'
import { useStore } from '@/lib/store'
import { useAsync } from '@/lib/hooks'
import { coreAddonUrl, dedupeMetas, fetchCatalog, filterForProfile } from '@/lib/addons'
import { cn, genrePt } from '@/lib/utils'
import type { MediaType, MetaPreview } from '@/lib/types'

const FALLBACK_GENRES = [
  'Action',
  'Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Documentary',
  'Drama',
  'Family',
  'Fantasy',
  'Horror',
  'Mystery',
  'Romance',
  'Sci-Fi',
  'Thriller',
  'War',
  'Western',
]

function ExploreView() {
  const params = useSearchParams()
  const { addons, profile } = useStore()
  const type: MediaType = params.get('type') === 'series' ? 'series' : 'movie'
  const catalog = params.get('catalog') ?? 'top'
  // Addons de anime usam `anime` na URL do catálogo, exibido como série.
  const apiParam = params.get('api') ?? undefined
  const genreParam = params.get('genre')
  const [genre, setGenre] = useState<string | null>(genreParam)
  const title = params.get('title') ?? (type === 'series' ? 'Séries' : 'Filmes')
  const core = coreAddonUrl(addons)
  // Prateleiras de addons específicos (PT-BR) carregam do próprio addon.
  const requested = params.get('addon')
  const source = requested && addons.some((addon) => addon.url === requested) ? requested : core
  const signature = addons.map((addon) => `${addon.url}:${addon.enabled}:${!!addon.manifest}`).join('|')
  const [more, setMore] = useState<MetaPreview[]>([])
  const [loadingMore, setLoadingMore] = useState(false)

  const genres = useMemo(() => {
    const def = addons
      .find((addon) => addon.url === source)
      ?.manifest?.catalogs?.find((item) => item.id === catalog)
    const list = def?.genres?.filter((item) => !/^\d{4}$/.test(item))
    return list?.length ? list : FALLBACK_GENRES
  }, [addons, source, type, catalog])

  const state = useAsync(
    () =>
      fetchCatalog({
        addonUrl: source,
        type,
        apiType: apiParam,
        catalogId: catalog,
        genre: genre ?? undefined,
      }),
    [source, type, catalog, genre, apiParam, signature],
  )

  useEffect(() => {
    setMore([])
    setGenre(genreParam)
  }, [type, catalog, genreParam])

  const items = useMemo(
    () => filterForProfile(dedupeMetas([...(state.data ?? []), ...more]), profile?.kids),
    [state.data, more, profile?.kids],
  )

  const loadMore = async () => {
    if (loadingMore) return
    setLoadingMore(true)
    try {
      const next = await fetchCatalog({
        addonUrl: source,
        type,
        apiType: apiParam,
        catalogId: catalog,
        genre: genre ?? undefined,
        skip: (state.data?.length ?? 0) + more.length,
      })
      setMore((prev) => [...prev, ...next])
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <div className="page-glow min-h-screen">
      <div className="relative overflow-hidden border-b border-white/[0.06] pb-6 pt-24 sm:pt-28">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_340px_at_15%_-20%,rgba(233,148,44,0.12),transparent_70%)]" />
        <div className="relative mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[11.5px] text-ink-faint transition hover:text-ink"
          >
            <ArrowLeft size={12} /> Início
          </Link>
          <p className="eyebrow mt-5">Catálogo</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
            <h1 className="font-serif text-[38px] leading-[1.02] tracking-tight text-ink sm:text-[52px] lg:text-[56px]">
              {genre ? genrePt(genre) : title}
            </h1>
            <p className="text-[11.5px] text-ink-faint">
              {type === 'series' ? 'Séries' : 'Filmes'}
              {state.data ? ` · ${items.length} títulos` : ''}
            </p>
          </div>

          <div className="no-scrollbar mt-5 flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setGenre(null)}
              className={cn(
                'shrink-0 rounded-full border px-3.5 py-1.5 text-[11.5px] font-medium transition',
                !genre
                  ? 'border-amber-200/40 bg-amber-300 text-noir-950'
                  : 'border-white/[0.08] bg-white/[0.03] text-ink-faint hover:border-white/20 hover:text-ink',
              )}
            >
              Tudo
            </button>
            {genres.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setGenre(item)}
                className={cn(
                  'shrink-0 rounded-full border px-3.5 py-1.5 text-[11.5px] font-medium transition',
                  genre === item
                    ? 'border-amber-200/40 bg-amber-300 text-noir-950'
                    : 'border-white/[0.08] bg-white/[0.03] text-ink-faint hover:border-white/20 hover:text-ink',
                )}
              >
                {genrePt(item)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1560px] px-4 py-8 sm:px-6 lg:px-10">
        {state.loading && !state.data ? (
          <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8">
            {Array.from({ length: 21 }).map((_, index) => (
              <div key={index}>
                <div className="shine aspect-[2/3] w-full overflow-hidden rounded-[10px] bg-white/[0.05]" />
                <div className="shine mt-2.5 h-2.5 w-3/4 overflow-hidden rounded-full bg-white/[0.04]" />
              </div>
            ))}
          </div>
        ) : state.error ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <p className="text-[13px] text-ink-dim">Não foi possível carregar este catálogo.</p>
            <button type="button" onClick={state.reload} className="btn-ghost h-9 px-4 text-[12px]">
              <RefreshCw size={13} /> Tentar novamente
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-20 text-center">
            <p className="text-[13px] text-ink-dim">Nenhum título neste recorte.</p>
            <p className="text-[11.5px] text-ink-ghost">Escolha outro gênero ou outro catálogo.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8">
              {items.map((meta, index) => (
                <PosterCard key={`${meta.type}:${meta.id}`} meta={meta} index={index % 14} fluid />
              ))}
            </div>
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={loadMore}
                disabled={loadingMore}
                className="btn-ghost h-10 px-5 text-[12px]"
              >
                {loadingMore ? <Loader2 size={14} className="animate-spin" /> : null}
                Carregar mais
              </button>
            </div>
          </>
        )}
      </div>

      <Footer addons={addons} />
    </div>
  )
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="min-h-screen pt-28" />}>
      <ExploreView />
    </Suspense>
  )
}
