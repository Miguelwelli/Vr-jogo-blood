'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  DEFAULT_ADDONS,
  FROSTSTREAM_URL,
  VEYRA_URL,
  getManifest,
  normalizeAddonUrl,
} from './addons'
import type { SourceStats } from './sources'
import type {
  InstalledAddon,
  LibraryItem,
  MetaPreview,
  Profile,
  ProgressItem,
  Settings,
} from './types'

const STORAGE_KEY = 'sessao:state:v1'

/** Incrementar reaplica o kit inicial apenas para quem nunca recebeu esta versão. */
const SEED_VERSION = 15

export const AVATAR_VARIANTS = ['sol', 'lua', 'onda', 'prisma', 'folha', 'fita'] as const
export type AvatarVariant = (typeof AVATAR_VARIANTS)[number]

export const PROFILE_COLORS = [
  { id: 'amber', label: 'Âmbar', from: '#F2B35C', to: '#B4601C' },
  { id: 'rose', label: 'Rosé', from: '#EFA6A0', to: '#8C3A4D' },
  { id: 'jade', label: 'Jade', from: '#9FD8BF', to: '#2F6B5A' },
  { id: 'azul', label: 'Azul', from: '#A9C3F0', to: '#33507F' },
  { id: 'lilas', label: 'Lilás', from: '#C6B4E8', to: '#5B4A87' },
  { id: 'areia', label: 'Areia', from: '#E3D6BC', to: '#8A7452' },
] as const

const DEFAULT_SETTINGS: Settings = {
  autoplayTrailers: true,
  reduceMotion: false,
  titleLanguage: 'pt-BR',
}

interface PersistedState {
  profiles: Profile[]
  activeProfileId: string | null
  library: Record<string, LibraryItem[]>
  progress: Record<string, ProgressItem[]>
  searches: Record<string, string[]>
  addons: InstalledAddon[]
  settings: Settings
  /** Desempenho medido de cada servidor de vídeo (acertos x falhas). */
  sources: SourceStats
  /** Versão do kit inicial de addons já aplicada neste dispositivo. */
  seed?: number
  /** Sessão de convidado: não é gravada e cai ao recarregar. */
  guest?: boolean
}

interface StoreValue extends PersistedState {
  hydrated: boolean
  profile: Profile | null
  createProfile: (data: { name: string; avatar: string; color: string; kids: boolean }) => Profile
  updateProfile: (id: string, patch: Partial<Omit<Profile, 'id'>>) => void
  deleteProfile: (id: string) => void
  selectProfile: (id: string) => void
  /** Entra sem perfil: navega e assiste, mas lista/histórico não são salvos. */
  enterGuest: () => void
  isGuest: boolean
  signOut: () => void
  toggleLibrary: (meta: MetaPreview) => boolean
  isInLibrary: (type: string, id: string) => boolean
  removeFromLibrary: (type: string, id: string) => void
  recordProgress: (item: Omit<ProgressItem, 'key' | 'updatedAt'>) => void
  removeProgress: (key: string) => void
  addRecentSearch: (term: string) => void
  removeRecentSearch: (term: string) => void
  clearSearches: () => void
  installAddon: (input: string) => Promise<{ ok: boolean; message: string }>
  removeAddon: (url: string) => void
  toggleAddon: (url: string) => void
  refreshAddon: (url: string) => Promise<boolean>
  updateSettings: (patch: Partial<Settings>) => void
  /** Registra se uma fonte abriu ou travou, para o play escolher melhor na próxima. */
  recordSource: (host: string, result: 'ok' | 'fail') => void
  resetAll: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

/** Só o necessário para desenhar um card: o Set da lista e as ações. Assim o
 * card não re-renderiza a cada 5 s quando o progresso do player é salvo. */
interface StoreActions {
  hasProfile: boolean
  toggleLibrary: StoreValue['toggleLibrary']
  recordProgress: StoreValue['recordProgress']
  removeProgress: StoreValue['removeProgress']
  addRecentSearch: StoreValue['addRecentSearch']
  removeRecentSearch: StoreValue['removeRecentSearch']
  clearSearches: StoreValue['clearSearches']
}

const LibrarySetContext = createContext<Set<string>>(new Set())
const StoreActionsContext = createContext<StoreActions | null>(null)

function freshState(): PersistedState {
  return {
    profiles: [],
    activeProfileId: null,
    library: {},
    progress: {},
    searches: {},
    addons: DEFAULT_ADDONS.map((addon) => ({ ...addon })),
    settings: { ...DEFAULT_SETTINGS },
    sources: {},
    seed: SEED_VERSION,
    guest: false,
  }
}

/** Perfil virtual usado no modo convidado — nunca entra na lista de perfis. */
export const GUEST_ID = 'guest'
export const GUEST_PROFILE: Profile = {
  id: GUEST_ID,
  name: 'Convidado',
  avatar: 'fita',
  color: 'areia',
  kids: false,
  createdAt: 0,
  guest: true,
}

function seedAddons(addons: InstalledAddon[], applied: number): InstalledAddon[] {
  // v11: FrostStream só entrega fonte com conta no site — sai do kit inicial.
  // v12: entram os dez addons de desenhos e animes (Anime Kitsu, HdHub, ZinTV…).
  // v13: o Veyra sai do kit (sem instalação/config ele só devolve link do site).
  // v14: entram catálogos extras (novidades, animes da temporada, desenhos,
  //       plataformas) e a fonte PT-BR PleiadesStream.
  // v15: entra o Iracemaflix, que serve as prateleiras de doramas e novelas.
  const base =
    applied > 0 && applied < 11
      ? addons.filter((addon) => addon.url !== FROSTSTREAM_URL)
      : applied > 0 && applied < 13
        ? addons.filter((addon) => addon.url !== VEYRA_URL)
        : addons
  const withMeta = base.map((addon) => {
    const preset = DEFAULT_ADDONS.find((item) => item.url === addon.url)
    if (!preset) return addon
    return {
      ...addon,
      nickname: addon.nickname ?? preset.nickname,
      lang: addon.lang ?? preset.lang,
    }
  })
  if (applied >= SEED_VERSION) return withMeta
  const installed = new Set(withMeta.map((addon) => addon.url))
  return [
    ...withMeta,
    ...DEFAULT_ADDONS.filter((addon) => !installed.has(addon.url)).map((addon) => ({ ...addon })),
  ]
}

function readState(): PersistedState {
  if (typeof window === 'undefined') return freshState()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return freshState()
    const parsed = JSON.parse(raw) as Partial<PersistedState>
    return {
      ...freshState(),
      ...parsed,
      profiles: Array.isArray(parsed.profiles) ? parsed.profiles : [],
      addons: seedAddons(
        Array.isArray(parsed.addons) && parsed.addons.length
          ? parsed.addons
          : DEFAULT_ADDONS.map((addon) => ({ ...addon })),
        typeof parsed.seed === 'number' ? parsed.seed : 0,
      ),
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      sources:
        parsed.sources && typeof parsed.sources === 'object'
          ? (parsed.sources as SourceStats)
          : {},
      seed: SEED_VERSION,
      guest: false,
    }
  } catch {
    return freshState()
  }
}

/** Cópia do mapa de dados por perfil sem a sessão de convidado. */
function withoutGuest<T>(bucket: Record<string, T>): Record<string, T> {
  if (!(GUEST_ID in bucket)) return bucket
  const copy = { ...bucket }
  delete copy[GUEST_ID]
  return copy
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID().slice(0, 8)
  }
  return Math.random().toString(36).slice(2, 10)
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(freshState)
  const [hydrated, setHydrated] = useState(false)
  const hydratedAddons = useRef(false)

  useEffect(() => {
    setState(readState())
    setHydrated(true)
  }, [])

  // Persist on change (debounced).
  useEffect(() => {
    if (!hydrated) return
    const timer = window.setTimeout(() => {
      try {
        // Convidado é sessão: some ao recarregar, junto com o que ele fez.
        const persisted: PersistedState = { ...state, guest: false }
        if (state.guest) {
          persisted.activeProfileId = null
          persisted.library = withoutGuest(state.library)
          persisted.progress = withoutGuest(state.progress)
          persisted.searches = withoutGuest(state.searches)
        }
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted))
      } catch {
        /* storage may be full or disabled */
      }
    }, 220)
    return () => window.clearTimeout(timer)
  }, [state, hydrated])

  // Resolve manifests for installed addons once.
  useEffect(() => {
    if (!hydrated || hydratedAddons.current) return
    hydratedAddons.current = true
    const missing = state.addons.filter((addon) => !addon.manifest)
    if (!missing.length) return
    let cancelled = false
    // Hydrate independently so a slow addon never blocks the rest.
    missing.forEach((addon) => {
      void getManifest(addon.url)
        .then((manifest) => {
          if (cancelled) return
          setState((prev) => ({
            ...prev,
            addons: prev.addons.map((item) =>
              item.url === addon.url ? { ...item, manifest } : item,
            ),
          }))
        })
        .catch(() => undefined)
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated])

  const profile = useMemo(
    () =>
      state.guest
        ? GUEST_PROFILE
        : (state.profiles.find((item) => item.id === state.activeProfileId) ?? null),
    [state.guest, state.profiles, state.activeProfileId],
  )

  const currentLibrary = useMemo(
    () => (profile ? (state.library[profile.id] ?? []) : []),
    [profile, state.library],
  )

  const createProfile = useCallback<StoreValue['createProfile']>((data) => {
    const newProfile: Profile = {
      id: makeId(),
      name: data.name.trim() || 'Perfil',
      avatar: data.avatar,
      color: data.color,
      kids: data.kids,
      createdAt: Date.now(),
    }
    setState((prev) => ({
      ...prev,
      profiles: [...prev.profiles, newProfile],
      activeProfileId: newProfile.id,
      library: { ...prev.library, [newProfile.id]: [] },
      progress: { ...prev.progress, [newProfile.id]: [] },
      searches: { ...prev.searches, [newProfile.id]: [] },
      guest: false,
    }))
    return newProfile
  }, [])

  const updateProfile = useCallback<StoreValue['updateProfile']>((id, patch) => {
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }))
  }, [])

  const deleteProfile = useCallback<StoreValue['deleteProfile']>((id) => {
    setState((prev) => {
      const library = { ...prev.library }
      const progress = { ...prev.progress }
      const searches = { ...prev.searches }
      delete library[id]
      delete progress[id]
      delete searches[id]
      return {
        ...prev,
        profiles: prev.profiles.filter((item) => item.id !== id),
        activeProfileId: prev.activeProfileId === id ? null : prev.activeProfileId,
        library,
        progress,
        searches,
      }
    })
  }, [])

  const selectProfile = useCallback<StoreValue['selectProfile']>((id) => {
    setState((prev) => ({ ...prev, activeProfileId: id, guest: false }))
  }, [])

  const enterGuest = useCallback(() => {
    setState((prev) => ({ ...prev, activeProfileId: null, guest: true }))
  }, [])

  const signOut = useCallback(() => {
    // Sair do convidado joga fora o que ele fez na sessão.
    setState((prev) => {
      if (!prev.guest) return { ...prev, activeProfileId: null }
      const library = { ...prev.library }
      const progress = { ...prev.progress }
      const searches = { ...prev.searches }
      delete library[GUEST_ID]
      delete progress[GUEST_ID]
      delete searches[GUEST_ID]
      return { ...prev, activeProfileId: null, guest: false, library, progress, searches }
    })
  }, [])

  const toggleLibrary = useCallback<StoreValue['toggleLibrary']>(
    (meta) => {
      if (!profile) return false
      const exists = currentLibrary.some((item) => item.id === meta.id && item.type === meta.type)
      setState((prev) => {
        const list = prev.library[profile.id] ?? []
        const next = exists
          ? list.filter((item) => !(item.id === meta.id && item.type === meta.type))
          : [
              {
                id: meta.id,
                type: meta.type,
                name: meta.name,
                poster: meta.poster,
                background: meta.background,
                year: meta.year ?? meta.releaseInfo,
                imdbRating: meta.imdbRating,
                runtime: meta.runtime,
                genres: meta.genres ?? meta.genre,
                addedAt: Date.now(),
              },
              ...list,
            ]
        return { ...prev, library: { ...prev.library, [profile.id]: next } }
      })
      return !exists
    },
    [profile, currentLibrary],
  )

  const isInLibrary = useCallback<StoreValue['isInLibrary']>(
    (type, id) => currentLibrary.some((item) => item.id === id && item.type === type),
    [currentLibrary],
  )

  const removeFromLibrary = useCallback<StoreValue['removeFromLibrary']>(
    (type, id) => {
      if (!profile) return
      setState((prev) => ({
        ...prev,
        library: {
          ...prev.library,
          [profile.id]: (prev.library[profile.id] ?? []).filter(
            (item) => !(item.id === id && item.type === type),
          ),
        },
      }))
    },
    [profile],
  )

  const recordProgress = useCallback<StoreValue['recordProgress']>(
    (item) => {
      if (!profile) return
      setState((prev) => {
        const key = `${item.type}:${item.id}${item.season !== undefined ? `:${item.season}:${item.episode}` : ''}`
        const list = prev.progress[profile.id] ?? []
        const current = list.find((entry) => entry.key === key)
        // O player salva a cada poucos segundos: ignora oscilações de <3 s para
        // não re-renderizar a árvore inteira à toa.
        if (
          current &&
          Math.abs(current.position - item.position) < 3 &&
          current.duration === item.duration &&
          Date.now() - current.updatedAt < 5000
        ) {
          return prev
        }
        const rest = list.filter((entry) => entry.key !== key)
        return {
          ...prev,
          progress: {
            ...prev.progress,
            [profile.id]: [{ ...item, key, updatedAt: Date.now() }, ...rest].slice(0, 60),
          },
        }
      })
    },
    [profile],
  )

  const removeProgress = useCallback<StoreValue['removeProgress']>(
    (key) => {
      if (!profile) return
      setState((prev) => ({
        ...prev,
        progress: {
          ...prev.progress,
          [profile.id]: (prev.progress[profile.id] ?? []).filter((item) => item.key !== key),
        },
      }))
    },
    [profile],
  )

  const addRecentSearch = useCallback<StoreValue['addRecentSearch']>(
    (term) => {
      const value = term.trim()
      if (!profile || value.length < 2) return
      setState((prev) => {
        const list = prev.searches[profile.id] ?? []
        const next = [
          value,
          ...list.filter((item) => item.toLowerCase() !== value.toLowerCase()),
        ].slice(0, 8)
        return { ...prev, searches: { ...prev.searches, [profile.id]: next } }
      })
    },
    [profile],
  )

  const removeRecentSearch = useCallback<StoreValue['removeRecentSearch']>(
    (term) => {
      if (!profile) return
      setState((prev) => {
        const list = prev.searches[profile.id] ?? []
        return {
          ...prev,
          searches: {
            ...prev.searches,
            [profile.id]: list.filter((item) => item.toLowerCase() !== String(term).toLowerCase()),
          },
        }
      })
    },
    [profile],
  )

  const clearSearches = useCallback(() => {
    if (!profile) return
    setState((prev) => ({ ...prev, searches: { ...prev.searches, [profile.id]: [] } }))
  }, [profile])

  const installAddon = useCallback<StoreValue['installAddon']>(
    async (input) => {
      const url = normalizeAddonUrl(input)
      if (!url) return { ok: false, message: 'Informe uma URL de addon válida.' }

      if (state.addons.some((addon) => addon.url === url)) {
        return { ok: false, message: 'Esse addon já está instalado.' }
      }

      try {
        const manifest = await getManifest(url)
        setState((prev) => ({
          ...prev,
          addons: [...prev.addons, { url, enabled: true, manifest }],
        }))
        return { ok: true, message: `${manifest.name} instalado.` }
      } catch {
        return { ok: false, message: 'Não foi possível ler o manifest desse addon.' }
      }
    },
    [state.addons],
  )

  const removeAddon = useCallback<StoreValue['removeAddon']>((url) => {
    setState((prev) => ({
      ...prev,
      addons: prev.addons.filter((addon) => addon.url !== url || addon.required),
    }))
  }, [])

  const toggleAddon = useCallback<StoreValue['toggleAddon']>((url) => {
    setState((prev) => ({
      ...prev,
      addons: prev.addons.map((addon) =>
        addon.url === url && !addon.required ? { ...addon, enabled: !addon.enabled } : addon,
      ),
    }))
  }, [])

  const refreshAddon = useCallback<StoreValue['refreshAddon']>(async (url) => {
    try {
      const manifest = await getManifest(url)
      setState((prev) => ({
        ...prev,
        addons: prev.addons.map((addon) => (addon.url === url ? { ...addon, manifest } : addon)),
      }))
      return true
    } catch {
      return false
    }
  }, [])

  const updateSettings = useCallback<StoreValue['updateSettings']>((patch) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }))
  }, [])

  const recordSource = useCallback<StoreValue['recordSource']>((host, result) => {
    if (!host || host === 'desconhecido') return
    setState((prev) => {
      const current = prev.sources[host] ?? { ok: 0, fail: 0 }
      const next =
        result === 'ok'
          ? { ok: Math.min(20, current.ok + 1), fail: Math.max(0, current.fail - 1) }
          : { ok: current.ok, fail: Math.min(20, current.fail + 1) }
      return { ...prev, sources: { ...prev.sources, [host]: next } }
    })
  }, [])

  const resetAll = useCallback(() => {
    if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY)
    setState(freshState())
  }, [])

  const librarySet = useMemo(
    () => new Set(currentLibrary.map((item) => `${item.type}:${item.id}`)),
    [currentLibrary],
  )

  const actions = useMemo<StoreActions>(
    () => ({
      hasProfile: Boolean(profile),
      toggleLibrary,
      recordProgress,
      removeProgress,
      addRecentSearch,
      removeRecentSearch,
      clearSearches,
    }),
    [
      profile,
      toggleLibrary,
      recordProgress,
      removeProgress,
      addRecentSearch,
      removeRecentSearch,
      clearSearches,
    ],
  )

  const value: StoreValue = useMemo(() => ({
    ...state,
    hydrated,
    profile,
    createProfile,
    updateProfile,
    deleteProfile,
    selectProfile,
    enterGuest,
    isGuest: Boolean(state.guest),
    signOut,
    toggleLibrary,
    isInLibrary,
    removeFromLibrary,
    recordProgress,
    removeProgress,
    addRecentSearch,
    removeRecentSearch,
    clearSearches,
    installAddon,
    removeAddon,
    toggleAddon,
    refreshAddon,
    updateSettings,
    recordSource,
    resetAll,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [state, hydrated, profile, librarySet])

  return (
    <StoreContext.Provider value={value}>
      <StoreActionsContext.Provider value={actions}>
        <LibrarySetContext.Provider value={librarySet}>{children}</LibrarySetContext.Provider>
      </StoreActionsContext.Provider>
    </StoreContext.Provider>
  )
}

export function useLibrarySet(): Set<string> {
  return useContext(LibrarySetContext)
}

export function useStoreActions(): StoreActions {
  const context = useContext(StoreActionsContext)
  if (!context) throw new Error('useStoreActions precisa estar dentro de StoreProvider')
  return context
}

export function useStore(): StoreValue {
  const context = useContext(StoreContext)
  if (!context) throw new Error('useStore precisa estar dentro de StoreProvider')
  return context
}

export function useProfileProgress(): ProgressItem[] {
  const { profile, progress } = useStore()
  return useMemo(() => (profile ? (progress[profile.id] ?? []) : []), [profile, progress])
}

export function useProfileLibrary(): LibraryItem[] {
  const { profile, library } = useStore()
  return useMemo(() => (profile ? (library[profile.id] ?? []) : []), [profile, library])
}
