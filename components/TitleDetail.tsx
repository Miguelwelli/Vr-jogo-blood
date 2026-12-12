'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Link2,
  Play,
  Plus,
  RefreshCw,
  Server,
  Star,
  Tv,
} from 'lucide-react'
import { Artwork, ArtworkWide } from './Poster'
import { Row, ScrollRow, PosterCard } from './TitleRow'
import { StreamSheet } from './StreamSheet'
import { TrailerModal } from './Modals'
import { useToast } from './Toast'
import { useStore, useProfileProgress } from '@/lib/store'
import { useAsync } from '@/lib/hooks'
import {
  addonLabel,
  addonSupports,
  coreAddonUrl,
  episodeLabel,
  fetchCatalog,
  fetchMeta,
  groupSeasons,
  trailerFor,
} from '@/lib/addons'
import { cn, formatRuntime, genrePt, genresOf, ratingOf, yearOf } from '@/lib/utils'
import type { MediaType, MetaDetail, MetaPreview } from '@/lib/types'

interface TitleDetailProps {
  type: MediaType
  id: string
}

export function TitleDetail({ type, id }: TitleDetailProps) {
  const router = useRouter()
  const params = useSearchParams()
  const { addons, profile, isInLibrary, toggleLibrary } = useStore()
  const progress = useProfileProgress()
  const { push } = useToast()

  const signature = addons
    .map((addon) => `${addon.url}:${addon.enabled}:${!!addon.manifest}`)
    .join('|')
  const metaState = useAsync(() => fetchMeta(addons, type, id), [signature, type, id])
  const meta = metaState.data

  const [sheetOpen, setSheetOpen] = useState(false)
  const [selected, setSelected] = useState<{
    season?: number
    episode?: number
    episodeName?: string
    imdbId?: string
    imdbSeason?: number
    imdbEpisode?: number
  }>({})
  const [trailerOpen, setTrailerOpen] = useState(false)
  const [season, setSeason] = useState<number | null>(null)
  const autoOpened = useRef(false)

  const seasons = useMemo(() => groupSeasons(meta?.videos), [meta])
  const watched = useMemo(
    () =>
      new Set(
        progress
          .filter((item) => item.id === id && item.season !== undefined)
          .map((item) => item.key),
      ),
    [progress, id],
  )

  useEffect(() => {
    if (seasons.length && season === null) setSeason(seasons[0].season)
  }, [seasons, season])

  useEffect(() => {
    if (meta?.name) document.title = `${meta.name} · Sessão`
  }, [meta?.name])

  // Addons de anime (Kitsu) numeram temporadas por conta própria; quando o
  // episódio traz o par do IMDb, usamos ele para consultar as fontes.
  const imdbHintFor = (seasonNumber?: number, episodeNumber?: number) => {
    if (!meta?.videos || seasonNumber === undefined || episodeNumber === undefined) return {}
    const match = meta.videos.find(
      (video) =>
        video.season === seasonNumber &&
        (video.episode ?? video.number) === episodeNumber &&
        !!video.imdb_id,
    )
    if (!match?.imdb_id) return {}
    return {
      imdbId: match.imdb_id,
      imdbSeason: match.imdbSeason,
      imdbEpisode: match.imdbEpisode,
    }
  }

  const play = (episode?: { season?: number; episode?: number; name?: string }) => {
    setSelected({
      season: episode?.season,
      episode: episode?.episode,
      episodeName: episode?.name,
      ...imdbHintFor(episode?.season, episode?.episode),
    })
    setSheetOpen(true)
  }

  const primaryPlay = () => {
    if (type === 'series' && seasons.length) {
      const first = seasons[0].episodes[0]
      play({ season: first.season, episode: first.episode ?? first.number, name: first.name })
      return
    }
    play()
  }

  useEffect(() => {
    if (!meta || autoOpened.current) return
    if (params.get('assistir') === '1') {
      autoOpened.current = true
      if (type === 'series' && seasons.length) {
        const first = seasons[0].episodes[0]
        play({ season: first.season, episode: first.episode ?? first.number, name: first.name })
      } else {
        play()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta, seasons.length])

  const similar = useAsync(
    async () => {
      if (!meta) return []
      const genres = genresOf(meta)
      const core = coreAddonUrl(addons)
      const lists = await Promise.all(
        genres
          .slice(0, 2)
          .map((genre) =>
            fetchCatalog({ addonUrl: core, type, catalogId: 'top', genre }).catch(() => []),
          ),
      )
      return lists
        .flat()
        .filter((item) => !(item.id === id && item.type === type))
        .filter((item, index, array) => array.findIndex((entry) => entry.id === item.id) === index)
        .slice(0, 16)
    },
    [meta?.id, signature],
    { enabled: !!meta },
  )

  const saved = isInLibrary(type, id)
  const rating = ratingOf(meta ?? {})
  const year = yearOf(meta ?? {})
  const genres = genresOf(meta ?? {})
  const trailer = meta ? trailerFor(meta) : null
  const streamAddons = addons.filter(
    (addon) => addon.enabled && addon.manifest && addonSupports(addon, 'stream'),
  )
  const activeSeason = seasons.find((item) => item.season === season) ?? seasons[0]

  const back = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) router.back()
    else router.push('/')
  }

  const seasonCount = seasons.filter((item) => item.season > 0).length

  return (
    <div className="relative">
      <div className="relative h-[54vh] min-h-[380px] w-full overflow-hidden sm:h-[62vh] lg:h-[64vh]">
        {meta ? (
          <ArtworkWide
            src={meta.background ?? meta.poster}
            alt={meta.name}
            id={meta.id}
            className="h-full w-full object-cover object-top opacity-95"
          />
        ) : (
          <div className="h-full w-full bg-noir-900" />
        )}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,8,10,0.55)_0%,rgba(7,8,10,0.25)_35%,#07080A_96%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(7,8,10,0.9)_0%,rgba(7,8,10,0.35)_55%,rgba(7,8,10,0.75)_100%)]" />
        <div className="grain absolute inset-0" />

        {/* Alinhado à coluna do conteúdo, não à borda da tela: em monitores largos
            o botão não fica solto longe do texto. */}
        <div className="pointer-events-none absolute inset-x-0 top-20 z-20 sm:top-[88px]">
          <div className="mx-auto flex max-w-[1400px] px-4 sm:px-6 lg:px-10">
            <button
              type="button"
              onClick={back}
              className="pointer-events-auto flex h-9 items-center gap-1.5 rounded-full border border-white/[0.12] bg-noir-950/60 px-3 text-[12px] text-ink-dim backdrop-blur-xl transition hover:border-white/25 hover:text-ink"
            >
              <ArrowLeft size={13} /> Voltar
            </button>
          </div>
        </div>
      </div>

      <div className="animate-blur-in relative z-10 mx-auto -mt-[26vh] max-w-[1400px] px-4 pb-6 sm:-mt-[28vh] sm:px-6 lg:px-10">
        {metaState.loading && !meta ? (
          <DetailSkeleton />
        ) : !meta || metaState.error ? (
          <div className="flex flex-col items-start gap-4 rounded-2xl border border-white/[0.08] bg-noir-900/80 p-8 backdrop-blur-xl">
            <p className="eyebrow">Catálogo</p>
            <h1 className="font-serif text-3xl text-ink sm:text-4xl">
              Não encontramos este título
            </h1>
            <p className="max-w-md text-[13px] leading-6 text-ink-faint">
              Seus addons não devolveram metadados para <span className="text-ink-dim">{id}</span>.
              Verifique a conexão ou tente outro título do catálogo.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={metaState.reload}
                className="btn-ghost h-10 px-4 text-[12.5px]"
              >
                <RefreshCw size={13} /> Tentar novamente
              </button>
              <Link href="/" className="btn-accent h-10 px-4 text-[12.5px]">
                Voltar ao início
              </Link>
            </div>
          </div>
        ) : (
          <div className="animate-fade-up">
            <div className="flex flex-col gap-6 sm:flex-row sm:gap-8">
              <div className="order-2 w-[122px] shrink-0 self-start overflow-hidden rounded-xl ring-1 ring-white/[0.1] shadow-lift sm:order-1 sm:w-[196px] lg:w-[220px] xl:w-[244px]">
                <div className="aspect-[2/3]">
                  <Artwork src={meta.poster} alt={meta.name} id={meta.id} />
                </div>
              </div>

              <div className="order-1 min-w-0 flex-1 sm:order-2">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-faint">
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider">
                    {/^kitsu|^mal|^anilist|^anidb/i.test(id)
                      ? 'Anime'
                      : type === 'series'
                        ? 'Série'
                        : 'Filme'}
                  </span>
                  {year && <span className="text-ink-dim">{year}</span>}
                  {meta.releaseInfo && meta.releaseInfo !== year && (
                    <span className="text-ink-ghost">· {meta.releaseInfo}</span>
                  )}
                </div>

                <h1 className="mt-3 font-serif text-[38px] leading-[1.02] tracking-[-0.01em] text-ink sm:text-[54px] lg:text-[62px] xl:text-[68px]">
                  {meta.name}
                </h1>

                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12px] text-ink-dim">
                  {rating && (
                    <span className="flex items-center gap-1.5 rounded-md border border-white/[0.12] bg-white/[0.05] px-2 py-1 text-[11px] font-semibold text-ink">
                      <Star size={10} className="text-amber-300" fill="currentColor" />
                      {rating}
                      <span className="text-[9px] font-medium uppercase tracking-wide text-ink-ghost">
                        IMDb
                      </span>
                    </span>
                  )}
                  {meta.runtime && <span>{formatRuntime(meta.runtime)}</span>}
                  {type === 'series' && seasonCount > 0 && (
                    <span>
                      {seasonCount} {seasonCount === 1 ? 'temporada' : 'temporadas'}
                    </span>
                  )}
                  {genres.length > 0 && <span className="text-ink-ghost">•</span>}
                  <span className="text-ink-dim">{genres.map(genrePt).join(' · ')}</span>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={primaryPlay}
                    className="btn-accent h-11 px-6 text-[13.5px]"
                  >
                    <Play size={15} fill="currentColor" />
                    {type === 'series' ? 'Assistir T1 E1' : 'Assistir'}
                  </button>
                  {trailer && (
                    <button
                      type="button"
                      onClick={() => setTrailerOpen(true)}
                      className="btn-ghost h-11 px-5 text-[13.5px]"
                    >
                      <Play size={14} /> Trailer
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (!profile) return
                      const added = toggleLibrary(meta as MetaPreview)
                      push({
                        title: added ? 'Adicionado à sua lista' : 'Removido da sua lista',
                        description: meta.name,
                        tone: added ? 'success' : 'default',
                      })
                    }}
                    className={cn(
                      'flex size-11 items-center justify-center rounded-full border transition',
                      saved
                        ? 'border-amber-200/60 bg-amber-300 text-noir-950'
                        : 'border-white/[0.15] bg-white/[0.06] text-ink backdrop-blur-xl hover:border-white/30',
                    )}
                    aria-label={saved ? 'Remover da minha lista' : 'Adicionar à minha lista'}
                  >
                    {saved ? <Check size={16} strokeWidth={2.6} /> : <Plus size={17} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(window.location.href)
                      push({ title: 'Link copiado', tone: 'success' })
                    }}
                    className="flex size-11 items-center justify-center rounded-full border border-white/[0.15] bg-white/[0.06] text-ink backdrop-blur-xl transition hover:border-white/30"
                    aria-label="Copiar link do título"
                  >
                    <Link2 size={16} />
                  </button>
                </div>

                {meta.description && (
                  <p className="mt-6 max-w-2xl text-[13.5px] leading-[1.7] text-ink-dim xl:max-w-3xl xl:text-[14.5px]">
                    {meta.description}
                  </p>
                )}

                <div className="mt-7 grid gap-x-8 gap-y-4 border-t border-white/[0.07] pt-5 sm:grid-cols-2">
                  <Fact label="Direção" value={meta.director?.slice(0, 3).join(', ')} />
                  <Fact label="Roteiro" value={meta.writer?.slice(0, 3).join(', ')} />
                  <Fact label="Elenco" value={meta.cast?.slice(0, 4).join(', ')} />
                  <Fact label="País" value={meta.country} />
                  {meta.awards && <Fact label="Prêmios" value={meta.awards} />}
                  {meta.released && (
                    <Fact
                      label="Estreia"
                      value={new Date(meta.released).toLocaleDateString('pt-BR')}
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="mt-9 grid gap-6 lg:grid-cols-[1.55fr_1fr]">
              <div>
                {type === 'series' && seasons.length > 0 && activeSeason && (
                  <section>
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <h2 className="section-title">Episódios</h2>
                        <p className="mt-1 text-[12px] text-ink-faint">
                          {activeSeason.episodes.length}{' '}
                          {activeSeason.episodes.length === 1 ? 'episódio' : 'episódios'} nesta
                          temporada
                        </p>
                      </div>
                      <div className="no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-full border border-white/[0.08] bg-white/[0.03] p-1">
                        {seasons.map((item) => (
                          <button
                            key={item.season}
                            type="button"
                            onClick={() => setSeason(item.season)}
                            className={cn(
                              'shrink-0 rounded-full px-3.5 py-1.5 text-[11.5px] font-medium transition',
                              item.season === activeSeason.season
                                ? 'bg-amber-300 text-noir-950'
                                : 'text-ink-faint hover:bg-white/[0.06] hover:text-ink',
                            )}
                          >
                            T{item.season}
                          </button>
                        ))}
                      </div>
                    </div>

                    <ul key={activeSeason.season} className="mt-4 animate-fade-in space-y-2">
                      {activeSeason.episodes.map((episode, epIndex) => {
                        const number = episode.episode ?? episode.number ?? 0
                        const key = `series:${id}:${episode.season}:${number}`
                        const seen = watched.has(key)
                        return (
                          <li
                            key={episode.id}
                            className="stagger-item"
                            style={{ '--d': `${Math.min(epIndex, 10) * 30}ms` } as CSSProperties}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                play({
                                  season: episode.season,
                                  episode: number,
                                  name: episode.name,
                                })
                              }
                              className="group/ep flex w-full gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-2 text-left transition hover:border-white/[0.15] hover:bg-white/[0.05] sm:gap-4"
                            >
                              <span className="relative aspect-video w-[116px] shrink-0 overflow-hidden rounded-lg bg-noir-800 sm:w-[168px]">
                                <ArtworkWide
                                  src={episode.thumbnail ?? meta.background}
                                  alt={episode.name ?? `Episódio ${number}`}
                                  id={`${id}-${number}`}
                                />
                                <span className="absolute inset-0 flex items-center justify-center bg-noir-950/40 opacity-0 transition-opacity group-hover/ep:opacity-100">
                                  <span className="flex size-8 items-center justify-center rounded-full border border-white/30 bg-white/20 text-ink backdrop-blur">
                                    <Play size={11} fill="currentColor" />
                                  </span>
                                </span>
                              </span>
                              <span className="min-w-0 flex-1 py-1 pr-2">
                                <span className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-ink-ghost">
                                  {episodeLabel(episode)}
                                  {episode.runtime && (
                                    <span className="text-ink-ghost">· {episode.runtime}</span>
                                  )}
                                  {seen && (
                                    <span className="ml-auto flex items-center gap-1 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-1.5 py-0.5 text-[9px] text-emerald-200/80">
                                      <Check size={8} /> Visto
                                    </span>
                                  )}
                                </span>
                                <span className="mt-1 block truncate text-[13px] font-medium text-ink">
                                  {episode.name ?? `Episódio ${number}`}
                                </span>
                                {episode.overview && (
                                  <span className="mt-1 block line-clamp-2 text-[11.5px] leading-[1.55] text-ink-faint">
                                    {episode.overview}
                                  </span>
                                )}
                              </span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </section>
                )}

                {type === 'movie' && (
                  <section className="hidden lg:block">
                    <h2 className="section-title">Sobre o filme</h2>
                    <p className="mt-3 max-w-2xl text-[13px] leading-[1.75] text-ink-dim">
                      {meta.description ?? 'Sem sinopse disponível nos addons instalados.'}
                    </p>
                  </section>
                )}
              </div>

              <aside className="lg:sticky lg:top-24 lg:self-start">
                <div className="glass-dark overflow-hidden rounded-2xl">
                  <div className="border-b border-white/[0.06] px-5 py-4">
                    <p className="eyebrow">Onde assistir</p>
                    <p className="mt-1.5 text-[13px] font-medium text-ink">
                      {streamAddons.length > 0
                        ? `${streamAddons.length} addon(s) de fontes ativos`
                        : 'Nenhum addon de fontes ativo'}
                    </p>
                  </div>
                  <div className="px-5 py-4">
                    <button
                      type="button"
                      onClick={primaryPlay}
                      className="btn-accent h-10 w-full text-[12.5px]"
                    >
                      <Play size={14} fill="currentColor" />
                      Ver fontes disponíveis
                    </button>

                    <ul className="mt-4 space-y-2">
                      {streamAddons.length ? (
                        streamAddons.map((addon) => (
                          <li
                            key={addon.url}
                            className="flex items-center gap-2 text-[11.5px] text-ink-dim"
                          >
                            <span className="size-1.5 rounded-full bg-emerald-300/80" />
                            {addonLabel(addon)}
                            <span className="ml-auto text-[10px] text-ink-ghost">fontes</span>
                          </li>
                        ))
                      ) : (
                        <li>
                          <Link
                            href="/addons"
                            className="flex items-center justify-between rounded-lg border border-dashed border-white/[0.15] px-3 py-2 text-[11.5px] text-ink-faint transition hover:border-amber-300/40 hover:text-ink"
                          >
                            Instalar addon de fontes
                            <ChevronRight size={13} />
                          </Link>
                        </li>
                      )}
                    </ul>

                    <div className="mt-4 flex items-start gap-2 border-t border-white/[0.06] pt-3 text-[10.5px] leading-4 text-ink-ghost">
                      <Server size={12} className="mt-0.5 shrink-0" />
                      As fontes são resolvidas pelos addons do Stremio. O Sessão não hospeda nem
                      distribui conteúdo.
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-[11px] text-ink-faint">
                  <Tv size={13} className="text-ink-ghost" />
                  Reprodução direta disponível quando o addon entrega um link de vídeo.
                </div>
              </aside>
            </div>

            {(similar.data?.length ?? 0) > 0 && (
              <div className="-mx-4 mt-10 sm:-mx-6 lg:-mx-10">
                <Row
                  title="Títulos parecidos"
                  subtitle={`Mais de ${genres.map(genrePt).slice(0, 2).join(' e ') || 'catálogo'}`}
                >
                  <ScrollRow label="Títulos parecidos">
                    {similar.data?.map((item, index) => (
                      <PosterCard key={`${item.type}:${item.id}`} meta={item} index={index} />
                    ))}
                  </ScrollRow>
                </Row>
              </div>
            )}
          </div>
        )}
      </div>

      <StreamSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        type={type}
        id={id}
        imdbId={selected.imdbId ?? meta?.imdb_id ?? meta?.behaviorHints?.defaultVideoId}
        imdbSeason={selected.imdbSeason}
        imdbEpisode={selected.imdbEpisode}
        name={meta?.name ?? ''}
        year={meta?.year ?? meta?.releaseInfo}
        season={selected.season}
        episode={selected.episode}
        episodeName={selected.episodeName}
        poster={meta?.poster}
        background={meta?.background}
      />

      {trailerOpen && trailer && (
        <TrailerModal
          ytId={trailer}
          title={meta?.name ?? ''}
          onClose={() => setTrailerOpen(false)}
        />
      )}
    </div>
  )
}

function Fact({ label, value }: { label: string; value?: string }) {
  if (!value) return null
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-medium uppercase tracking-wider text-ink-ghost">{label}</p>
      <p className="mt-1 text-[12px] leading-5 text-ink-dim">{value}</p>
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className="flex gap-8">
      <div className="shine hidden aspect-[2/3] w-[196px] shrink-0 overflow-hidden rounded-xl bg-white/[0.05] sm:block" />
      <div className="flex-1">
        <div className="shine h-3 w-24 rounded-full bg-white/[0.05]" />
        <div className="shine mt-5 h-12 w-[70%] rounded-lg bg-white/[0.06]" />
        <div className="shine mt-4 h-3 w-56 rounded-full bg-white/[0.04]" />
        <div className="shine mt-8 h-11 w-40 rounded-full bg-white/[0.07]" />
        <div className="shine mt-6 h-3 w-full max-w-xl rounded-full bg-white/[0.04]" />
        <div className="shine mt-2 h-3 w-full max-w-lg rounded-full bg-white/[0.03]" />
      </div>
    </div>
  )
}
