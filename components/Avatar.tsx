'use client'

import { useId } from 'react'
import { cn } from '@/lib/utils'

export interface AvatarProps {
  variant: string
  color: string
  size?: number
  className?: string
  ring?: boolean
}

const PALETTES:Record<string, { from: string; to: string }> = {
  amber: { from: '#F2B35C', to: '#A8541B' },
  rose: { from: '#EFA6A0', to: '#84323F' },
  jade: { from: '#9FD8BF', to: '#2A6050' },
  azul: { from: '#A9C3F0', to: '#2C4670' },
  lilas: { from: '#C6B4E8', to: '#4F3F79' },
  areia: { from: '#E3D6BC', to: '#7D6746' },
}

function Motif({ variant, id }: { variant: string; id: string }) {
  const stroke = 'rgba(12,10,8,0.78)'
  const thin = 4.4

  switch (variant) {
    case 'lua':
      return (
        <>
          <circle cx="90" cy="60" r="34" fill={`url(#${id}-moon)`} />
          <circle cx="104" cy="50" r="30" fill={`url(#${id}-bg)`} />
          <circle cx="44" cy="106" r="3.4" fill={stroke} opacity="0.5" />
          <circle cx="62" cy="120" r="2.2" fill={stroke} opacity="0.35" />
        </>
      )
    case 'onda':
      return (
        <g stroke={stroke} strokeWidth={thin} fill="none" strokeLinecap="round">
          <path d="M24 84c14-18 28-18 42 0s28 18 42 0 28-18 42 0" />
          <path d="M24 104c14-18 28-18 42 0s28 18 42 0 28-18 42 0" opacity="0.62" />
          <path d="M24 66c14-18 28-18 42 0s28 18 42 0 28-18 42 0" opacity="0.34" />
        </g>
      )
    case 'prisma':
      return (
        <g fill={stroke}>
          <path d="M88 36l40 62H48z" opacity="0.82" />
          <path d="M88 76l32 50H56z" opacity="0.5" />
          <path d="M88 76l26 50H62z" fill="#FDF6E9" opacity="0.22" />
        </g>
      )
    case 'folha':
      return (
        <g stroke={stroke} strokeWidth={thin} fill="none" strokeLinecap="round">
          <path d="M52 118c0-38 24-62 62-66-2 40-24 64-62 66z" fill={`url(#${id}-leaf)`} stroke="none" />
          <path d="M52 118c0-38 24-62 62-66" />
          <path d="M64 112c10-24 24-38 42-48" opacity="0.55" strokeWidth={3} />
        </g>
      )
    case 'fita':
      return (
        <g fill={stroke}>
          <rect x="36" y="40" width="88" height="62" rx="12" opacity="0.8" />
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2, 3, 4, 5].map((col) => (
              <rect
                key={`${row}-${col}`}
                x={46 + col * 13}
                y={50 + row * 14}
                width="7"
                height="8"
                rx="1.6"
                fill="#FDF6E9"
                opacity="0.32"
              />
            )),
          )}
          <rect x="36" y="112" width="88" height="8" rx="4" opacity="0.45" />
        </g>
      )
    case 'sol':
    default:
      return (
        <g>
          <circle cx="88" cy="82" r="27" fill={stroke} opacity="0.82" />
          <g stroke={stroke} strokeWidth="4" strokeLinecap="round" opacity="0.7">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
              <line
                key={angle}
                x1={88 + Math.cos((angle * Math.PI) / 180) * 38}
                y1={82 + Math.sin((angle * Math.PI) / 180) * 38}
                x2={88 + Math.cos((angle * Math.PI) / 180) * 48}
                y2={82 + Math.sin((angle * Math.PI) / 180) * 48}
              />
            ))}
          </g>
          <path d="M30 122h116" stroke="#FDF6E9" strokeWidth="4" strokeLinecap="round" opacity="0.34" />
        </g>
      )
  }
}

export function Avatar({ variant, color, size = 56, className, ring }: AvatarProps) {
  const rawId = useId().replace(/[:]/g, '')
  const id = `av${rawId}`
  const palette = PALETTES[color] ?? PALETTES.amber

  return (
    <span
      className={cn('inline-flex shrink-0 overflow-hidden rounded-full', ring && 'ring-1 ring-white/20', className)}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 176 176" width={size} height={size} role="img" aria-label="Avatar do perfil">
        <defs>
          <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={palette.from} />
            <stop offset="100%" stopColor={palette.to} />
          </linearGradient>
          <linearGradient id={`${id}-moon`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(12,10,8,0.8)" />
            <stop offset="100%" stopColor="rgba(12,10,8,0.55)" />
          </linearGradient>
          <linearGradient id={`${id}-leaf`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(12,10,8,0.78)" />
            <stop offset="100%" stopColor="rgba(12,10,8,0.46)" />
          </linearGradient>
          <filter id={`${id}-grain`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="noise" />
            <feColorMatrix in="noise" type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.06" />
            </feComponentTransfer>
            <feBlend in="SourceGraphic" mode="overlay" />
          </filter>
        </defs>
        <rect width="176" height="176" fill={`url(#${id}-bg)`} />
        <g opacity="0.22">
          <circle cx="150" cy="18" r="60" fill="#FFF7E8" />
          <circle cx="18" cy="158" r="44" fill="#0B0906" />
        </g>
        <Motif variant={variant} id={id} />
      </svg>
    </span>
  )
}
