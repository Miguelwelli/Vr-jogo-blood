import Link from 'next/link'
import { BrandMark } from './Brand'
import { addonHost, addonLabel } from '@/lib/addons'
import type { InstalledAddon } from '@/lib/types'

export function Footer({ addons }: { addons: InstalledAddon[] }) {
  const active = addons.filter((addon) => addon.enabled && addon.manifest)

  return (
    <footer className="relative mt-16 border-t border-white/[0.06] px-4 pb-32 pt-12 sm:px-6 sm:pb-36 lg:px-10">
      <div className="mx-auto max-w-[1560px]">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="max-w-xs">
            <div className="flex items-center gap-2.5 text-ink">
              <BrandMark size={24} />
              <span className="text-[13px] font-semibold uppercase tracking-brand">Sessão</span>
            </div>
            <p className="mt-4 text-[12px] leading-5 text-ink-faint">
              Uma sala de cinema particular para descobrir filmes e séries. Catálogos, metadados e
              fontes chegam pelos addons do Stremio que você escolhe instalar.
            </p>
          </div>

          <div>
            <p className="eyebrow mb-3">Explorar</p>
            <ul className="space-y-2 text-[12.5px] text-ink-dim">
              <li>
                <Link className="transition hover:text-ink" href="/">
                  Início
                </Link>
              </li>
              <li>
                <Link className="transition hover:text-ink" href="/buscar">
                  Buscar
                </Link>
              </li>
              <li>
                <Link className="transition hover:text-ink" href="/minha-lista">
                  Minha lista
                </Link>
              </li>
              <li>
                <Link
                  className="transition hover:text-ink"
                  href="/explorar?type=movie&catalog=top&title=Filmes"
                >
                  Filmes
                </Link>
              </li>
              <li>
                <Link
                  className="transition hover:text-ink"
                  href="/explorar?type=series&catalog=top&title=Séries"
                >
                  Séries
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="eyebrow mb-3">Aplicativo</p>
            <ul className="space-y-2 text-[12.5px] text-ink-dim">
              <li>
                <Link className="transition hover:text-ink" href="/perfil">
                  Perfis
                </Link>
              </li>
              <li>
                <Link className="transition hover:text-ink" href="/addons">
                  Addons
                </Link>
              </li>
              <li>
                <Link className="transition hover:text-ink" href="/perfis">
                  Trocar de perfil
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="eyebrow mb-3">Addons ativos</p>
            <ul className="space-y-2 text-[12.5px] text-ink-dim">
              {active.length ? (
                active.slice(0, 4).map((addon) => (
                  <li key={addon.url} className="truncate">
                    <span className="mr-1.5 inline-block size-1.5 rounded-full bg-amber-300/80 align-middle" />
                    {addonLabel(addon)}
                    <span className="ml-1.5 text-[10.5px] text-ink-ghost">
                      {addonHost(addon.url)}
                    </span>
                  </li>
                ))
              ) : (
                <li className="text-ink-ghost">Nenhum addon conectado</li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/[0.06] pt-5 text-[11px] leading-5 text-ink-ghost sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Sessão. Metadados fornecidos por addons de terceiros
            (Cinemeta, IMDb). O Sessão não hospeda nem distribui conteúdo.
          </p>
          <p className="shrink-0 font-serif text-[13px] italic text-ink-faint">cinema sem fim</p>
        </div>
      </div>
    </footer>
  )
}
