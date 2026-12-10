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
