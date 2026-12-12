'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Captions, ExternalLink, ListVideo, Loader2, Maximize2, Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react'
import { useBodyLock } from '@/lib/hooks'
import { Portal } from './Portal'
import { CastControl } from './CastControl'
import { cn, httpsVariant, isHlsUrl, srtToVtt, subtitleLanguageName } from '@/lib/utils'
import type { SubtitleTrack } from '@/lib/addons'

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
  // O YouTube recusa o player embutido sem `origin`/referrer (erro 153).
  const [origin, setOrigin] = useState('')

  useEffect(() => {
    setOrigin(window.location.origin)
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <Portal>
    <div
      className="animate-fade-in fixed inset-0 z-[120] flex items-center justify-center bg-noir-950/90 px-4 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label={`Trailer de ${title}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-5xl animate-scale-in xl:max-w-[1120px]">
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
            src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1&playsinline=1${
              origin ? `&origin=${encodeURIComponent(origin)}` : ''
            }`}
            title={`Trailer de ${title}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
        <p className="mt-2 text-center text-[11px] text-ink-faint">
          Se o trailer não carregar, o estúdio bloqueou a reprodução aqui —{' '}
          <a
            href={`https://www.youtube.com/watch?v=${ytId}`}
            target="_blank"
            rel="noreferrer"
            className="text-amber underline decoration-amber/40 underline-offset-2"
          >
            abrir no YouTube
          </a>
          .
        </p>
      </div>
    </div>
    </Portal>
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
  tracks?: SubtitleTrack[]
  /** Chamado quando a fonte atual falha e existe outra na fila. */
  onFailover?: () => void
  /** Chamado na primeira vez que o vídeo realmente começa a tocar. */
  onSourceOk?: () => void
  /** Abre a lista completa de fontes (o play é automático por padrão). */
  onOpenSources?: () => void
  /** Não há mais fonte na reserva: aí o erro é mostrado em vez de trocar. */
  exhausted?: boolean
  /** Texto extra quando não há mais fonte para tentar. */
  exhaustedHint?: string
}

export function PlayerModal({
  src,
  title,
  subtitle,
  startAt = 0,
  onClose,
  onProgress,
  tracks = [],
  onFailover,
  onSourceOk,
  onOpenSources,
  exhausted = false,
  exhaustedHint,
}: PlayerModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  // O botão de transmitir precisa do elemento <video> montado. A ref é estável
  // porque o modal é renderizado num portal: o <video> só entra no DOM depois
  // do primeiro commit, e é o `videoEl` no efeito abaixo que destrava o play.
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null)
  const bindVideo = useCallback((element: HTMLVideoElement | null) => {
    videoRef.current = element
    setVideoEl(element)
  }, [])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  // `loaded`: o servidor respondeu (mesmo que o navegador bloqueie o autoplay).
  const [loaded, setLoaded] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  // 0: link como veio · 1: mesmo link como HLS · 2: versão https (mixed content)
  const [attempt, setAttempt] = useState(0)
  const [captionsOpen, setCaptionsOpen] = useState(false)
  const [captionUrl, setCaptionUrl] = useState<string | null>(null)
  const [activeCaption, setActiveCaption] = useState<string | null>(null)
  const [captionLoading, setCaptionLoading] = useState<string | null>(null)
  const lastSaved = useRef(0)
  const reportedOk = useRef(false)
  const failoverRef = useRef<{ fn?: () => void; exhausted: boolean }>({
    fn: onFailover,
    exhausted,
  })
  failoverRef.current = { fn: onFailover, exhausted }
  const hlsRef = useRef<{ destroy: () => void } | null>(null)
  useBodyLock(true)

  // Link http:// em página https é bloqueado pelo navegador: a última
  // tentativa troca para https:// (muitos servidores atendem nos dois).
  const upgraded = attempt === 2 ? httpsVariant(src) ?? src : src

  useEffect(() => {
    setAttempt(0)
    setLoaded(false)
    reportedOk.current = false
  }, [src])

  // Servidor que não manda nenhum byte não dá erro: o player fica girando. Se
  // em 14 s nada carregou, considera a fonte morta e troca sozinho.
  useEffect(() => {
    if (!onFailover || exhausted) return
    // Só troca de fonte quando NADA chegou: se o servidor já entregou o vídeo
    // (autoplay bloqueado no iPhone, por exemplo), a fonte está boa.
    if (error || playing || loaded) return
    const timer = window.setTimeout(() => {
      if (reportedOk.current) return
      onFailover()
    }, 14000)
    return () => window.clearTimeout(timer)
  }, [src, attempt, reloadKey, error, playing, loaded, onFailover, exhausted])

  // Carrega a fonte: HLS quando o link pede, progressivo no resto. Se o
  // <video> recusar um link sem extensão, tentamos de novo como HLS.
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    let cancelled = false
    const wantsHls = isHlsUrl(upgraded) || attempt === 1
    const nativeHls = video.canPlayType('application/vnd.apple.mpegurl') !== ''

    setError(null)
    setLoading(true)

    const attachHls = () => {
      void import('hls.js').then(({ default: Hls }) => {
        if (cancelled) return
        if (!Hls.isSupported()) {
          setError('Seu navegador não reproduz HLS.')
          setLoading(false)
          return
        }
        const hls = new Hls({ maxBufferLength: 30, enableWorker: true })
        hls.loadSource(upgraded)
        hls.attachMedia(video)
        hls.on(Hls.Events.ERROR, (_, data) => {
          if (!data.fatal) return
          const failover = failoverRef.current
          if (failover.fn && !failover.exhausted) {
            failover.fn()
            return
          }
          setLoading(false)
          setError('Não foi possível carregar esta fonte. Pode ser um link expirado.')
        })
        hlsRef.current = hls
      })
    }

    if (wantsHls && !nativeHls) {
      attachHls()
    } else {
      video.src = upgraded
    }

    return () => {
      cancelled = true
      hlsRef.current?.destroy()
      hlsRef.current = null
    }
  }, [src, upgraded, attempt, reloadKey, videoEl])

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

  // Legendas: baixa o arquivo do addon, converte para WebVTT e injeta no player.
  const loadCaption = async (track: SubtitleTrack) => {
    setCaptionLoading(track.id)
    try {
      const response = await fetch(track.url)
      if (!response.ok) throw new Error(String(response.status))
      const text = await response.text()
      if (/^\s*<!doctype html/i.test(text) || /<html/i.test(text)) throw new Error('html')
      const blob = new Blob([srtToVtt(text)], { type: 'text/vtt' })
      setCaptionUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous)
        return URL.createObjectURL(blob)
      })
      setActiveCaption(track.id)
    } catch {
      setActiveCaption(null)
      setError((current) => current ?? 'Não foi possível baixar essa legenda.')
    } finally {
      setCaptionLoading(null)
      setCaptionsOpen(false)
    }
  }

  const clearCaption = () => {
    setCaptionUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous)
      return null
    })
    setActiveCaption(null)
    setCaptionsOpen(false)
  }

  return (
    <Portal>
    <div className="animate-fade-in fixed inset-0 z-[130] bg-black">
      <div ref={wrapperRef} className="relative flex h-full w-full flex-col bg-black">
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/80 to-transparent p-4 pb-14 sm:p-6 sm:pb-16">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{title}</p>
              {subtitle && <p className="mt-0.5 truncate text-[11.5px] text-ink-faint">{subtitle}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {onOpenSources && (
                <button
                  type="button"
                  onClick={onOpenSources}
                  className="pointer-events-auto flex size-9 shrink-0 items-center justify-center rounded-full border border-white/[0.15] bg-white/10 text-ink backdrop-blur transition hover:bg-white/20"
                  aria-label="Ver outras fontes"
                  title="Ver outras fontes"
                >
                  <ListVideo size={16} />
                </button>
              )}
              <CastControl video={videoEl} title={title} subtitle={subtitle} mediaUrl={upgraded} />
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
        </div>

        {/* x-webkit-airplay libera o AirPlay no iOS. */}
        <video
          key={`${reloadKey}-${attempt}`}
          ref={bindVideo}
          controls
          playsInline
          autoPlay
          {...{ 'x-webkit-airplay': 'allow', 'webkit-playsinline': 'true' }}
          poster=""
          onLoadedMetadata={(event) => {
            setLoaded(true)
            if (startAt > 0) event.currentTarget.currentTime = startAt
            setLoading(false)
          }}
          onLoadedData={() => {
            setLoaded(true)
            setLoading(false)
          }}
          onWaiting={() => setLoading(true)}
          onPlaying={() => {
            setLoading(false)
            setPlaying(true)
            if (!reportedOk.current) {
              reportedOk.current = true
              onSourceOk?.()
            }
          }}
          onPause={() => setPlaying(false)}
          onError={(event) => {
            const code = event.currentTarget.error?.code
            // 1) link sem extensão que na verdade é HLS
            // 2) link http:// bloqueado por mixed content: tenta https
            // Extensão conhecida (.mp4/.mkv/...) não é HLS: não perde tempo
            // reabrindo o mesmo arquivo como playlist.
            const isKnownFile = /\.(mp4|m4v|webm|mkv|avi|mov|ts|flv|wmv)(\?|#|$)/i.test(src)
            const canHls = !isHlsUrl(src) && !isKnownFile
            const nextAttempt =
              attempt === 0
                ? canHls
                  ? 1
                  : httpsVariant(src)
                    ? 2
                    : null
                : attempt === 1 && httpsVariant(src)
                  ? 2
                  : null
            if (nextAttempt !== null) {
              setAttempt(nextAttempt)
              return
            }
            // Todas as tentativas técnicas falharam: tenta a próxima fonte.
            if (onFailover && !exhausted) {
              onFailover()
              return
            }
            setLoading(false)
            setError(
              code === 4
                ? 'Esta fonte não abriu no navegador — o link pode ter expirado ou estar em MKV/HEVC. Procure uma fonte MP4 ou HLS.'
                : 'Não foi possível reproduzir esta fonte no navegador.',
            )
          }}
          onTimeUpdate={(event) => {
            const video = event.currentTarget
            if (!onProgress) return
            if (video.currentTime - lastSaved.current < 5) return
            lastSaved.current = video.currentTime
            onProgress(video.currentTime, video.duration || 0)
          }}
          className="h-full w-full bg-black object-contain"
        >
          {captionUrl && (
            <track
              key={captionUrl}
              kind="subtitles"
              src={captionUrl}
              srcLang={tracks.find((track) => track.id === activeCaption)?.lang ?? 'pt'}
              label={subtitleLanguageName(
                tracks.find((track) => track.id === activeCaption)?.lang ?? 'pt',
              )}
              default
            />
          )}
        </video>

        {loading && !error && (
          <div className="animate-fade-in pointer-events-none absolute inset-0 flex items-center justify-center">
            <Loader2 className="animate-spin text-ink-dim" size={28} />
          </div>
        )}

        {!loading && !error && !playing && (
          <button
            type="button"
            onClick={() => {
              const video = videoRef.current
              if (!video) return
              void video.play().catch(() => undefined)
            }}
            className="absolute inset-0 z-10 flex items-center justify-center"
            aria-label="Reproduzir"
          >
            <span className="flex size-16 items-center justify-center rounded-full border border-white/20 bg-black/55 text-ink backdrop-blur transition hover:bg-black/70">
              <Play size={24} fill="currentColor" />
            </span>
          </button>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="max-w-sm text-sm text-ink-dim">{error}</p>
            {exhaustedHint && (
              <p className="max-w-sm text-[11.5px] leading-5 text-ink-ghost">{exhaustedHint}</p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {onOpenSources && (
                <button
                  type="button"
                  onClick={onOpenSources}
                  className="btn-accent h-9 px-4 text-[12px]"
                >
                  <ListVideo size={13} /> Ver outras fontes
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setError(null)
                  setAttempt(0)
                  setReloadKey((key) => key + 1)
                }}
                className="btn-ghost h-9 px-4 text-[12px]"
              >
                <RotateCcw size={13} /> Tentar novamente
              </button>
              <a
                href={upgraded}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost h-9 px-4 text-[12px]"
              >
                <ExternalLink size={13} /> Abrir o link
              </a>
            </div>
          </div>
        )}

        {captionsOpen && (
          <button
            type="button"
            aria-label="Fechar legendas"
            onClick={() => setCaptionsOpen(false)}
            className="absolute inset-0 z-20 cursor-default"
          />
        )}

        {captionsOpen && tracks.length > 0 && (
          <div className="absolute bottom-24 left-1/2 z-30 w-[min(92vw,320px)] -translate-x-1/2 overflow-hidden rounded-2xl border border-white/[0.12] bg-noir-900/95 shadow-lift backdrop-blur-xl">
            <p className="border-b border-white/[0.08] px-3.5 py-2 text-[10.5px] uppercase tracking-[0.14em] text-ink-ghost">
              Legendas
            </p>
            <div className="max-h-56 overflow-y-auto py-1">
              <button
                type="button"
                onClick={clearCaption}
                className="flex w-full items-center justify-between px-3.5 py-2 text-left text-[12.5px] text-ink-dim transition hover:bg-white/[0.06] hover:text-ink"
              >
                Desativadas
              </button>
              {tracks.map((track) => (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => void loadCaption(track)}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left text-[12.5px] transition hover:bg-white/[0.06]',
                    activeCaption === track.id ? 'text-amber-200' : 'text-ink-dim hover:text-ink',
                  )}
                >
                  <span>{subtitleLanguageName(track.lang)}</span>
                  <span className="shrink-0 text-[10px] uppercase tracking-wide text-ink-ghost">
                    {captionLoading === track.id ? '…' : track.addonName}
                  </span>
                </button>
              ))}
            </div>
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
          {tracks.length > 0 && (
            <button
              type="button"
              onClick={() => setCaptionsOpen((open) => !open)}
              className={cn(
                'pointer-events-auto flex size-9 items-center justify-center rounded-full border backdrop-blur transition',
                captionUrl
                  ? 'border-amber-200/40 bg-amber-300/20 text-amber-100'
                  : 'border-white/[0.12] bg-white/10 text-ink hover:bg-white/20',
              )}
              aria-label="Legendas"
              aria-expanded={captionsOpen}
            >
              <Captions size={15} />
            </button>
          )}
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
    </Portal>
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
    <Portal>
    <div
      className="animate-fade-in fixed inset-0 z-[118] flex items-end justify-center bg-noir-950/80 backdrop-blur-md sm:items-center sm:px-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className={cn(
          'animate-sheet-up relative flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-[24px] border border-white/10 bg-noir-900/95 shadow-lift sm:animate-fade-up sm:rounded-[26px]',
          wide ? 'sm:max-w-3xl lg:max-w-[820px]' : 'sm:max-w-xl lg:max-w-[600px]',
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
    </Portal>
  )
}
