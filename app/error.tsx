'use client'

import Link from 'next/link'
import { BrandMark } from '@/components/Brand'

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="page-glow flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <div className="flex items-center gap-2.5 text-ink">
        <BrandMark size={26} />
        <span className="text-[13px] font-semibold uppercase tracking-brand">Sessão</span>
      </div>
      <h1 className="mt-10 max-w-lg font-serif text-[32px] leading-tight text-ink sm:text-[42px]">
        A sessão foi interrompida
      </h1>
      <p className="mt-3 max-w-sm text-[13px] leading-6 text-ink-faint">
        Algo saiu do roteiro enquanto carregávamos esta página. Tente novamente — seus perfis e listas
        continuam salvos.
      </p>
      <div className="mt-7 flex gap-2">
        <button type="button" onClick={reset} className="btn-accent h-10 px-5 text-[12.5px]">
          Tentar novamente
        </button>
        <Link href="/" className="btn-ghost h-10 px-4 text-[12.5px]">
          Ir para o início
        </Link>
      </div>
    </div>
  )
}
