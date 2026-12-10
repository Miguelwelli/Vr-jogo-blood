'use client'

/**
 * Transmitir a página para a TV usa a Presentation API (Chrome/Android/Edge
 * com Chromecast na rede). É diferente do botão do player: aqui a TV abre o
 * próprio Sessão, e o celular vira controle remoto por mensagens.
 */

export interface CastCommand {
  type: 'toggle' | 'seek' | 'volume'
  by?: number
  value?: number
}

interface CastConnection {
  send: (data: string) => void
  close?: () => void
  terminate?: () => void
  addEventListener: (type: string, listener: (event: Event) => void) => void
}

interface PresentationLike {
  PresentationRequest?: new (urls: string[]) => { start: () => Promise<CastConnection> }
  receiver?: {
    connectionList?: Promise<{
      connections: CastConnection[]
      addEventListener?: (type: string, listener: (event: Event) => void) => void
    }>
  }
}

export function presentationApi(): PresentationLike | undefined {
  if (typeof navigator === 'undefined') return undefined
  return (navigator as Navigator & { presentation?: PresentationLike }).presentation
}

export function canCastScreen(): boolean {
  return Boolean(presentationApi()?.PresentationRequest)
}

let active: CastConnection | null = null
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

export function subscribeCast(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function isCasting(): boolean {
  return Boolean(active)
}

export async function startCasting(url: string): Promise<void> {
  const api = presentationApi()
  if (!api?.PresentationRequest) throw new Error('unsupported')
  const request = new api.PresentationRequest([url])
  const connection = await request.start()
  active = connection
  const drop = () => {
    if (active === connection) {
      active = null
      emit()
    }
  }
  connection.addEventListener('close', drop)
  connection.addEventListener('terminate', drop)
  emit()
}

export function stopCasting(): void {
  const connection = active
  active = null
  try {
    connection?.terminate?.()
    connection?.close?.()
  } catch {
    /* a TV já tinha encerrado */
  }
  emit()
}

export function sendCommand(command: CastCommand): boolean {
  if (!active) return false
  try {
    active.send(JSON.stringify(command))
    return true
  } catch {
    active = null
    emit()
    return false
  }
}

/** Lado da TV: aplica o comando no <video> que estiver na tela. */
export function applyCastCommand(command: CastCommand): void {
  const video = document.querySelector('video')
  if (!video) return
  if (command.type === 'toggle') {
    if (video.paused) void video.play().catch(() => {})
    else video.pause()
    return
  }
  if (command.type === 'seek') {
    const delta = command.by ?? 0
    const limit = Number.isFinite(video.duration) ? video.duration - 1 : Number.POSITIVE_INFINITY
    video.currentTime = Math.min(Math.max(0, video.currentTime + delta), limit)
    return
  }
  if (command.type === 'volume') {
    const value = Math.min(1, Math.max(0, command.value ?? 1))
    video.muted = value === 0
    video.volume = value
  }
}

/**
 * Registra a página como receptora: quando ela abre na TV, escuta os comandos
 * enviados pelo celular. O componente fica montado no AppShell.
 */
export function attachCastReceiver(): () => void {
  const receiver = presentationApi()?.receiver
  if (!receiver?.connectionList) return () => {}

  const handleConnection = (connection: CastConnection) => {
    connection.addEventListener('message', (event) => {
      const data = (event as MessageEvent).data
      if (typeof data !== 'string') return
      try {
        applyCastCommand(JSON.parse(data) as CastCommand)
      } catch {
        /* mensagem de outro app */
      }
    })
  }

  let disposed = false
  void receiver.connectionList
    .then((list) => {
      if (disposed) return
      for (const connection of list.connections) handleConnection(connection)
      list.addEventListener?.('connectionavailable', (event) => {
        const connection = (event as Event & { connection?: CastConnection }).connection
        if (connection) handleConnection(connection)
      })
    })
    .catch(() => {
      /* fora de uma sessão de apresentação */
    })

  return () => {
    disposed = true
  }
}
