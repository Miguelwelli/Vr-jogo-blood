'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  Blocks,
  Bookmark,
  Clock,
  Ghost,
  LogOut,
  RotateCcw,
  Shield,
  Trash2,
  Users,
} from 'lucide-react'
import { Avatar } from '@/components/Avatar'
import { ArtworkWide } from '@/components/Poster'
import { Footer } from '@/components/Footer'
import { useToast } from '@/components/Toast'
import { useStore, useProfileLibrary, useProfileProgress } from '@/lib/store'
import { relativeTime } from '@/lib/utils'

export default function ProfilePage() {
  const router = useRouter()
  const {
    profile,
    profiles,
    addons,
    hydrated,
    signOut,
    removeProgress,
    removeFromLibrary,
    resetAll,
    selectProfile,
    enterGuest,
  } = useStore()
  const library = useProfileLibrary()
  const progress = useProfileProgress()
  const { push } = useToast()
  const [confirmReset, setConfirmReset] = useState(false)

  if (!hydrated) {
    return <div className="min-h-screen pt-28" />
  }

  const activeAddons = addons.filter((addon) => addon.enabled).length

  return (
    <div className="page-glow min-h-screen">
      <div className="mx-auto max-w-[1100px] px-4 pb-10 pt-24 sm:px-6 sm:pt-28 lg:px-10">
        <p className="eyebrow">Perfil</p>

        <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 sm:gap-5">
            {profile && (
              <Avatar variant={profile.avatar} color={profile.color} size={76} ring className="shadow-lift" />
            )}
            <div>
              <h1 className="font-serif text-[34px] leading-none tracking-tight text-ink sm:text-[44px]">
                {profile?.name ?? 'Visitante'}
              </h1>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="chip">
                  {profile?.guest
                    ? 'Convidado'
                    : profile?.kids
                      ? 'Modo infantil'
                      : 'Perfil padrão'}
                </span>
                <span className="text-[11px] text-ink-ghost">
                  {profile?.guest
                    ? 'Sessão temporária · histórico não é salvo'
                    : `Desde ${profile ? new Date(profile.createdAt).toLocaleDateString('pt-BR') : '—'}`}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link href="/perfis" className="btn-ghost h-10 px-4 text-[12px]">
              <Users size={13} /> Trocar perfil
            </Link>
            <button
              type="button"
              onClick={() => {
                signOut()
                router.push('/perfis')
              }}
              className="btn-quiet h-10 px-3 text-[12px]"
            >
              <LogOut size={13} /> Sair
            </button>
          </div>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            { icon: Bookmark, label: 'Na sua lista', value: library.length, href: '/minha-lista' },
            { icon: Clock, label: 'Em andamento', value: progress.length, href: '/perfil' },
            { icon: Blocks, label: 'Addons ativos', value: activeAddons, href: '/addons' },
          ].map((stat) => (
            <Link
              key={stat.label}
              href={stat.href}
              className="group rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 transition hover:border-white/[0.15] hover:bg-white/[0.04]"
            >
              <div className="flex items-center justify-between">
                <stat.icon size={15} className="text-ink-faint" />
                <ArrowRight
                  size={13}
                  className="text-ink-ghost transition group-hover:translate-x-0.5 group-hover:text-ink"
                />
              </div>
              <p className="mt-3 font-serif text-[28px] leading-none text-ink">{stat.value}</p>
              <p className="mt-1.5 text-[11px] text-ink-faint">{stat.label}</p>
            </Link>
          ))}
        </div>

        <section className="mt-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="section-title">Histórico</h2>
              <p className="mt-1 text-[12px] text-ink-faint">
                Retome de onde parou. As posições são salvas neste dispositivo.
              </p>
            </div>
            {progress.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  progress.forEach((item) => removeProgress(item.key))
                  push({ title: 'Histórico limpo' })
                }}
                className="shrink-0 text-[11px] text-ink-ghost transition hover:text-ink-dim"
              >
                Limpar
              </button>
            )}
          </div>

          {progress.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-white/[0.09] bg-white/[0.015] px-5 py-8 text-[12px] text-ink-faint">
              Nada por aqui ainda. Ao abrir um player ou marcar um episódio, ele aparece neste
              histórico.
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {progress.slice(0, 8).map((item) => (
                <li
                  key={item.key}
                  className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-2"
                >
                  <div className="relative aspect-video w-[92px] shrink-0 overflow-hidden rounded-lg bg-noir-800">
                    <ArtworkWide src={item.background ?? item.poster} alt={item.name} id={item.id} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium text-ink">{item.name}</p>
                    <p className="mt-0.5 truncate text-[10.5px] text-ink-ghost">
                      {item.type === 'series' && item.season !== undefined
                        ? `Temporada ${item.season} · Episódio ${item.episode}`
                        : 'Filme'}
                      {item.duration > 0
                        ? ` · ${Math.round((item.position / item.duration) * 100)}% assistido`
                        : ''}
                      {` · há ${relativeTime(item.updatedAt)}`}
                    </p>
                  </div>
                  <Link
                    href={`/titulo/${item.type}/${item.id}`}
                    className="hidden rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-ink-dim transition hover:border-white/25 hover:text-ink sm:block"
                  >
                    Retomar
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeProgress(item.key)}
                    className="flex size-8 shrink-0 items-center justify-center rounded-full text-ink-ghost transition hover:bg-white/[0.06] hover:text-ink"
                    aria-label={`Remover ${item.name} do histórico`}
                  >
                    <Trash2 size={12} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="section-title">Perfis neste dispositivo</h2>
              <p className="mt-1 text-[12px] text-ink-faint">
                Cada perfil tem lista, histórico e buscas próprios.
              </p>
            </div>
            <Link href="/perfis" className="text-[11px] text-ink-ghost transition hover:text-ink-dim">
              Gerenciar
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                enterGuest()
                push({ title: 'Modo convidado · nada será salvo' })
              }}
              className={
                'flex items-center gap-2.5 rounded-full border py-1.5 pl-1.5 pr-4 transition ' +
                (profile?.guest
                  ? 'border-amber-200/40 bg-amber-300/10'
                  : 'border-white/[0.08] bg-white/[0.02] hover:border-white/20')
              }
            >
              <span className="flex size-[30px] items-center justify-center rounded-full bg-white/[0.06] text-ink-dim">
                <Ghost size={15} />
              </span>
              <span className="text-[12px] font-medium text-ink">Convidado</span>
              {profile?.guest && <span className="size-1.5 rounded-full bg-amber-300" />}
            </button>
            {profiles.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  selectProfile(item.id)
                  push({ title: `Perfil ${item.name} ativo`, tone: 'success' })
                }}
                className={
                  'flex items-center gap-2.5 rounded-full border py-1.5 pl-1.5 pr-4 transition ' +
                  (item.id === profile?.id
                    ? 'border-amber-200/40 bg-amber-300/10'
                    : 'border-white/[0.08] bg-white/[0.02] hover:border-white/20')
                }
              >
                <Avatar variant={item.avatar} color={item.color} size={30} />
                <span className="text-[12px] font-medium text-ink">{item.name}</span>
                {item.id === profile?.id && <span className="size-1.5 rounded-full bg-amber-300" />}
              </button>
            ))}
            <Link
              href="/perfis"
              className="flex items-center gap-2 rounded-full border border-dashed border-white/[0.15] px-4 py-2 text-[12px] text-ink-faint transition hover:border-white/30 hover:text-ink"
            >
              <Users size={13} /> Adicionar
            </Link>
          </div>
        </section>

        <section className="mt-10 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Shield size={15} className="text-ink-faint" />
            <h2 className="text-[13.5px] font-semibold text-ink">Dados e privacidade</h2>
          </div>
          <p className="mt-2 max-w-2xl text-[11.5px] leading-5 text-ink-faint">
            Perfis, listas, histórico e addons ficam no armazenamento local do navegador. Nenhuma
            conta é criada e nenhum dado é enviado para servidores do Sessão.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                library.forEach((item) => removeFromLibrary(item.type, item.id))
                push({ title: 'Lista esvaziada' })
              }}
              className="btn-quiet h-9 border border-white/[0.08] px-3.5 text-[11.5px]"
            >
              <Trash2 size={12} /> Limpar minha lista
            </button>
            <button
              type="button"
              onClick={() => {
                progress.forEach((item) => removeProgress(item.key))
                push({ title: 'Histórico limpo' })
              }}
              className="btn-quiet h-9 border border-white/[0.08] px-3.5 text-[11.5px]"
            >
              <Clock size={12} /> Limpar histórico
            </button>
            {confirmReset ? (
              <span className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetAll()
                    router.push('/')
                  }}
                  className="h-9 rounded-full bg-red-500/[0.15] px-3.5 text-[11.5px] font-medium text-red-300 transition hover:bg-red-500/25"
                >
                  Confirmar restauração
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-[11.5px] text-ink-ghost hover:text-ink"
                >
                  Cancelar
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="btn-quiet h-9 border border-white/[0.08] px-3.5 text-[11.5px]"
              >
                <RotateCcw size={12} /> Restaurar aplicativo
              </button>
            )}
          </div>
        </section>

        <p className="mt-8 text-[10.5px] text-ink-ghost">
          Sessão 1.0 · {addons.length} addons configurados · protocolo Stremio
        </p>
      </div>

      <Footer addons={addons} />
    </div>
  )
}
