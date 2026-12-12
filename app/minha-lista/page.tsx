'use client'

import Link from 'next/link'
import { ArrowUpRight, Bookmark, Compass, Search } from 'lucide-react'
import { PosterCard, Row, ScrollRow } from '@/components/TitleRow'
import { Footer } from '@/components/Footer'
import { useStore, useProfileLibrary } from '@/lib/store'
import { useAsync } from '@/lib/hooks'
import { coreAddonUrl, fetchCatalog } from '@/lib/addons'

export default function MyListPage() {
  const { addons, profile, hydrated } = useStore()
  const library = useProfileLibrary()

  const suggestions = useAsync(
    async () => {
      if (library.length > 0) return []
      return fetchCatalog({ addonUrl: coreAddonUrl(addons), type: 'movie', catalogId: 'top' }).catch(
        () => [],
      )
    },
    [addons.length, library.length],
    { enabled: library.length === 0 },
  )

  return (
    <div className="page-glow min-h-screen">
      <div className="mx-auto max-w-[1560px] px-4 pb-8 pt-24 sm:px-6 sm:pt-28 lg:px-10">
        <p className="eyebrow">Sua coleção</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-[38px] leading-[1.02] tracking-tight text-ink sm:text-[52px] lg:text-[56px]">
              Minha <em className="text-amber-300">lista</em>
            </h1>
            <p className="mt-2 text-[12.5px] text-ink-faint">
              {hydrated
                ? library.length > 0
                  ? `${library.length} ${library.length === 1 ? 'título salvo' : 'títulos salvos'} no perfil ${profile?.name ?? ''}`
                  : 'Tudo o que você salvar aparece aqui.'
                : 'Carregando sua lista…'}
            </p>
          </div>
          <Link href="/buscar" className="btn-ghost h-10 px-4 text-[12px]">
            <Search size={13} /> Descobrir títulos
          </Link>
        </div>

        {!hydrated ? (
          <div className="mt-8 grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8">
            {Array.from({ length: 7 }).map((_, index) => (
              <div key={index}>
                <div className="shine aspect-[2/3] w-full overflow-hidden rounded-[10px] bg-white/[0.05]" />
              </div>
            ))}
          </div>
        ) : library.length === 0 ? (
          <div className="mt-8 overflow-hidden rounded-[24px] border border-white/[0.07] bg-[linear-gradient(130deg,rgba(233,148,44,0.08),rgba(255,255,255,0.02)_50%,rgba(120,150,200,0.05))] p-8 sm:p-12">
            <span className="flex size-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">
              <Bookmark size={20} className="text-amber-200/80" />
            </span>
            <h2 className="mt-5 max-w-lg font-serif text-[28px] leading-tight text-ink sm:text-[34px]">
              Sua lista começa vazia — como toda boa sessão.
            </h2>
            <p className="mt-3 max-w-md text-[13px] leading-6 text-ink-faint">
              Toque no <span className="text-ink-dim">+</span> em qualquer pôster para guardar o filme
              ou a série e retomar depois. As listas são separadas por perfil.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/buscar" className="btn-accent h-10 px-5 text-[12.5px]">
                <Search size={14} /> Buscar algo para assistir
              </Link>
              <Link href="/explorar?type=movie&catalog=top&title=Filmes" className="btn-ghost h-10 px-4 text-[12.5px]">
                <Compass size={14} /> Explorar catálogo <ArrowUpRight size={13} />
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8">
            {library.map((item, index) => (
              <PosterCard
                key={`${item.type}:${item.id}`}
                meta={{
                  id: item.id,
                  type: item.type,
                  name: item.name,
                  poster: item.poster,
                  background: item.background,
                  year: item.year,
                  imdbRating: item.imdbRating,
                  runtime: item.runtime,
                  genres: item.genres,
                }}
                index={index % 14}
                fluid
              />
            ))}
          </div>
        )}
      </div>

      {library.length === 0 && (suggestions.data?.length ?? 0) > 0 && (
        <div className="mt-4">
          <Row title="Sugestões para começar" subtitle="Popular no catálogo agora">
            <ScrollRow label="Sugestões">
              {suggestions.data?.slice(0, 14).map((meta, index) => (
                <PosterCard key={`${meta.type}:${meta.id}`} meta={meta} index={index} />
              ))}
            </ScrollRow>
          </Row>
        </div>
      )}

      <Footer addons={addons} />
    </div>
  )
}
