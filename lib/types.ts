export type MediaType = 'movie' | 'series'

export type ExtraValue = string | number | boolean

export interface CatalogDef {
  type: string
  id: string
  name?: string
  genres?: string[]
  extra?: { name: string; options?: string[]; isRequired?: boolean }[]
  extraSupported?: string[]
  extraRequired?: string[]
}

export interface AddonResource {
  name: string
  types?: string[]
  idPrefixes?: string[] | null
}

export interface AddonManifest {
  id: string
  version?: string
  name: string
  description?: string
  logo?: string
  background?: string
  types?: string[]
  resources?: (string | AddonResource)[]
  catalogs?: CatalogDef[]
  idPrefixes?: string[]
  behaviorHints?: Record<string, unknown>
}

export interface TrailerRef {
  title?: string
  ytId: string
}

export interface MetaPreview {
  id: string
  type: MediaType
  name: string
  poster?: string
  background?: string
  logo?: string
  description?: string
  releaseInfo?: string
  year?: string
  imdbRating?: string
  genres?: string[]
  genre?: string[]
  runtime?: string
  cast?: string[]
  director?: string[]
  country?: string
  awards?: string
  released?: string
  slug?: string
  trailers?: { source: string; type: string }[]
  trailerStreams?: TrailerRef[]
  behaviorHints?: { defaultVideoId?: string; hasScheduledVideos?: boolean }
  videos?: Video[]
}

export interface Video {
  id: string
  title?: string
  name?: string
  season?: number
  episode?: number
  number?: number
  released?: string
  overview?: string
  thumbnail?: string
  runtime?: string
  /** Addons de anime mapeiam cada episódio para o episódio do IMDb. */
  imdb_id?: string
  imdbSeason?: number
  imdbEpisode?: number
}

export interface MetaDetail extends MetaPreview {
  videos?: Video[]
  writer?: string[]
  website?: string
  moviedb_id?: number
  /** ID do IMDb quando o metadado vem de outro catálogo (TMDB, TVDB…). */
  imdb_id?: string
  behaviorHints?: { defaultVideoId?: string; hasScheduledVideos?: boolean }
  popularity?: number
  links?: { name: string; category: string; url: string }[]
}

export interface Stream {
  name?: string
  title?: string
  description?: string
  url?: string
  ytId?: string
  externalUrl?: string
  infoHash?: string
  fileIdx?: number
  behaviorHints?: {
    notWebReady?: boolean
    bingeGroup?: string
    videoHash?: string
    filename?: string
  }
  addonName?: string
  addonLogo?: string
}

export interface InstalledAddon {
  url: string
  enabled: boolean
  required?: boolean
  manifest?: AddonManifest
  /** Nome curto escolhido pelo Sessão quando o manifesto é genérico. */
  nickname?: string
  /** Idioma predominante do conteúdo entregue pelo addon. */
  lang?: 'pt' | 'en'
}

export interface LibraryItem {
  id: string
  type: MediaType
  name: string
  poster?: string
  background?: string
  year?: string
  imdbRating?: string
  runtime?: string
  genres?: string[]
  addedAt: number
}

export interface ProgressItem {
  key: string
  id: string
  type: MediaType
  name: string
  poster?: string
  background?: string
  season?: number
  episode?: number
  episodeName?: string
  position: number
  duration: number
  updatedAt: number
}

export interface Profile {
  id: string
  name: string
  avatar: string
  color: string
  kids: boolean
  createdAt: number
  /** Perfil temporário de convidado: nada do que ele faz é salvo no dispositivo. */
  guest?: boolean
}

export interface Settings {
  autoplayTrailers: boolean
  reduceMotion: boolean
  titleLanguage: 'pt-BR' | 'en'
}

export interface Toast {
  id: string
  title: string
  description?: string
  tone?: 'default' | 'success' | 'error'
}

/** Uma fonte de catálogo (addon + tipo + id) usada para montar uma prateleira. */
export interface CatalogSource {
  addon: string
  type: MediaType
  apiType?: string
  catalogId: string
  genre?: string
}

export interface CatalogRow {
  key: string
  title: string
  subtitle?: string
  addon: string
  type: MediaType
  /** Tipo real na URL do addon (ex.: `anime`), quando difere do tipo exibido. */
  apiType?: string
  catalogId: string
  genre?: string
  ranked?: boolean
  /** Quando presente, a prateleira junta esses catálogos em vez de usar um só. */
  sources?: CatalogSource[]
}
