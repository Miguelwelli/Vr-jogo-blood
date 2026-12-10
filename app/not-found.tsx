import Link from 'next/link'
import { BrandMark } from '@/components/Brand'

export default function NotFound() {
  return (
    <div className="page-glow flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <div className="flex items-center gap-2.5 text-ink">
        <BrandMark size={26} />
        <span className="text-[13px] font-semibold uppercase tracking-brand">Sessão</span>
      </div>
      <p className="mt-10 font-serif text-[64px] leading-none text-ink/20">404</p>
      <h1 className="mt-3 font-serif text-[32px] leading-tight text-ink sm:text-[40px]">
        Essa sessão não está em cartaz
      </h1>
      <p className="mt-3 max-w-sm text-[13px] leading-6 text-ink-faint">
        A página que você tentou abrir não existe ou o título saiu do catálogo dos seus addons.
      </p>
      <div className="mt-7 flex gap-2">
        <Link href="/" className="btn-accent h-10 px-5 text-[12.5px]">
          Voltar ao início
        </Link>
        <Link href="/buscar" className="btn-ghost h-10 px-4 text-[12.5px]">
          Buscar título
        </Link>
      </div>
    </div>
  )
}
