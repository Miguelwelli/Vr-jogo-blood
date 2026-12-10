'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Bookmark, Blocks, Home, Search, UserRound } from 'lucide-react'
import { cn } from '@/lib/utils'

const ITEMS = [
  { href: '/', label: 'Início', icon: Home },
  { href: '/buscar', label: 'Buscar', icon: Search },
  { href: '/minha-lista', label: 'Minha lista', icon: Bookmark },
  { href: '/addons', label: 'Addons', icon: Blocks },
  { href: '/perfil', label: 'Perfil', icon: UserRound },
]

export function LiquidDock() {
  const pathname = usePathname()
  const navRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([])
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null)
  const [pointer, setPointer] = useState({ x: 50, y: 40 })
  const [hovered, setHovered] = useState<number | null>(null)

  const activeIndex = ITEMS.findIndex((item) => {
    if (item.href === '/') {
      return pathname === '/' || pathname.startsWith('/titulo') || pathname.startsWith('/explorar')
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`)
  })

  useEffect(() => {
    const measure = () => {
      const element = itemRefs.current[activeIndex]
      const nav = navRef.current
      if (!element || !nav) {
        setPill(null)
        return
      }
      const elementRect = element.getBoundingClientRect()
      const navRect = nav.getBoundingClientRect()
      setPill({ left: elementRect.left - navRect.left, width: elementRect.width })
    }
    const frame = window.requestAnimationFrame(measure)
    const timer = window.setTimeout(measure, 420)
    window.addEventListener('resize', measure)
    return () => {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(timer)
      window.removeEventListener('resize', measure)
    }
  }, [activeIndex, pathname])

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-2 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-3 sm:pb-[max(16px,env(safe-area-inset-bottom))]">
      <div className="pointer-events-auto relative">
        <div
          aria-hidden="true"
          className="absolute -inset-x-10 -bottom-5 top-4 -z-10 rounded-[48px] bg-[radial-gradient(55%_120%_at_50%_100%,rgba(233,148,44,0.20),transparent_72%)] blur-2xl"
        />

        <div
          ref={navRef}
          role="navigation"
          aria-label="Navegação principal"
          onPointerMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect()
            setPointer({
              x: ((event.clientX - rect.left) / rect.width) * 100,
              y: ((event.clientY - rect.top) / rect.height) * 100,
            })
          }}
          onPointerLeave={() => {
            setHovered(null)
            setPointer({ x: 50, y: 40 })
          }}
          className="relative isolate flex items-center gap-0.5 overflow-hidden rounded-[24px] p-1.5 sm:gap-1 sm:rounded-[26px] sm:p-2"
          style={{
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(255,255,255,0.05), 0 26px 60px -20px rgba(0,0,0,0.9)',
          }}
        >
          {/* 1 — refração real do fundo */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-[24px] sm:rounded-[26px]"
            style={{
              backdropFilter: 'blur(20px) saturate(185%) brightness(1.16)',
              WebkitBackdropFilter: 'blur(20px) saturate(185%) brightness(1.16)',
            }}
          />

          {/* 2 — corpo de vidro com distorção líquida */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-[24px] opacity-95 sm:rounded-[26px]"
            style={{
              background:
                'linear-gradient(158deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.06) 30%, rgba(8,10,13,0.18) 60%, rgba(255,255,255,0.09) 100%)',
              filter: 'url(#sessao-liquid)',
            }}
          />

          {/* 3 — brilho que segue o cursor */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-[24px] opacity-80 transition-opacity duration-500 sm:rounded-[26px]"
            style={{
              background: `radial-gradient(170px circle at ${pointer.x}% ${pointer.y}%, rgba(255,255,255,0.22), transparent 60%)`,
              mixBlendMode: 'screen',
            }}
          />

          {/* 4 — borda cromática */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-[24px] sm:rounded-[26px]"
            style={{
              padding: '1px',
              background:
                'linear-gradient(128deg, rgba(255,196,124,0.65), rgba(255,255,255,0.14) 26%, rgba(255,255,255,0.05) 58%, rgba(150,196,255,0.42))',
              WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
              WebkitMaskComposite: 'xor',
              mask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
              maskComposite: 'exclude',
              opacity: 0.85,
            }}
          />

          {/* 5 — especular superior */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-5 top-0 h-px rounded-full bg-gradient-to-r from-transparent via-white/70 to-transparent"
          />

          {activeIndex >= 0 && (
            <div
              aria-hidden="true"
              className="absolute bottom-1.5 top-1.5 rounded-[17px] transition-[left,width] duration-[520ms] ease-swift sm:bottom-2 sm:top-2 sm:rounded-[19px]"
              style={{
                left: pill?.left ?? 0,
                width: pill?.width ?? 0,
                opacity: pill ? 1 : 0,
                background:
                  'linear-gradient(180deg, rgba(242,193,103,0.32) 0%, rgba(233,148,44,0.16) 55%, rgba(233,148,44,0.09) 100%)',
                boxShadow:
                  'inset 0 1px 0 rgba(255,236,199,0.55), inset 0 -1px 0 rgba(255,255,255,0.06), 0 8px 22px -10px rgba(233,148,44,0.65)',
                border: '1px solid rgba(255,214,150,0.26)',
              }}
            />
          )}

          <ul className="relative z-10 flex items-stretch gap-0.5 sm:gap-1">
            {ITEMS.map((item, index) => {
              const active = index === activeIndex
              const Icon = item.icon
              const distance = hovered === null ? 99 : Math.abs(index - hovered)
              const scale = distance === 0 ? 1.1 : distance === 1 ? 1.045 : 1
              const lift = distance <= 1 ? -3 : 0

              return (
                <li key={item.href} className="flex">
                  <Link
                    ref={(node) => {
                      itemRefs.current[index] = node
                    }}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onPointerEnter={() => setHovered(index)}
                    onClick={() => {
                      if (index === activeIndex) window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    className={cn(
                      'flex w-[54px] flex-col items-center justify-center gap-1 rounded-[17px] py-2 outline-none transition-[color,transform] duration-300 ease-swift active:scale-95 sm:w-[66px] sm:rounded-[19px] sm:py-2.5',
                      active ? 'text-amber-100' : 'text-ink-faint hover:text-ink',
                    )}
                    style={{ transform: `translateY(${lift}px) scale(${scale})` }}
                  >
                    <Icon
                      size={18}
                      strokeWidth={active ? 2.2 : 1.7}
                      className={cn(
                        'transition-all duration-300',
                        active && 'drop-shadow-[0_0_10px_rgba(242,193,103,0.6)]',
                      )}
                    />
                    <span
                      className={cn(
                        'text-[9px] font-medium leading-none tracking-[0.03em] transition-colors sm:text-[10.5px]',
                        active ? 'text-amber-100' : 'text-ink-ghost',
                      )}
                    >
                      {item.label}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </div>
  )
}

export function LiquidFilterDefs() {
  return (
    <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute h-0 w-0">
      <defs>
        <filter id="sessao-liquid" x="-15%" y="-30%" width="130%" height="160%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.012 0.026"
            numOctaves="2"
            seed="11"
            result="noise"
          />
          <feGaussianBlur in="noise" stdDeviation="1.2" result="soft" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="soft"
            scale="16"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  )
}
