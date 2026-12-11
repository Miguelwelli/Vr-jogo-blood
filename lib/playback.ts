import type { RankedSource } from './sources'

/**
 * Teste rápido de fonte antes do play.
 *
 * Muitos addons devolvem links que parecem vídeo (https, sem torrent) mas são
 * página HTML, MKV/HEVC ou estão expirados — o player abria e só então dava
 * erro. Aqui o link é carregado num `<video>` invisível: se o navegador
 * decodificar os metadados, a fonte toca de verdade.
 */

const PROBE_TIMEOUT = 4500
const BATCH = 3
/** Quantas fontes no máximo são testadas antes de desistir e abrir a lista. */
const MAX_PROBES = 6

/**
 * `ok` = o navegador leu os metadados, toca.
 * `dead` = deu erro (HTML, MKV/HEVC, 404, link expirado).
 * `slow` = não respondeu no prazo; pode ser só lentidão, não é defeito.
 */
export type ProbeResult = 'ok' | 'dead' | 'slow'

function nativeHlsSupport(): boolean {
  if (typeof document === 'undefined') return false
  const video = document.createElement('video')
  return video.canPlayType('application/vnd.apple.mpegurl') !== ''
}

export function probeVideo(url: string, timeout = PROBE_TIMEOUT): Promise<ProbeResult> {
  if (typeof document === 'undefined' || !url) return Promise.resolve('dead')
  return new Promise<ProbeResult>((resolve) => {
    const video = document.createElement('video')
    let settled = false

    const finish = (result: ProbeResult) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      video.removeAttribute('src')
      try {
        video.load()
      } catch {
        // elemento descartável: se o navegador reclamar, ignora
      }
      resolve(result)
    }

    const timer = window.setTimeout(() => finish('slow'), timeout)
    video.preload = 'metadata'
    video.muted = true
    video.setAttribute('playsinline', '')
    video.addEventListener('loadedmetadata', () => finish('ok'), { once: true })
    video.addEventListener('loadeddata', () => finish('ok'), { once: true })
    video.addEventListener('error', () => finish('dead'), { once: true })
    video.src = url
  })
}

/** Testa um grupo em paralelo e devolve a fonte de melhor pontuação que abriu. */
function probeBatch(batch: RankedSource[], onFail?: (source: RankedSource) => void) {
  const native = nativeHlsSupport()
  const results: (ProbeResult | undefined)[] = new Array(batch.length).fill(undefined)

  return new Promise<RankedSource | null>((resolve) => {
    let done = false

    const evaluate = () => {
      if (done) return
      const firstPending = results.findIndex((value) => value === undefined)
      const firstOk = results.findIndex((value) => value === 'ok')
      // Espera as fontes melhores antes de aceitar uma pior.
      if (firstOk !== -1 && (firstPending === -1 || firstPending > firstOk)) {
        done = true
        resolve(batch[firstOk])
        return
      }
      if (results.every((value) => value !== undefined && value !== 'ok')) {
        done = true
        resolve(null)
      }
    }

    batch.forEach((source, index) => {
      // HLS no Chrome só toca via hls.js, que o `<video>` não testa: assume ok.
      if (source.kind === 'hls' && !native) {
        results[index] = 'ok'
        evaluate()
        return
      }
      void probeVideo(source.stream.url ?? '').then((result) => {
        results[index] = result
        // Só penaliza quem deu erro de verdade: lentidão não é defeito do host.
        if (result === 'dead') onFail?.(source)
        evaluate()
      })
    })

    evaluate()
  })
}

/**
 * Devolve a melhor fonte que o navegador realmente abriu, testando em lotes de
 * três (melhor pontuação primeiro). `null` significa que nenhuma das testadas
 * abre — P2P, MKV, HTML ou link morto.
 */
export async function pickPlayableSource(
  ranked: RankedSource[],
  onFail?: (source: RankedSource) => void,
): Promise<RankedSource | null> {
  const limit = Math.min(ranked.length, MAX_PROBES)
  for (let start = 0; start < limit; start += BATCH) {
    const winner = await probeBatch(ranked.slice(start, start + BATCH), onFail)
    if (winner) return winner
  }
  return null
}
