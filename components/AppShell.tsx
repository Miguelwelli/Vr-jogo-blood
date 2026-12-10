'use client'

import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { LiquidDock, LiquidFilterDefs } from './LiquidDock'
import { TopBar } from './TopBar'
import { CastReceiver } from './CastMenu'
import { ProfileGate } from './ProfileGate'
import { useStore } from '@/lib/store'
import { cn } from '@/lib/utils'

export function AppShell({ children }: { children: ReactNode }) {
  const { hydrated, profile } = useStore()
  const pathname = usePathname()
  const bare = pathname.startsWith('/perfis')

  return (
    <>
      <LiquidFilterDefs />
      <CastReceiver />
      {!bare && <TopBar />}
      <main id="conteudo" className={cn('relative min-h-screen', !bare && 'pb-28 sm:pb-32')}>
        {children}
      </main>
      {!bare && <LiquidDock />}
      {!bare && hydrated && !profile && <ProfileGate />}
    </>
  )
}
