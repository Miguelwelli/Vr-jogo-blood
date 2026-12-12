'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowUpRight,
  Check,
  Download,
  Layers,
  Link2,
  Loader2,
  Magnet,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { Footer } from '@/components/Footer'
import { useToast } from '@/components/Toast'
import { useStore } from '@/lib/store'
import {
  RECOMMENDED_ADDONS,
  addonAccent,
  addonHost,
  addonLabel,
  normalizeManifestUrl,
} from '@/lib/addons'
import { cn } from '@/lib/utils'
import type { InstalledAddon } from '@/lib/types'

const RESOURCE_LABELS: Record<string, string> = {
  catalog: 'Catálogo',
  meta: 'Metadados',
  stream: 'Fontes',
  subtitles: 'Legendas',
  addon_catalog: 'Descoberta',
}

function resourcesOf(addon: InstalledAddon): string[] {
  const resources = addon.manifest?.resources ?? []
  return resources.map((resource) => (typeof resource === 'string' ? resource : resource.name))
}

function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean
  onChange: () => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={cn(
        'relative h-6 w-10 shrink-0 rounded-full transition-colors duration-300',
        checked ? 'bg-amber-400' : 'bg-white/[0.15]',
        disabled && 'cursor-not-allowed opacity-40',
      )}
    >
      <span
        className={cn(
          'absolute left-0.5 top-0.5 size-5 rounded-full bg-noir-950 shadow transition-transform duration-300',
          checked ? 'translate-x-4' : 'translate-x-0',
        )}
      />
    </button>
  )
}

export default function AddonsPage() {
  const { addons, installAddon, removeAddon, toggleAddon, refreshAddon } = useStore()
  const { push } = useToast()
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [installing, setInstalling] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState<string | null>(null)

  const installedUrls = new Set(addons.map((addon) => addon.url))
  const recommended = RECOMMENDED_ADDONS.filter((item) => !installedUrls.has(item.url))

  const submit = async (value: string) => {
    if (!value.trim()) return
    setBusy(true)
    const result = await installAddon(value)
    setBusy(false)
    push({
      title: result.message,
      tone: result.ok ? 'success' : 'error',
      description: result.ok ? 'Disponível em todo o aplicativo.' : 'Confira a URL do manifest.',
    })
    if (result.ok) setInput('')
  }

  const installRecommended = async (url: string, name: string) => {
    setInstalling(url)
    const result = await installAddon(url)
    setInstalling(null)
    push({
      title: result.ok ? `${name} instalado` : result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  return (
    <div className="page-glow min-h-screen">
      <div className="mx-auto max-w-[1280px] px-4 pb-10 pt-24 sm:px-6 sm:pt-28 lg:px-10">
        <p className="eyebrow">Extensões</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="font-serif text-[38px] leading-[1.02] tracking-tight text-ink sm:text-[52px] lg:text-[56px]">
              Addons do <em className="text-amber-300">Stremio</em>
            </h1>
            <p className="mt-3 text-[13px] leading-6 text-ink-dim">
              Catálogos, metadados e fontes chegam por addons. O Sessão lê o manifesto, descobre os
              recursos e usa o que você ativar — sem lock-in.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 py-2 text-[11.5px] text-ink-faint">
            <ShieldCheck size={13} className="text-emerald-300/80" />
            {addons.filter((addon) => addon.enabled).length} de {addons.length} ativos
          </div>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            void submit(input)
          }}
          className="mt-8 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 sm:p-5"
        >
          <label htmlFor="addon-url" className="eyebrow mb-2.5 block">
            Instalar por URL
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="flex h-11 flex-1 items-center gap-2.5 rounded-xl border border-white/10 bg-noir-950/40 px-3.5 focus-within:border-amber-300/40">
              <Link2 size={15} className="shrink-0 text-ink-ghost" />
              <input
                id="addon-url"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="https://exemplo.com/manifest.json"
                className="min-w-0 flex-1 bg-transparent text-[13px] text-ink placeholder:text-ink-ghost focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              onClick={(event) => {
                if (!input.trim()) {
                  event.preventDefault()
                  document.getElementById('addon-url')?.focus()
                }
              }}
              className="btn-accent h-11 px-5 text-[12.5px]"
            >
              {busy ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              Instalar addon
            </button>
          </div>
          <p className="mt-2.5 text-[10.5px] leading-4 text-ink-ghost">
            Aceita links <span className="text-ink-dim">stremio://</span> e a URL do diretório. O
            manifesto é validado antes de instalar.
          </p>
        </form>

        <section className="mt-10">
          <div className="mb-3 flex items-end justify-between gap-4">
            <div>
              <h2 className="section-title">Instalados</h2>
              <p className="mt-1 text-[12px] text-ink-faint">
                Desative um addon para tirá-lo do aplicativo sem perder a configuração.
              </p>
            </div>
          </div>

          <ul className="space-y-2.5">
            {addons.map((addon) => {
              const resources = resourcesOf(addon)
              const name = addonLabel(addon)
              return (
                <li
                  key={addon.url}
                  className={cn(
                    'flex flex-col gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 transition sm:flex-row sm:items-start',
                    !addon.enabled && 'opacity-60',
                  )}
                >
                  <span
                    className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] text-[15px] font-semibold text-ink"
                    style={{ background: addonAccent(addon.url) }}
                  >
                    {name.slice(0, 1).toUpperCase()}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[14px] font-semibold tracking-tight text-ink">{name}</p>
                      {addon.manifest?.version && (
                        <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-px text-[9.5px] font-medium text-ink-faint">
                          v{addon.manifest.version}
                        </span>
                      )}
                      {addon.required && (
                        <span className="rounded border border-amber-300/25 bg-amber-300/10 px-1.5 py-px text-[9.5px] font-medium uppercase tracking-wide text-amber-200/90">
                          Essencial
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-ghost">{addonHost(addon.url)}</p>
                    {addon.manifest?.description && (
                      <p className="mt-2 line-clamp-2 max-w-2xl text-[12px] leading-5 text-ink-faint">
                        {addon.manifest.description}
                      </p>
                    )}

                    {addon.manifest ? (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {resources.map((resource) => (
                          <span
                            key={resource}
                            className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[10px] text-ink-dim"
                          >
                            {RESOURCE_LABELS[resource] ?? resource}
                          </span>
                        ))}
                        {addon.manifest.types?.slice(0, 4).map((type) => (
                          <span
                            key={type}
                            className="rounded-full border border-white/[0.06] px-2 py-0.5 text-[10px] text-ink-ghost"
                          >
                            {type}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          setRefreshing(addon.url)
                          const ok = await refreshAddon(addon.url)
                          setRefreshing(null)
                          push({
                            title: ok ? 'Manifest atualizado' : 'Manifest indisponível',
                            tone: ok ? 'success' : 'error',
                          })
                        }}
                        className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-amber-200/90 transition hover:text-amber-100"
                      >
                        {refreshing === addon.url ? (
                          <Loader2 size={11} className="animate-spin" />
                        ) : (
                          <RefreshCw size={11} />
                        )}
                        Manifest não carregado — tentar de novo
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 self-end sm:self-start">
                    {/* Nada de mandar o usuário para o site do addon: copiamos a URL. */}
                    <button
                      type="button"
                      onClick={async () => {
                        const manifestUrl = `${addon.url}/manifest.json`
                        try {
                          await navigator.clipboard.writeText(manifestUrl)
                          push({ title: 'URL do manifest copiada', description: manifestUrl })
                        } catch {
                          push({ title: 'Não foi possível copiar', description: manifestUrl })
                        }
                      }}
                      className="flex size-8 items-center justify-center rounded-full text-ink-ghost transition hover:bg-white/[0.06] hover:text-ink"
                      aria-label={`Copiar URL do manifest de ${name}`}
                    >
                      <Link2 size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={addon.required}
                      onClick={() => {
                        removeAddon(addon.url)
                        push({ title: `${name} removido` })
                      }}
                      className="flex size-8 items-center justify-center rounded-full text-ink-ghost transition hover:bg-red-500/10 hover:text-red-300 disabled:pointer-events-none disabled:opacity-25"
                      aria-label={`Remover ${name}`}
                    >
                      <Trash2 size={13} />
                    </button>
                    <Switch
                      checked={addon.enabled}
                      disabled={addon.required}
                      onChange={() => toggleAddon(addon.url)}
                      label={`Ativar ${name}`}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        {recommended.length > 0 && (
          <section className="mt-10">
            <h2 className="section-title">Recomendados</h2>
            <p className="mt-1 text-[12px] text-ink-faint">
              Addons conhecidos que funcionam bem com o protocolo aberto do Stremio.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {recommended.map((item) => (
                <div
                  key={item.url}
                  className="group flex flex-col rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 transition hover:border-white/[0.15] hover:bg-white/[0.04]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex size-9 items-center justify-center rounded-lg border border-white/[0.08] text-[13px] font-semibold text-ink"
                        style={{ background: addonAccent(item.url) }}
                      >
                        {item.name.slice(0, 1)}
                      </span>
                      <div>
                        <p className="text-[13px] font-semibold text-ink">{item.name}</p>
                        <p className="text-[10px] uppercase tracking-wider text-ink-ghost">
                          {item.tag}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] text-ink-ghost">{addonHost(item.url)}</span>
                  </div>
                  <p className="mt-3 flex-1 text-[11.5px] leading-5 text-ink-faint">
                    {item.description}
                  </p>
                  <button
                    type="button"
                    onClick={() => installRecommended(item.url, item.name)}
                    disabled={installing === item.url}
                    className="btn-ghost mt-3 h-9 w-full text-[12px]"
                  >
                    {installing === item.url ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : installedUrls.has(item.url) ? (
                      <Check size={13} />
                    ) : (
                      <Download size={13} />
                    )}
                    Instalar
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="mt-10 grid gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 sm:grid-cols-3 sm:p-6">
          {[
            {
              icon: Layers,
              title: 'Manifesto',
              text: 'Cada addon publica um JSON com nome, versão e os recursos que oferece.',
            },
            {
              icon: Link2,
              title: 'Protocolo aberto',
              text: 'Catálogos, metadados, streams e legendas seguem o mesmo contrato do Stremio.',
            },
            {
              icon: Check,
              title: 'Seu controle',
              text: 'Nada é enviado para a nuvem: tudo fica no seu navegador, por perfil.',
            },
          ].map((item) => (
            <div key={item.title}>
              <item.icon size={15} className="text-amber-200/80" />
              <p className="mt-2.5 text-[12.5px] font-medium text-ink">{item.title}</p>
              <p className="mt-1 text-[11px] leading-5 text-ink-faint">{item.text}</p>
            </div>
          ))}
        </section>

        <section className="mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 sm:p-5">
          <p className="eyebrow text-amber-200/80">Reprodução no app</p>
          <p className="mt-2 text-[13px] font-medium text-ink">O que toca dentro do Sessão</p>
          <div className="mt-3.5 grid gap-4 sm:grid-cols-2">
            <div className="flex gap-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border border-emerald-300/20 bg-emerald-300/[0.07] text-emerald-200/80">
                <Play size={13} fill="currentColor" />
              </span>
              <div>
                <p className="text-[12.5px] font-medium text-ink">Addons com link HTTP ou HLS</p>
                <p className="mt-1 text-[11px] leading-5 text-ink-faint">
                  Entregam a URL do vídeo e o player do Sessão reproduz na hora, com as legendas
                  vindas do seu addon de subtitles.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border border-amber-300/20 bg-amber-300/[0.07] text-amber-200/80">
                <Magnet size={13} />
              </span>
              <div>
                <p className="text-[12.5px] font-medium text-ink">Torrents (P2P)</p>
                <p className="mt-1 text-[11px] leading-5 text-ink-faint">
                  O navegador não baixa torrent: o painel de fontes copia o magnet e abre o título
                  no Stremio ou em um app de torrents compatível.
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-white/[0.06] px-4 py-3 text-[11px] text-ink-ghost">
          <p>Procure mais addons na lista oficial da comunidade.</p>
          <a
            href="https://github.com/Stremio/stremio-addons-list"
            target="_blank"
            rel="noreferrer"
            className="flex shrink-0 items-center gap-1 text-ink-faint transition hover:text-ink"
          >
            Ver lista <ArrowUpRight size={12} />
          </a>
        </div>

        <p className="mt-6 text-[10.5px] leading-5 text-ink-ghost">
          Ao instalar, a URL do addon é consultada pelo servidor do Sessão e usada no navegador.
          Addons de terceiros têm suas próprias políticas — verifique antes de usar.{' '}
          <Link
            href="/perfil"
            className="text-ink-faint underline decoration-white/[0.15] underline-offset-2"
          >
            Saiba como seus dados são tratados
          </Link>
          .
        </p>
      </div>

      <Footer addons={addons} />
    </div>
  )
}
