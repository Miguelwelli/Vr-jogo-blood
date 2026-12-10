'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Cast,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { Portal } from './Portal'
import { CastSession, contentTypeFor, loadCastSdk, type CastMedia } from '@/lib/chromecast'

/**
 * Transmitir o vídeo para a TV. Ordem de tentativa:
 * 1. Google Cast (Chromecast) — o vídeo toca na TV e o celular vira controle.
 * 2. Remote Playback API do navegador (Chrome/Android/Edge).
 * 3. Seletor AirPlay do WebKit (iPhone/Mac).
 * 4. Dica com o caminho manual quando nada disso existe.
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
  subtitle,
  mediaUrl,
}: {
  video: HTMLVideoElement | null
  title?: string
  subtitle?: string
  mediaUrl?: string
}) {
  const [session, setSession] = useState<CastSession | null>(null)
  const [sdkReady, setSdkReady] = useState(false)
  const [connected, setConnected] = useState(false)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [hint, setHint] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(1)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [, forceTick] = useState(0)
  const sessionRef = useRef<CastSession | null>(null)

  useEffect(() => {
    sessionRef.current = session
  }, [session])

  // Carrega o SDK no player: é o caminho que funciona com Chromecast.
  useEffect(() => {
    if (!video) return
    let alive = true
    let unsubscribe: (() => void) | undefined
    void loadCastSdk().then((framework) => {
      if (!alive || !framework) return
      setSdkReady(true)
      const instance = new CastSession(framework)
      setSession(instance)
      unsubscribe = instance.subscribe(() => {
        setConnected(instance.connected)
        forceTick((value) => value + 1)
        if (!instance.connected) setOpen(false)
      })
    })
    return () => {
      alive = false
      unsubscribe?.()
    }
  }, [video])

  // Espelha o <video> (usado quando não é Chromecast).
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
    const events = ['play', 'pause', 'volumechange', 'timeupdate', 'durationchange']
    for (const event of events) video.addEventListener(event, sync)
    return () => {
      for (const event of events) video.removeEventListener(event, sync)
    }
  }, [video])

  // AirPlay: o WebKit avisa quando há TV na rede.
  useEffect(() => {
    if (!video) return
    const element = video as VideoWithCast
    if (!element.webkitCurrentPlaybackTargetIsWireless) return
    const sync = () => setConnected(Boolean(element.webkitCurrentPlaybackTargetIsWireless))
    element.addEventListener('webkitplaybacktargetavailabilitychanged', sync)
    const playback = element.remote
    if (playback) {
      const onState = () => setConnected(playback.state === 'connected')
      playback.addEventListener('statechange', onState)
      return () => {
        element.removeEventListener('webkitplaybacktargetavailabilitychanged', sync)
        playback.removeEventListener('statechange', onState)
      }
    }
    return () => element.removeEventListener('webkitplaybacktargetavailabilitychanged', sync)
  }, [video])

  useEffect(() => {
    if (!hint) return
    const timer = window.setTimeout(() => setHint(null), 8000)
    return () => window.clearTimeout(timer)
  }, [hint])

  const castState = session?.state
  const castingToChromecast = Boolean(session?.connected)

  const view = castingToChromecast && castState
    ? castState
    : { playing, time, duration, volume, muted }

  const onClick = useCallback(async () => {
    if (connected) {
      setOpen(true)
      return
    }
    if (!video) return
    setHint(null)

    if (session && sdkReady) {
      setBusy(true)
      try {
        await session.connect(() => {
          setConnected(false)
          setOpen(false)
        })
        const url = mediaUrl || video.currentSrc || video.src
        if (!url) throw new Error('sem-link')
        const media: CastMedia = {
          url,
          title: title ?? 'Sessão',
          subtitle,
          contentType: contentTypeFor(url),
        }
        await session.load(media)
        setConnected(true)
        // Evita áudio dobrado: a TV assume.
        video.pause()
        setOpen(true)
        return
      } catch {
        setHint(
          'Não apareceu TV para escolher. Confira se o Chromecast está ligado, na mesma rede, e se o Chrome não está bloqueando o Google Cast.',
        )
        return
      } finally {
        setBusy(false)
      }
    }

    const element = video as VideoWithCast
    if (element.remote) {
      try {
        await element.remote.prompt()
      } catch {
        setHint('Nenhuma TV respondeu. Deixe o celular na mesma rede do aparelho.')
      }
      return
    }
    if (element.webkitShowPlaybackTargetPicker) {
      element.webkitShowPlaybackTargetPicker()
      return
    }
    setHint(
      'Este navegador não fala com TV. Abra o Sessão no Chrome do computador/Android com Chromecast, ou use o botão de TV do menu superior para copiar o link.',
    )
  }, [connected, mediaUrl, sdkReady, session, subtitle, title, video])

  const jump = useCallback(
    (seconds: number) => {
      if (castingToChromecast) {
        session?.seekBy(seconds)
        return
      }
      if (!video) return
      const target = video.currentTime + seconds
      video.currentTime = Number.isFinite(video.duration) ? Math.min(Math.max(0, target), video.duration - 1) : Math.max(0, target)
    },
    [castingToChromecast, session, video],
  )

  const toggle = useCallback(() => {
    if (castingToChromecast) {
      session?.playOrPause()
      return
    }
    if (!video) return
    if (video.paused) void video.play().catch(() => {})
    else video.pause()
  }, [castingToChromecast, session, video])

  const changeVolume = useCallback(
    (value: number) => {
      if (castingToChromecast) {
        session?.setVolume(value)
        return
      }
      if (!video) return
      video.muted = value === 0
      video.volume = value
    },
    [castingToChromecast, session, video],
  )

  const progress = useMemo(
    () => (view.duration > 0 ? Math.min(100, Math.max(0, (view.time / view.duration) * 100)) : 0),
    [view.duration, view.time],
  )

  if (!video) return null

  return (
    <>
      <button
        type="button"
        onClick={() => void onClick()}
        disabled={busy}
        className={[
          'pointer-events-auto relative flex size-9 items-center justify-center rounded-full border backdrop-blur transition',
          connected
            ? 'border-amber-200/50 bg-amber-300/20 text-amber-100'
            : 'border-white/[0.12] bg-white/10 text-ink hover:bg-white/20',
          busy ? 'opacity-60' : '',
        ].join(' ')}
        aria-label={connected ? 'Controle remoto da TV' : 'Transmitir para a TV'}
        title={connected ? 'Controle remoto' : 'Transmitir para a TV'}
      >
        <Cast size={15} />
        {connected && <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-amber-300 ring-2 ring-black" />}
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
                    <span className="size-1.5 rounded-full bg-amber-300" />
                    {castingToChromecast ? 'Chromecast' : 'Na TV'}
                  </p>
                  <p className="mt-1 truncate text-[15px] font-medium text-ink">{title ?? 'Reproduzindo'}</p>
                  <p className="mt-0.5 text-[11.5px] text-ink-faint">
                    {castingToChromecast ? 'O vídeo está na TV — daqui você comanda.' : 'Controle remoto do vídeo na TV'}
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
                <span>{formatTime(view.time)}</span>
                <span>{view.duration > 0 ? formatTime(view.duration) : '--:--'}</span>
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
                  aria-label={view.playing ? 'Pausar na TV' : 'Reproduzir na TV'}
                >
                  {view.playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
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
                    if (castingToChromecast) session?.muteOrUnmute()
                    else if (video) video.muted = !video.muted
                  }}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-ink transition hover:bg-white/[0.14]"
                  aria-label={view.muted ? 'Ativar som na TV' : 'Silenciar a TV'}
                >
                  {view.muted ? <VolumeX size={15} /> : view.volume < 0.5 ? <Volume1 size={15} /> : <Volume2 size={15} />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={view.muted ? 0 : view.volume}
                  onChange={(event) => changeVolume(Number(event.target.value))}
                  className="h-1.5 w-full accent-amber-300"
                  aria-label="Volume na TV"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="btn-ghost h-10 flex-1 justify-center text-[12.5px]"
                >
                  Voltar ao celular
                </button>
                {castingToChromecast && (
                  <button
                    type="button"
                    onClick={() => {
                      void session?.stop()
                      setConnected(false)
                      setOpen(false)
                    }}
                    className="btn-ghost h-10 flex-1 justify-center text-[12.5px] text-amber-100"
                  >
                    Parar na TV
                  </button>
                )}
              </div>
            </div>
          </div>
        </Portal>
      )}
    </>
  )
}
