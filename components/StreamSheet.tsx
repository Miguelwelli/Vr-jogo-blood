'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowUpRight,
  Copy,
  ExternalLink,
  Loader2,
  Magnet,
  Play,
  RefreshCw,
  Server,
  Settings2,
} from 'lucide-react'
import { Sheet, PlayerModal } from './Modals'
import { useToast } from './Toast'
import { cn } from '@/lib/utils'
import { useStore } from '@/lib/store'
import { useAsync } from '@/lib/hooks'
import {
  addonLabel,
  addonSupports,
  fetchStreams,
  fetchSubtitles,
  resolveImdbId,
  type StreamGroup,
} from '@/lib/addons'
import { isPortugueseStream, ptTagFor } from '@/lib/ptbr'
import { rankSources, scoreSource, sourceHost, sourceLabel, type RankedSource } from '@/lib/sources'
import { pickPlayableSource } from '@/lib/playback'
import {
  copyText,
  isExternalOnlyStream,
  isOwnAddonSiteStream,
  isPlayableStream,
  isPromoStream,
  isTorrentStream,
  magnetFor,
  stremioDeepLink,
} from '@/lib/utils'
import type { MediaType, ProgressItem, Stream } from '@/lib/types'

/**
 * Página https não reproduz mídia http:// (mixed content). Addons brasileiros
 * costumam usar servidores sem TLS, então a fonte é listada mas não conta como
 * "toca no app" — e nunca vira o "Assistir agora".
 */
function playsInBrowser(stream: Stream): boolean {
  if (!isPlayableStream(stream)) return false
  if (/^https:/i.test(stream.url ?? '')) return true
  if (typeof window === 'undefined') return false
  return window.location.protocol === 'http:'
}

function streamFacts(stream: Stream): string[] {
  const text = `${stream.name ?? ''}\n${stream.title ?? ''}`
  const facts: string[] = []

  if (/2160p|4k/i.test(text)) facts.push('4K')
  else if (/1080p/i.test(text)) facts.push('1080p')
  else if (/720p/i.test(text)) facts.push('720p')
  else if (/480p/i.test(text)) facts.push('480p')

  if (/hdr/i.test(text)) facts.push('HDR')
  if (/dolby\s?vision/i.test(text)) facts.push('Dolby Vision')
  if (/remux/i.test(text)) facts.push('REMUX')

  const seeds = text.match(/(?:👤|seeds?:?)\s*(\d+)/i)
  if (seeds) facts.push(`${seeds[1]} seeds`)

  const size = text.match(/(?:💾|size:?)\s*([\d.]+\s*[GM]B)/i)
  if (size) facts.push(size[1].replace(/\s+/g, ' '))

  return facts
}

function stripEmoji(value: string): string {
  return value
    .replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\s]+/gu, '')
    .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Linha de estatísticas do addon (seeds, tamanho, provedor) — já virou chip. */
function isStatLine(line: string): boolean {
  const plain = stripEmoji(line)
  if (!/[a-z]/i.test(plain)) return true
  if (/^(?:\d+\s*)?seeds?\b/i.test(plain) && /(?:gb|mb)/i.test(plain)) return true
  return /^[\d\s.,·|/+-]*(gb|mb|seeds?|peers?)[\s\d.,·|/+-]*(gb|mb)?$/i.test(plain)
}

function cleanTitle(stream: Stream): string {
  const raw = stream.title ?? stream.name ?? ''
  const lines = raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !/^(torrentio|torrent|stremio)$/i.test(stripEmoji(line)))
    .filter((line) => !isStatLine(line))

  const pick =
    lines.find((line) =>
      /S\d{2}\s?E\d{2}|\b(19|20)\d{2}\b|\d{3,4}p|\.(mkv|mp4|avi)\b/i.test(line),
    ) ?? lines[0]

  const cleaned = stripEmoji(pick ?? '').replace(/\s*·\s*$/, '')
  return cleaned || 'Fonte'
}

interface StreamSheetProps {
  open: boolean
  onClose: () => void
  type: MediaType
  id: string
  /** ID do IMDb (quando o título veio de um catálogo TMDB). */
  imdbId?: string
  /** Temporada/episódio no padrão do IMDb, quando o addon de catálogo informa. */
  imdbSeason?: number
  imdbEpisode?: number
  name: string
  year?: string | number
  season?: number
  episode?: number
  episodeName?: string
  poster?: string
  background?: string
}

/** Chave para não repetir a mesma fonte vinda das duas consultas. */
function streamKey(stream: Stream): string {
  return (
    stream.url ??
    stream.infoHash ??
    stream.externalUrl ??
    stream.ytId ??
    `${stream.name ?? ''}|${stream.title ?? ''}`
  )
}

export function StreamSheet({
  open,
  onClose,
  type,
  id,
  imdbId,
  imdbSeason,
  imdbEpisode,
  name,
  year,
  season,
  episode,
  episodeName,
  poster,
  background,
}: StreamSheetProps) {
  const { addons, recordProgress, recordSource, sources } = useStore()
  const { push } = useToast()
  const [playing, setPlaying] = useState<{ stream: Stream; queue: Stream[] } | null>(null)
  // Play automático: a lista de servidores só aparece se o usuário pedir.
  const [showList, setShowList] = useState(false)
  const autoStarted = useRef(false)
  // Identifica a rodada de teste de fonte; incrementar cancela a anterior.
  const probeId = useRef(0)
  const [probing, setProbing] = useState(false)
  const [onlyPlayable, setOnlyPlayable] = useState(false)
  // Padrão do Sessão: catálogo em português.
  const [ptOnly, setPtOnly] = useState(true)

  const signature = addons
    .map((addon) => `${addon.url}:${addon.enabled}:${!!addon.manifest}`)
    .join('|')

  // Addons brasileiros listam pelo TMDB mas só respondem stream para o ID do
  // IMDb — consultar com o id errado devolvia "nenhuma fonte".
  // Anime do Kitsu quase nunca traz imdb_id: aí a gente resolve pelo nome,
  // porque os addons com dublagem/legenda em PT só respondem por IMDb.
  const bridged = useAsync(
    () =>
      !imdbId && !/^tt\d+$/.test(id) && name.length > 2
        ? resolveImdbId(addons, type, name, year)
        : Promise.resolve(null),
    [signature, type, id, imdbId, name, year],
    { enabled: open },
  )
  const sourceId = imdbId && /^tt\d+$/.test(imdbId) ? imdbId : (bridged.data ?? id)

  // Anime costuma vir do Kitsu com temporada própria: o episódio no IMDb pode
  // estar em outra temporada, então cada consulta usa a sua numeração.
  const primarySeason = imdbSeason ?? season
  const primaryEpisode = imdbEpisode ?? episode

  // Pergunta pelos DOIS ids: os addons brasileiros respondem pelo IMDb, os de
  // anime (Meteor, TorrentsDB, HdHub, Flix-Streams) respondem pelo Kitsu. Antes
  // o app só caía para o segundo id se o primeiro voltasse vazio — um stream
  // inútil do primeiro addon já escondia o acervo de anime inteiro.
  const state = useAsync(
    async () => {
      const attempts =
        sourceId === id
          ? [{ id, season, episode }]
          : [
              { id: sourceId, season: primarySeason, episode: primaryEpisode },
              { id, season, episode },
            ]
      const results = await Promise.all(
        attempts.map((attempt) => fetchStreams(addons, type, attempt.id, attempt.season, attempt.episode)),
      )
      const merged = new Map<string, StreamGroup>()
      for (const groups of results) {
        for (const group of groups) {
          const current = merged.get(group.addonUrl)
          if (!current) {
            merged.set(group.addonUrl, { ...group, streams: [...group.streams] })
            continue
          }
          const seen = new Set(current.streams.map(streamKey))
          for (const stream of group.streams) {
            const key = streamKey(stream)
            if (seen.has(key)) continue
            seen.add(key)
            current.streams.push(stream)
          }
        }
      }
      return [...merged.values()]
    },
    [signature, type, id, sourceId, season, episode, primarySeason, primaryEpisode],
    { enabled: open },
  )

  const streamAddons = useMemo(
    () =>
      addons.filter((addon) => addon.enabled && addon.manifest && addonSupports(addon, 'stream')),
    [addons, signature],
  )

  const subtitles = useAsync(
    async () => {
      const primary = await fetchSubtitles(addons, type, sourceId, primarySeason, primaryEpisode)
      if (primary.length || sourceId === id) return primary
      return fetchSubtitles(addons, type, id, season, episode)
    },
    [signature, type, id, sourceId, season, episode, primarySeason, primaryEpisode],
    { enabled: open },
  )

  // Addons brasileiros embutem propaganda/convite de Discord/aviso de login na
  // lista de streams: nada disso é fonte de vídeo.
  const allGroups = useMemo(
    () =>
      (state.data ?? [])
        .map((group) => ({
          ...group,
          // Fonte que só abre o site do próprio addon (painel, configuração,
          // "instale no Stremio") não entra na lista: o Sessão não leva pra fora.
          streams: group.streams.filter(
            (stream) =>
              !isPromoStream(stream) &&
              !isOwnAddonSiteStream(stream, group.addonUrl) &&
              // Sem url/infoHash/ytId não há o que tocar: "abrir no site do
              // addon" nunca é uma fonte do Sessão.
              !isExternalOnlyStream(stream),
          ),
        }))
        .filter((group) => group.streams.length > 0),
    [state.data],
  )

  const langByUrl = useMemo(() => {
    const map = new Map<string, string | undefined>()
    addons.forEach((addon) => map.set(addon.url, addon.lang))
    return map
  }, [addons, signature])

  const ptTotal = useMemo(
    () =>
      allGroups.reduce(
        (count, group) =>
          count +
          group.streams.filter((stream) =>
            isPortugueseStream(stream, langByUrl.get(group.addonUrl)),
          ).length,
        0,
      ),
    [allGroups, langByUrl],
  )

  const ptActive = ptOnly && ptTotal > 0

  // Addons que entregam link direto aparecem primeiro; o resto embaixo.
  const groups = useMemo(() => {
    const withPlayable = (group: StreamGroup) =>
      group.streams.some((stream) => isPlayableStream(stream))
    let ordered: StreamGroup[] = allGroups
    if (ptActive) {
      ordered = ordered
        .map((group) => ({
          ...group,
          streams: group.streams.filter((stream) =>
            isPortugueseStream(stream, langByUrl.get(group.addonUrl)),
          ),
        }))
        .filter((group) => group.streams.length > 0)
    }
    if (onlyPlayable) {
      ordered = ordered
        .map((group) => ({
          ...group,
          streams: group.streams.filter((stream) => isPlayableStream(stream)),
        }))
        .filter((group) => group.streams.length > 0)
    }
    const sorted = [...ordered].sort((a, b) => Number(withPlayable(b)) - Number(withPlayable(a)))
    // Mesma régua do play automático: dublado, compatível, resolução e fama.
    return sorted.map((group) => {
      const lang = langByUrl.get(group.addonUrl)
      return {
        ...group,
        streams: [...group.streams].sort(
          (a, b) => scoreSource(b, lang, sources) - scoreSource(a, lang, sources),
        ),
      }
    })
  }, [allGroups, ptActive, onlyPlayable, langByUrl, sources])

  /**
   * Fila do play automático: só o que toca no navegador, da melhor para a pior
   * (dublado > compatível > resolução > servidor que já provou que abre).
   */
  const ranked = useMemo<RankedSource[]>(() => {
    const seen = new Set<string>()
    const candidates = allGroups.flatMap((group) =>
      group.streams
        .filter((stream) => playsInBrowser(stream))
        .filter((stream) => {
          const key = streamKey(stream)
          if (seen.has(key)) return false
          seen.add(key)
          return true
        })
        .map((stream) => ({
          stream,
          addonUrl: group.addonUrl,
          addonName: group.addonName,
          addonLang: langByUrl.get(group.addonUrl),
        })),
    )
    return rankSources(candidates, sources)
  }, [allGroups, langByUrl, sources])

  const playable = useMemo(() => ranked.map((item) => item.stream), [ranked])

  // Chegou fonte boa? Play direto — sem passar pela lista de servidores.
  // Antes de abrir, as primeiras fontes são testadas no próprio navegador:
  // link morto, HTML ou MKV não chega a virar tela de erro.
  useEffect(() => {
    if (!open || showList || autoStarted.current) return
    // Espera a primeira resposta dos addons: antes disso `data` é null.
    if (state.loading || (state.data === null && !state.error)) return
    if (state.error || ranked.length === 0) {
      // Nada que toque no app (ou deu erro): aí sim a lista, com os avisos.
      setShowList(true)
      return
    }
    autoStarted.current = true
    const id = probeId.current + 1
    probeId.current = id
    setProbing(true)
    void pickPlayableSource(ranked, (source) => recordSource(source.host, 'fail')).then((source) => {
      if (probeId.current !== id) return
      setProbing(false)
      if (!source) {
        // Nenhuma das testadas abriu: mostra a lista em vez de uma tela de erro.
        setShowList(true)
        push({
          title: 'Nenhuma fonte abriu agora',
          description:
            'Os links deste título estão fora do ar, em MKV/P2P ou pedem login. Tente outra fonte na lista.',
          tone: 'error',
        })
        return
      }
      const queue = [
        source.stream,
        ...ranked.map((item) => item.stream).filter((stream) => stream !== source.stream),
      ]
      setPlaying({ stream: source.stream, queue })
    })
  }, [open, showList, state.loading, state.data, state.error, ranked, push])

  useEffect(() => {
    if (open) return
    autoStarted.current = false
    probeId.current += 1
    setProbing(false)
    setShowList(false)
    setPlaying(null)
  }, [open])

  const playableCount = useMemo(
    () =>
      allGroups.flatMap((group) => group.streams).filter((stream) => isPlayableStream(stream))
        .length,
    [allGroups],
  )

  const total = groups.reduce((count, group) => count + group.streams.length, 0)
  const allTotal = allGroups.reduce((count, group) => count + group.streams.length, 0)
  const hasTorrents = groups.some((group) =>
    group.streams.some((stream) => isTorrentStream(stream)),
  )
  const best = playable[0]
  const episodeTag =
    type === 'series' && season !== undefined && episode !== undefined
      ? `T${season} · E${episode}`
      : null

  const streamTitle = [name, episodeTag].filter(Boolean).join(' ')

  const openStream = (stream: Stream) => {
    if (isTorrentStream(stream)) {
      copyMagnet(stream)
      return
    }
    if (isPlayableStream(stream)) {
      // Fila de reserva: se essa fonte não abrir, o player troca sozinho.
      const queue = [stream, ...playable.filter((item) => item !== stream)]
      setPlaying({ stream, queue })
      return
    }
    if (stream.externalUrl) {
      push({
        title: 'Fonte abre fora do app',
        description:
          'Esse addon só devolve um link para o site dele, sem vídeo HTTP/HLS. Tente outra fonte.',
      })
      return
    }
    if (stream.ytId) {
      window.open(`https://www.youtube.com/watch?v=${stream.ytId}`, '_blank', 'noopener,noreferrer')
      return
    }
    push({
      title: 'Fonte indisponível',
      description: 'Este addon não retornou um link reproduzível.',
    })
  }

  const copyMagnet = (stream: Stream) => {
    const magnet = magnetFor(stream, streamTitle)
    if (!magnet) {
      push({
        title: 'Torrent sem link',
        description: 'Esta fonte só traz o hash. Tente outra opção da lista.',
      })
      return
    }
    void copyText(magnet).then((ok) => {
      push(
        ok
          ? {
              title: 'Magnet copiado',
              description: 'Cole no Stremio ou em um app de torrents para assistir.',
              tone: 'success',
            }
          : {
              title: 'Não foi possível copiar',
              description: 'Seu navegador bloqueou a área de transferência. Tente novamente.',
              tone: 'error',
            },
      )
    })
  }

  const openInStremio = () => {
    window.location.href = stremioDeepLink(type, id, season, episode)
  }

  const saveProgress = (position: number, duration: number) => {
    const item: Omit<ProgressItem, 'key' | 'updatedAt'> = {
      id,
      type,
      name,
      poster,
      background,
      season,
      episode,
      episodeName,
      position,
      duration,
    }
    recordProgress(item)
  }

  return (
    <>
      <Sheet
        open={open && !playing}
        onClose={onClose}
        wide
        title={
          total > 0
            ? `Assistir · ${total}${allTotal > total ? ` de ${allTotal}` : ''} ${total === 1 ? 'fonte' : 'fontes'}`
            : 'Assistir'
        }
        subtitle={[name, episodeTag, episodeName].filter(Boolean).join('  ·  ')}
      >
        {!showList ? (
          <div className="flex flex-col items-center gap-4 py-12 text-center">
            <span className="flex size-14 items-center justify-center rounded-full border border-amber-200/25 bg-amber-300/[0.08]">
              <Loader2 size={22} className="animate-spin text-amber-200" />
            </span>
            <div>
              <p className="text-[14.5px] font-medium text-ink">
                {probing ? 'Testando a fonte' : 'Procurando a melhor fonte'}
              </p>
              <p className="mx-auto mt-1 max-w-xs text-[12px] leading-5 text-ink-faint">
                {probing
                  ? 'Abrindo as primeiras opções para ver qual toca de verdade aqui — as ruins ficam de fora antes do play.'
                  : 'Dublado em português, maior qualidade e o servidor mais rápido primeiro. Se um cair, o próximo entra sozinho.'}
              </p>
            </div>
            {ranked[0] && (
              <button
                type="button"
                onClick={() => {
                  autoStarted.current = true
                  setPlaying({ stream: ranked[0].stream, queue: ranked.map((item) => item.stream) })
                }}
                className="btn-accent h-10 px-5 text-[12.5px]"
              >
                <Play size={13} fill="currentColor" /> Assistir {sourceLabel(ranked[0])}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowList(true)}
              className="text-[11px] text-ink-ghost underline decoration-white/20 underline-offset-2 transition hover:text-ink-faint"
            >
              Ver todas as fontes{allTotal > 0 ? ` (${allTotal})` : ''}
            </button>
          </div>
        ) : (
        <>
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 text-[11px] leading-4 text-ink-faint">
          <Server size={13} className="mt-0.5 shrink-0 text-ink-ghost" />
          <p>
            As fontes vêm dos addons que você instalou. O Sessão apenas exibe o que eles retornam e
            não hospeda arquivos.
          </p>
        </div>

        {best && (
          <button
            type="button"
            onClick={() => openStream(best)}
            className="mb-4 flex w-full items-center gap-3 rounded-xl border border-amber-200/25 bg-amber-300/[0.09] px-3.5 py-3 text-left transition hover:border-amber-200/45 hover:bg-amber-300/[0.14]"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-300 text-noir-950">
              <Play size={14} fill="currentColor" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium text-ink">Assistir agora</span>
              <span className="mt-0.5 block truncate text-[11px] text-amber-100/70">
                {[streamFacts(best).slice(0, 3).join(' · '), cleanTitle(best)]
                  .filter(Boolean)
                  .join(' — ')}
              </span>
            </span>
            <ArrowUpRight size={15} className="shrink-0 text-amber-200/70" />
          </button>
        )}

        {allTotal > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPtOnly((value) => !value)}
              disabled={ptTotal === 0}
              className={cn(
                'rounded-full border px-3 py-1 text-[11px] transition disabled:cursor-not-allowed disabled:opacity-40',
                ptActive
                  ? 'border-emerald-300/30 bg-emerald-300/10 text-emerald-100'
                  : 'border-white/[0.12] text-ink-faint hover:border-white/25 hover:text-ink',
              )}
            >
              Português · {ptTotal}
            </button>
            <button
              type="button"
              onClick={() => setOnlyPlayable((value) => !value)}
              disabled={playableCount === 0}
              className={cn(
                'rounded-full border px-3 py-1 text-[11px] transition disabled:cursor-not-allowed disabled:opacity-40',
                onlyPlayable
                  ? 'border-amber-200/30 bg-amber-300/10 text-amber-100'
                  : 'border-white/[0.12] text-ink-faint hover:border-white/25 hover:text-ink',
              )}
            >
              No app · {playableCount}
            </button>
            <button
              type="button"
              onClick={() => {
                setPtOnly(false)
                setOnlyPlayable(false)
              }}
              className={cn(
                'rounded-full border px-3 py-1 text-[11px] transition',
                !ptActive && !onlyPlayable
                  ? 'border-amber-200/30 bg-amber-300/10 text-amber-100'
                  : 'border-white/[0.12] text-ink-faint hover:border-white/25 hover:text-ink',
              )}
            >
              Todas · {allTotal}
            </button>
          </div>
        )}

        {playableCount === 0 && allTotal > 0 && groups.some((group) => group.streams.some((stream) => isPlayableStream(stream))) && (
          <p className="mb-3 text-[11px] leading-4 text-ink-ghost">
            As fontes deste título usam links <span className="text-ink-faint">http</span> (sem
            HTTPS) e o navegador bloqueia esse tipo de vídeo. Instale um addon que entregue links
            https para assistir no app.
          </p>
        )}

        {ptTotal === 0 && allTotal > 0 && (
          <p className="mb-3 text-[11px] leading-4 text-ink-ghost">
            Nenhuma fonte marcada como português neste título — mostrando todas as opções.
          </p>
        )}

        {hasTorrents && (
          <div className="mb-4 rounded-xl border border-amber-300/15 bg-amber-300/[0.05] px-3.5 py-3 text-[11.5px] leading-[1.5] text-amber-100/65">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-amber-200/85">
                <Magnet size={12} /> Fontes P2P
              </span>
              <button
                type="button"
                onClick={openInStremio}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200/25 px-2.5 py-1 text-[10.5px] font-medium text-amber-100 transition hover:border-amber-200/50 hover:bg-amber-300/10"
              >
                Abrir no Stremio <ArrowUpRight size={11} />
              </button>
            </div>
            <p className="mt-1.5">
              {best
                ? 'Fontes P2P não tocam no navegador: toque para copiar o magnet e abra no Stremio ou em um app de torrents.'
                : 'Toque em uma fonte para copiar o magnet e assistir no Stremio ou em um app de torrents — o navegador não reproduz torrents.'}
            </p>
          </div>
        )}

        {state.loading ? (
          <div className="flex flex-col items-center gap-3 py-10 text-ink-faint">
            <Loader2 size={22} className="animate-spin" />
            <p className="text-[12px]">Consultando {streamAddons.length} addon(s)…</p>
          </div>
        ) : streamAddons.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <span className="flex size-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.03]">
              <Settings2 size={18} className="text-ink-faint" />
            </span>
            <div>
              <p className="text-[13.5px] font-medium text-ink">Nenhum addon de fontes instalado</p>
              <p className="mx-auto mt-1 max-w-sm text-[12px] leading-5 text-ink-faint">
                Instale um addon de streams (como Torrentio) para ver as fontes disponíveis aqui.
              </p>
            </div>
            <Link href="/addons" onClick={onClose} className="btn-ghost mt-1 h-9 px-4 text-[12px]">
              Gerenciar addons
            </Link>
          </div>
        ) : state.error ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-[13px] text-ink-dim">Não foi possível consultar os addons.</p>
            <button type="button" onClick={state.reload} className="btn-ghost h-9 px-4 text-[12px]">
              <RefreshCw size={13} /> Tentar novamente
            </button>
          </div>
        ) : groups.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <p className="text-[13px] text-ink-dim">
              {allTotal > 0
                ? 'Nenhuma fonte entra nos filtros escolhidos.'
                : 'Nenhuma fonte encontrada para este título.'}
            </p>
            <p className="max-w-sm text-[11.5px] leading-5 text-ink-ghost">
              {/^(kitsu|mal|anilist|anidb)[:-]/i.test(id)
                ? 'Anime depende de addons específicos: Anime Kitsu, Meteor, TorrentsDB, HdHub e Flix-Streams precisam estar ativos em Addons. Vale tentar outra temporada ou outro episódio.'
                : 'O addon listou este título, mas ainda não tem arquivo para ele — comum em lançamentos das últimas semanas. Tente atualizar ou procure outro addon de fontes.'}
            </p>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              <Link href="/buscar" onClick={onClose} className="btn-ghost h-8 px-3 text-[11.5px]">
                Buscar outro título
              </Link>
              <Link href="/addons" onClick={onClose} className="btn-ghost h-8 px-3 text-[11.5px]">
                Gerenciar addons
              </Link>
            </div>
            <button
              type="button"
              onClick={state.reload}
              className="btn-ghost mt-2 h-9 px-4 text-[12px]"
            >
              <RefreshCw size={13} /> Atualizar
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {groups.map((group) => (
              <div key={group.addonUrl}>
                <div className="mb-2 flex items-center gap-2">
                  <span className="flex size-5 items-center justify-center rounded-md bg-white/[0.06] text-[9px] font-semibold uppercase text-ink-dim">
                    {group.addonName.slice(0, 1)}
                  </span>
                  <p className="text-[11.5px] font-medium text-ink-dim">{group.addonName}</p>
                  <span className="text-[10.5px] text-ink-ghost">
                    {group.streams.length} {group.streams.length === 1 ? 'fonte' : 'fontes'}
                  </span>
                  {(() => {
                    const playableInGroup = group.streams.filter((stream) =>
                      playsInBrowser(stream),
                    ).length
                    if (playableInGroup === group.streams.length) {
                      return (
                        <span className="rounded border border-emerald-300/20 bg-emerald-300/[0.07] px-1.5 py-px text-[9.5px] font-medium uppercase tracking-wide text-emerald-200/70">
                          No app
                        </span>
                      )
                    }
                    if (playableInGroup === 0) {
                      const onlyTorrent = group.streams.every((stream) => isTorrentStream(stream))
                      return (
                        <span className="rounded border border-amber-300/20 bg-amber-300/[0.08] px-1.5 py-px text-[9.5px] font-medium uppercase tracking-wide text-amber-200/80">
                          {onlyTorrent ? 'P2P' : 'Sem https'}
                        </span>
                      )
                    }
                    return (
                      <span className="rounded border border-white/[0.12] px-1.5 py-px text-[9.5px] font-medium uppercase tracking-wide text-ink-faint">
                        {playableInGroup} no app
                      </span>
                    )
                  })()}
                </div>
                <ul className="space-y-1.5">
                  {group.streams.slice(0, 24).map((stream, index) => {
                    const facts = streamFacts(stream)
                    const ptTag = ptTagFor(stream, langByUrl.get(group.addonUrl))
                    const torrent = isTorrentStream(stream)
                    const direct = !torrent && isPlayableStream(stream)
                    const external = !torrent && !direct && (!!stream.externalUrl || !!stream.ytId)
                    const externalOnly = isExternalOnlyStream(stream)
                    const httpOnly = isPlayableStream(stream) && !playsInBrowser(stream)
                    return (
                      <li
                        key={`${group.addonUrl}-${index}`}
                        className="stagger-item group/stream flex items-center gap-1 rounded-xl border border-white/[0.06] bg-white/[0.02] pr-1.5 transition hover:border-white/[0.15] hover:bg-white/[0.05]"
                        style={{ '--d': `${Math.min(index, 12) * 20}ms` } as CSSProperties}
                      >
                        <button
                          type="button"
                          onClick={() => openStream(stream)}
                          title={
                            torrent
                              ? 'Copiar magnet desta fonte'
                              : direct
                                ? 'Assistir agora'
                                : externalOnly
                                  ? 'Abrir no site do addon'
                                  : 'Abrir a fonte'
                          }
                          className="flex min-w-0 flex-1 items-center gap-3 rounded-l-xl px-3 py-2.5 text-left"
                        >
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-ink-dim transition group-hover/stream:bg-amber-300 group-hover/stream:text-noir-950">
                            {torrent ? (
                              <Magnet size={13} />
                            ) : external ? (
                              <ExternalLink size={13} />
                            ) : (
                              <Play size={12} fill="currentColor" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-1.5">
                              {httpOnly && (
                                <span
                                  className="rounded border border-amber-300/25 bg-amber-300/[0.07] px-1.5 py-px text-[9.5px] font-medium uppercase tracking-wide text-amber-200/75"
                                  title="Link sem HTTPS: o navegador pode bloquear a reprodução"
                                >
                                  http
                                </span>
                              )}
                              {externalOnly && (
                                <span className="rounded border border-white/[0.14] px-1.5 py-px text-[9.5px] font-medium uppercase tracking-wide text-ink-faint">
                                  Site externo
                                </span>
                              )}
                              {ptTag && (
                                <span className="rounded border border-emerald-300/25 bg-emerald-300/[0.08] px-1.5 py-px text-[9.5px] font-medium uppercase tracking-wide text-emerald-200/80">
                                  {ptTag}
                                </span>
                              )}
                              {facts.slice(0, 4).map((fact) => (
                                <span
                                  key={fact}
                                  className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-px text-[9.5px] font-medium uppercase tracking-wide text-ink-dim"
                                >
                                  {fact}
                                </span>
                              ))}
                            </span>
                            <span className="mt-1 block truncate text-[11.5px] text-ink-faint">
                              {cleanTitle(stream)}
                            </span>
                          </span>
                        </button>

                        {torrent ? (
                          <button
                            type="button"
                            onClick={openInStremio}
                            className="flex size-7 shrink-0 items-center justify-center rounded-full text-ink-ghost transition hover:bg-white/10 hover:text-ink"
                            aria-label="Abrir este título no Stremio"
                            title="Abrir no Stremio"
                          >
                            <ArrowUpRight size={13} />
                          </button>
                        ) : stream.url ? (
                          <button
                            type="button"
                            onClick={() => {
                              void copyText(stream.url ?? '').then((ok) =>
                                push(
                                  ok
                                    ? { title: 'Link copiado', tone: 'success' }
                                    : {
                                        title: 'Não foi possível copiar',
                                        description:
                                          'Seu navegador bloqueou a área de transferência.',
                                        tone: 'error',
                                      },
                                ),
                              )
                            }}
                            className="flex size-7 shrink-0 items-center justify-center rounded-full text-ink-ghost transition hover:bg-white/10 hover:text-ink"
                            aria-label="Copiar link da fonte"
                          >
                            <Copy size={12} />
                          </button>
                        ) : null}
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}

            <p className="pt-1 text-center text-[10.5px] text-ink-ghost">
              {streamAddons.map((addon) => addonLabel(addon)).join(' · ')}
            </p>
          </div>
        )}
        </>
        )}
      </Sheet>

      {playing && playing.stream.url && (
        <PlayerModal
          src={playing.stream.url}
          title={name}
          subtitle={[episodeTag, episodeName].filter(Boolean).join(' · ') || 'Reprodução direta'}
          onClose={() => {
            setPlaying(null)
            setShowList(false)
            autoStarted.current = false
            onClose()
          }}
          onProgress={saveProgress}
          onSourceOk={() => {
            if (playing) recordSource(sourceHost(playing.stream), 'ok')
          }}
          onOpenSources={() => {
            setPlaying(null)
            setShowList(true)
          }}
          tracks={subtitles.data ?? []}
          exhausted={playing.queue.length <= 1}
          exhaustedHint={
            playing.queue.length <= 1
              ? 'Todos os servidores falharam neste título. Abra as outras fontes para tentar um link P2P ou instalar outro addon.'
              : undefined
          }
          onFailover={() => {
            setPlaying((current) => {
              if (!current) return current
              // Servidor que travou perde pontos: na próxima vez ele desce na fila.
              recordSource(sourceHost(current.stream), 'fail')
              if (current.queue.length <= 1) return current
              const [, next, ...rest] = current.queue
              push({
                title: 'Servidor caiu, trocando',
                description: `Tentando outra fonte automaticamente (${current.queue.length - 1} na reserva).`,
              })
              return { stream: next, queue: [next, ...rest] }
            })
          }}
        />
      )}
    </>
  )
}
