'use client'

import Link from 'next/link'
import { memo, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Plus, Check, Play, RotateCcw, Star } from 'lucide-react'
import { Artwork, ArtworkWide } from './Poster'
import { useToast } from './Toast'
import { useLibrarySet, useStoreActions } from '@/lib/store'
import { fetchCatalog, filterForProfile } from '@/lib/addons'
import { useAsync, useInView } from '@/lib/hooks'
import { cn, genrePt, genresOf, ratingOf, yearOf } from '@/lib/utils'
import type { CatalogRow, CatalogSource, MetaPreview, ProgressItem } from '@/lib/types'

const TYPE_LABEL: Record<string, string> = { movie: 'Filme', series: 'Série' }

/* -------------------------------------------------------------------------- */

export function ScrollRow({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState({ prev: false, next: false })

  const update = useCallback(() => {
    const node = ref.current
    if (!node) return
    setState({
      prev: node.scrollLeft > 8,
      next: node.scrollLeft + node.clientWidth < node.scrollWidth - 8,
    })
  }, [])

  useEffect(() => {
    update()
    const node = ref.current
    if (!node) return
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [update, children])

  const scrollBy = (direction: 1 | -1) => {
    const node = ref.current
    if (!node) return
    node.scrollBy({ left: direction * node.clientWidth * 0.82, behavior: 'smooth' })
  }

  return (
    <div className="group/row relative">
      <div
        ref={ref}
        onScroll={update}
        aria-label={label}
        className="no-scrollbar animate-fade-in -mx-4 flex snap-x snap-proximity gap-2.5 overflow-x-auto scroll-px-4 px-4 pb-2 pt-1 sm:-mx-6 sm:gap-3.5 sm:px-6 lg:-mx-10 lg:px-10"
      >
        {children}
      </div>

      <button
        type="button"
        aria-label="Anterior"
        onClick={() => scrollBy(-1)}
        className={cn(
          'absolute left-1 top-[38%] z-20 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/[0.12] bg-noir-950/[0.85] text-ink shadow-lift backdrop-blur-md transition-all duration-300 hover:border-white/25 hover:bg-noir-800 sm:left-2 md:flex',
          state.prev ? 'opacity-0 group-hover/row:opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        <ChevronLeft size={18} />
      </button>
      <button
        type="button"
        aria-label="Próximo"
        onClick={() => scrollBy(1)}
        className={cn(
          'absolute right-1 top-[38%] z-20 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/[0.12] bg-noir-950/[0.85] text-ink shadow-lift backdrop-blur-md transition-all duration-300 hover:border-white/25 hover:bg-noir-800 sm:right-2 md:flex',
          state.next ? 'opacity-0 group-hover/row:opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  )
}

export function Row({
  title,
  subtitle,
  href,
  children,
  aside,
}: {
  title: string
  subtitle?: string
  href?: string
  children: ReactNode
  aside?: ReactNode
}) {
  return (
    <section className="cv-auto relative py-4 sm:py-5">
      <div className="mb-3 flex items-end justify-between gap-4 px-4 sm:mb-4 sm:px-6 lg:px-10">
        <div className="min-w-0">
          <h2 className="section-title flex items-center gap-2">
            {title}
            {aside}
          </h2>
          {subtitle && <p className="mt-1 text-[12px] text-ink-faint">{subtitle}</p>}
        </div>
        {href && (
          <Link
            href={href}
            className="group/link flex shrink-0 items-center gap-1 text-[12px] font-medium text-ink-faint transition hover:text-ink"
          >
            Ver tudo
            <ChevronRight
              size={14}
              className="transition-transform duration-300 group-hover/link:translate-x-0.5"
            />
          </Link>
        )}
      </div>
      <div className="px-4 sm:px-6 lg:px-10">{children}</div>
    </section>
  )
}

export function RowSkeleton({ count = 7 }: { count?: number }) {
  return (
    <div className="flex gap-2.5 overflow-hidden sm:gap-3.5">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="w-[132px] shrink-0 sm:w-[156px] lg:w-[178px] xl:w-[188px] 2xl:w-[204px]">
          <div className="shine aspect-[2/3] w-full overflow-hidden rounded-[10px] bg-white/[0.045]" />
          <div className="shine mt-2.5 h-2.5 w-3/4 overflow-hidden rounded-full bg-white/[0.045]" />
          <div className="shine mt-2 h-2 w-1/2 overflow-hidden rounded-full bg-white/[0.03]" />
        </div>
      ))}
    </div>
  )
}

/* -------------------------------------------------------------------------- */

export const PosterCard = memo(function PosterCard({
  meta,
  rank,
  fluid,
  index = 0,
}: {
  meta: MetaPreview
  rank?: number
  fluid?: boolean
  index?: number
}) {
  // Contextos separados: salvar progresso no player não redesenha a prateleira.
  const library = useLibrarySet()
  const { toggleLibrary, hasProfile } = useStoreActions()
  const { push } = useToast()
  const saved = library.has(`${meta.type}:${meta.id}`)
  const rating = ratingOf(meta)
  const year = yearOf(meta)
  const typeLabel = TYPE_LABEL[meta.type] ?? 'Título'

  const onToggle = () => {
    if (!hasProfile) return
    const added = toggleLibrary(meta)
    push({
      title: added ? 'Adicionado à sua lista' : 'Removido da sua lista',
      description: meta.name,
      tone: added ? 'success' : 'default',
    })
  }

  return (
    <div
      className={cn(
        'stagger-item group/card relative flex shrink-0 snap-start items-end',
        rank ? 'gap-1.5' : 'gap-0',
      )}
      style={{ '--d': `${Math.min(index, 11) * 34}ms` } as CSSProperties}
    >
      {rank !== undefined && (
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none shrink-0 select-none self-end pb-10 text-center font-serif leading-[0.7] text-outline sm:pb-12',
            rank >= 10
              ? 'w-[62px] text-[62px] sm:w-[78px] sm:text-[78px] xl:w-[86px] xl:text-[86px]'
              : 'w-[38px] text-[68px] sm:w-[46px] sm:text-[84px] xl:w-[50px] xl:text-[92px]',
          )}
        >
          {rank}
        </span>
      )}

      <div
        className={cn(
          'relative shrink-0',
          rank
            ? 'w-[118px] sm:w-[142px] lg:w-[158px] xl:w-[168px] 2xl:w-[180px]'
            : fluid
              ? 'w-full'
              : 'w-[132px] sm:w-[156px] lg:w-[178px] xl:w-[188px] 2xl:w-[204px]',
        )}
      >
        <Link
          href={`/titulo/${meta.type}/${meta.id}`}
          className="block rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 focus-visible:ring-offset-4 focus-visible:ring-offset-noir"
        >
          <div className="relative aspect-[2/3] overflow-hidden rounded-[10px] bg-noir-800 ring-1 ring-white/[0.06] transition-all duration-500 ease-swift group-hover/card:ring-white/25">
            <Artwork
              src={meta.poster}
              alt={meta.name}
              id={meta.id}
              className="transition-transform duration-[800ms] ease-swift group-hover/card:scale-[1.06]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-noir-950/90 via-noir-950/0 to-transparent opacity-0 transition-opacity duration-500 group-hover/card:opacity-100" />

            <div className="absolute inset-x-0 bottom-0 translate-y-1.5 p-2.5 opacity-0 transition-all duration-300 group-hover/card:translate-y-0 group-hover/card:opacity-100">
              <div className="flex items-center gap-2 text-[10.5px] font-medium text-ink">
                {rating ? (
                  <>
                    <span className="flex items-center gap-1 text-amber-200">
                      <Star size={10} fill="currentColor" /> {rating}
                    </span>
                    <span className="text-ink-ghost">·</span>
                  </>
                ) : null}
                <span className="text-ink-dim">{year ?? '—'}</span>
                <span className="ml-auto rounded border border-white/[0.15] px-1 py-px text-[8.5px] uppercase tracking-wide text-ink-dim">
                  {meta.type === 'series' ? 'Série' : 'HD'}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-2 px-0.5">
            <p className="truncate text-[12px] font-medium leading-4 text-ink-dim transition-colors group-hover/card:text-ink">
              {meta.name}
            </p>
            <p className="mt-0.5 truncate text-[10.5px] text-ink-ghost">
              {typeLabel}
              {year ? ` · ${year}` : ''}
              {rating ? ` · ${rating}` : ''}
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={onToggle}
          aria-label={saved ? 'Remover da minha lista' : 'Adicionar à minha lista'}
          title={saved ? 'Remover da minha lista' : 'Adicionar à minha lista'}
          className={cn(
            'absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-300',
            saved
              ? 'border-amber-200/25 bg-noir-950/70 text-amber-200 opacity-100 backdrop-blur-md hover:border-amber-200/50 hover:bg-amber-300 hover:text-noir-950'
              : 'border-white/20 bg-noir-950/50 text-ink opacity-0 hover:bg-ink hover:text-noir group-hover/card:opacity-100 focus-visible:opacity-100',
          )}
        >
          {saved ? <Check size={13} strokeWidth={2.6} /> : <Plus size={14} />}
        </button>
      </div>
    </div>
  )
})

/* -------------------------------------------------------------------------- */

function exploreHref(row: CatalogRow): string {
  const params = new URLSearchParams({
    type: row.type,
    catalog: row.catalogId,
    title: row.title,
    addon: row.addon,
  })
  if (row.apiType && row.apiType !== row.type) params.set('api', row.apiType)
  if (row.genre) params.set('genre', row.genre)
  return `/explorar?${params.toString()}`
}

export function CatalogRowSection({ row, kids }: { row: CatalogRow; kids?: boolean }) {
  // Algumas prateleiras juntam mais de um catálogo (animes + desenhos).
  const sourcesKey = JSON.stringify(
    row.sources?.length
      ? row.sources
      : [
          {
            addon: row.addon,
            type: row.type,
            apiType: row.apiType,
            catalogId: row.catalogId,
            genre: row.genre,
          },
        ],
  )

  // Só busca a prateleira quando ela chega perto da tela (skeleton até lá).
  const { ref: holder, inView } = useInView<HTMLDivElement>()

  const state = useAsync(async () => {
    const sources = JSON.parse(sourcesKey) as CatalogSource[]
    if (sources.length === 1) {
      const [only] = sources
      // Deixa o erro subir: a prateleira mostra "tentar novamente" em vez de
      // desaparecer sem explicação quando o addon está lento.
      return fetchCatalog({
        addonUrl: only.addon,
        type: only.type,
        apiType: only.apiType,
        catalogId: only.catalogId,
        genre: only.genre,
      })
    }
    const lists = await Promise.all(
      sources.map((source) =>
        fetchCatalog({
          addonUrl: source.addon,
          type: source.type,
          apiType: source.apiType,
          catalogId: source.catalogId,
          genre: source.genre,
        }).catch(() => [] as MetaPreview[]),
      ),
    )
    // Alterna entre as fontes: a prateleira mostra anime e desenho lado a lado.
    const merged: MetaPreview[] = []
    const longest = Math.max(0, ...lists.map((list) => list.length))
    for (let index = 0; index < longest; index += 1) {
      for (const list of lists) {
        const item = list[index]
        if (item) merged.push(item)
      }
    }
    if (!merged.length && lists.every((list) => list.length === 0)) return []
    return merged
  }, [sourcesKey], { enabled: inView })

  const filtered = filterForProfile(state.data ?? [], kids)
  // Prateleiras numeradas são um Top 10 de verdade: nada de numeral 11+.
  const items = row.ranked ? filtered.slice(0, 10) : filtered.slice(0, 20)
  if (inView && !state.loading && !state.error && items.length === 0) return null

  return (
    <div ref={holder}>
    <Row title={row.title} subtitle={row.subtitle} href={exploreHref(row)}>
      {!inView || state.loading ? (
        <RowSkeleton />
      ) : state.error ? (
        <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-5 text-[12.5px] text-ink-faint">
          <span>Não foi possível carregar esta prateleira.</span>
          <button
            type="button"
            onClick={state.reload}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] px-3 py-1 text-[11.5px] text-ink transition hover:border-white/25"
          >
            <RotateCcw size={11} /> Tentar novamente
          </button>
        </div>
      ) : (
        <ScrollRow label={row.title}>
          {items.map((meta, index) => (
            <PosterCard
              key={`${meta.type}:${meta.id}`}
              meta={meta}
              index={index}
              rank={row.ranked ? index + 1 : undefined}
            />
          ))}
        </ScrollRow>
      )}
    </Row>
    </div>
  )
}

/* -------------------------------------------------------------------------- */

export function ContinueCard({ item }: { item: ProgressItem }) {
  const { removeProgress } = useStoreActions()
  const pct = item.duration > 0 ? Math.min(100, Math.round((item.position / item.duration) * 100)) : 0
  const episodeTag =
    item.type === 'series' && item.season !== undefined && item.episode !== undefined
      ? `T${item.season} · E${item.episode}`
      : null

  return (
    <div className="group/cont relative w-[248px] shrink-0 snap-start sm:w-[300px] lg:w-[322px] xl:w-[348px]">
      <Link
        href={`/titulo/${item.type}/${item.id}`}
        className="block overflow-hidden rounded-xl ring-1 ring-white/[0.06] transition duration-500 group-hover/cont:ring-white/25"
      >
        <div className="relative aspect-video overflow-hidden bg-noir-800">
          <ArtworkWide
            src={item.background ?? item.poster}
            alt={item.name}
            id={item.id}
            className="transition-transform duration-[800ms] ease-swift group-hover/cont:scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-noir-950/95 via-noir-950/25 to-transparent" />
          <span className="absolute right-2 top-2 rounded bg-noir-950/70 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider text-ink-dim backdrop-blur">
            {episodeTag ?? 'Continuar'}
          </span>
          <span className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover/cont:opacity-100">
            <span className="flex size-11 items-center justify-center rounded-full border border-white/25 bg-white/[0.15] text-ink backdrop-blur-md">
              <Play size={16} fill="currentColor" />
            </span>
          </span>
          <div className="absolute inset-x-2.5 bottom-2.5">
            <p className="truncate text-[12.5px] font-medium text-ink">{item.name}</p>
            {episodeTag && item.episodeName && (
              <p className="mt-0.5 truncate text-[10.5px] text-ink-faint">{item.episodeName}</p>
            )}
          </div>
        </div>
        <div className="h-[3px] w-full bg-white/10">
          <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
        </div>
      </Link>
      <button
        type="button"
        onClick={() => removeProgress(item.key)}
        className="absolute -right-1.5 -top-1.5 hidden size-6 items-center justify-center rounded-full border border-white/[0.15] bg-noir-900/90 text-ink-faint backdrop-blur transition hover:text-ink group-hover/cont:flex"
        aria-label="Remover de continuar assistindo"
      >
        <Plus size={12} className="rotate-45" />
      </button>
    </div>
  )
}

export function EmptyRow({
  title,
  description,
  href,
  action,
}: {
  title: string
  description: string
  href: string
  action: string
}) {
  return (
    <Row title={title}>
      <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-white/[0.1] bg-white/[0.015] px-5 py-6 sm:flex-row sm:items-center">
        <p className="max-w-xl text-[12.5px] leading-5 text-ink-faint">{description}</p>
        <Link href={href} className="btn-ghost h-9 shrink-0 px-4 text-[12px]">
          {action}
        </Link>
      </div>
    </Row>
  )
}

export function genreLabelList(meta: MetaPreview): string {
  return genresOf(meta).map(genrePt).join(' · ')
}
