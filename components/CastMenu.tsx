'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Cast, Copy, Play, RotateCcw, RotateCw, Tv, Volume1, Volume2, X } from 'lucide-react'
import { Portal } from './Portal'
import { useToast } from './Toast'
import { copyText } from '@/lib/utils'
import { useBodyLock } from '@/lib/hooks'
import {
  attachCastReceiver,
  canCastScreen,
  isCasting,
  sendCommand,
  startCasting,
  stopCasting,
  subscribeCast,
} from '@/lib/presentation'

/**
 * Entrada "conectar na TV" do menu superior. No celular/desktop que suporta a
 * Presentation API, manda o próprio Sessão para a TV e vira controle remoto.
 * Sem suporte, o caminho é copiar o link para o navegador da TV.
 */
export function CastMenu() {
  const { push } = useToast()
  const [open, setOpen] = useState(false)
  const [casting, setCasting] = useState(false)
  const [supported, setSupported] = useState(false)
  const [busy, setBusy] = useState(false)
  const [volume, setVolume] = useState(1)
  useBodyLock(open)

  useEffect(() => {
    setSupported(canCastScreen())
    setCasting(isCasting())
    return subscribeCast(() => setCasting(isCasting()))
  }, [])

  const connect = useCallback(async () => {
    if (!canCastScreen()) {
      push({
        title: 'Este navegador não abre a TV',
        description: 'Copie o link abaixo e abra no navegador da TV ou use o botão de TV dentro do player.',
      })
      return
    }
    setBusy(true)
    try {
      await startCasting(window.location.href)
      push({ title: 'Conectado à TV', description: 'O Sessão abriu na TV. Use o controle abaixo.', tone: 'success' })
    } catch {
      push({
        title: 'Nenhuma TV encontrada',
        description: 'Confira se o celular e a TV estão na mesma rede e se o Chromecast está ligado.',
        tone: 'error',
      })
    } finally {
      setBusy(false)
    }
  }, [push])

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

  const command = (type: 'toggle' | 'seek', by?: number) => {
    if (!sendCommand({ type, by })) {
      setCasting(false)
      push({ title: 'Sessão na TV encerrada', description: 'Conecte de novo para controlar.', tone: 'error' })
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={casting ? 'Controle remoto da TV' : 'Conectar na TV'}
        title={casting ? 'Controle remoto' : 'Conectar na TV'}
        className="pressable relative flex size-10 items-center justify-center rounded-full text-ink-dim transition hover:bg-white/[0.06] hover:text-ink"
      >
        <Cast size={18} />
        {casting && <span className="absolute right-2 top-2 size-1.5 rounded-full bg-amber-300" />}
      </button>

      {open && (
        <Portal>
          <div
            className="fixed inset-0 z-[126] flex items-end justify-center bg-noir-950/80 backdrop-blur-md sm:items-center sm:px-6"
            role="dialog"
            aria-modal="true"
            aria-label="Conectar na TV"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setOpen(false)
            }}
          >
            <div className="animate-fade-up w-full max-w-md rounded-t-[24px] border border-white/10 bg-noir-900/95 p-5 pb-[max(20px,env(safe-area-inset-bottom))] shadow-lift sm:rounded-[26px]">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-amber-200">
                    <Tv size={13} /> Na TV
                  </p>
                  <p className="mt-1 text-[15px] font-medium text-ink">
                    {casting ? 'Controle remoto' : 'Assistir na TV'}
                  </p>
                  <p className="mt-0.5 text-[11.5px] leading-4 text-ink-faint">
                    {casting
                      ? 'O Sessão está aberto na TV — os botões abaixo mandam os comandos.'
                      : 'Abra o Sessão no aparelho da sala e use o celular de controle.'}
                  </p>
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

              {casting ? (
                <>
                  <div className="mb-4 flex items-center justify-center gap-5">
                    <button
                      type="button"
                      onClick={() => command('seek', -10)}
                      className="flex size-11 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-ink transition hover:bg-white/[0.14]"
                      aria-label="Voltar 10 segundos na TV"
                    >
                      <RotateCcw size={17} />
                    </button>
                    <button
                      type="button"
                      onClick={() => command('toggle')}
                      className="flex size-14 items-center justify-center rounded-full bg-amber-300 text-noir-950 shadow-[0_8px_30px_-8px_rgba(233,148,44,0.8)] transition hover:bg-amber-200"
                      aria-label="Reproduzir ou pausar na TV"
                    >
                      <Play size={20} fill="currentColor" />
                    </button>
                    <button
                      type="button"
                      onClick={() => command('seek', 10)}
                      className="flex size-11 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-ink transition hover:bg-white/[0.14]"
                      aria-label="Avançar 10 segundos na TV"
                    >
                      <RotateCw size={17} />
                    </button>
                  </div>

                  <div className="mb-4 flex items-center gap-3">
                    <span className="text-ink-faint">
                      {volume === 0 ? <Volume1 size={15} /> : <Volume2 size={15} />}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={volume}
                      onChange={(event) => {
                        const next = Number(event.target.value)
                        setVolume(next)
                        sendCommand({ type: 'volume', value: next })
                      }}
                      className="h-1.5 w-full accent-amber-300"
                      aria-label="Volume da TV"
                    />
                  </div>

                  <div className="mb-3 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3.5 py-2.5 text-[11px] leading-4 text-ink-faint">
                    Abra um título na TV para o controle funcionar. Para espelhar só o vídeo, use o botão de TV
                    dentro do player.
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      stopCasting()
                      setCasting(false)
                    }}
                    className="btn-ghost h-10 w-full justify-center text-[12.5px]"
                  >
                    Desconectar da TV
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => void connect()}
                    disabled={busy}
                    className="btn-primary h-11 w-full justify-center text-[13px] disabled:opacity-60"
                  >
                    <Cast size={15} /> {busy ? 'Procurando TV…' : 'Escolher TV'}
                  </button>
                  {!supported && (
                    <p className="mt-2.5 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3.5 py-2.5 text-[11px] leading-4 text-ink-faint">
                      Este navegador não abre páginas em TVs. No iPhone use o AirPlay dos controles do vídeo; no
                      Android abra esta página no Chrome. O caminho garantido é copiar o link abaixo.
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={copyLink}
                    className="btn-ghost mt-3 h-10 w-full justify-center text-[12.5px]"
                  >
                    <Copy size={14} /> Copiar link do site
                  </button>
                </>
              )}
            </div>
          </div>
        </Portal>
      )}
    </>
  )
}

/** Monta o lado receptor: na TV, a página escuta os comandos do celular. */
export function CastReceiver() {
  const detach = useRef<undefined | (() => void)>(undefined)
  useEffect(() => {
    // A API pode existir só depois do primeiro frame.
    const timer = window.setTimeout(() => {
      detach.current = attachCastReceiver()
    }, 600)
    return () => {
      window.clearTimeout(timer)
      detach.current?.()
    }
  }, [])
  return null
}
