'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Info, Play, Plus, Check, Star } from 'lucide-react'
import { ArtworkWide } from './Poster'
import { TrailerModal } from './Modals'
import { useStore } from '@/lib/store'
import { useToast } from './Toast'
import { cn, formatRuntime, genrePt, genresOf, ratingOf, yearOf } from '@/lib/utils'
import type { MetaPreview } from '@/lib/types'

const ROTATE_MS = 9500

function trailerOf(meta: MetaPreview): string | null {
  return (
    meta.trailerStreams?.find((trailer) => !!trailer.ytId)?.ytId ??
    meta.trailers?.find((trailer) => trailer.type === 'Trailer')?.source ??
    null
  )
}

function HeroTitle({ meta }: { meta: MetaPreview }) {
  const [failed, setFailed] = useState(false)

  if (meta.logo && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={meta.logo}
        alt={meta.name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="max-h-[82px] w-auto max-w-[88%] object-contain drop-shadow-[0_6px_28px_rgba(0,0,0,0.65)] sm:max-h-[104px] sm:max-w-[76%]"
      />
    )
  }

  return (
    <h1 className="max-w-[16ch] font-serif text-[42px] leading-[0.98] tracking-[-0.02em] text-ink text-shadow-hero sm:text-[62px] lg:text-[76px] xl:text-[84px]">
      {meta.name}
    </h1>
  )
}

export function Hero({
  items,
  loading,
  onRetry,
}: {
  items: MetaPreview[]
  loading: boolean
  onRetry?: () => void
}) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [trailer, setTrailer] = useState<string | null>(null)
  const hoverTimer = useRef<number | null>(null)
  const { isInLibrary, toggleLibrary, profile } = useStore()
  const { push } = useToast()

  const active = items[index]

  const go = useCallback(
    (direction: 1 | -1) => {
      setIndex((current) => (current + direction + items.length) % Math.max(1, items.length))
    },
    [items.length],
  )

  useEffect(() => {
    if (paused || items.length < 2) return
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % items.length)
    }, ROTATE_MS)
    return () => window.clearInterval(timer)
  }, [paused, items.length, index])

  useEffect(() => {
    if (!items.length) return
    const next = items[(index + 1) % items.length]
    if (next?.background) {
      const image = new window.Image()
      image.src = next.background
    }
  }, [index, items])

  if (!loading && !active) {
    return (
      <section className="grain relative flex h-[78svh] min-h-[540px] w-full items-end overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(120%_100%_at_75%_0%,rgba(233,148,44,0.16),transparent_62%),radial-gradient(80%_90%_at_10%_10%,rgba(90,120,160,0.12),transparent_60%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#07080A_0%,rgba(7,8,10,0.7)_60%,rgba(7,8,10,0.9)_100%)]" />
        <div className="relative z-10 mx-auto w-full max-w-[1560px] px-4 pb-20 sm:px-6 lg:px-10 lg:pb-24">
          <div className="mb-4 flex items-center gap-3">
            <span className="h-px w-7 bg-amber-300/80" />
            <span className="text-[10px] font-medium uppercase tracking-brand text-amber-200/90">
              Sessão
            </span>
          </div>
          <h1 className="max-w-[18ch] font-serif text-[42px] leading-[1.02] tracking-[-0.02em] text-ink sm:text-[64px] lg:text-[76px]">
            Cinema sem fim, direto dos seus <em className="text-amber-300">addons</em>.
          </h1>
          <p className="mt-4 max-w-md text-[13.5px] leading-6 text-ink-dim">
            Não conseguimos falar com o catálogo agora. Verifique sua conexão ou revise os addons
            instalados para trazer os destaques de volta.
          </p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <Link href="/addons" className="btn-accent h-11 px-5 text-[13px]">
              Gerenciar addons
            </Link>
            {onRetry && (
              <button type="button" onClick={onRetry} className="btn-ghost h-11 px-5 text-[13px]">
                Tentar novamente
              </button>
            )}
          </div>
        </div>
      </section>
    )
  }

  if (loading || !active) {
    return (
      <section className="relative flex h-[82svh] min-h-[560px] w-full items-end overflow-hidden bg-noir-950">
        <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_70%_0%,rgba(233,148,44,0.10),transparent_60%)]" />
        <div className="relative z-10 mx-auto w-full max-w-[1560px] px-4 pb-24 sm:px-6 lg:px-10">
          <div className="shine h-3 w-32 rounded-full bg-white/[0.06]" />
          <div className="shine mt-5 h-14 w-[420px] max-w-full rounded-xl bg-white/[0.06]" />
          <div className="shine mt-4 h-3 w-64 max-w-full rounded-full bg-white/[0.05]" />
          <div className="shine mt-3 h-3 w-[380px] max-w-full rounded-full bg-white/[0.04]" />
          <div className="mt-8 flex gap-3">
            <div className="shine h-11 w-36 rounded-full bg-white/[0.08]" />
            <div className="shine h-11 w-32 rounded-full bg-white/[0.05]" />
          </div>
        </div>
      </section>
    )
  }

  const rating = ratingOf(active)
  const year = yearOf(active)
  const runtime = formatRuntime(active.runtime)
  const genres = genresOf(active).slice(0, 3).map(genrePt)
  const saved = isInLibrary(active.type, active.id)
  const ytId = trailerOf(active)

  return (
    <section
      className="grain relative isolate flex h-[82svh] min-h-[580px] max-h-[920px] w-full items-end overflow-hidden sm:h-[86svh] sm:min-h-[600px]"
      onMouseEnter={() => {
        hoverTimer.current = window.setTimeout(() => setPaused(true), 220)
      }}
      onMouseLeave={() => {
        if (hoverTimer.current) window.clearTimeout(hoverTimer.current)
        setPaused(false)
      }}
      aria-label="Destaques"
    >
      {items.map((item, itemIndex) => (
        <div
          key={`${item.type}-${item.id}`}
          className={cn(
            'absolute inset-0 transition-opacity duration-[1100ms] ease-swift',
            itemIndex === index ? 'opacity-100' : 'opacity-0',
          )}
          aria-hidden={itemIndex !== index}
        >
          <div className={cn('h-full w-full', itemIndex === index && 'animate-kenburns')}>
            <ArtworkWide
              src={item.background ?? item.poster}
              alt={item.name}
              id={item.id}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      ))}

      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,#07080A_0%,rgba(7,8,10,0.86)_28%,rgba(7,8,10,0.25)_62%,rgba(7,8,10,0.55)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] bg-[linear-gradient(180deg,transparent_0%,rgba(7,8,10,0.72)_55%,#07080A_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[linear-gradient(180deg,rgba(7,8,10,0.85),transparent)]" />

      <div className="relative z-10 mx-auto flex w-full max-w-[1560px] items-end justify-between gap-10 px-4 pb-16 sm:px-6 sm:pb-20 lg:px-10 lg:pb-24">
        <div key={`${active.type}-${active.id}`} className="w-full min-w-0 max-w-2xl animate-fade-up">
          <div className="mb-4 flex items-center gap-3">
            <span className="h-px w-7 bg-amber-300/80" />
            <span className="text-[10px] font-medium uppercase tracking-brand text-amber-200/90">
              Em destaque
            </span>
          </div>

          <HeroTitle meta={active} />

          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12px] text-ink-dim">
            {rating && (
              <span className="flex items-center gap-1.5 rounded-md border border-white/[0.12] bg-white/[0.05] px-2 py-1 text-[11px] font-semibold text-ink backdrop-blur">
                <Star size={10} className="text-amber-300" fill="currentColor" />
                {rating}
                <span className="text-[9px] font-medium uppercase tracking-wide text-ink-ghost">IMDb</span>
              </span>
            )}
            {year && <span>{year}</span>}
            {runtime && <span className="text-ink-ghost">•</span>}
            {runtime && <span>{runtime}</span>}
            <span className="text-ink-ghost">•</span>
            <span>{active.type === 'series' ? 'Série' : 'Filme'}</span>
            {genres.length > 0 && <span className="text-ink-ghost">•</span>}
            <span className="text-ink-dim">{genres.join(' · ')}</span>
          </div>

          {active.description && (
            <p className="mt-4 max-w-xl text-[13.5px] leading-[1.65] text-ink-dim/95 sm:text-[14.5px] sm:leading-[1.7]">
              <span className="line-clamp-3">{active.description}</span>
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            <Link href={`/titulo/${active.type}/${active.id}?assistir=1`} className="btn-accent h-11 px-6 text-[13.5px]">
              <Play size={15} fill="currentColor" />
              Assistir
            </Link>

            {ytId ? (
              <button type="button" onClick={() => setTrailer(ytId)} className="btn-ghost h-11 px-5 text-[13.5px]">
                <Play size={14} />
                Trailer
              </button>
            ) : (
              <Link href={`/titulo/${active.type}/${active.id}`} className="btn-ghost h-11 px-5 text-[13.5px]">
                <Info size={15} />
                Detalhes
              </Link>
            )}

            <button
              type="button"
              onClick={() => {
                if (!profile) return
                const added = toggleLibrary(active)
                push({
                  title: added ? 'Adicionado à sua lista' : 'Removido da sua lista',
                  description: active.name,
                  tone: added ? 'success' : 'default',
                })
              }}
              className={cn(
                'flex size-11 items-center justify-center rounded-full border transition-all duration-300',
                saved
                  ? 'border-amber-200/60 bg-amber-300 text-noir-950'
                  : 'border-white/[0.15] bg-white/[0.06] text-ink backdrop-blur-xl hover:border-white/30 hover:bg-white/[0.12]',
              )}
              aria-label={saved ? 'Remover da minha lista' : 'Adicionar à minha lista'}
            >
              {saved ? <Check size={16} strokeWidth={2.6} /> : <Plus size={17} />}
            </button>

            <Link
              href={`/titulo/${active.type}/${active.id}`}
              className="group flex items-center gap-1.5 px-2 text-[12.5px] font-medium text-ink-faint transition hover:text-ink"
            >
              Mais informações
              <ChevronRight size={13} className="transition group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        <div className="hidden flex-col items-end gap-5 pb-1 lg:flex">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => go(-1)}
              className="flex size-9 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.05] text-ink-dim backdrop-blur transition hover:border-white/25 hover:text-ink"
              aria-label="Destaque anterior"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="flex size-9 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.05] text-ink-dim backdrop-blur transition hover:border-white/25 hover:text-ink"
              aria-label="Próximo destaque"
            >
              <ChevronRight size={16} />
            </button>
          </div>
          <div className="flex flex-col items-end gap-2.5">
            <div className="flex items-center gap-1.5">
              {items.map((item, itemIndex) => (
                <button
                  key={`${item.id}-dot`}
                  type="button"
                  onClick={() => setIndex(itemIndex)}
                  aria-label={`Ver ${item.name}`}
                  aria-current={itemIndex === index}
                  className={cn(
                    'h-[3px] overflow-hidden rounded-full transition-all duration-500',
                    itemIndex === index ? 'w-8 bg-white/25' : 'w-3.5 bg-white/15 hover:bg-white/35',
                  )}
                >
                  {itemIndex === index && (
                    <span
                      key={`${item.id}-progress-${paused}`}
                      className="block h-full w-full rounded-full bg-amber-300"
                      style={{
                        animation: paused ? 'none' : `hero-progress ${ROTATE_MS}ms linear forwards`,
                        transform: paused ? 'scaleX(1)' : undefined,
                        transformOrigin: 'left',
                      }}
                    />
                  )}
                </button>
              ))}
            </div>
            <div className="flex items-baseline gap-2 font-serif text-ink-faint">
              <span className="text-xl text-ink">{String(index + 1).padStart(2, '0')}</span>
              <span className="text-[11px] tracking-wider">/ {String(items.length).padStart(2, '0')}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-noir" />

      {trailer && (
        <TrailerModal ytId={trailer} title={active.name} onClose={() => setTrailer(null)} />
      )}
    </section>
  )
}
