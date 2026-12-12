'use client'

import { useEffect, useRef, useState } from 'react'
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
  const tilesRef = useRef<HTMLDivElement>(null)

  /** Setas movem o foco entre os perfis: no controle da TV não existe Tab. */
  const onTileKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    const tiles = Array.from(
      tilesRef.current?.querySelectorAll<HTMLButtonElement>('[data-tile]') ?? [],
    )
    if (tiles.length === 0) return
    event.preventDefault()
    const current = tiles.indexOf(document.activeElement as HTMLButtonElement)
    const next = current === -1 ? 0 : (current + step + tiles.length) % tiles.length
    tiles[next].focus({ preventScroll: true })
  }
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const isDesktop = useMediaQuery('(min-width: 640px)')
  const isLarge = useMediaQuery('(min-width: 1280px)')
  const avatarSize = isLarge ? 168 : isDesktop ? 132 : 100

  useEffect(() => {
    document.body.style.overflow = variant === 'overlay' ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [variant])

  // Abre já com o primeiro card focado: o D-pad da TV funciona na hora.
  useEffect(() => {
    if (!hydrated || editing || manage) return
    const timer = window.setTimeout(() => {
      tilesRef.current?.querySelector<HTMLButtonElement>('[data-tile]')?.focus({ preventScroll: true })
    }, 120)
    return () => window.clearTimeout(timer)
  }, [hydrated, editing, manage, profiles.length])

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
        {editing ? (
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
            <p className="eyebrow mb-3">{profiles.length > 0 ? 'Perfis' : 'Bem-vindo ao Sessão'}</p>
            <h1 className="text-center font-serif text-[38px] leading-[1.05] tracking-tight text-ink sm:text-[54px] lg:text-[60px]">
              Quem está <em className="text-amber-300">assistindo</em>?
            </h1>
            {profiles.length === 0 && (
              <p className="mt-4 max-w-md text-center text-[13px] leading-6 text-ink-dim sm:text-[14px]">
                Crie um perfil para guardar sua lista e o histórico de onde parou — ou entre como
                convidado só para assistir.
              </p>
            )}

            <div
              ref={tilesRef}
              onKeyDown={onTileKeyDown}
              className="mt-10 flex max-w-5xl flex-wrap items-start justify-center gap-x-6 gap-y-8 sm:mt-12 sm:gap-x-9 lg:gap-x-12"
            >
              {profiles.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-tile
                  onClick={() => (manage ? setEditing(item.id) : choose(item.id))}
                  className="group flex flex-col items-center rounded-[28px] outline-none transition-transform duration-300 ease-swift hover:-translate-y-1 focus:-translate-y-1"
                  aria-label={manage ? `Editar ${item.name}` : `Entrar como ${item.name}`}
                >
                  <span
                    className="relative block overflow-hidden rounded-full ring-1 ring-white/10 transition-all duration-300 group-hover:ring-2 group-hover:ring-amber-200/70 group-focus:ring-2 group-focus:ring-amber-300 group-focus:ring-offset-4 group-focus:ring-offset-noir-950"
                    style={{ width: avatarSize, height: avatarSize }}
                  >
                    <Avatar variant={item.avatar} color={item.color} size={avatarSize} />
                    {manage && (
                      <span className="absolute inset-0 flex items-center justify-center rounded-full bg-noir-950/[0.65]">
                        <span className="flex size-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-ink backdrop-blur">
                          <Pencil size={16} />
                        </span>
                      </span>
                    )}
                  </span>
                  <span className="mt-3 max-w-full truncate text-[13.5px] font-medium text-ink-dim transition group-hover:text-ink group-focus:text-ink sm:text-[14.5px]">
                    {item.name}
                  </span>
                  <span className="mt-1 text-[10px] uppercase tracking-wider text-ink-ghost sm:text-[11px]">
                    {item.kids ? 'Infantil' : 'Com lista e histórico'}
                  </span>
                </button>
              ))}

              {profiles.length < 5 && (
                <button
                  type="button"
                  data-tile
                  onClick={() => setEditing('new')}
                  className="group flex flex-col items-center rounded-[28px] outline-none transition-transform duration-300 ease-swift hover:-translate-y-1 focus:-translate-y-1"
                  aria-label="Criar perfil"
                >
                  <span
                    className="flex items-center justify-center rounded-full border border-amber-200/40 bg-[linear-gradient(155deg,#F8C978_0%,#EE9A36_55%,#C9711C_100%)] text-noir-950 shadow-[0_18px_44px_-18px_rgba(233,148,44,0.85)] transition-all duration-300 group-hover:shadow-[0_22px_50px_-16px_rgba(233,148,44,1)] group-focus:ring-2 group-focus:ring-amber-300 group-focus:ring-offset-4 group-focus:ring-offset-noir-950"
                    style={{ width: avatarSize, height: avatarSize }}
                  >
                    <Plus size={Math.round(avatarSize * 0.3)} strokeWidth={1.8} />
                  </span>
                  <span className="mt-3 text-[13.5px] font-medium text-ink transition group-focus:text-ink sm:text-[14.5px]">
                    Criar perfil
                  </span>
                  <span className="mt-1 text-[10px] uppercase tracking-wider text-amber-200/70 sm:text-[11px]">
                    Com lista e histórico
                  </span>
                </button>
              )}

              <button
                type="button"
                data-tile
                onClick={chooseGuest}
                className="group flex flex-col items-center rounded-[28px] outline-none transition-transform duration-300 ease-swift hover:-translate-y-1 focus:-translate-y-1"
                aria-label="Entrar como convidado"
              >
                <span
                  className="flex items-center justify-center rounded-full border border-white/25 bg-[linear-gradient(155deg,#D3DCEE_0%,#ABB5D6_55%,#8791B8_100%)] text-[#232838] shadow-[0_18px_44px_-20px_rgba(150,170,220,0.7)] transition-all duration-300 group-focus:ring-2 group-focus:ring-amber-300 group-focus:ring-offset-4 group-focus:ring-offset-noir-950"
                  style={{ width: avatarSize, height: avatarSize }}
                >
                  <Ghost size={Math.round(avatarSize * 0.34)} strokeWidth={1.6} />
                </span>
                <span className="mt-3 text-[13.5px] font-medium text-ink-dim transition group-hover:text-ink group-focus:text-ink sm:text-[14.5px]">
                  Convidado
                </span>
                <span className="mt-1 text-[10px] uppercase tracking-wider text-ink-ghost sm:text-[11px]">
                  Sem salvar
                </span>
              </button>
            </div>

            <div className="mt-11 flex flex-col items-center gap-4">
              {profiles.length > 0 && (
                <button
                  type="button"
                  onClick={() => setManage((value) => !value)}
                  className="rounded-full border border-white/[0.12] bg-white/[0.04] px-5 py-2.5 text-[12.5px] font-medium text-ink-dim transition hover:border-white/25 hover:bg-white/[0.08] hover:text-ink"
                >
                  {manage ? 'Concluir' : 'Gerenciar perfis'}
                </button>
              )}
              <p className="hidden text-center text-[11px] text-ink-ghost sm:block">
                Use ← → e Enter também — funciona no controle da TV.
              </p>
            </div>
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
