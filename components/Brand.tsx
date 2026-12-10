import Link from 'next/link'
import { cn } from '@/lib/utils'

export function BrandMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="16" cy="16" r="12.2" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />
      <path
        d="M16 3.8a12.2 12.2 0 0 1 12.2 12.2"
        stroke="#EFA945"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M16 28.2A12.2 12.2 0 0 1 3.8 16"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="3.5" fill="#EFA945" />
    </svg>
  )
}

export function Brand({
  href = '/',
  compact = false,
  className,
}: {
  href?: string
  compact?: boolean
  className?: string
}) {
  return (
    <Link
      href={href}
      aria-label="Sessão — início"
      className={cn('group flex items-center gap-2.5 text-ink', className)}
    >
      <span className="transition-transform duration-500 ease-swift group-hover:rotate-[18deg]">
        <BrandMark size={compact ? 22 : 26} />
      </span>
      <span
        className={cn(
          'font-semibold uppercase leading-none tracking-brand',
          compact ? 'text-[13px]' : 'text-[14.5px]',
        )}
      >
        Sessão
      </span>
    </Link>
  )
}
