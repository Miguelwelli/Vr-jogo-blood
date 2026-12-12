import type { Stream } from './types'
import { isHlsUrl } from './utils'
import { ptTagFor, ptWeight } from './ptbr'

/**
 * Escolha automática da fonte no play.
 *
 * O usuário não quer ver lista de servidores: ao apertar Play o app já entra
 * tocando a melhor fonte. "Melhor" aqui é, nesta ordem de peso:
 *
 *   1. dublado / português (é o padrão do Sessão),
 *   2. compatibilidade — MP4/HLS abrem na hora, MKV/HEVC costumam falhar,
 *   3. resolução (4K > 1080p > 720p > 480p),
 *   4. desempenho real medido no aparelho: cada fonte que abriu ganha ponto,
 *      cada uma que travou perde pontos, então a escolha melhora sozinha.
 *
 * Fonte que não toca no navegador (torrent, link http em página https) nunca
 * entra na fila — senão o play pararia num link que nunca abre.
 */

export type SourceKind = 'hls' | 'mp4' | 'other'

export interface SourceStat {
  ok: number
  fail: number
}

export type SourceStats = Record<string, SourceStat>

export interface RankedSource {
  stream: Stream
  addonUrl: string
  addonName: string
  addonLang?: string
  host: string
  score: number
  kind: SourceKind
}

/** Chave de reputação: servidor (host) — o mesmo servidor serve vários addons. */
export function sourceHost(stream: Stream): string {
  const url = stream.url ?? ''
  if (!/^https?:/i.test(url)) return stream.infoHash ? `p2p:${stream.infoHash}` : 'desconhecido'
  try {
    const parsed = new URL(url)
    // Só o domínio: caminho/mídia muda a cada título, o servidor não.
    return parsed.hostname.replace(/^www\./i, '').toLowerCase()
  } catch {
    return 'desconhecido'
  }
}

export function sourceKind(stream: Stream): SourceKind {
  const url = stream.url ?? ''
  if (isHlsUrl(url)) return 'hls'
  if (/\.(mp4|m4v|webm)(\?|#|$)/i.test(url)) return 'mp4'
  if (/\.(mkv|avi|mov|ts|flv)(\?|#|$)/i.test(url)) return 'other'
  return 'mp4'
}

const RESOLUTIONS: [RegExp, number, string][] = [
  [/2160p|\b4k\b|uhd/i, 400, '4K'],
  [/1440p|\b2k\b/i, 360, '1440p'],
  [/1080p|\bfhd\b/i, 330, '1080p'],
  [/720p|\bhd\b/i, 240, '720p'],
  [/480p|\bsd\b/i, 120, '480p'],
  [/360p/i, 80, '360p'],
]

/** Compatibilidade de codec/container — o que trava no navegador do celular. */
const HARD_CONTAINERS = /\b(mkv|hevc|h\.?265|x265|av1|remux|10\s?bits?)\b/i
const SAFE_CONTAINERS = /\b(mp4|h\.?264|x264|aac|hls|m3u8)\b/i

function resolutionScore(text: string): number {
  for (const [pattern, score] of RESOLUTIONS) {
    if (pattern.test(text)) return score
  }
  // Sem etiqueta: assume algo entre 720p e 1080p, que é o comum dos addons.
  return 200
}

function reputationScore(stats: SourceStats, host: string): number {
  const stat = stats[host]
  if (!stat) return 0
  // Cada falha pesa 3x mais que um acerto: servidor instável sai da frente.
  const raw = stat.ok * 12 - stat.fail * 36
  return Math.max(-180, Math.min(90, raw))
}

export function scoreSource(
  stream: Stream,
  addonLang: string | undefined,
  stats: SourceStats,
): number {
  const text = `${stream.name ?? ''}\n${stream.title ?? ''}\n${stream.description ?? ''}`
  const host = sourceHost(stream)
  const kind = sourceKind(stream)

  let score = 0

  // 1) Idioma — dublado ganha de tudo.
  score += ptWeight(stream, addonLang) * 110
  if (ptTagFor(stream, addonLang) === 'Dublado') score += 60

  // 2) Compatibilidade / desempenho de abertura.
  if (kind === 'mp4') score += 140
  if (kind === 'hls') score += 110
  if (SAFE_CONTAINERS.test(text)) score += 60
  if (HARD_CONTAINERS.test(text)) score -= 150
  if (stream.behaviorHints?.notWebReady) score -= 400

  // 3) Qualidade.
  score += resolutionScore(text)
  if (/\b(hdr|dolby\s?vision)\b/i.test(text)) score += 25

  // 4) Reputação medida neste aparelho.
  score += reputationScore(stats, host)

  return score
}

export interface Candidate {
  stream: Stream
  addonUrl: string
  addonName: string
  addonLang?: string
}

/**
 * Ordena todos os candidatos do melhor para o pior. A fila inteira é usada
 * como plano B: se a fonte atual cair, o player já sabe para onde ir.
 */
export function rankSources(candidates: Candidate[], stats: SourceStats): RankedSource[] {
  return candidates
    .map((candidate) => ({
      stream: candidate.stream,
      addonUrl: candidate.addonUrl,
      addonName: candidate.addonName,
      addonLang: candidate.addonLang,
      host: sourceHost(candidate.stream),
      kind: sourceKind(candidate.stream),
      score: scoreSource(candidate.stream, candidate.addonLang, stats),
    }))
    .sort((a, b) => b.score - a.score)
}

/** Texto curto para o play: "1080p · Dublado · MP4". */
export function sourceLabel(source: RankedSource): string {
  const text = `${source.stream.name ?? ''} ${source.stream.title ?? ''}`
  const found = RESOLUTIONS.find(([pattern]) => pattern.test(text))
  const resolution = found?.[2] ?? ''
  const tag = ptTagFor(source.stream, source.addonLang)
  return [resolution, tag, source.kind === 'hls' ? 'HLS' : source.kind === 'mp4' ? 'MP4' : '']
    .filter(Boolean)
    .join(' · ')
}
