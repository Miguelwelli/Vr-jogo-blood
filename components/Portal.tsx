'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/**
 * Modais precisam viver no <body>: dentro da página eles herdam o contexto de
 * empilhamento (e o `transform` das animações) do bloco onde foram renderizados
 * — era por isso que o trailer aparecia atrás de "Continuar assistindo".
 */
export function Portal({ children }: { children: ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(null)

  useEffect(() => {
    setHost(document.body)
  }, [])

  if (!host) return null
  return createPortal(children, host)
}
