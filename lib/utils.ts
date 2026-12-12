export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}

export function titleKey(type: string, id: string): string {
  return `${type}:${id}`
}

export function parseRuntime(runtime?: string): number | null {
  if (!runtime) return null
  const match = runtime.match(/(\d+)/)
  return match ? Number(match[1]) : null
}

export function formatRuntime(runtime?: string): string | null {
  const minutes = parseRuntime(runtime)
  if (!minutes) return null
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h && m) return `${h}h ${m}min`
  if (h) return `${h}h`
  return `${m}min`
}

export function yearOf(meta: { year?: string; releaseInfo?: string }): string | null {
  if (meta.year) return meta.year
  if (meta.releaseInfo) {
    const match = meta.releaseInfo.match(/(19|20)\d{2}/)
    if (match) return match[0]
  }
  return null
}

export function ratingOf(meta: { imdbRating?: string }): string | null {
  const value = Number(meta.imdbRating)
  if (!meta.imdbRating || Number.isNaN(value) || value <= 0) return null
  return value.toFixed(1)
}

export function genresOf(meta: { genres?: string[]; genre?: string[] }): string[] {
  return meta.genres?.length ? meta.genres : meta.genre ?? []
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

const GENRE_PT: Record<string, string> = {
  Action: 'Ação',
  Adventure: 'Aventura',
  Animation: 'Animação',
  Biography: 'Biografia',
  Comedy: 'Comédia',
  Crime: 'Crime',
  Documentary: 'Documentário',
  Drama: 'Drama',
  Family: 'Família',
  Fantasy: 'Fantasia',
  History: 'História',
  Horror: 'Terror',
  Music: 'Música',
  Musical: 'Musical',
  Mystery: 'Mistério',
  Romance: 'Romance',
  'Sci-Fi': 'Ficção científica',
  Short: 'Curta',
  Sport: 'Esporte',
  Thriller: 'Suspense',
  War: 'Guerra',
  Western: 'Faroeste',
  'Reality-TV': 'Reality show',
  'Talk-Show': 'Talk show',
  'Game-Show': 'Game show',
  News: 'Notícias',
  Adult: 'Adulto',
  'Film-Noir': 'Noir',
  'Sci-Fi & Fantasy': 'Ficção e fantasia',
}

export function genrePt(genre: string): string {
  return GENRE_PT[genre] ?? genre
}

export function lookOf(id: string): { hue: number; hue2: number } {
  let hash = 0
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % 360
  }
  return { hue: hash, hue2: (hash + 48) % 360 }
}

export function truncate(text: string, max = 180): string {
  if (text.length <= max) return text
  return `${text.slice(0, max - 1).trimEnd()}…`
}

export function isDirectVideo(url?: string): boolean {
  if (!url) return false
  if (/\.m3u8(\?|$)/i.test(url)) return true
  if (/\.(mp4|webm|ogg|m4v)(\?|$)/i.test(url)) return true
  return false
}

/** Copia texto para a área de transferência com fallback para navegadores
 *  antigos/contextos sem permissão de Clipboard API. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* segue para o fallback */
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  } catch {
    return false
  }
}

/* ---------------------------------------------------------------------------
 * Torrents (P2P)
 * ------------------------------------------------------------------------ */

const PUBLIC_TRACKERS = [
  'udp://tracker.opentrackr.org:1337/announce',
  'udp://open.demonii.com:1337/announce',
  'udp://tracker.torrent.eu.org:451/announce',
  'udp://exodus.desync.com:6969/announce',
]

export function isTorrentStream(stream: { url?: string; infoHash?: string }): boolean {
  return Boolean(stream.infoHash) || /^magnet:/i.test(stream.url ?? '')
}

/**
 * Magnet pronto para copiar: usa o link do addon quando ele já vem como
 * magnet e, caso o addon devolva só o infoHash, monta o link com trackers
 * públicos (é o mesmo formato que o Stremio usa).
 */
export function magnetFor(
  stream: { url?: string; infoHash?: string; fileIdx?: number },
  name: string,
): string | null {
  if (/^magnet:/i.test(stream.url ?? '')) return stream.url as string
  if (!stream.infoHash) return null
  const params = [`xt=urn:btih:${stream.infoHash}`, `dn=${encodeURIComponent(name)}`]
  if (typeof stream.fileIdx === 'number') params.push(`so=${stream.fileIdx}`)
  for (const tracker of PUBLIC_TRACKERS) params.push(`tr=${encodeURIComponent(tracker)}`)
  return `magnet:?${params.join('&')}`
}

/** Deep link que abre o título (e o episódio) direto no Stremio instalado. */
export function stremioDeepLink(
  type: 'movie' | 'series',
  id: string,
  season?: number,
  episode?: number,
): string {
  const base = `stremio:///detail/${type}/${id}`
  if (type === 'series' && season !== undefined && episode !== undefined) {
    return `${base}/${id}:${season}:${episode}`
  }
  return base
}

/* ---------------------------------------------------------------------------
 * Reprodução no app
 * ------------------------------------------------------------------------ */

/** Qualquer URL HTTP(S) serve para o player; magnet/torrent não. */
export function isHttpUrl(url?: string): boolean {
  return Boolean(url) && /^https?:\/\//i.test(url as string)
}

export function isHlsUrl(url?: string): boolean {
  if (!url) return false
  return /\.m3u8(\?|#|$)/i.test(url) || /[?&](format|type)=hls\b/i.test(url)
}

/** Fonte que o navegador consegue abrir: link HTTP/HLS, não torrent. */
export function isPlayableStream(stream: {
  url?: string
  infoHash?: string
  externalUrl?: string
  ytId?: string
}): boolean {
  if (stream.infoHash && !isHttpUrl(stream.url)) return false
  if (!isHttpUrl(stream.url)) return false
  return !/^magnet:/i.test(stream.url ?? '')
}

/**
 * "Fontes" que na verdade são propaganda, convite de Discord ou aviso de
 * login. Addons brasileiros costumam embutir isso na lista de streams —
 * clicar levava o usuário para fora do app sem aviso.
 */
const PROMO_TEXT =
  /(apoie|apoiar|an[uú]ncio|advert|discord|telegram|whatsapp|pix|doa[çc][ãa]o|n[ãa]o autenticado|not authenticated|autentica[çc][ãa]o|requer login|requer conta|fa[çc]a login|clique aqui|seja premium|assine)/i

/**
 * Cartão de doação disfarçado de título. O ZinTV BR abre os catálogos com
 * vários "🤝 APOIE O CANAL" (id `zintv:doacao`), que não são filme nem série.
 */
export function isPromoMeta(meta: {
  id?: string
  name?: string
  genres?: string[]
  description?: string
}): boolean {
  const id = (meta.id ?? '').toLowerCase()
  if (id === 'zintv:doacao') return true
  const name = meta.name ?? ''
  if (/apoie|apoiar|doa[cç][aã]o|donat|l?ivepix/i.test(name)) return true
  if ((meta.genres ?? []).some((genre) => /apoie|doa[cç]/i.test(genre))) return true
  return /livepix\.gg|apoie o canal/i.test(meta.description ?? '')
}

export function isPromoStream(stream: {
  url?: string
  infoHash?: string
  externalUrl?: string
  ytId?: string
  name?: string
  title?: string
  description?: string
}): boolean {
  // Só descarta quando não há mídia de verdade na linha.
  if (isHttpUrl(stream.url) || stream.infoHash || stream.ytId) return false
  if (!stream.externalUrl) return false
  const text = `${stream.name ?? ''} ${stream.title ?? ''} ${stream.description ?? ''}`
  return PROMO_TEXT.test(text)
}

/** Link externo de verdade (ex.: "onde assistir" do WatchHub). */
/** Fonte cujo único destino é o site do próprio addon (configuração/painel). */
export function isOwnAddonSiteStream(
  stream: { externalUrl?: string; url?: string },
  addonUrl: string,
): boolean {
  const target = stream.externalUrl ?? stream.url
  if (!target) return false
  try {
    const addonHost = new URL(addonUrl).hostname.replace(/^www\./, '')
    const targetHost = new URL(target).hostname.replace(/^www\./, '')
    if (!addonHost || !targetHost) return false
    return (
      targetHost === addonHost ||
      targetHost.endsWith(`.${addonHost}`) ||
      addonHost.endsWith(`.${targetHost}`)
    )
  } catch {
    return false
  }
}

export function isExternalOnlyStream(stream: {
  url?: string
  infoHash?: string
  externalUrl?: string
  ytId?: string
}): boolean {
  return !!stream.externalUrl && !isHttpUrl(stream.url) && !stream.infoHash && !stream.ytId
}

/**
 * Página https → mídia http:// é bloqueada pelo navegador (mixed content).
 * Alguns addons entregam `http://` de servidores que também atendem em TLS.
 */
export function httpsVariant(url: string): string | null {
  if (!/^http:\/\//i.test(url)) return null
  return url.replace(/^http:\/\//i, 'https://')
}

/** Extrai a altura (1080, 720…) do nome/título da fonte, para escolher a melhor. */
export function streamHeight(stream: { name?: string; title?: string }): number {
  const text = `${stream.name ?? ''} ${stream.title ?? ''}`
  const match = text.match(/(\d{3,4})p/i)
  if (match) return Number(match[1])
  if (/2160p|4k|uhd/i.test(text)) return 2160
  return 0
}

/** Converte .srt em WebVTT (formato que o <track> do navegador aceita). */
export function srtToVtt(input: string): string {
  const body = input
    .replace(/^\uFEFF/, '')
    .replace(/\r+/g, '')
    .replace(/^WEBVTT.*$/im, '')
    .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2')
  return `WEBVTT\n\n${body.trim()}\n`
}

export function subtitleLanguageName(code: string): string {
  const base = code.toLowerCase().split(/[-_]/)[0]
  const map: Record<string, string> = {
    pt: 'Português',
    pb: 'Português (BR)',
    en: 'Inglês',
    es: 'Espanhol',
    fr: 'Francês',
    de: 'Alemão',
    it: 'Italiano',
    ja: 'Japonês',
    ko: 'Coreano',
    zh: 'Chinês',
    ru: 'Russo',
    ar: 'Árabe',
    hi: 'Hindi',
  }
  return map[base] ?? code.toUpperCase()
}

export function relativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp
  const minutes = Math.round(diff / 60000)
  if (minutes < 1) return 'agora'
  if (minutes < 60) return `${minutes} min`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} d`
  const months = Math.round(days / 30)
  return `${months} mês${months > 1 ? 'es' : ''}`
}

export function progressPct(position: number, duration: number): number {
  if (!duration || duration <= 0) return 0
  return Math.min(100, Math.max(1, Math.round((position / duration) * 100)))
}
