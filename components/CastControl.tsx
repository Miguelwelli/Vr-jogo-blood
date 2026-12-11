'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Airplay,
  Cast,
  Check,
  ChevronRight,
  Copy,
  MonitorPlay,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Smartphone,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { Portal } from './Portal'
import { useToast } from './Toast'
import { copyText } from '@/lib/utils'
import { CastSession, contentTypeFor, loadCastSdk, type CastMedia } from '@/lib/chromecast'

/**
 * Transmitir o vídeo para a TV. O botão abre a lista de aparelhos no estilo
 * Netflix ("Assistir em") com o que **este** navegador realmente consegue:
 * Chromecast (Google Cast, só em Chromium), AirPlay (WebKit) e o seletor do
 * sistema. Conectado, o mesmo botão abre o controle remoto.
 */
interface RemotePlaybackLike extends EventTarget {
  state: 'disconnected' | 'connecting' | 'connected'
  prompt: () => Promise<void>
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

const DEVICE_LABEL = 'Chromecast'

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
  const { push } = useToast()
  const [session, setSession] = useState<CastSession | null>(null)
  const [sdkReady, setSdkReady] = useState(false)
  const [caps, setCaps] = useState({ airplay: false, remote: false })
  const [connected, setConnected] = useState(false)
  const [sheet, setSheet] = useState<'devices' | 'remote' | null>(null)
  const [platform, setPlatform] = useState({ isIOS: false, inApp: false })
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(1)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [, forceTick] = useState(0)

  // iPhone primeiro: lá o único caminho real é AirPlay.
  useEffect(() => {
    const ua = navigator.userAgent
    const isIOS =
      /iPad|iPhone|iPod/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    const inApp = /(Instagram|FBAN|FBAV|FB_IAB|Twitter|Line\/|MicroMessenger|LinkedIn|Snapchat|Pinterest|TikTok)/i.test(ua)
    setPlatform({ isIOS, inApp })
  }, [])

  // Capacidades do navegador atual.
  useEffect(() => {
    if (!video) return
    const element = video as VideoWithCast
    setCaps({
      airplay: typeof element.webkitShowPlaybackTargetPicker === 'function',
      remote: Boolean(element.remote),
    })
    const playback = element.remote
    if (!playback) return
    const onState = () => {
      const isOn = playback.state === 'connected'
      setConnected((current) => (session?.connected ? current : isOn))
    }
    playback.addEventListener('statechange', onState)
    onState()
    return () => playback.removeEventListener('statechange', onState)
  }, [session?.connected, video])

  // Google Cast: carrega o SDK e mantém a sessão.
  // iPhone/iPad e navegadores WebKit não têm sender de Chromecast — nem vale
  // baixar o SDK (o navegador até aceita o script, mas a sessão nunca abre).
  useEffect(() => {
    if (!video) return
    const ua = navigator.userAgent
    const isIOS =
      /iPad|iPhone|iPod/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    if (isIOS) {
      setSdkReady(false)
      return
    }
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
        if (!instance.connected) setSheet(null)
      })
    })
    return () => {
      alive = false
      unsubscribe?.()
    }
  }, [video])

  // Espelha o <video> para o controle (quando não é Chromecast).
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

  const castState = session?.state
  const castingToChromecast = Boolean(session?.connected)
  const view =
    castingToChromecast && castState ? castState : { playing, time, duration, volume, muted }

  const connectCast = useCallback(async () => {
    if (!video) return
    if (!sdkReady || !session) {
      setNote(
        'O Chromecast não está disponível neste navegador. No iPhone ele não existe: use AirPlay ou abra o Sessão no Chrome do Android/PC.',
      )
      return
    }
    setBusy(true)
    setNote(null)
    try {
      await session.connect(() => {
        setConnected(false)
        setSheet(null)
      })
      const url = mediaUrl || video.currentSrc || video.src
      if (!url) throw new Error('sem-link')
      const media: CastMedia = { url, title: title ?? 'Sessão', subtitle, contentType: contentTypeFor(url) }
      await session.load(media)
      setConnected(true)
      video.pause()
      setSheet('remote')
    } catch {
      setNote('Não encontramos o Chromecast. Confira se ele está ligado, na mesma rede, e com o Google Home configurado.')
    } finally {
      setBusy(false)
    }
  }, [mediaUrl, sdkReady, session, subtitle, title, video])

  const airplayPick = useCallback(() => {
    const element = video as VideoWithCast | null
    if (!element?.webkitShowPlaybackTargetPicker) {
      setNote('Este navegador não tem AirPlay. No iPhone, use o ícone de AirPlay nos controles do próprio vídeo.')
      return
    }
    try {
      element.webkitShowPlaybackTargetPicker()
      setSheet(null)
    } catch {
      setNote('O iPhone não abriu a lista do AirPlay. Toque no ícone de AirPlay nos controles do vídeo.')
    }
  }, [video])

  const remotePick = useCallback(async () => {
    const element = video as VideoWithCast | null
    if (!element?.remote) {
      setNote('Este navegador não tem seletor de telas.')
      return
    }
    try {
      await element.remote.prompt()
      setSheet(null)
    } catch {
      setNote('Nenhuma TV respondeu ao seletor do navegador.')
    }
  }, [video])

  const jump = useCallback(
    (seconds: number) => {
      if (castingToChromecast) {
        session?.seekBy(seconds)
        return
      }
      if (!video) return
      const target = video.currentTime + seconds
      video.currentTime = Number.isFinite(video.duration)
        ? Math.min(Math.max(0, target), video.duration - 1)
        : Math.max(0, target)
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

  const copyLink = useCallback(() => {
    const value = mediaUrl || video?.currentSrc || video?.src || window.location.href
    void copyText(value).then((ok) =>
      push(
        ok
          ? { title: 'Link copiado', description: 'Cole no navegador da TV.', tone: 'success' }
          : { title: 'Não foi possível copiar', description: 'O navegador bloqueou.', tone: 'error' },
      ),
    )
  }, [mediaUrl, push, video])

  const progress = useMemo(
    () => (view.duration > 0 ? Math.min(100, Math.max(0, (view.time / view.duration) * 100)) : 0),
    [view.duration, view.time],
  )

  const thisDeviceRow = (
    <button
      type="button"
      onClick={() => setSheet(null)}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-white/[0.05]"
    >
      <Smartphone size={18} className="shrink-0 text-ink-dim" />
      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] font-medium text-ink">Este aparelho</span>
        <span className="block text-[11px] text-ink-faint">Reproduzir aqui no celular</span>
      </span>
      {!connected && <Check size={16} className="text-amber-300" />}
    </button>
  )

  const chromecastRow = (
    <button
      type="button"
      onClick={() => void connectCast()}
      disabled={!sdkReady || busy}
      className={[
        'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition',
        sdkReady ? 'hover:bg-white/[0.05]' : 'cursor-not-allowed opacity-55',
      ].join(' ')}
    >
      <Cast size={18} className="shrink-0 text-ink-dim" />
      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] font-medium text-ink">Chromecast</span>
        <span className="block text-[11px] leading-4 text-ink-faint">
          {busy
            ? 'Procurando aparelhos…'
            : sdkReady
              ? 'Escolher a TV na mesma rede'
              : 'Indisponível no iPhone — precisa do Chrome no Android/PC'}
        </span>
      </span>
      {sdkReady && <ChevronRight size={16} className="text-ink-ghost" />}
    </button>
  )

  const airplayRow = (primary: boolean) => (
    <button
      type="button"
      onClick={airplayPick}
      className={[
        'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition',
        primary ? 'bg-amber-300/[0.08] hover:bg-amber-300/[0.14]' : 'hover:bg-white/[0.05]',
      ].join(' ')}
    >
      <Airplay size={18} className={primary ? 'shrink-0 text-amber-200' : 'shrink-0 text-ink-dim'} />
      <span className="min-w-0 flex-1">
        <span className={primary ? 'block text-[13.5px] font-medium text-amber-100' : 'block text-[13.5px] font-medium text-ink'}>
          AirPlay / Apple TV
        </span>
        <span className="block text-[11px] leading-4 text-ink-faint">
          {caps.airplay
            ? platform.inApp
              ? 'Abre a lista de TVs — se não abrir, use o Safari'
              : 'Abrir a lista de TVs do iPhone'
            : 'Sem AirPlay aqui — use o ícone nos controles do vídeo'}
        </span>
      </span>
      <ChevronRight size={16} className="text-ink-ghost" />
    </button>
  )

  const remoteRow = (
    <button
      type="button"
      onClick={() => void remotePick()}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-white/[0.05]"
    >
      <MonitorPlay size={18} className="shrink-0 text-ink-dim" />
      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] font-medium text-ink">Outras telas</span>
        <span className="block text-[11px] text-ink-faint">Seletor do próprio navegador</span>
      </span>
      <ChevronRight size={16} className="text-ink-ghost" />
    </button>
  )

  if (!video) return null

  return (
    <>
      <button
        type="button"
        onClick={() => (connected ? setSheet('remote') : setSheet('devices'))}
        className={[
          'pointer-events-auto relative flex size-9 items-center justify-center rounded-full border backdrop-blur transition',
          connected
            ? 'border-amber-200/50 bg-amber-300/20 text-amber-100'
            : 'border-white/[0.12] bg-white/10 text-ink hover:bg-white/20',
        ].join(' ')}
        aria-label={connected ? 'Controle remoto da TV' : 'Assistir na TV'}
        title={connected ? 'Controle remoto' : 'Assistir na TV'}
      >
        <Cast size={15} />
        {connected && (
          <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-amber-300 ring-2 ring-black" />
        )}
      </button>

      {/* Lista de aparelhos, no estilo Netflix */}
      {sheet === 'devices' && (
        <Portal>
          <div
            className="animate-fade-in fixed inset-0 z-[140] flex items-end justify-center bg-noir-950/80 backdrop-blur-md sm:items-center sm:px-6"
            role="dialog"
            aria-modal="true"
            aria-label="Assistir na TV"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setSheet(null)
            }}
          >
            <div className="animate-sheet-up w-full max-w-md overflow-hidden rounded-t-[24px] border border-white/10 bg-noir-900/95 shadow-lift sm:animate-fade-up sm:rounded-[26px]">
              <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-ink-ghost">Assistir em</p>
                  <p className="mt-1 truncate text-[14px] font-medium text-ink">{title ?? 'Sessão'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSheet(null)}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-ink transition hover:bg-white/[0.15]"
                  aria-label="Fechar"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-2">
                {platform.isIOS ? (
                  <>
                    {airplayRow(true)}
                    {thisDeviceRow}
                    {chromecastRow}
                  </>
                ) : (
                  <>
                    {thisDeviceRow}
                    {chromecastRow}
                    {airplayRow(false)}
                  </>
                )}
                {caps.remote && remoteRow}

                {note && (
                  <p className="mx-1 mt-1 rounded-xl border border-amber-200/25 bg-amber-300/[0.08] px-3 py-2.5 text-[11.5px] leading-4 text-amber-100/90">
                    {note}
                  </p>
                )}

                {platform.isIOS && (
                  <p className="mx-1 mt-2 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2.5 text-[11px] leading-4 text-ink-faint">
                    {platform.inApp
                      ? 'Você está no navegador de um app (Instagram, Facebook…), que bloqueia o AirPlay. Abra o Sessão no Safari para transmitir.'
                      : 'No iPhone só o AirPlay alcança a TV. Chromecast em site não é suportado pela Apple — para ele, use o Chrome no Android ou no computador.'}
                  </p>
                )}
              </div>

              <div className="border-t border-white/[0.07] p-2">
                <button
                  type="button"
                  onClick={copyLink}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-white/[0.05]"
                >
                  <Copy size={18} className="shrink-0 text-ink-dim" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-medium text-ink">Copiar link do vídeo</span>
                    <span className="block text-[11px] text-ink-faint">Abrir no navegador da TV</span>
                  </span>
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}

      {/* Controle remoto */}
      {sheet === 'remote' && (
        <Portal>
          <div
            className="animate-fade-in fixed inset-0 z-[140] flex items-end justify-center bg-noir-950/80 backdrop-blur-md sm:items-center sm:px-6"
            role="dialog"
            aria-modal="true"
            aria-label="Controle remoto da TV"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setSheet(null)
            }}
          >
            <div className="animate-sheet-up w-full max-w-md rounded-t-[24px] border border-white/10 bg-noir-900/95 p-5 pb-[max(20px,env(safe-area-inset-bottom))] shadow-lift sm:animate-fade-up sm:rounded-[26px]">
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
                  onClick={() => setSheet(null)}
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
                  onClick={() => setSheet('devices')}
                  className="btn-ghost h-10 flex-1 justify-center text-[12.5px]"
                >
                  Trocar aparelho
                </button>
                {castingToChromecast && (
                  <button
                    type="button"
                    onClick={() => {
                      void session?.stop()
                      setConnected(false)
                      setSheet(null)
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
