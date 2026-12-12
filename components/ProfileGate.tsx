'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Ghost, Pencil, Plus, Trash2, X } from 'lucide-react'
import { Avatar } from './Avatar'
import { Brand } from './Brand'
import { AVATAR_VARIANTS, PROFILE_COLORS, useStore } from '@/lib/store'
import { useMediaQuery } from '@/lib/hooks'
import { cn } from '@/lib/utils'
import type { Profile } from '@/lib/types'

interface ProfileEditorProps {
  initial?: Profile
  canDelete?: boolean
  dismissible?: boolean
  onSave: (data: { name: string; avatar: string; color: string; kids: boolean }) => void
  onDelete?: () => void
  onCancel: () => void
}

function ProfileEditor({
  initial,
  canDelete,
  dismissible = true,
  onSave,
  onDelete,
  onCancel,
}: ProfileEditorProps) {
  const [name, setName] = useState(initial?.name ?? '')
  const [avatar, setAvatar] = useState(initial?.avatar ?? 'sol')
  const [color, setColor] = useState(initial?.color ?? 'amber')
  const [kids, setKids] = useState(initial?.kids ?? false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const value = name.trim()
        if (!value) return
        onSave({ name: value, avatar, color, kids })
      }}
      className="glass-dark w-full max-w-[440px] animate-scale-in rounded-[26px] p-6 shadow-lift sm:p-7"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="eyebrow">{initial ? 'Editar perfil' : 'Novo perfil'}</p>
          <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-ink">
            {initial ? initial.name : 'Quem vai assistir?'}
          </h2>
        </div>
        {dismissible && (
          <button
            type="button"
            onClick={onCancel}
            className="flex size-8 items-center justify-center rounded-full text-ink-faint transition hover:bg-white/10 hover:text-ink"
            aria-label="Cancelar"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <div className="mt-6 flex items-center gap-4">
        <Avatar variant={avatar} color={color} size={56} ring />
        <div className="flex-1">
          <label htmlFor="profile-name" className="eyebrow mb-1.5 block">
            Nome
          </label>
          <input
            id="profile-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={18}
            placeholder="Ex.: Miguel"
            autoFocus
            className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-ink placeholder:text-ink-ghost focus:border-amber-300/40 focus:bg-white/[0.07] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-5">
        <p className="eyebrow mb-2">Ícone</p>
        <div className="flex flex-wrap gap-2">
          {AVATAR_VARIANTS.map((variant) => (
            <button
              key={variant}
              type="button"
              onClick={() => setAvatar(variant)}
              aria-label={`Ícone ${variant}`}
              aria-pressed={avatar === variant}
              className={cn(
                'relative rounded-full p-[2px] transition',
                avatar === variant ? 'ring-2 ring-amber-300' : 'ring-1 ring-white/10 hover:ring-white/30',
              )}
            >
              <Avatar variant={variant} color={color} size={38} />
              {avatar === variant && (
                <span className="absolute -bottom-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-amber-300 text-noir-950">
                  <Check size={10} strokeWidth={3} />
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5">
        <p className="eyebrow mb-2">Cor</p>
        <div className="flex gap-2.5">
          {PROFILE_COLORS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setColor(item.id)}
              aria-label={item.label}
              aria-pressed={color === item.id}
              className={cn(
                'size-7 rounded-full transition',
                color === item.id ? 'ring-2 ring-ink ring-offset-2 ring-offset-noir-900' : 'ring-1 ring-white/[0.15]',
              )}
              style={{ background: `linear-gradient(140deg, ${item.from}, ${item.to})` }}
            />
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setKids((value) => !value)}
        className="mt-5 flex w-full items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3 text-left"
      >
        <span>
          <span className="block text-[13px] font-medium text-ink">Modo infantil</span>
          <span className="mt-0.5 block text-[11.5px] leading-4 text-ink-faint">
            Oculta terror, crime e conteúdo adulto
          </span>
        </span>
        <span
          className={cn(
            'relative h-6 w-10 shrink-0 rounded-full transition-colors',
            kids ? 'bg-amber-400' : 'bg-white/[0.15]',
          )}
        >
          <span
            className={cn(
              'absolute left-0.5 top-0.5 size-5 rounded-full bg-noir-950 transition-transform',
              kids ? 'translate-x-4' : 'translate-x-0',
            )}
          />
        </span>
      </button>

      <div className="mt-6 flex items-center gap-2">
        <button type="submit" className="btn-accent h-10 flex-1 text-[13.5px]" disabled={!name.trim()}>
          {initial ? 'Salvar alterações' : 'Criar perfil'}
        </button>
        {dismissible && (
          <button type="button" onClick={onCancel} className="btn-quiet h-10 px-4 text-[13px]">
            Cancelar
          </button>
        )}
      </div>

      {canDelete && onDelete && (
        <div className="mt-4 border-t border-white/[0.06] pt-4">
          {confirmDelete ? (
            <div className="flex items-center justify-between gap-3">
              <p className="text-[12px] text-ink-faint">Apagar perfil e histórico?</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onDelete}
                  className="rounded-full bg-red-500/[0.15] px-3 py-1.5 text-[12px] font-medium text-red-300 hover:bg-red-500/25"
                >
                  Apagar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-full px-3 py-1.5 text-[12px] text-ink-faint hover:text-ink"
                >
                  Não
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="flex items-center gap-1.5 text-[12px] text-ink-faint transition hover:text-red-300"
            >
              <Trash2 size={12} /> Excluir perfil
            </button>
          )}
        </div>
      )}
    </form>
  )
}

interface ProfileGateProps {
  variant?: 'overlay' | 'page'
  onClose?: () => void
}

export function ProfileGate({ variant = 'overlay', onClose }: ProfileGateProps) {
  const router = useRouter()
  const { hydrated, profiles, createProfile, updateProfile, deleteProfile, selectProfile, enterGuest } =
    useStore()
  const [manage, setManage] = useState(false)
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const isDesktop = useMediaQuery('(min-width: 640px)')
  const isLarge = useMediaQuery('(min-width: 1280px)')
  const avatarSize = isLarge ? 148 : isDesktop ? 124 : 92

  useEffect(() => {
    document.body.style.overflow = variant === 'overlay' ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [variant])

  if (!hydrated) return null

  const choose = (id: string) => {
    selectProfile(id)
    if (variant === 'page') router.push('/')
    onClose?.()
  }

  const chooseGuest = () => {
    enterGuest()
    if (variant === 'page') router.push('/')
    onClose?.()
  }

  const content = (
    <div className="relative flex min-h-full flex-col">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute left-1/2 top-[-20%] h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(233,148,44,0.16),transparent)] blur-2xl" />
        <div className="absolute bottom-[-10%] left-[-5%] h-[420px] w-[620px] rounded-full bg-[radial-gradient(closest-side,rgba(120,160,220,0.10),transparent)] blur-2xl" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,8,10,0.2),rgba(7,8,10,0.9))]" />
      </div>

      <div className="flex items-center justify-between px-5 pt-6 sm:px-10 sm:pt-8">
        <Brand />
        {variant === 'page' && (
          <button
            type="button"
            onClick={() => router.back()}
            className="text-[12.5px] text-ink-faint transition hover:text-ink"
          >
            Voltar
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-5 py-14 sm:py-20">
        {profiles.length === 0 ? (
          <div className="flex w-full max-w-[440px] flex-col items-center">
            <p className="eyebrow mb-3">Bem-vindo ao Sessão</p>
            <h1 className="text-center font-serif text-[40px] leading-[1.05] tracking-tight text-ink sm:text-[50px]">
              Seu cinema, <em className="text-amber-300">do seu jeito</em>
            </h1>
            <p className="mt-4 max-w-md text-center text-[13.5px] leading-6 text-ink-dim">
              Catálogos, fontes e metadados que você já usa no Stremio — agora em uma experiência
              feita para descobrir o próximo filme.
            </p>
            <div className="mt-8 w-full">
              <ProfileEditor
                dismissible={false}
                onCancel={() => setEditing(null)}
                onSave={(data) => {
                  createProfile(data)
                  onClose?.()
                }}
              />
              <button
                type="button"
                onClick={chooseGuest}
                className="mt-5 flex items-center gap-1.5 text-[12.5px] text-ink-faint transition hover:text-ink"
              >
                <Ghost size={14} /> Entrar como convidado
              </button>
            </div>
          </div>
        ) : editing ? (
          <div className="flex w-full flex-col items-center">
            <ProfileEditor
              initial={editing !== 'new' ? profiles.find((item) => item.id === editing) : undefined}
              canDelete={editing !== 'new'}
              onCancel={() => setEditing(null)}
              onSave={(data) => {
                if (editing === 'new') createProfile(data)
                else updateProfile(editing, data)
                setEditing(null)
                setManage(false)
              }}
              onDelete={() => {
                deleteProfile(editing as string)
                setEditing(null)
                setManage(false)
              }}
            />
          </div>
        ) : (
          <>
            <p className="eyebrow mb-3">Perfis</p>
            <h1 className="text-center font-serif text-[40px] leading-[1.05] tracking-tight text-ink sm:text-[54px] lg:text-[60px]">
              Quem está <em className="text-amber-300">assistindo</em>?
            </h1>

            <div className="mt-10 flex max-w-5xl flex-wrap items-start justify-center gap-x-7 gap-y-8 sm:mt-12 sm:gap-x-10 lg:gap-x-12">
              <button
                type="button"
                onClick={chooseGuest}
                className="group flex w-[92px] flex-col items-center sm:w-[124px] lg:w-[148px]"
                aria-label="Entrar como convidado"
              >
                <span
                  className="flex items-center justify-center rounded-full border border-white/[0.12] bg-[linear-gradient(150deg,rgba(255,255,255,0.07),rgba(255,255,255,0.015))] text-ink-dim transition-all duration-300 ease-swift group-hover:-translate-y-1 group-hover:border-amber-300/40 group-hover:text-amber-200 group-hover:shadow-[0_10px_30px_-10px_rgba(233,148,44,0.45)]"
                  style={{ width: avatarSize, height: avatarSize }}
                >
                  <Ghost size={Math.round(avatarSize * 0.34)} strokeWidth={1.4} />
                </span>
                <span className="mt-3 max-w-full truncate text-[13px] font-medium text-ink-dim transition group-hover:text-ink">
                  Convidado
                </span>
                <span className="mt-1 text-[9.5px] uppercase tracking-wider text-ink-ghost">
                  Sem salvar
                </span>
              </button>

              {profiles.map((item) => (
                <div key={item.id} className="group relative flex w-[92px] flex-col items-center sm:w-[124px] lg:w-[148px]">
                  <button
                    type="button"
                    onClick={() => (manage ? setEditing(item.id) : choose(item.id))}
                    className="relative block overflow-hidden rounded-full transition-all duration-300 ease-swift hover:-translate-y-1 hover:scale-[1.03]"
                    aria-label={manage ? `Editar ${item.name}` : `Entrar como ${item.name}`}
                  >
                    <Avatar variant={item.avatar} color={item.color} size={avatarSize} ring />
                    <span className="absolute inset-0 rounded-full ring-1 ring-inset ring-white/10 transition group-hover:ring-2 group-hover:ring-amber-200/70" />
                    {manage && (
                      <span className="absolute inset-0 flex items-center justify-center rounded-full bg-noir-950/[0.65]">
                        <span className="flex size-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-ink backdrop-blur">
                          <Pencil size={15} />
                        </span>
                      </span>
                    )}
                  </button>
                  <span className="mt-3 max-w-full truncate text-[13px] font-medium text-ink-dim transition group-hover:text-ink">
                    {item.name}
                  </span>
                  {item.kids && (
                    <span className="mt-1 text-[9.5px] uppercase tracking-wider text-amber-300/80">
                      Infantil
                    </span>
                  )}
                </div>
              ))}

              {profiles.length < 5 && (
                <button
                  type="button"
                  onClick={() => setEditing('new')}
                  className="group flex w-[92px] flex-col items-center sm:w-[124px] lg:w-[148px]"
                >
                  <span
                    className="flex items-center justify-center rounded-full border border-dashed border-white/20 bg-white/[0.02] text-ink-faint transition-all duration-300 group-hover:-translate-y-1 group-hover:border-amber-300/50 group-hover:text-amber-200"
                    style={{ width: avatarSize, height: avatarSize }}
                  >
                    <Plus size={26} strokeWidth={1.6} />
                  </span>
                  <span className="mt-3 text-[13px] font-medium text-ink-faint transition group-hover:text-ink">
                    Adicionar perfil
                  </span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setManage((value) => !value)}
              className="mt-12 rounded-full border border-white/[0.12] bg-white/[0.04] px-5 py-2.5 text-[12.5px] font-medium text-ink-dim transition hover:border-white/25 hover:bg-white/[0.08] hover:text-ink"
            >
              {manage ? 'Concluir' : 'Gerenciar perfis'}
            </button>
          </>
        )}
      </div>

      <p className="px-5 pb-8 text-center text-[11px] leading-5 text-ink-ghost">
        Seus perfis, listas e histórico ficam salvos apenas neste dispositivo. Como convidado, nada
        é guardado.
      </p>
    </div>
  )

  if (variant === 'page') {
    return <div className="grain relative min-h-screen overflow-hidden bg-noir-950">{content}</div>
  }

  return (
    <div className="grain fixed inset-0 z-[80] overflow-y-auto bg-noir-950">{content}</div>
  )
}
