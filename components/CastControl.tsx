'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Cast, Pause, Play, RotateCcw, RotateCw, Volume1, Volume2, VolumeX, X } from 'lucide-react'
import { Portal } from './Portal'

/**
 * Transmitir para a TV sem SDK: usa a Remote Playback API (Chrome/Android,
 * Edge, Safari novo) e, quando ela não existe, o seletor AirPlay do WebKit.
 * Conectado, o botão abre o controle remoto — play/pause, pular, volume.
 */
interface RemotePlaybackLike extends EventTarget {
  state: 'disconnected' | 'connecting' | 'connected'
  prompt: () => Promise<void>
  watchAvailability?: (callback: (available: boolean) => void) => Promise<number>
  cancelWatchAvailability?: (id?: number) => Promise<void>
}

type VideoWithCast = HTMLVideoElement & {
  remote?: RemotePlaybackLike
  webkitShowPlaybackTargetPicker?: () => void
  webkitCurrentPlaybackTargetIsWireless?: boolean
  webkitPlaybackTargetAvailabilityChanged?: (event?: Event) => void
}

function formatTime(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '00:00'
  const total = Math.floor(value)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`
}

export function CastControl({
  video,
  title,
  className,
}: {
  video: HTMLVideoElement | null
  title?: string
  className?: string
}) {
  const [remote, setRemote] = useState<RemotePlaybackLike | null>(null)
  const [supported, setSupported] = useState(false)
  const [connected, setConnected] = useState(false)
  const [open, setOpen] = useState(false)
  const [hint, setHint] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(1)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)

  // Descobre o que este navegador consegue fazer com uma TV.
  useEffect(() => {
    if (!video) return
    const element = video as VideoWithCast
    const playback = element.remote
    const airplay = typeof element.webkitShowPlaybackTargetPicker === 'function'
    setSupported(Boolean(playback) || airplay)
    if (!playback) {
      setRemote(null)
      const sync = () => setConnected(Boolean(element.webkitCurrentPlaybackTargetIsWireless))
      element.addEventListener('webkitplaybacktargetavailabilitychanged', sync)
      sync()
      return () => element.removeEventListener('webkitplaybacktargetavailabilitychanged', sync)
    }
    setRemote(playback)
    setConnected(playback.state === 'connected')
    const onState = () => {
      setConnected(playback.state === 'connected')
      if (playback.state === 'disconnected') setOpen(false)
    }
    playback.addEventListener('statechange', onState)
    playback.addEventListener('connect', onState)
    playback.addEventListener('disconnect', onState)
    let watchId: number | undefined
    void playback
      .watchAvailability?.((available) => setSupported(available || Boolean(element.remote)))
      .then((id) => {
        watchId = id
      })
      .catch(() => {
        /* alguns aparelhos não expõem disponibilidade; o prompt ainda funciona */
      })
    return () => {
      playback.removeEventListener('statechange', onState)
      playback.removeEventListener('connect', onState)
      playback.removeEventListener('disconnect', onState)
      if (watchId !== undefined) void playback.cancelWatchAvailability?.(watchId).catch(() => {})
    }
  }, [video])

  // Espelha o estado do vídeo para o controle remoto.
  useEffect(() => {
    if (!video) return
    const sync = () => {
      setPlaying(!video.paused && !video.ended)
      setMuted(video.muted || video.volume === 0)
      setVolume(video.volume)
      setTime(video.currentTime || 0)
      setDuration(Number.isFinite(video.duration) ? video.duration : 0)
    }
    sync()
    const events = ['play', 'pause', 'volumechange', 'timeupdate', 'durationchange', 'ratechange']
    for (const event of events) video.addEventListener(event, sync)
    return () => {
      for (const event of events) video.removeEventListener(event, sync)
    }
  }, [video])

  const askForDevice = useCallback(async () => {
    if (!video) return
    const element = video as VideoWithCast
    setHint(null)
    if (element.remote) {
      try {
        await element.remote.prompt()
        return
      } catch {
        setHint('Não encontramos uma TV por perto. Deixe o celular na mesma rede do aparelho.')
        return
      }
    }
    if (element.webkitShowPlaybackTargetPicker) {
      element.webkitShowPlaybackTargetPicker()
      return
    }
    setHint(
      'Este navegador não fala com TV. No iPhone, use o AirPlay dos controles do vídeo; no Android, abra esta página no Chrome.',
    )
  }, [video])

  // Dica some sozinha (falha ao achar TV, navegador sem suporte…).
  useEffect(() => {
    if (!hint) return
    const timer = window.setTimeout(() => setHint(null), 6000)
    return () => window.clearTimeout(timer)
  }, [hint])

  const onClick = useCallback(() => {
    if (connected) {
      setOpen(true)
      return
    }
    void askForDevice()
  }, [askForDevice, connected])

  const jump = useCallback(
    (seconds: number) => {
      if (!video) return
      const target = Math.max(0, video.currentTime + seconds)
      video.currentTime = Number.isFinite(video.duration) ? Math.min(target, video.duration - 1) : target
    },
    [video],
  )

  const toggle = useCallback(() => {
    if (!video) return
    if (video.paused) void video.play().catch(() => {})
    else video.pause()
  }, [video])

  const progress = useMemo(
    () => (duration > 0 ? Math.min(100, Math.max(0, (time / duration) * 100)) : 0),
    [duration, time],
  )

  if (!video) return null

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className={[
          'pointer-events-auto relative flex size-9 items-center justify-center rounded-full border backdrop-blur transition',
          connected
            ? 'border-amber-200/50 bg-amber-300/20 text-amber-100'
            : 'border-white/[0.12] bg-white/10 text-ink hover:bg-white/20',
          className ?? '',
        ].join(' ')}
        aria-label={connected ? 'Controle remoto da TV' : 'Transmitir para a TV'}
        title={connected ? 'Controle remoto' : 'Transmitir para a TV'}
      >
        <Cast size={15} />
        {connected && (
          <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-amber-300 ring-2 ring-black" />
        )}
      </button>

      {hint && !open && (
        <Portal>
          <div className="pointer-events-none fixed inset-x-0 top-[max(16px,env(safe-area-inset-top))] z-[145] flex justify-center px-4">
            <p className="max-w-sm rounded-xl border border-white/[0.12] bg-noir-900/95 px-3.5 py-2.5 text-center text-[11.5px] leading-4 text-ink-dim shadow-lift">
              {hint}
            </p>
          </div>
        </Portal>
      )}

      {open && (
        <Portal>
          <div
            className="fixed inset-0 z-[140] flex items-end justify-center bg-noir-950/80 backdrop-blur-md sm:items-center sm:px-6"
            role="dialog"
            aria-modal="true"
            aria-label="Controle remoto da TV"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setOpen(false)
            }}
          >
            <div className="animate-fade-up w-full max-w-md rounded-t-[24px] border border-white/10 bg-noir-900/95 p-5 pb-[max(20px,env(safe-area-inset-bottom))] shadow-lift sm:rounded-[26px]">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-amber-200">
                    <span className="size-1.5 rounded-full bg-amber-300" /> Na TV
                  </p>
                  <p className="mt-1 truncate text-[15px] font-medium text-ink">{title ?? 'Reproduzindo'}</p>
                  <p className="mt-0.5 text-[11.5px] text-ink-faint">
                    Controle remoto · o vídeo continua no aparelho
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-ink transition hover:bg-white/[0.15]"
                  aria-label="Fechar controle remoto"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="mb-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-amber-300 transition-[width]" style={{ width: `${progress}%` }} />
              </div>
              <div className="mb-4 flex items-center justify-between text-[11px] tabular-nums text-ink-faint">
                <span>{formatTime(time)}</span>
                <span>{duration > 0 ? formatTime(duration) : '--:--'}</span>
              </div>

              <div className="mb-5 flex items-center justify-center gap-5">
                <button
                  type="button"
                  onClick={() => jump(-10)}
                  className="flex size-11 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-ink transition hover:bg-white/[0.14]"
                  aria-label="Voltar 10 segundos"
                >
                  <RotateCcw size={17} />
                </button>
                <button
                  type="button"
                  onClick={toggle}
                  className="flex size-14 items-center justify-center rounded-full bg-amber-300 text-noir-950 shadow-[0_8px_30px_-8px_rgba(233,148,44,0.8)] transition hover:bg-amber-200"
                  aria-label={playing ? 'Pausar na TV' : 'Reproduzir na TV'}
                >
                  {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
                </button>
                <button
                  type="button"
                  onClick={() => jump(10)}
                  className="flex size-11 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-ink transition hover:bg-white/[0.14]"
                  aria-label="Avançar 10 segundos"
                >
                  <RotateCw size={17} />
                </button>
              </div>

              <div className="mb-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (!video) return
                    video.muted = !video.muted
                  }}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-ink transition hover:bg-white/[0.14]"
                  aria-label={muted ? 'Ativar som na TV' : 'Silenciar a TV'}
                >
                  {muted ? <VolumeX size={15} /> : volume < 0.5 ? <Volume1 size={15} /> : <Volume2 size={15} />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(event) => {
                    if (!video) return
                    const next = Number(event.target.value)
                    video.muted = next === 0
                    video.volume = next
                  }}
                  className="h-1.5 w-full accent-amber-300"
                  aria-label="Volume na TV"
                />
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn-ghost h-10 w-full justify-center text-[12.5px]"
              >
                Voltar ao celular
              </button>
              <p className="mt-2 text-center text-[11px] leading-4 text-ink-ghost">
                Para encerrar de vez, use o botão de parar na TV ou no espelhamento do aparelho.
              </p>
            </div>
          </div>
        </Portal>
      )}
    </>
  )
}

export function useCastSupported(): boolean {
  return useMemo(() => {
    if (typeof document === 'undefined') return false
    const sample = document.createElement('video') as VideoWithCast
    return Boolean(sample.remote) || typeof sample.webkitShowPlaybackTargetPicker === 'function'
  }, [])
}
