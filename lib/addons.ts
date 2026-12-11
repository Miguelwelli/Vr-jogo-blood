import type {
  AddonManifest,
  CatalogSource,
  CatalogDef,
  CatalogRow,
  InstalledAddon,
  MetaDetail,
  MetaPreview,
  MediaType,
  Stream,
  Video,
} from './types'
import { isPromoMeta } from './utils'

export const CINEMETA_URL = 'https://v3-cinemeta.strem.io'
export const TORRENTIO_URL = 'https://torrentio.strem.fun'
export const TORRENTIO_BR_URL = 'https://torrentio.strem.fun/brazuca'
export const OPENSUBTITLES_URL = 'https://opensubtitles-v3.strem.io'
export const WATCHHUB_URL = 'https://watchhub.strem.io'
export const IMDB_CATALOGS_URL = 'https://1fe84bc728af-imdb-catalogs.baby-beamup.club'
export const MICO_LEAO_URL = 'https://27a5b2bfe3c0-stremio-brazilian-addon.baby-beamup.club'
export const FENIXFLIX_URL = 'https://fenixflix.fenixhub.online'
export const FROSTSTREAM_URL = 'https://froststream.cc'
export const BXSTREAMS_URL = 'https://bxteam.cloud'
export const BRAZUCA_URL = 'https://94c8cb9f702d-brazuca-torrents.baby-beamup.club'
export const TORRENT_CATALOGS_URL = 'https://torrent-catalogs.strem.fun'
export const YASTREAM_URL = 'https://yastream.tamthai.de'
export const ANIME_KITSU_URL = 'https://anime-kitsu.strem.fun'
export const FLIX_STREAMS_URL = 'https://flixnest.app/flix-streams'
export const METEOR_URL = 'https://meteorfortheweebs.midnightignite.me'
export const TORRENTS_DB_URL = 'https://torrentsdb.com'
export const COMET_URL = 'https://comet.elfhosted.com'
export const MEDIAFUSION_URL = 'https://mediafusion.elfhosted.com'
export const STREAMING_CATALOGS_PLUS_URL = 'https://scplus.duckdns.org'
export const HDHUB_URL = 'https://hdhub.thevolecitor.qzz.io'
export const VEYRA_URL = 'https://veyra.shardweb.app'
export const FLIX_STREAMS_FREE_URL = 'https://free.flixnest.app'
export const ZINTV_URL = 'https://streambr.onrender.com'
/* Catálogos e fontes extras — todos verificados um a um (manifest + primeira
 * página do catálogo) antes de entrar no kit. */
export const WATCH_ATLAS_URL = 'https://watch-atlas.pages.dev'
export const CINESENSE_URL = 'https://api.cinesenseai.com/stremio'
export const TMDB_ADDON_URL = 'https://94c8cb9f702d-tmdb-addon.baby-beamup.club'
export const STREAMING_CATALOGS_URL =
  'https://7a82163c306e-stremio-netflix-catalog-addon.baby-beamup.club'
export const ANIME_SEASON_URL = 'https://victorgveloso.github.io/animes-season-addon'
export const BEST_OF_IMDB_URL = 'https://bestofimdb.netlify.app'
export const LOONEY_URL = 'https://yancha10.github.io/stremio-dragonball-es-catalog/looney'
export const PIXAR_URL = 'https://yancha10.github.io/stremio-dragonball-es-catalog/pixar'
export const DISNEY_ANIMATION_URL =
  'https://yancha10.github.io/stremio-dragonball-es-catalog/disney'
export const PLEIADES_URL = 'https://pleiadesstream.duckdns.org/addon/pleiades'
/** Catálogos de doramas e novelas (dublados/legendados em PT-BR). */
export const IRACEMAFLIX_URL = 'https://iracemaflix-addon.eu.cc'

/**
 * Addons que instalam fontes boas mas cujo catálogo não abre sem configuração
 * (o Veyra responde 404 no catálogo público e o ZinTV abre com aviso de doação).
 * Ficam fora das prateleiras da home.
 */
const NO_SHELVES = new Set<string>([VEYRA_URL, ZINTV_URL, IRACEMAFLIX_URL])

export interface RecommendedAddon {
  url: string
  name: string
  tag: string
  description: string
}

export const RECOMMENDED_ADDONS: RecommendedAddon[] = [
  {
    url: FENIXFLIX_URL,
    name: 'FenixFlix',
    tag: 'PT-BR',
    description:
      'Filmes, séries, novelas e animes dublados e legendados em português, com link direto.',
  },
  {
    url: BXSTREAMS_URL,
    name: 'BXStreams',
    tag: 'PT-BR',
    description: 'Filmes, séries e doramas dublados com link .mp4 direto — sem seeds.',
  },
  {
    url: FROSTSTREAM_URL,
    name: 'FrostStream',
    tag: 'Requer conta',
    description:
      'Só entrega fontes depois de criar conta em froststream.cc; sem login, abre o painel do site.',
  },
  {
    url: MICO_LEAO_URL,
    name: 'Mico-Leão Dublado',
    tag: 'PT-BR',
    description: 'Catálogo de filmes dublados em português, separado por gênero nacional.',
  },
  {
    url: TORRENTIO_BR_URL,
    name: 'Torrentio Brasileiro',
    tag: 'P2P',
    description: 'Versão do Torrentio pré-configurada para provedores de conteúdo dublado.',
  },
  {
    url: BRAZUCA_URL,
    name: 'Brazuca Torrents',
    tag: 'P2P',
    description: 'Torrents nacionais: ApacheTorrent, RedeTorrent, VacaTorrent e outros.',
  },
  {
    url: IMDB_CATALOGS_URL,
    name: 'IMDB Catalogs',
    tag: 'Catálogo',
    description: 'Listas temáticas do IMDb para filmes e séries: heróis, máfia, viagem no tempo.',
  },
  {
    url: OPENSUBTITLES_URL,
    name: 'OpenSubtitles v3',
    tag: 'Legendas',
    description: 'Legendas em português, inglês e mais de 40 idiomas para filmes e séries.',
  },
  {
    url: YASTREAM_URL,
    name: 'yastream',
    tag: 'Doramas',
    description: 'Doramas e filmes asiáticos com legenda, direto no player — sem torrent.',
  },
  {
    url: TORRENT_CATALOGS_URL,
    name: 'Torrent Catalogs',
    tag: 'Catálogo',
    description: 'Prateleiras montadas com os torrents mais baixados da semana e do mês.',
  },
  {
    url: ANIME_KITSU_URL,
    name: 'Anime Kitsu',
    tag: 'Anime',
    description:
      'Catálogo de animes em alta, em exibição e mais bem avaliados, com sinopse por episódio.',
  },
  {
    url: METEOR_URL,
    name: 'Meteor',
    tag: 'Anime',
    description: 'Fontes de anime organizadas por franquia, temporada e episódio.',
  },
  {
    url: ZINTV_URL,
    name: 'ZinTV BR',
    tag: 'PT-BR',
    description:
      'Catálogos brasileiros e o sessão Cinema Grátis, com filmes de domínio público que tocam no app.',
  },
  {
    url: VEYRA_URL,
    name: 'Veyra',
    tag: 'Requer config',
    description:
      'Só entrega fontes depois de instalar e configurar no site do addon — sem isso, a lista fica vazia.',
  },
  {
    url: HDHUB_URL,
    name: 'HdHub',
    tag: 'Anime',
    description: 'Animes e desenhos em HLS direto, por ID do Kitsu — toca no navegador.',
  },
  {
    url: FLIX_STREAMS_FREE_URL,
    name: 'Flix-Streams Free',
    tag: 'HTTP',
    description: 'Versão gratuita do Flix-Streams: HDHub, Dailymotion e canais ao vivo.',
  },
  {
    url: FLIX_STREAMS_URL,
    name: 'Flix-Streams',
    tag: 'Anime',
    description: 'Filmes, séries, anime e desenhos, com fontes 4K e legendas embutidas.',
  },
  {
    url: TORRENTS_DB_URL,
    name: 'TorrentsDB',
    tag: 'Anime',
    description: 'Buscas em Nyaa, AnimeTosho e TokyoTosho — o acervo de anime em torrent.',
  },
  {
    url: STREAMING_CATALOGS_PLUS_URL,
    name: 'Streaming Catalogs Plus',
    tag: 'Catálogo',
    description: 'Prateleiras organizadas por serviço de streaming: Netflix, Disney+, Max, Prime Video.',
  },
  {
    url: COMET_URL,
    name: 'Comet',
    tag: 'P2P',
    description: 'Agregador de torrents com filtro por qualidade e idioma.',
  },
  {
    url: MEDIAFUSION_URL,
    name: 'MediaFusion',
    tag: 'P2P',
    description: 'Fontes da comunidade com curadoria de anime, filmes e séries.',
  },
]

/**
 * Kit inicial: vinte addons — dez gerais e dez de desenhos e animes. Os de
 * catálogo vêm primeiro porque é o que alimenta a página inicial.
 */
export const DEFAULT_ADDONS: InstalledAddon[] = [
  {
    url: CINEMETA_URL,
    enabled: true,
    required: true,
    lang: 'en',
    nickname: 'Cinemeta',
  },
  {
    url: MICO_LEAO_URL,
    enabled: true,
    lang: 'pt',
    nickname: 'Mico-Leão Dublado',
  },
  { url: FENIXFLIX_URL, enabled: true, lang: 'pt', nickname: 'FenixFlix' },
  {
    url: IMDB_CATALOGS_URL,
    enabled: true,
    lang: 'en',
    nickname: 'IMDB Catalogs',
  },
  { url: BXSTREAMS_URL, enabled: true, lang: 'pt', nickname: 'BXStreams' },
  {
    url: TORRENTIO_BR_URL,
    enabled: true,
    lang: 'pt',
    nickname: 'Torrentio Brasileiro',
  },
  { url: TORRENTIO_URL, enabled: true, lang: 'en', nickname: 'Torrentio' },
  { url: BRAZUCA_URL, enabled: true, lang: 'pt', nickname: 'Brazuca Torrents' },
  {
    url: OPENSUBTITLES_URL,
    enabled: true,
    lang: 'pt',
    nickname: 'OpenSubtitles v3',
  },
  { url: WATCHHUB_URL, enabled: true, lang: 'en', nickname: 'WatchHub' },

  /* Desenhos e animes — catálogos de anime e fontes que tocam no app */
  { url: ANIME_KITSU_URL, enabled: true, lang: 'en', nickname: 'Anime Kitsu' },
  {
    url: STREAMING_CATALOGS_PLUS_URL,
    enabled: true,
    lang: 'en',
    nickname: 'Streaming Catalogs Plus',
  },
  { url: ZINTV_URL, enabled: true, lang: 'pt', nickname: 'ZinTV BR' },
  { url: FLIX_STREAMS_URL, enabled: true, lang: 'pt', nickname: 'Flix-Streams' },
  { url: FLIX_STREAMS_FREE_URL, enabled: true, lang: 'en', nickname: 'Flix-Streams Free' },
  { url: HDHUB_URL, enabled: true, lang: 'en', nickname: 'HdHub' },
  { url: METEOR_URL, enabled: true, lang: 'en', nickname: 'Meteor' },
  { url: TORRENTS_DB_URL, enabled: true, lang: 'en', nickname: 'TorrentsDB' },
  { url: COMET_URL, enabled: true, lang: 'en', nickname: 'Comet' },
  { url: MEDIAFUSION_URL, enabled: true, lang: 'en', nickname: 'MediaFusion' },

  /* Catálogos extras: novidades, plataformas, animes e desenhos. */
  { url: WATCH_ATLAS_URL, enabled: true, lang: 'en', nickname: 'Watch Atlas' },
  { url: TMDB_ADDON_URL, enabled: true, lang: 'en', nickname: 'TMDB' },
  {
    url: STREAMING_CATALOGS_URL,
    enabled: true,
    lang: 'en',
    nickname: 'Catálogos de streaming',
  },
  { url: ANIME_SEASON_URL, enabled: true, lang: 'en', nickname: 'Animes da temporada' },
  { url: TORRENT_CATALOGS_URL, enabled: true, lang: 'en', nickname: 'Torrent Catalogs' },
  { url: BEST_OF_IMDB_URL, enabled: true, lang: 'en', nickname: 'Best of IMDb' },
  { url: CINESENSE_URL, enabled: true, lang: 'en', nickname: 'CineSenseAI' },
  { url: LOONEY_URL, enabled: true, lang: 'en', nickname: 'Looney Tunes' },
  { url: PIXAR_URL, enabled: true, lang: 'en', nickname: 'Pixar' },
  { url: DISNEY_ANIMATION_URL, enabled: true, lang: 'en', nickname: 'Disney Animação' },

  /* Fonte PT-BR extra: PleiadesStream (doramas, animes e filmes dublados). */
  { url: PLEIADES_URL, enabled: true, lang: 'pt', nickname: 'PleiadesStream' },

  /* Doramas e novelas: catálogos PT-BR (as prateleiras têm seção própria). */
  { url: IRACEMAFLIX_URL, enabled: true, lang: 'pt', nickname: 'Iracemaflix' },
]

/** Nome exibido de um addon (apelido do Sessão vence o nome do manifesto). */
export function addonLabel(addon: InstalledAddon): string {
  return addon.nickname ?? addon.manifest?.name ?? addonHost(addon.url)
}

/* ---------------------------------------------------------------------------
 * URL helpers
 * ------------------------------------------------------------------------ */

export function normalizeAddonUrl(input: string): string | null {
  let raw = input.trim()
  if (!raw) return null
  raw = raw.replace(/^stremio:\/\//i, 'https://')
  raw = raw.replace(/^stremio:/i, 'https://')
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`

  try {
    const url = new URL(raw)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    url.hash = ''
    url.search = ''
    let path = url.pathname.replace(/\/+$/, '')
    path = path.replace(/\/manifest\.json$/i, '')
    url.pathname = path
    return url.toString().replace(/\/+$/, '')
  } catch {
    return null
  }
}

export function normalizeManifestUrl(input: string): string | null {
  let raw = input.trim()
  if (!raw) return null
  raw = raw.replace(/^stremio:\/\//i, 'https://').replace(/^stremio:/i, 'https://')
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`
  if (!/manifest\.json/i.test(raw)) raw = `${raw.replace(/\/+$/, '')}/manifest.json`
  try {
    const url = new URL(raw)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return url.toString()
  } catch {
    return null
  }
}

export function addonHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function joinPath(base: string, path: string): string {
  return `${base}${path.startsWith('/') ? '' : '/'}${path}`
}

/* ---------------------------------------------------------------------------
 * Transport — server proxy first, direct browser fetch as a fallback so the
 * app keeps working on static previews / restricted environments.
 * ------------------------------------------------------------------------ */

const MEMORY = new Map<string, { at: number; value: unknown }>()
const INFLIGHT = new Map<string, Promise<unknown>>()
const TTL = 1000 * 60 * 10

function withTimeout(ms: number): AbortSignal {
  if (typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal) {
    return AbortSignal.timeout(ms)
  }
  const controller = new AbortController()
  setTimeout(() => controller.abort(), ms)
  return controller.signal
}

async function requestJson(base: string, path: string, budget?: number): Promise<unknown> {
  const key = `${base}${path}`
  const cached = MEMORY.get(key)
  if (cached && Date.now() - cached.at < TTL) return cached.value

  const inflight = INFLIGHT.get(key)
  if (inflight) return inflight

  // Catálogo de addon brasileiro costuma montar a lista na hora e passar de
  // 10 s na primeira chamada (o resto vem do cache).
  const isCatalog = path.startsWith('/catalog/')
  const proxyTimeout = budget ?? (isCatalog ? 25000 : 7000)
  const directTimeout = budget ?? (isCatalog ? 22000 : 9000)

  const task = (async () => {
    try {
      const res = await fetch(
        `/api/stremio?u=${encodeURIComponent(base)}&p=${encodeURIComponent(path)}`,
        {
          signal: withTimeout(proxyTimeout),
          headers: { accept: 'application/json' },
        },
      )
      if (!res.ok) throw new Error(`proxy ${res.status}`)
      const data = await res.json()
      MEMORY.set(key, { at: Date.now(), value: data })
      return data
    } catch {
      // Direct call: every Stremio addon is CORS friendly by protocol.
      const res = await fetch(joinPath(base, path), {
        signal: withTimeout(directTimeout),
        headers: { accept: 'application/json' },
      })
      if (!res.ok) throw new Error(`addon ${res.status}`)
      const data = await res.json()
      MEMORY.set(key, { at: Date.now(), value: data })
      return data
    } finally {
      INFLIGHT.delete(key)
    }
  })()

  INFLIGHT.set(key, task)
  return task
}

function isMetaList(value: unknown): value is { metas: MetaPreview[] } {
  if (!value || typeof value !== 'object') return false
  return Array.isArray((value as { metas?: unknown }).metas)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object'
}

/* ---------------------------------------------------------------------------
 * Manifests
 * ------------------------------------------------------------------------ */

const MANIFEST_CACHE = new Map<string, Promise<AddonManifest>>()

export async function getManifest(baseUrl: string): Promise<AddonManifest> {
  const normalized = normalizeAddonUrl(baseUrl) ?? baseUrl
  const cached = MANIFEST_CACHE.get(normalized)
  if (cached) return cached

  const task = (async () => {
    const data = await requestJson(normalized, '/manifest.json')
    if (!isRecord(data) || typeof data.name !== 'string' || typeof data.id !== 'string') {
      throw new Error('Manifest inválido')
    }
    return data as unknown as AddonManifest
  })()

  MANIFEST_CACHE.set(normalized, task)
  task.catch(() => MANIFEST_CACHE.delete(normalized))
  return task
}

export async function hydrateAddons(addons: InstalledAddon[]): Promise<InstalledAddon[]> {
  return Promise.all(
    addons.map(async (addon) => {
      if (addon.manifest) return addon
      try {
        const manifest = await getManifest(addon.url)
        return { ...addon, manifest }
      } catch {
        return addon
      }
    }),
  )
}

function resourceNames(manifest?: AddonManifest): string[] {
  if (!manifest?.resources) return []
  return manifest.resources.map((resource) =>
    typeof resource === 'string' ? resource : resource.name,
  )
}

export function addonSupports(
  addon: InstalledAddon,
  resource: 'catalog' | 'meta' | 'stream' | 'subtitles',
): boolean {
  return resourceNames(addon.manifest).includes(resource)
}

export function isCatalogAddon(addon: InstalledAddon): boolean {
  return !!addon.enabled && !!addon.manifest?.catalogs?.length
}

/* ---------------------------------------------------------------------------
 * Catalogs
 * ------------------------------------------------------------------------ */

const ALLOWED_TYPES: MediaType[] = ['movie', 'series']

/** IDs de anime/terceiros: kitsu, mal, anilist, anidb, tvdb, zintv. */
const ANIME_ID = /^(kitsu|mal|anilist|anidb)[:-]/i
/** IMDb, TMDB e IDs próprios de addons de catálogo. */
const ACCEPTED_ID =
  /^(tt\d{5,}|(tmdb|kitsu|mal|anilist|anidb|tvdb|zintv|xtream|m3u)[-_][\w:-]+|iracematv_[\w:-]+)$/i

/** `anime` é exibido como série, mas continua `anime` na URL do addon. */
export function normalizeMediaType(type: string): MediaType | null {
  if (type === 'movie' || type === 'series') return type
  if (type === 'anime') return 'series'
  return null
}

/** Tipo que o addon espera na rota (`/meta/<type>/<id>`). */
export function apiMediaType(type: MediaType, id: string): string {
  return ANIME_ID.test(id) ? 'anime' : type
}

function cleanMeta(meta: MetaPreview): MetaPreview | null {
  if (!meta || typeof meta.id !== 'string' || typeof meta.name !== 'string') return null
  const type = normalizeMediaType(meta.type as string)
  if (!type) return null
  if (!ACCEPTED_ID.test(meta.id)) return null
  if (isPromoMeta(meta)) return null
  return { ...meta, type }
}

export function dedupeMetas(metas: MetaPreview[]): MetaPreview[] {
  const seen = new Set<string>()
  const out: MetaPreview[] = []
  for (const meta of metas) {
    const clean = cleanMeta(meta)
    if (!clean) continue
    const key = `${clean.type}:${clean.id}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(clean)
  }
  return out
}

interface CatalogRequest {
  addonUrl: string
  type: string
  /** Rota real do addon (ex.: `anime`) quando difere do tipo exibido. */
  apiType?: string
  catalogId: string
  genre?: string
  skip?: number
  search?: string
  extra?: Record<string, string>
}

/* A home monta ~25 prateleiras; sem freio, todas as buscas saem de uma vez e as
   lentas (Iracemaflix monta a lista na hora) estouram o tempo. Aqui no máximo
   quatro catálogos viajam ao mesmo tempo — o resto espera a vez. */
const MAX_PARALLEL_CATALOGS = 6
let runningCatalogs = 0
const catalogQueue: (() => void)[] = []

async function withCatalogSlot<T>(task: () => Promise<T>): Promise<T> {
  if (runningCatalogs >= MAX_PARALLEL_CATALOGS) {
    await new Promise<void>((resolve) => catalogQueue.push(resolve))
  }
  runningCatalogs += 1
  try {
    return await task()
  } finally {
    runningCatalogs -= 1
    const next = catalogQueue.shift()
    if (next) next()
  }
}

export async function fetchCatalog(
  request: CatalogRequest,
  options: { priority?: boolean; budget?: number } = {},
): Promise<MetaPreview[]> {
  // Busca digitada pelo usuário não entra na fila das prateleiras: precisa
  // responder na hora.
  const run = () => loadCatalog(request, options.budget)
  return options.priority ? run() : withCatalogSlot(run)
}

async function loadCatalog(request: CatalogRequest, budget?: number): Promise<MetaPreview[]> {
  const extras: string[] = []
  if (request.genre) extras.push(`genre=${encodeURIComponent(request.genre)}`)
  if (request.search) extras.push(`search=${encodeURIComponent(request.search)}`)
  if (request.extra) {
    for (const [key, value] of Object.entries(request.extra)) {
      extras.push(`${key}=${encodeURIComponent(value)}`)
    }
  }
  if (typeof request.skip === 'number' && request.skip > 0) extras.push(`skip=${request.skip}`)

  const extraPath = extras.length ? `/${extras.join('&')}` : ''
  const path = `/catalog/${request.apiType ?? request.type}/${request.catalogId}${extraPath}.json`
  const data = await requestJson(
    normalizeAddonUrl(request.addonUrl) ?? request.addonUrl,
    path,
    budget,
  )
  if (!isMetaList(data)) return []
  return dedupeMetas(data.metas)
}

export function interleave<T>(a: T[], b: T[], pattern: number[] = [0, 1, 0, 1, 0, 1]): T[] {
  const out: T[] = []
  const queues = [a.slice(), b.slice()]
  let index = 0
  while (queues[0].length || queues[1].length) {
    const queue = queues[pattern[index % pattern.length]] ?? queues[0]
    const pick = queue.length
      ? queue.shift()
      : queues[0].length
        ? queues[0].shift()
        : queues[1].shift()
    if (pick) out.push(pick)
    index += 1
    if (index > 400) break
  }
  return out
}

export interface HomeCatalogOptions {
  addons: InstalledAddon[]
  kids?: boolean
}

const KIDS_BLOCKED = new Set([
  'Horror',
  'Thriller',
  'Crime',
  'War',
  'Documentary',
  'Mystery',
  'Adult',
  'Film-Noir',
])

export function filterForProfile(metas: MetaPreview[], kids?: boolean): MetaPreview[] {
  if (!kids) return metas
  return metas.filter((meta) => {
    const genres = meta.genres ?? meta.genre ?? []
    if (!genres.length) return true
    return !genres.some((genre) => KIDS_BLOCKED.has(genre))
  })
}

export function coreAddonUrl(addons: InstalledAddon[]): string {
  const candidate = addons.find(
    (addon) =>
      addon.enabled &&
      addon.manifest?.catalogs?.some((catalog) => catalog.id === 'top' && catalog.type === 'movie'),
  )
  return candidate?.url ?? CINEMETA_URL
}

function hasCatalog(addon: InstalledAddon, type: string, id: string): boolean {
  return !!addon.manifest?.catalogs?.some((catalog) => catalog.type === type && catalog.id === id)
}

const STREAMING_SHELVES: { key: string; title: string; slug: string; subtitle: string }[] = [
  {
    key: 'streaming-netflix',
    title: 'Netflix',
    slug: 'nfx',
    subtitle: 'Filmes e séries da Netflix, em português',
  },
  {
    key: 'streaming-disney',
    title: 'Disney+',
    slug: 'dnp',
    subtitle: 'Filmes e séries do Disney+, em português',
  },
  {
    key: 'streaming-prime',
    title: 'Prime Video',
    slug: 'prv',
    subtitle: 'Filmes e séries do Prime Video, em português',
  },
  {
    key: 'streaming-max',
    title: 'HBO Max',
    slug: 'mxx',
    subtitle: 'Filmes e séries da HBO Max, em português',
  },
  {
    key: 'streaming-globoplay',
    title: 'Globoplay',
    slug: 'gop',
    subtitle: 'Filmes e séries do Globoplay, em português',
  },
  {
    key: 'streaming-pluto',
    title: 'Pluto TV',
    slug: 'ptv',
    subtitle: 'Filmes e séries da Pluto TV, em português',
  },
]

/** Id do catálogo equivalente no addon "Streaming Catalogs". */
const PLATFORM_CATALOG_ID: Record<string, string> = {
  nfx: 'nfx',
  dnp: 'dnp',
  prv: 'amp',
  mxx: 'hbm',
}

/** Prateleiras extras: novidades, animes da temporada, desenhos e afins. */
const EXTRA_SHELVES: {
  key: string
  title: string
  subtitle?: string
  picks: [string, MediaType, string, string?][]
}[] = [
  {
    key: 'doramas',
    title: 'Doramas',
    subtitle: 'Coreanos, chineses, japoneses e tailandeses — dublados ou legendados',
    picks: [[IRACEMAFLIX_URL, 'series', 'm3u-series', 'Series | Dorama']],
  },
  {
    key: 'novelas',
    title: 'Novelas',
    subtitle: 'Tramas brasileiras, latinas e turcas para maratonar',
    picks: [
      [IRACEMAFLIX_URL, 'series', 'm3u-series', 'Novelas'],
      [IRACEMAFLIX_URL, 'series', 'm3u-series', 'Series | Turcas'],
    ],
  },
  {
    key: 'novidades-cinema',
    title: 'Chegando no cinema',
    subtitle: 'Estreias e lançamentos recentes',
    picks: [[WATCH_ATLAS_URL, 'movie', 'wa-new-releases']],
  },
  {
    key: 'novidades-series',
    title: 'Séries recém-chegadas',
    subtitle: 'Estreias e episódios frescos',
    picks: [
      [WATCH_ATLAS_URL, 'series', 'wa-new-shows'],
      [WATCH_ATLAS_URL, 'series', 'wa-fresh-episodes'],
    ],
  },
  {
    key: 'animes-temporada',
    title: 'Animes da temporada',
    subtitle: 'Episódios novos, dublados ou legendados',
    picks: [
      [ANIME_SEASON_URL, 'series', 'latest_anime_seasons'],
      [ANIME_SEASON_URL, 'movie', 'latest_anime_seasons'],
    ],
  },
  {
    key: 'desenhos-classicos',
    title: 'Desenhos clássicos',
    subtitle: 'Looney Tunes, Hanna-Barbera e companhia',
    picks: [
      [LOONEY_URL, 'movie', 'looney-clasicos'],
      [LOONEY_URL, 'series', 'looney-series'],
    ],
  },
  {
    key: 'animacao-familia',
    title: 'Pixar e Disney',
    subtitle: 'Animação para assistir em família',
    picks: [
      [PIXAR_URL, 'movie', 'pixar-estrenos'],
      [DISNEY_ANIMATION_URL, 'movie', 'disney-animacion'],
    ],
  },
  {
    key: 'mais-baixados',
    title: 'Mais baixados',
    subtitle: 'O que todo mundo está procurando',
    picks: [
      [TORRENT_CATALOGS_URL, 'movie', 'top-movies'],
      [TORRENT_CATALOGS_URL, 'series', 'top-series'],
    ],
  },
]

export function buildHomeRows(addons: InstalledAddon[]): CatalogRow[] {
  const enabled = addons.filter((addon) => addon.enabled && addon.manifest)
  const core = enabled.find((addon) => hasCatalog(addon, 'movie', 'top')) ?? enabled[0]
  const rows: CatalogRow[] = []

  // Prateleiras em português primeiro: addons PT-BR (FenixFlix, Mico-Leão…).
  try {
    for (const addon of enabled) {
      if (addon.lang !== 'pt' || NO_SHELVES.has(addon.url)) continue
      const catalogs = (addon.manifest?.catalogs ?? []).filter(
        (catalog) =>
          ALLOWED_TYPES.includes(catalog.type as MediaType) &&
          !catalog.extraRequired?.length &&
          !catalog.extra?.some((extra) => extra.isRequired),
      )
      for (const catalog of catalogs.slice(0, 2)) {
        rows.push({
          key: `pt-${addonHost(addon.url)}-${catalog.type}-${catalog.id}`,
          title: catalog.name?.trim() || addonLabel(addon),
          subtitle: 'Em português, dublado ou legendado',
          addon: addon.url,
          type: catalog.type as MediaType,
          catalogId: catalog.id,
        })
      }
    }
  } catch {
    // Um addon com manifesto estranho nunca deve derrubar a página inicial.
  }

  // Catálogos por streaming (Disney+, Prime Video, HBO Max). Quem serve a
  // lista brasileira de cada plataforma é o ZinTV BR; aqui filmes e séries
  // entram na mesma prateleira, alternados.
  try {
    for (const shelf of STREAMING_SHELVES) {
      const sources: CatalogSource[] = []
      for (const addon of enabled) {
        const catalogs = addon.manifest?.catalogs ?? []
        const movie = catalogs.find(
          (catalog) => catalog.type === 'movie' && catalog.id.endsWith(`st_${shelf.slug}_movie`),
        )
        const series = catalogs.find(
          (catalog) => catalog.type === 'series' && catalog.id.endsWith(`st_${shelf.slug}_series`),
        )
        if (movie) sources.push({ addon: addon.url, type: 'movie', catalogId: movie.id })
        if (series) sources.push({ addon: addon.url, type: 'series', catalogId: series.id })
        if (sources.length) break
      }
      // Segunda fonte: os catálogos de plataforma do addon "Streaming Catalogs"
      // (Netflix, Disney+, Prime, Max, Apple TV+) servem ids do IMDb e
      // engordam a mesma prateleira quando o ZinTV vem curto.
      const alt = PLATFORM_CATALOG_ID[shelf.slug]
      const extra = enabled.find((addon) => addon.url === STREAMING_CATALOGS_URL)
      if (alt && extra) {
        const catalogs = extra.manifest?.catalogs ?? []
        for (const type of ['movie', 'series'] as MediaType[]) {
          const catalog = catalogs.find((item) => item.type === type && item.id === alt)
          if (catalog) sources.push({ addon: extra.url, type, catalogId: catalog.id })
        }
      }
      if (!sources.length) continue
      const [first] = sources
      rows.push({
        key: shelf.key,
        title: shelf.title,
        subtitle: shelf.subtitle,
        addon: first.addon,
        type: first.type,
        catalogId: first.catalogId,
        sources,
      })
    }
  } catch {
    // catálogo de streaming quebrado não pode derrubar a home
  }

  // Prateleiras extras (só entram as que o addon instalado realmente serve).
  try {
    for (const shelf of EXTRA_SHELVES) {
      const sources: CatalogSource[] = []
      for (const [url, type, catalogId, genre] of shelf.picks) {
        const addon = enabled.find((item) => item.url === url)
        if (!addon) continue
        const catalog = (addon.manifest?.catalogs ?? []).find(
          (item) => item.type === type && item.id === catalogId,
        )
        if (!catalog) continue
        sources.push({ addon: url, type, catalogId, genre })
      }
      if (!sources.length) continue
      const [first] = sources
      rows.push({
        key: shelf.key,
        title: shelf.title,
        subtitle: shelf.subtitle,
        addon: first.addon,
        type: first.type,
        catalogId: first.catalogId,
        genre: first.genre,
        sources,
      })
    }
  } catch {
    // prateleira extra quebrada não pode derrubar a home
  }

  // Uma única prateleira de desenhos e animes: anime (Kitsu) + animação da
  // Cinemeta. O usuário pediu menos seções, então tudo vive numa linha só.
  const animeAddon = enabled.find((addon) =>
    (addon.manifest?.catalogs ?? []).some((catalog) => catalog.type === 'anime'),
  )
  const animeCatalog = (animeAddon?.manifest?.catalogs ?? []).find(
    (catalog) =>
      catalog.type === 'anime' &&
      !catalog.extraRequired?.length &&
      !catalog.extra?.some((extra) => extra.isRequired),
  )
  const coreForToons = enabled.find(
    (addon) => addon.lang !== 'pt' && hasCatalog(addon, 'movie', 'top'),
  )
  const toonSources: CatalogSource[] = []
  if (animeAddon && animeCatalog) {
    toonSources.push({
      addon: animeAddon.url,
      type: 'series',
      apiType: 'anime',
      catalogId: animeCatalog.id,
    })
  }
  if (coreForToons) {
    toonSources.push({
      addon: coreForToons.url,
      type: 'movie',
      catalogId: 'top',
      genre: 'Animation',
    })
  }
  if (toonSources.length) {
    const [first] = toonSources
    rows.push({
      key: 'toons-all',
      title: 'Animes e desenhos',
      subtitle: 'Anime, desenho animado e filmes de animação',
      addon: first.addon,
      type: first.type,
      apiType: first.apiType,
      catalogId: first.catalogId,
      sources: toonSources,
    })
  }

  if (!core) return rows
  const url = core.url

  if (hasCatalog(core, 'movie', 'top')) {
    rows.push({
      key: 'top10',
      title: 'Top 10 filmes hoje',
      addon: url,
      type: 'movie',
      catalogId: 'top',
      ranked: true,
    })
  }
  if (hasCatalog(core, 'series', 'top')) {
    rows.push({
      key: 'series',
      title: 'Séries para maratonar',
      addon: url,
      type: 'series',
      catalogId: 'top',
    })
  }
  if (hasCatalog(core, 'movie', 'imdbRating')) {
    rows.push({
      key: 'featured',
      title: 'Aclamados pela crítica',
      subtitle: 'Seleção com as maiores notas do IMDb',
      addon: url,
      type: 'movie',
      catalogId: 'imdbRating',
    })
  }

  const genres = [
    { genre: 'Action', label: 'Ação e adrenalina' },
    { genre: 'Sci-Fi', label: 'Ficção científica' },
    { genre: 'Thriller', label: 'Suspense que prende' },
    { genre: 'Comedy', label: 'Para rir sem pressa' },
    { genre: 'Horror', label: 'Noites de terror' },
    { genre: 'Documentary', label: 'Histórias reais' },
  ]

  const movieTop = hasCatalog(core, 'movie', 'top')
  if (movieTop) {
    for (const item of genres) {
      rows.push({
        key: `genre-${item.genre}`,
        title: item.label,
        addon: url,
        type: 'movie',
        catalogId: 'top',
        genre: item.genre,
      })
    }
  }

  const currentYear = String(new Date().getFullYear())
  if (hasCatalog(core, 'movie', 'year')) {
    rows.push({
      key: 'new',
      title: `Lançamentos de ${currentYear}`,
      addon: url,
      type: 'movie',
      catalogId: 'year',
      genre: currentYear,
    })
  }

  return rows
}

/* ---------------------------------------------------------------------------
 * Search
 * ------------------------------------------------------------------------ */

function searchableCatalogs(addon: InstalledAddon): CatalogDef[] {
  const catalogs = addon.manifest?.catalogs ?? []
  return catalogs.filter((catalog) => {
    if (!normalizeMediaType(catalog.type)) return false
    const supported = catalog.extraSupported ?? catalog.extra?.map((extra) => extra.name) ?? []
    return supported.includes('search')
  })
}

export async function searchMetas(
  addons: InstalledAddon[],
  query: string,
  typeFilter: 'all' | MediaType = 'all',
  kids = false,
  /** Chamado a cada addon que responde, para a lista ir aparecendo. */
  onPartial?: (metas: MetaPreview[]) => void,
): Promise<MetaPreview[]> {
  const term = query.trim()
  if (term.length < 2) return []

  const requests: Promise<MetaPreview[]>[] = []
  for (const addon of addons) {
    if (!addon.enabled || !addon.manifest) continue
    for (const catalog of searchableCatalogs(addon)) {
      // `anime` é exibido como série; o filtro do app compara o tipo normalizado.
      const type = normalizeMediaType(catalog.type)
      if (!type) continue
      if (typeFilter !== 'all' && type !== typeFilter) continue
      requests.push(
        fetchCatalog(
          {
            addonUrl: addon.url,
            type,
            apiType: catalog.type,
            catalogId: catalog.id,
            search: term,
          },
          // Busca é interativa: fura a fila e não espera 47 s de um addon morto.
          { priority: true, budget: 12000 },
        ).catch(() => [] as MetaPreview[]),
      )
    }
  }

  if (!requests.length) return []

  // Sem `Promise.all`: um addon lento não pode segurar a lista inteira.
  const groups: MetaPreview[][] = []
  let pending = requests.length
  let finished = false
  let resolveAll: (value: MetaPreview[]) => void = () => undefined
  const all = new Promise<MetaPreview[]>((resolve) => {
    resolveAll = resolve
  })

  const build = () => {
    const merged =
      groups.length === 1 ? groups[0] : interleave(groups[0] ?? [], groups.slice(1).flat())
    return filterForProfile(dedupeMetas(merged), kids)
  }
  // Rede de segurança: se algum addon travar além do orçamento, entrega o que já veio.
  const deadline = setTimeout(() => {
    if (finished) return
    finished = true
    resolveAll(build())
  }, 14000)


  requests.forEach((request, index) => {
    void request.then((metas) => {
      groups[index] = metas
      pending -= 1
      if (!finished) {
        const partial = build()
        onPartial?.(partial)
        if (pending === 0) {
          finished = true
          clearTimeout(deadline)
          resolveAll(partial)
        }
      }
    })
  })

  return all
}

/* ---------------------------------------------------------------------------
 * Meta detail & streams
 * ------------------------------------------------------------------------ */

interface MetaResponse {
  meta?: MetaDetail
}

/** Nome comparável: sem acento, sem ano, sem pontuação. */
function comparableTitle(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/**
 * Anime de catálogo Kitsu costuma não trazer `imdb_id`. Sem ele, os addons
 * brasileiros (que respondem por IMDb) nunca são consultados e o título fica
 * só com torrent. Aqui a gente acha o id do IMDb buscando o nome nos addons de
 * catálogo — só aceita quando o nome bate exatamente (o ano desempata
 * remakes homônimos, tipo "Fruits Basket" 2001 x 2019).
 */
export async function resolveImdbId(
  addons: InstalledAddon[],
  type: MediaType,
  name: string,
  year?: string | number,
): Promise<string | null> {
  const wanted = comparableTitle(name)
  if (wanted.length < 3) return null
  const enabled = addons.filter((addon) => addon.enabled && addon.manifest)
  const attempts: Promise<MetaPreview[]>[] = []
  for (const addon of enabled) {
    const catalogs = searchableCatalogs(addon)
    for (const catalog of catalogs) {
      const catalogType = normalizeMediaType(catalog.type)
      if (!catalogType) continue
      attempts.push(
        fetchCatalog({
          addonUrl: addon.url,
          type: catalogType,
          apiType: catalog.type,
          catalogId: catalog.id,
          search: name,
        }).then((metas) => metas.filter((meta) => normalizeMediaType(meta.type) === type)),
      )
      if (attempts.length >= 6) break
    }
    if (attempts.length >= 6) break
  }
  if (!attempts.length) return null
  const lists = await Promise.all(attempts.map((task) => task.catch(() => [] as MetaPreview[])))
  const wantedYear = String(year ?? '').match(/\d{4}/)?.[0] ?? ''
  let fallback: string | null = null
  for (const list of lists) {
    for (const meta of list) {
      if (!/^tt\d+/.test(meta.id)) continue
      if (comparableTitle(meta.name) !== wanted) continue
      const metaYear = `${meta.year ?? ''} ${meta.releaseInfo ?? ''}`.match(/\d{4}/)?.[0] ?? ''
      if (!wantedYear || metaYear === wantedYear) return meta.id
      if (!fallback) fallback = meta.id
    }
  }
  return fallback
}

/**
 * Addon que declara o prefixo do id (xtream-, zintv:, kitsu:…) responde esse
 * título; os outros só dariam 404. Consultar na ordem certa evita 30 idas e
 * vindas antes de achar a meta.
 */
function prefersId(addon: InstalledAddon, id: string): boolean {
  const manifest = addon.manifest
  if (!manifest) return false
  const prefixes = [
    ...(manifest.idPrefixes ?? []),
    ...(manifest.resources ?? []).flatMap((resource) =>
      typeof resource === 'object' && Array.isArray(resource.idPrefixes)
        ? resource.idPrefixes
        : [],
    ),
  ]
  return prefixes.some((prefix) => typeof prefix === 'string' && prefix && id.startsWith(prefix))
}

function matchingFirst<T extends InstalledAddon>(addons: T[], id: string): T[] {
  return [...addons].sort((a, b) => Number(prefersId(b, id)) - Number(prefersId(a, id)))
}

/** Alguns addons respondem 200 com `meta.name` de erro em vez de 404. */
function looksLikeErrorText(value: string): boolean {
  return /error getting|please try again|try again later|failed to (fetch|load)|internal server error|não encontrad|erro ao carregar/i.test(
    value,
  )
}

export async function fetchMeta(
  addons: InstalledAddon[],
  type: MediaType,
  id: string,
): Promise<MetaDetail | null> {
  const enabled = addons.filter(
    (addon) => addon.enabled && addon.manifest && addonSupports(addon, 'meta'),
  )
  const attempts = enabled.length
    ? matchingFirst(enabled, id)
    : [{ url: CINEMETA_URL, enabled: true, manifest: undefined }]

  for (const addon of attempts) {
    try {
      const data = await requestJson(
        normalizeAddonUrl(addon.url) ?? addon.url,
        `/meta/${apiMediaType(type, id)}/${id}.json`,
      )
      const meta = isRecord(data) ? (data as MetaResponse).meta : undefined
      if (meta && typeof meta.name === 'string' && !looksLikeErrorText(meta.name)) {
        return { ...meta, type }
      }
    } catch {
      /* try next addon */
    }
  }
  return null
}

export interface SubtitleTrack {
  id: string
  url: string
  lang: string
  addonName: string
}

interface SubtitleResponse {
  subtitles?: { id?: string; url?: string; lang?: string }[]
}

/**
 * Legendas vêm de addons com o recurso `subtitles` (OpenSubtitles v3 é o
 * padrão). O player converte o .srt em WebVTT na hora de exibir.
 */
export async function fetchSubtitles(
  addons: InstalledAddon[],
  type: MediaType,
  id: string,
  season?: number,
  episode?: number,
): Promise<SubtitleTrack[]> {
  const enabled = addons.filter(
    (addon) => addon.enabled && addon.manifest && addonSupports(addon, 'subtitles'),
  )
  if (!enabled.length) return []

  const animeId = ANIME_ID.test(id)
  const videoId =
    type === 'series' && typeof season === 'number' && typeof episode === 'number'
      ? // Addons de anime usam `kitsu:ID:EPISÓDIO` (sem temporada na URL).
        animeId
        ? `${id}:${episode}`
        : `${id}:${season}:${episode}`
      : id

  const groups = await Promise.all(
    enabled.map(async (addon) => {
      try {
        const data = await requestJson(
          normalizeAddonUrl(addon.url) ?? addon.url,
          `/subtitles/${apiMediaType(type, id)}/${encodeURIComponent(videoId).replace(/%3A/gi, ':')}.json`,
        )
        const list = isRecord(data) ? (data as SubtitleResponse).subtitles : undefined
        if (!Array.isArray(list)) return []
        return list
          .filter(
            (item): item is { id?: string; url: string; lang?: string } =>
              typeof item?.url === 'string',
          )
          .map((item, index) => ({
            id: `${addon.url}:${item.id ?? index}`,
            url: item.url,
            lang: (item.lang ?? 'en').toLowerCase(),
            addonName: addonLabel(addon),
          }))
      } catch {
        return []
      }
    }),
  )

  // Português primeiro, depois inglês, depois o resto; sem duplicatas de URL.
  const seen = new Set<string>()
  return groups
    .flat()
    .filter((track) => {
      if (seen.has(track.url)) return false
      seen.add(track.url)
      return true
    })
    .sort((a, b) => {
      const weight = (lang: string) => (lang.startsWith('pt') ? 0 : lang.startsWith('en') ? 1 : 2)
      return weight(a.lang) - weight(b.lang)
    })
}

export interface StreamGroup {
  addonName: string
  addonUrl: string
  streams: Stream[]
  error?: string
}

export async function fetchStreams(
  addons: InstalledAddon[],
  type: MediaType,
  id: string,
  season?: number,
  episode?: number,
): Promise<StreamGroup[]> {
  const enabled = addons.filter(
    (addon) => addon.enabled && addon.manifest && addonSupports(addon, 'stream'),
  )
  if (!enabled.length) return []

  const animeId = ANIME_ID.test(id)
  const videoId =
    type === 'series' && typeof season === 'number' && typeof episode === 'number'
      ? // Addons de anime usam `kitsu:ID:EPISÓDIO` (sem temporada na URL).
        animeId
        ? `${id}:${episode}`
        : `${id}:${season}:${episode}`
      : id

  // Cada addon tem um teto próprio: um addon lento não segura o painel todo.
  const deadline = <T>(task: Promise<T>, fallback: T, ms = 9000): Promise<T> =>
    Promise.race([
      task,
      new Promise<T>((resolve) => {
        setTimeout(() => resolve(fallback), ms)
      }),
    ])

  return Promise.all(
    matchingFirst(enabled, id).map((addon) =>
      deadline(
        (async () => {
          try {
            const data = await requestJson(
              normalizeAddonUrl(addon.url) ?? addon.url,
              `/stream/${apiMediaType(type, id)}/${encodeURIComponent(videoId).replace(/%3A/gi, ':')}.json`,
            )
            const streams =
              isRecord(data) && Array.isArray((data as { streams?: Stream[] }).streams)
                ? ((data as { streams: Stream[] }).streams ?? [])
                : []
            return {
              addonName: addonLabel(addon),
              addonUrl: addon.url,
              streams,
            }
          } catch (error) {
            return {
              addonName: addonLabel(addon),
              addonUrl: addon.url,
              streams: [],
              error: error instanceof Error ? error.message : 'Falha ao consultar',
            }
          }
        })(),
        { addonName: addonLabel(addon), addonUrl: addon.url, streams: [] },
      ),
    ),
  )
}

/* ---------------------------------------------------------------------------
 * Series helpers
 * ------------------------------------------------------------------------ */

export function groupSeasons(videos?: Video[]): { season: number; episodes: Video[] }[] {
  if (!videos?.length) return []
  const map = new Map<number, Video[]>()
  for (const video of videos) {
    if (typeof video.season !== 'number') continue
    if (video.season === 0) continue // skip specials in the main list
    const list = map.get(video.season) ?? []
    list.push(video)
    map.set(video.season, list)
  }
  return [...map.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([season, episodes]) => ({
      season,
      episodes: episodes.sort(
        (a, b) => (a.episode ?? a.number ?? 0) - (b.episode ?? b.number ?? 0),
      ),
    }))
}

export function episodeLabel(episode: Video): string {
  const number = episode.episode ?? episode.number
  return typeof number === 'number' ? `EP ${String(number).padStart(2, '0')}` : 'EP'
}

export function trailerFor(meta: MetaDetail): string | null {
  const fromStreams = meta.trailerStreams?.find((trailer) => !!trailer.ytId)?.ytId
  if (fromStreams) return fromStreams
  const fromTrailers = meta.trailers?.find(
    (trailer) => trailer.type === 'Trailer' && !!trailer.source,
  )
  return fromTrailers?.source ?? null
}

export function addonAccent(seed: string): string {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 33 + seed.charCodeAt(i)) % 360
  // Muted, film-still tints instead of saturated UI colors.
  const hue = hash
  return `linear-gradient(145deg, hsl(${hue} 16% 26%) 0%, hsl(${(hue + 26) % 360} 18% 17%) 100%)`
}
