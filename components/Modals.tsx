'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2, Maximize2, Pause, Play, Volume2, VolumeX, X } from 'lucide-react'
import { useBodyLock } from '@/lib/hooks'
import { cn } from '@/lib/utils'

/* -------------------------------------------------------------------------- */

export function TrailerModal({
  ytId,
  title,
  onClose,
}: {
  ytId: string
  title: string
  onClose: () => void
}) {
  useBodyLock(true)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-noir-950/90 px-4 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label={`Trailer de ${title}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-5xl animate-scale-in">
        <div className="mb-3 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="eyebrow">Trailer</p>
            <p className="truncate text-sm font-medium text-ink">{title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-9 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-ink transition hover:bg-white/[0.15]"
            aria-label="Fechar trailer"
          >
            <X size={16} />
          </button>
        </div>
        <div className="yt-frame relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-lift">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
            title={`Trailer de ${title}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */

interface PlayerModalProps {
  src: string
  title: string
  subtitle?: string
  startAt?: number
  onClose: () => void
  onProgress?: (position: number, duration: number) => void
}

export function PlayerModal({ src, title, subtitle, startAt = 0, onClose, onProgress }: PlayerModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const lastSaved = useRef(0)
  useBodyLock(true)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    let destroy: (() => void) | undefined
    let cancelled = false

    const isHls = /\.m3u8(\?|$)/i.test(src)
    const nativeHls = video.canPlayType('application/vnd.apple.mpegurl') !== ''

    if (isHls && !nativeHls) {
      void import('hls.js').then(({ default: Hls }) => {
        if (cancelled) return
        if (!Hls.isSupported()) {
          setError('Seu navegador não reproduz este formato.')
          return
        }
        const hls = new Hls({ maxBufferLength: 30 })
        hls.loadSource(src)
        hls.attachMedia(video)
        hls.on(Hls.Events.ERROR, (_, data) => {
          if (data.fatal) setError('Não foi possível carregar esta fonte.')
        })
        destroy = () => hls.destroy()
      })
    } else {
      video.src = src
    }

    return () => {
      cancelled = true
      destroy?.()
    }
  }, [src])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const video = videoRef.current
      if (event.key === 'Escape') onClose()
      if (!video) return
      if (event.key === ' ') {
        event.preventDefault()
        if (video.paused) void video.play()
        else video.pause()
      }
      if (event.key === 'ArrowRight') video.currentTime += 10
      if (event.key === 'ArrowLeft') video.currentTime = Math.max(0, video.currentTime - 10)
      if (event.key.toLowerCase() === 'm') {
        video.muted = !video.muted
        setMuted(video.muted)
      }
      if (event.key.toLowerCase() === 'f') {
        if (document.fullscreenElement) void document.exitFullscreen()
        else void wrapperRef.current?.requestFullscreen()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[96] bg-black">
      <div ref={wrapperRef} className="relative flex h-full w-full flex-col bg-black">
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/80 to-transparent p-4 pb-14 sm:p-6 sm:pb-16">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{title}</p>
              {subtitle && <p className="mt-0.5 truncate text-[11.5px] text-ink-faint">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="pointer-events-auto flex size-9 shrink-0 items-center justify-center rounded-full border border-white/[0.15] bg-white/10 text-ink backdrop-blur transition hover:bg-white/20"
              aria-label="Fechar player"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <video
          ref={videoRef}
          controls
          playsInline
          autoPlay
          poster=""
          onLoadedMetadata={(event) => {
            if (startAt > 0) event.currentTarget.currentTime = startAt
            setLoading(false)
          }}
          onLoadedData={() => setLoading(false)}
          onWaiting={() => setLoading(true)}
          onPlaying={() => {
            setLoading(false)
            setPlaying(true)
          }}
          onPause={() => setPlaying(false)}
          onError={() => {
            setLoading(false)
            setError('Não foi possível reproduzir esta fonte no navegador.')
          }}
          onTimeUpdate={(event) => {
            const video = event.currentTarget
            if (!onProgress) return
            if (video.currentTime - lastSaved.current < 5) return
            lastSaved.current = video.currentTime
            onProgress(video.currentTime, video.duration || 0)
          }}
          className="h-full w-full bg-black object-contain"
        />

        {loading && !error && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <Loader2 className="animate-spin text-ink-dim" size={28} />
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="max-w-sm text-sm text-ink-dim">{error}</p>
            <p className="max-w-sm text-[11.5px] text-ink-ghost">
              Tente outra fonte ou abra o link no player de sua preferência.
            </p>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center gap-2 bg-gradient-to-t from-black/70 to-transparent p-4 pb-5 opacity-0 transition-opacity duration-300 focus-within:opacity-100 hover:opacity-100 sm:opacity-100">
          <button
            type="button"
            onClick={(event) => {
              const video = videoRef.current
              if (!video) return
              if (video.paused) void video.play()
              else video.pause()
              event.currentTarget.blur()
            }}
            className="pointer-events-auto flex size-9 items-center justify-center rounded-full border border-white/[0.12] bg-white/10 text-ink backdrop-blur transition hover:bg-white/20"
            aria-label={playing ? 'Pausar' : 'Reproduzir'}
          >
            {playing ? <Pause size={15} /> : <Play size={15} />}
          </button>
          <button
            type="button"
            onClick={() => {
              const video = videoRef.current
              if (!video) return
              video.muted = !video.muted
              setMuted(video.muted)
            }}
            className="pointer-events-auto flex size-9 items-center justify-center rounded-full border border-white/[0.12] bg-white/10 text-ink backdrop-blur transition hover:bg-white/20"
            aria-label={muted ? 'Ativar som' : 'Silenciar'}
          >
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) void document.exitFullscreen()
              else void wrapperRef.current?.requestFullscreen()
            }}
            className="pointer-events-auto flex size-9 items-center justify-center rounded-full border border-white/[0.12] bg-white/10 text-ink backdrop-blur transition hover:bg-white/20"
            aria-label="Tela cheia"
          >
            <Maximize2 size={15} />
          </button>
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */

export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  wide = false,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: React.ReactNode
  wide?: boolean
}) {
  useBodyLock(open)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[92] flex items-end justify-center bg-noir-950/80 backdrop-blur-md sm:items-center sm:px-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className={cn(
          'animate-fade-up relative flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-[24px] border border-white/10 bg-noir-900/95 shadow-lift sm:rounded-[26px]',
          wide ? 'sm:max-w-3xl' : 'sm:max-w-xl',
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.06] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold tracking-tight text-ink">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[12px] text-ink-faint">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-ink-faint transition hover:bg-white/10 hover:text-ink"
            aria-label="Fechar"
          >
            <X size={16} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">{children}</div>
      </div>
    </div>
  )
}
