'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Copy, ExternalLink, Loader2, Play, RefreshCw, Server, Settings2 } from 'lucide-react'
import { Sheet, PlayerModal } from './Modals'
import { useToast } from './Toast'
import { useStore } from '@/lib/store'
import { useAsync } from '@/lib/hooks'
import { addonHost, addonSupports, fetchStreams } from '@/lib/addons'
import { isDirectVideo } from '@/lib/utils'
import type { MediaType, ProgressItem, Stream } from '@/lib/types'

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

function cleanTitle(stream: Stream): string {
  const raw = stream.title ?? stream.name ?? 'Fonte'
  const lines = raw
    .split('\n')
    .map((line) => line.replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\s]+/u, '').trim())
    .filter(Boolean)
  const useful = lines.filter((line) => !/^(Torrentio|Torrent|Stremio)$/i.test(line))
  return (useful.length ? useful : lines).slice(0, 2).join(' · ') || 'Fonte'
}

interface StreamSheetProps {
  open: boolean
  onClose: () => void
  type: MediaType
  id: string
  name: string
  season?: number
  episode?: number
  episodeName?: string
  poster?: string
  background?: string
}

export function StreamSheet({
  open,
  onClose,
  type,
  id,
  name,
  season,
  episode,
  episodeName,
  poster,
  background,
}: StreamSheetProps) {
  const { addons, recordProgress } = useStore()
  const { push } = useToast()
  const [playing, setPlaying] = useState<Stream | null>(null)

  const signature = addons.map((addon) => `${addon.url}:${addon.enabled}:${!!addon.manifest}`).join('|')

  const state = useAsync(
    () => fetchStreams(addons, type, id, season, episode),
    [signature, type, id, season, episode],
    { enabled: open },
  )

  const streamAddons = useMemo(
    () => addons.filter((addon) => addon.enabled && addon.manifest && addonSupports(addon, 'stream')),
    [addons, signature],
  )

  const groups = (state.data ?? []).filter((group) => group.streams.length > 0)
  const total = groups.reduce((count, group) => count + group.streams.length, 0)
  const episodeTag =
    type === 'series' && season !== undefined && episode !== undefined ? `T${season} · E${episode}` : null

  const openStream = (stream: Stream) => {
    if (stream.url && isDirectVideo(stream.url)) {
      setPlaying(stream)
      return
    }
    if (stream.externalUrl) {
      window.open(stream.externalUrl, '_blank', 'noopener,noreferrer')
      return
    }
    if (stream.ytId) {
      window.open(`https://www.youtube.com/watch?v=${stream.ytId}`, '_blank', 'noopener,noreferrer')
      return
    }
    push({
      title: 'Fonte P2P',
      description: 'Este addon entrega um torrent. Abra no Stremio ou em um cliente compatível.',
    })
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
        open={open}
        onClose={onClose}
        wide
        title={total > 0 ? `Assistir · ${total} fontes` : 'Assistir'}
        subtitle={[name, episodeTag, episodeName].filter(Boolean).join('  ·  ')}
      >
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 text-[11px] leading-4 text-ink-faint">
          <Server size={13} className="mt-0.5 shrink-0 text-ink-ghost" />
          <p>
            As fontes vêm dos addons que você instalou. O Sessão apenas exibe o que eles retornam e
            não hospeda arquivos.
          </p>
        </div>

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
            <p className="text-[13px] text-ink-dim">Nenhuma fonte encontrada para este título.</p>
            <p className="max-w-sm text-[11.5px] leading-5 text-ink-ghost">
              Tente novamente em instantes ou adicione outro addon de fontes. Catálogos do IMDb
              costumam cobrir títulos mais recentes com atraso.
            </p>
            <button type="button" onClick={state.reload} className="btn-ghost mt-2 h-9 px-4 text-[12px]">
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
                </div>
                <ul className="space-y-1.5">
                  {group.streams.slice(0, 24).map((stream, index) => {
                    const facts = streamFacts(stream)
                    const direct = !!stream.url && isDirectVideo(stream.url)
                    const external = !direct && (!!stream.externalUrl || !!stream.ytId)
                    return (
                      <li
                        key={`${group.addonUrl}-${index}`}
                        className="group/stream flex items-center gap-1 rounded-xl border border-white/[0.06] bg-white/[0.02] pr-1.5 transition hover:border-white/[0.15] hover:bg-white/[0.05]"
                      >
                        <button
                          type="button"
                          onClick={() => openStream(stream)}
                          className="flex min-w-0 flex-1 items-center gap-3 rounded-l-xl px-3 py-2.5 text-left"
                        >
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-ink-dim transition group-hover/stream:bg-amber-300 group-hover/stream:text-noir-950">
                            {external ? <ExternalLink size={13} /> : <Play size={12} fill="currentColor" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-1.5">
                              {facts.slice(0, 5).map((fact) => (
                                <span
                                  key={fact}
                                  className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-px text-[9.5px] font-medium uppercase tracking-wide text-ink-dim"
                                >
                                  {fact}
                                </span>
                              ))}
                              {stream.behaviorHints?.notWebReady && (
                                <span className="rounded border border-amber-300/25 bg-amber-300/10 px-1.5 py-px text-[9.5px] font-medium uppercase tracking-wide text-amber-200/90">
                                  P2P
                                </span>
                              )}
                            </span>
                            <span className="mt-1 block truncate text-[11.5px] text-ink-faint">
                              {cleanTitle(stream)}
                            </span>
                          </span>
                        </button>

                        {stream.url && (
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard?.writeText(stream.url ?? '')
                              push({ title: 'Link copiado', tone: 'success' })
                            }}
                            className="flex size-7 shrink-0 items-center justify-center rounded-full text-ink-ghost transition hover:bg-white/10 hover:text-ink"
                            aria-label="Copiar link da fonte"
                          >
                            <Copy size={12} />
                          </button>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}

            <p className="pt-1 text-center text-[10.5px] text-ink-ghost">
              {streamAddons.map((addon) => addon.manifest?.name ?? addonHost(addon.url)).join(' · ')}
            </p>
          </div>
        )}
      </Sheet>

      {playing && playing.url && (
        <PlayerModal
          src={playing.url}
          title={name}
          subtitle={[episodeTag, episodeName].filter(Boolean).join(' · ') || 'Reprodução direta'}
          onClose={() => setPlaying(null)}
          onProgress={saveProgress}
        />
      )}
    </>
  )
}
