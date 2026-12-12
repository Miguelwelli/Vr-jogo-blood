'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { AlertTriangle, Check, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Toast } from '@/lib/types'

interface ToastContextValue {
  push: (toast: Omit<Toast, 'id'>) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

type LiveToast = Toast & { leaving?: boolean }

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<LiveToast[]>([])
  const timers = useRef(new Map<string, number>())

  const remove = useCallback((id: string) => {
    timers.current.delete(id)
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  // Sai com animação: marca `leaving` e só remove do DOM 220 ms depois.
  const dismiss = useCallback(
    (id: string) => {
      const pending = timers.current.get(id)
      if (pending) window.clearTimeout(pending)
      setToasts((prev) => prev.map((toast) => (toast.id === id ? { ...toast, leaving: true } : toast)))
      timers.current.set(id, window.setTimeout(() => remove(id), 220))
    },
    [remove],
  )

  useEffect(() => {
    const map = timers.current
    return () => {
      map.forEach((timer) => window.clearTimeout(timer))
      map.clear()
    }
  }, [])

  const push = useCallback(
    (toast: Omit<Toast, 'id'>) => {
      const id = Math.random().toString(36).slice(2, 9)
      setToasts((prev) => {
        // Ação repetida não empilha o mesmo aviso: reinicia o que já está na tela.
        const duplicate = prev.findIndex(
          (item) =>
            !item.leaving && item.title === toast.title && item.description === toast.description,
        )
        if (duplicate !== -1) {
          const next = [...prev]
          next[duplicate] = { ...toast, id }
          return next
        }
        return [...prev.filter((item) => !item.leaving).slice(-2), { ...toast, id }]
      })
      timers.current.set(id, window.setTimeout(() => dismiss(id), 3600))
    },
    [dismiss],
  )

  const value = useMemo(() => ({ push }), [push])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-[99] flex flex-col items-center gap-2 px-4 sm:bottom-8 sm:inset-x-auto sm:right-8 sm:items-end"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-white/10 bg-noir-800/90 px-4 py-3 shadow-lift backdrop-blur-2xl',
              toast.leaving ? 'animate-fade-out' : 'animate-fade-up',
            )}
          >
            <span
              className={cn(
                'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full',
                toast.tone === 'error'
                  ? 'bg-red-500/[0.15] text-red-300'
                  : toast.tone === 'success'
                    ? 'bg-emerald-400/[0.15] text-emerald-300'
                    : 'bg-amber-400/[0.15] text-amber-300',
              )}
            >
              {toast.tone === 'error' ? (
                <AlertTriangle size={14} />
              ) : toast.tone === 'success' ? (
                <Check size={14} />
              ) : (
                <Info size={14} />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-medium leading-5 text-ink">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-4 text-ink-faint">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              className="text-ink-ghost transition hover:text-ink"
              aria-label="Fechar aviso"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast precisa estar dentro de ToastProvider')
  return context
}
