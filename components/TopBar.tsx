'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import { Brand } from './Brand'
import { CastMenu } from './CastMenu'
import { Avatar } from './Avatar'
import { useStore } from '@/lib/store'
import { cn } from '@/lib/utils'

export function TopBar() {
  const router = useRouter()
  const pathname = usePathname()
  const { profile } = useStore()
  const [scrolled, setScrolled] = useState(false)
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable
      if (event.key === '/' && !typing) {
        event.preventDefault()
        if (window.innerWidth >= 768 && inputRef.current) {
          inputRef.current.focus()
        } else {
          router.push('/buscar')
        }
      }
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        if (inputRef.current) {
          inputRef.current.focus()
        } else {
          router.push('/buscar')
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [router])

  const isHome = pathname === '/'

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-all duration-500 ease-swift',
        scrolled || !isHome
          ? 'border-b border-white/[0.06] bg-noir-950/80 backdrop-blur-2xl supports-[backdrop-filter]:bg-noir-950/60'
          : 'border-b border-transparent bg-gradient-to-b from-noir-950/90 via-noir-950/[0.45] to-transparent',
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1560px] items-center gap-3 px-4 sm:h-[72px] sm:px-6 lg:px-10">
        <Brand />

        <form
          onSubmit={(event) => {
            event.preventDefault()
            const value = query.trim()
            router.push(value ? `/buscar?q=${encodeURIComponent(value)}` : '/buscar')
          }}
          className="ml-4 hidden min-w-0 flex-1 items-center md:flex lg:ml-10 lg:max-w-md xl:max-w-lg"
          role="search"
        >
          <div className="group relative flex h-10 w-full items-center gap-2.5 rounded-full border border-white/[0.08] bg-white/[0.035] px-4 transition-colors focus-within:border-white/20 focus-within:bg-white/[0.07]">
            <Search size={15} className="shrink-0 text-ink-faint" />
            <input
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar filmes, séries e pessoas"
              className="min-w-0 flex-1 bg-transparent text-[13.5px] text-ink placeholder:text-ink-ghost focus:outline-none"
              aria-label="Buscar no catálogo"
            />
            <kbd className="hidden shrink-0 rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-[10px] font-medium text-ink-ghost lg:block">
              /
            </kbd>
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <CastMenu />
          {pathname !== '/buscar' && (
            <Link
              href="/buscar"
              aria-label="Buscar"
              className="pressable flex size-10 items-center justify-center rounded-full text-ink-dim hover:bg-white/[0.06] hover:text-ink md:hidden"
            >
              <Search size={18} />
            </Link>
          )}

          <Link
            href="/addons"
            className="hidden items-center gap-2 rounded-full px-3 py-2 text-[13px] font-medium text-ink-dim transition hover:bg-white/[0.05] hover:text-ink lg:flex"
          >
            Addons
          </Link>

          {profile ? (
            <Link
              href="/perfil"
              className="pressable group flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.04] py-1 pl-1 pr-2.5 hover:border-white/[0.15] hover:bg-white/[0.08] sm:pr-3"
            >
              <Avatar variant={profile.avatar} color={profile.color} size={28} />
              <span className="hidden max-w-[110px] truncate text-[12.5px] font-medium text-ink sm:block">
                {profile.name}
              </span>
              <ChevronDown
                size={13}
                className="hidden text-ink-ghost transition group-hover:text-ink-dim sm:block"
              />
            </Link>
          ) : (
            <Link href="/perfis" className="btn-ghost h-9 px-4 text-[13px]">
              Entrar
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
