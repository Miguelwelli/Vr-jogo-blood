'use client'

import { useCallback, useEffect, useState } from 'react'
import { Cast, ChevronRight, Copy, MonitorPlay, Tv, X } from 'lucide-react'
import { Portal } from './Portal'
import { useToast } from './Toast'
import { copyText } from '@/lib/utils'
import { useBodyLock } from '@/lib/hooks'
import { loadCastSdk } from '@/lib/chromecast'

/**
 * Entrada "TV" do menu superior. Transmitir vídeo precisa de um <video>; aqui
 * a folha mostra o estado do Chromecast no navegador e o caminho certo: abrir
 * o título e tocar no botão de TV do player. Fora isso, copiar o link.
 */
export function CastMenu() {
  const { push } = useToast()
  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState<'checking' | 'cast' | 'remote' | 'none'>('checking')
  useBodyLock(open)

  useEffect(() => {
    if (!open) return
    const ua = navigator.userAgent
    const isIOS =
      /iPad|iPhone|iPod/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    // iPhone não tem sender de Chromecast: nem baixa o SDK do Google.
    if (isIOS) {
      setReady(typeof (document.createElement('video') as HTMLVideoElement & { webkitShowPlaybackTargetPicker?: () => void }).webkitShowPlaybackTargetPicker === 'function' ? 'remote' : 'none')
      return
    }
    let alive = true
    const element = document.createElement('video') as HTMLVideoElement & {
      remote?: unknown
      webkitShowPlaybackTargetPicker?: () => void
    }
    const nativeRemote = Boolean(element.remote) || typeof element.webkitShowPlaybackTargetPicker === 'function'
    void loadCastSdk().then((framework) => {
      if (!alive) return
      if (framework) setReady('cast')
      else setReady(nativeRemote ? 'remote' : 'none')
    })
    return () => {
      alive = false
    }
  }, [open])

  const copyLink = useCallback(() => {
    void copyText(window.location.href).then((ok) =>
      push(
        ok
          ? {
              title: 'Link copiado',
              description: 'Cole no navegador da TV para abrir o Sessão por lá.',
              tone: 'success',
            }
          : {
              title: 'Não foi possível copiar',
              description: 'O navegador bloqueou a área de transferência.',
              tone: 'error',
            },
      ),
    )
  }, [push])

  const status =
    ready === 'cast'
      ? {
          label: 'Chromecast pronto',
          tone: 'text-emerald-300',
          text: 'Abra o filme ou episódio e toque no ícone de TV no topo do player para escolher o aparelho.',
        }
      : ready === 'remote'
        ? {
            label: 'AirPlay disponível',
            tone: 'text-emerald-300',
            text: 'Abra o título e toque no ícone de TV do player para escolher a Apple TV / TV com AirPlay.',
          }
        : ready === 'checking'
          ? {
              label: 'Procurando TVs…',
              tone: 'text-ink-faint',
              text: 'Verificando se este navegador consegue transmitir.',
            }
          : {
              label: 'Use o AirPlay do iPhone',
              tone: 'text-amber-200',
              text: 'Abra o título e toque no ícone de TV do player: no iPhone o caminho é AirPlay (Apple TV). Chromecast em site não existe no iOS.',
            }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Conectar na TV"
        title="Conectar na TV"
        className="pressable flex size-10 items-center justify-center rounded-full text-ink-dim transition hover:bg-white/[0.06] hover:text-ink"
      >
        <Cast size={18} />
      </button>

      {open && (
        <Portal>
          <div
            className="animate-fade-in fixed inset-0 z-[126] flex items-end justify-center bg-noir-950/80 backdrop-blur-md sm:items-center sm:px-6"
            role="dialog"
            aria-modal="true"
            aria-label="Conectar na TV"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setOpen(false)
            }}
          >
            <div className="animate-sheet-up w-full max-w-md rounded-t-[24px] border border-white/10 bg-noir-900/95 p-5 pb-[max(20px,env(safe-area-inset-bottom))] shadow-lift sm:animate-fade-up sm:rounded-[26px]">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-amber-200">
                    <Tv size={13} /> Na TV
                  </p>
                  <p className="mt-1 text-[15px] font-medium text-ink">Assistir na TV</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-ink transition hover:bg-white/[0.15]"
                  aria-label="Fechar"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-3.5 py-3">
                <p className="flex items-center gap-2 text-[12px] font-medium">
                  <span
                    className={`size-1.5 rounded-full ${ready === 'cast' || ready === 'remote' ? 'bg-emerald-400' : ready === 'checking' ? 'bg-ink-ghost' : 'bg-amber-300'}`}
                  />
                  <span className={status.tone}>{status.label}</span>
                </p>
                <p className="mt-1.5 text-[11.5px] leading-4 text-ink-faint">{status.text}</p>
              </div>

              <ol className="mt-4 space-y-2 text-[12.5px] text-ink-dim">
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[10.5px] text-ink-faint">
                    1
                  </span>
                  Abra o filme ou episódio que quer ver.
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[10.5px] text-ink-faint">
                    2
                  </span>
                  No player, toque no ícone de TV (canto superior direito).
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[10.5px] text-ink-faint">
                    3
                  </span>
                  Escolha o aparelho. O celular passa a ser o controle remoto.
                </li>
              </ol>

              <button
                type="button"
                onClick={copyLink}
                className="btn-ghost mt-4 h-10 w-full justify-center text-[12.5px]"
              >
                <Copy size={14} /> Copiar link do site
              </button>

              <p className="mt-3 flex items-center justify-center gap-1 text-[11px] text-ink-ghost">
                <MonitorPlay size={12} /> A transmissão só funciona com TV na mesma rede
                <ChevronRight size={12} />
              </p>
            </div>
          </div>
        </Portal>
      )}
    </>
  )
}
