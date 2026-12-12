import type { Stream } from './types'

/**
 * Heurística de idioma das fontes. Addons brasileiros (FenixFlix, FrostStream,
 * Mico-Leão Dublado…) não repetem "dublado" em toda linha, então o idioma do
 * addon serve como sinal principal e a etiqueta do arquivo refina.
 */

export type PtTag = 'Dublado' | 'Dual' | 'PT-BR' | 'Legendado'

const DUBBED = /\b(dublado|dublada|dublagem|dublados|dubbed|dub)\b/i
const DUAL = /\b(dual(?:\s*[.-]?\s*(?:audio|áudio))?|multi(?:\s*[.-]?\s*audio)?)\b/i
const PORTUGUESE =
  /(pt[\s._-]?br|ptbr|portugu[êe]s|portuguese|brasil|brazil|nacional|brazuca|nacionalizado)/i
const SUBTITLED = /\b(legendado|legendada|legendados|subbed|subtitled|leg)\b/i
/** Fonte explicitamente só em inglês — vence o idioma padrão do addon. */
const ENGLISH_ONLY = /\b(eng|english|ingl[êe]s|legendado\s*em\s*ingl[êe]s)\b/i

function haystack(stream: Stream): string {
  return [stream.name, stream.title, stream.description].filter(Boolean).join(' ')
}

/** Etiqueta de idioma que aparece na fonte, se houver alguma. */
export function ptTagFor(stream: Stream, addonLang?: string): PtTag | null {
  const text = haystack(stream)

  if (DUBBED.test(text) || DUAL.test(text)) {
    return DUAL.test(text) && !DUBBED.test(text) ? 'Dual' : 'Dublado'
  }
  if (PORTUGUESE.test(text)) return 'PT-BR'
  if (SUBTITLED.test(text)) return 'Legendado'
  if (ENGLISH_ONLY.test(text)) return null
  // Addon inteiro em português: assume PT-BR mesmo sem etiqueta na linha.
  if (addonLang === 'pt') return 'PT-BR'
  return null
}

export function isPortugueseStream(stream: Stream, addonLang?: string): boolean {
  return ptTagFor(stream, addonLang) !== null
}

/**
 * Peso para ordenar: dublado/dual pesa mais que legendado (o usuário pediu
 * catálogo em português, não apenas legenda).
 */
export function ptWeight(stream: Stream, addonLang?: string): number {
  const tag = ptTagFor(stream, addonLang)
  if (!tag) return 0
  if (tag === 'Dublado') return 3
  if (tag === 'Dual') return 2
  if (tag === 'PT-BR') return 2
  return 1
}
