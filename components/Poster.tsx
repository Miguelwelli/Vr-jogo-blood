'use client'

import { useState, type CSSProperties } from 'react'
import { cn, lookOf } from '@/lib/utils'

interface ArtworkProps {
  src?: string
  alt: string
  id: string
  className?: string
  sizes?: string
  priority?: boolean
}

/* A imagem só aparece quando termina de baixar. O estilo é inline porque a
   classe de hover do card também mexe em `transition` (transform) e as duas
   transições precisam conviver. */
const REVEAL: CSSProperties = {
  transitionProperty: 'opacity, transform',
  transitionDuration: '560ms, 800ms',
  transitionTimingFunction: 'ease-out, cubic-bezier(0.22,1,0.36,1)',
  willChange: 'opacity',
}

export function Artwork({ src, alt, id, className, priority = false }: ArtworkProps) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const look = lookOf(id)

  if (!src || failed) {
    return (
      <div
        className={cn('relative flex h-full w-full items-center justify-center overflow-hidden', className)}
        style={{
          background: `linear-gradient(150deg, hsl(${look.hue} 26% 18%) 0%, #0B0D10 58%, hsl(${look.hue2} 30% 12%) 100%)`,
        }}
        role="img"
        aria-label={alt}
      >
        <div
          className="absolute inset-0 opacity-60"
          style={{
            background: `radial-gradient(120% 80% at 20% 0%, hsla(${look.hue} 60% 50% / 0.18), transparent 60%)`,
          }}
        />
        <div className="relative flex flex-col items-center gap-2 px-3 text-center">
          <span className="font-serif text-[30px] leading-none text-ink/70">
            {alt.slice(0, 2).toUpperCase()}
          </span>
          <span className="line-clamp-2 text-[10px] uppercase tracking-wider text-ink/40">{alt}</span>
        </div>
      </div>
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      onLoad={() => setLoaded(true)}
      style={{ ...REVEAL, opacity: loaded ? 1 : 0 }}
      className={cn('h-full w-full object-cover', className)}
    />
  )
}

export function ArtworkWide({ src, alt, id, className }: ArtworkProps) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const look = lookOf(id)

  if (!src || failed) {
    return (
      <div
        className={cn('h-full w-full', className)}
        style={{
          background: `linear-gradient(120deg, hsl(${look.hue} 24% 16%), #0B0D10 60%, hsl(${look.hue2} 26% 13%))`,
        }}
      />
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      onLoad={() => setLoaded(true)}
      style={{ ...REVEAL, opacity: loaded ? 1 : 0 }}
      className={cn('h-full w-full object-cover', className)}
    />
  )
}
