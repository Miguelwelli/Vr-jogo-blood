'use client'

/**
 * Camada fina sobre o Google Cast (Chromecast). Usa o receptor padrão de mídia
 * do Google (CC1AD845), o mesmo que qualquer site usa sem registrar app — o
 * vídeo toca direto na TV e o celular fica só como controle remoto.
 *
 * Se o SDK não carregar (rede bloqueada, navegador sem suporte), quem chama
 * cai para Remote Playback/AirPlay ou para o caminho de copiar o link.
 */

export const DEFAULT_RECKONER = 'CC1AD845'

export type CastTransport = 'cast' | 'remote' | null

/* eslint-disable @typescript-eslint/no-explicit-any */
type CastAny = any

let loading: Promise<CastAny | null> | null = null

export function hasCastSdk(): boolean {
  if (typeof window === 'undefined') return false
  return Boolean((window as CastAny).cast?.framework)
}

export function loadCastSdk(): Promise<CastAny | null> {
  if (typeof window === 'undefined') return Promise.resolve(null)
  if (hasCastSdk()) return Promise.resolve((window as CastAny).cast.framework)
  if (loading) return loading

  loading = new Promise((resolve) => {
    let settled = false
    const finish = () => {
      if (settled) return
      const framework = (window as CastAny).cast?.framework ?? null
      if (framework) {
        settled = true
        try {
          framework.CastContext.getInstance().setOptions({
            receiverApplicationId: DEFAULT_RECKONER,
            autoJoinPolicy: (window as CastAny).chrome?.cast?.AutoJoinPolicy?.ORIGIN_SCOPED ?? 'origin_scoped',
          })
        } catch {
          /* já configurado */
        }
        resolve(framework)
      }
    }

    ;(window as CastAny).__onGCastApiAvailable = (available: boolean) => {
      if (available) finish()
    }

    if (!document.querySelector('script[data-sessao-cast]')) {
      const script = document.createElement('script')
      script.src = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1'
      script.async = true
      script.setAttribute('data-sessao-cast', '1')
      script.onerror = () => resolve(null)
      document.head.appendChild(script)
    }

    // O callback do SDK é a via normal; isso cobre navegadores que já tinham o
    // framework carregado por outro caminho.
    const poll = window.setInterval(() => {
      if (hasCastSdk()) {
        window.clearInterval(poll)
        finish()
      }
    }, 400)
    window.setTimeout(() => {
      window.clearInterval(poll)
      resolve(hasCastSdk() ? ((window as CastAny).cast.framework as CastAny) : null)
    }, 6000)
  })

  return loading
}

export interface CastMedia {
  url: string
  title: string
  subtitle?: string
  contentType?: string
}

export function contentTypeFor(url: string): string {
  const clean = url.split('?')[0].toLowerCase()
  if (clean.endsWith('.m3u8') || clean.includes('m3u8')) return 'application/x-mpegURL'
  if (clean.endsWith('.mpd')) return 'application/dash+xml'
  if (clean.endsWith('.webm')) return 'video/webm'
  return 'video/mp4'
}

export class CastSession {
  private framework: CastAny
  private context: CastAny
  private session: CastAny = null
  private player: CastAny = null
  private controller: CastAny = null
  private listeners = new Set<() => void>()

  constructor(framework: CastAny) {
    this.framework = framework
    this.context = framework.CastContext.getInstance()
  }

  get connected(): boolean {
    return Boolean(this.session)
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private emit() {
    for (const listener of this.listeners) listener()
  }

  /** Abre o seletor de TVs e mantém a sessão; a TV que escolhe o aparelho. */
  async connect(onSessionEnded: () => void): Promise<void> {
    const { CastContextEventType } = this.framework
    const { chrome } = window as CastAny
    if (!this.context.getCurrentSession()) {
      this.context.addEventListener(CastContextEventType.SESSION_STATE_CHANGED, (event: CastAny) => {
        if (
          event.sessionState === 'SESSION_ENDED' ||
          event.sessionState === 'SESSION_START_FAILED'
        ) {
          this.session = null
          this.player = null
          this.controller = null
          this.emit()
          onSessionEnded()
        }
      })
    }

    await this.context.requestSession()
    this.session = this.context.getCurrentSession()
    if (!this.session) throw new Error('cast-session-failed')

    const { RemotePlayer, RemotePlayerController, RemotePlayerEventType } = this.framework
    this.player = new RemotePlayer()
    this.controller = new RemotePlayerController(this.player)
    const reload = () => this.emit()
    for (const type of [
      RemotePlayerEventType.IS_CONNECTED_CHANGED,
      RemotePlayerEventType.PLAYER_STATE_CHANGED,
      RemotePlayerEventType.CURRENT_TIME_CHANGED,
      RemotePlayerEventType.DURATION_CHANGED,
      RemotePlayerEventType.VOLUME_CHANGED,
      RemotePlayerEventType.IS_PAUSED_CHANGED,
      RemotePlayerEventType.IS_MUTED_CHANGED,
    ]) {
      try {
        this.controller.addEventListener(type, reload)
      } catch {
        /* evento indisponível nesta versão */
      }
    }
    // O SDK só expõe o ChromeCast global depois da sessão.
    void chrome
    this.emit()
  }

  async load(media: CastMedia): Promise<void> {
    const { chrome } = window as CastAny
    if (!this.session) throw new Error('cast-not-connected')
    const mediaInfo = new chrome.cast.media.MediaInfo(media.url, media.contentType ?? contentTypeFor(media.url))
    mediaInfo.streamType = chrome.cast.media.StreamType.BUFFERED
    const metadata = new chrome.cast.media.GenericMediaMetadata()
    metadata.title = media.title
    if (media.subtitle) metadata.subtitle = media.subtitle
    mediaInfo.metadata = metadata
    const request = new chrome.cast.media.LoadRequest(mediaInfo)
    request.autoplay = true
    await this.session.loadMedia(request)
    this.emit()
  }

  get state() {
    return {
      playing: this.player ? !this.player.isPaused || this.player.playerState === 'PLAYING' : false,
      time: this.player?.currentTime ?? 0,
      duration: this.player?.duration ?? 0,
      volume: this.player?.volume ?? 1,
      muted: Boolean(this.player?.isMuted),
    }
  }

  playOrPause() {
    this.controller?.playOrPause()
  }

  seekBy(seconds: number) {
    if (!this.player) return
    this.player.currentTime = Math.max(0, (this.player.currentTime ?? 0) + seconds)
    this.controller?.seek()
  }

  setVolume(value: number) {
    if (!this.player) return
    this.player.volume = value
    this.controller?.setVolumeLevel()
    if (this.player.isMuted && value > 0) this.controller?.muteOrUnmute()
  }

  muteOrUnmute() {
    this.controller?.muteOrUnmute()
  }

  async stop(): Promise<void> {
    try {
      this.controller?.stop()
      await this.session?.stop()
    } catch {
      /* a TV já encerrou */
    }
    this.session = null
    this.player = null
    this.controller = null
    this.emit()
  }
}

export function mediaInfoFromUrl(url: string, title: string, subtitle?: string): CastMedia {
  return { url, title, subtitle, contentType: contentTypeFor(url) }
}
