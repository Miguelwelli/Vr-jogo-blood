'use client'

import { useEffect, useMemo } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Sparkles } from 'lucide-react'
import { Hero } from '@/components/Hero'
import {
  CatalogRowSection,
  PosterCard,
  Row,
  RowSkeleton,
  ScrollRow,
  ContinueCard,
} from '@/components/TitleRow'
import { Footer } from '@/components/Footer'
import { useStore, useProfileLibrary, useProfileProgress } from '@/lib/store'
import { useAsync } from '@/lib/hooks'
import {
  addonHost,
  addonLabel,
  buildHomeRows,
  coreAddonUrl,
  fetchCatalog,
  filterForProfile,
  interleave,
} from '@/lib/addons'

export default function HomePage() {
  const { addons, profile, hydrated } = useStore()
  const library = useProfileLibrary()
  const progress = useProfileProgress()

  const addonSignature = addons.map((addon) => `${addon.url}:${addon.enabled}`).join('|')
  const core = coreAddonUrl(addons)

  const hero = useAsync(async () => {
    const [movies, series] = await Promise.all([
      fetchCatalog({ addonUrl: core, type: 'movie', catalogId: 'top' }).catch(() => []),
      fetchCatalog({ addonUrl: core, type: 'series', catalogId: 'top' }).catch(() => []),
    ])
    const merged = interleave(movies.slice(0, 12), series.slice(0, 12))
    return filterForProfile(merged, profile?.kids)
      .filter((meta) => !!meta.background)
      .slice(0, 7)
  }, [core, addonSignature, profile?.kids])

  const rows = useMemo(() => buildHomeRows(addons), [addons])

  // O Iracemaflix monta a lista na hora e leva ~20 s: Doramas/Novelas são
  // aquecidas já na abertura, para os cards estarem prontos quando a pessoa
  // rolar até lá (o fetchCatalog guarda em cache).
  useEffect(() => {
    const slow = rows.filter((row) =>
      (row.sources?.length ? row.sources : [{ addon: row.addon }]).some((source) =>
        source.addon?.includes('iracemaflix'),
      ),
    )
    for (const row of slow) {
      for (const source of row.sources?.length
        ? row.sources
        : [
            {
              addon: row.addon,
              type: row.type,
              apiType: row.apiType,
              catalogId: row.catalogId,
              genre: row.genre,
            },
          ]) {
        void fetchCatalog({
          addonUrl: source.addon,
          type: source.type,
          apiType: source.apiType,
          catalogId: source.catalogId,
          genre: source.genre,
        }).catch(() => undefined)
      }
    }
  }, [rows])

  const continueWatching = progress
    .filter((item) => item.position > 0 || item.type === 'series')
    .slice(0, 12)
  const hasLibrary = library.length > 0

  return (
    <div className="page-glow">
      <Hero items={hero.data ?? []} loading={hero.loading && !hero.data} onRetry={hero.reload} />

      <div className="relative z-10 -mt-6">
        {continueWatching.length > 0 && (
          <Row title="Continuar assistindo" href="/perfil">
            <ScrollRow label="Continuar assistindo">
              {continueWatching.map((item) => (
                <ContinueCard key={item.key} item={item} />
              ))}
            </ScrollRow>
          </Row>
        )}

        {hasLibrary && (
          <Row
            title="Minha lista"
            subtitle={`${library.length} ${library.length === 1 ? 'título salvo' : 'títulos salvos'} por ${profile?.name ?? 'você'}`}
            href="/minha-lista"
          >
            <ScrollRow label="Minha lista">
              {library.slice(0, 14).map((item, index) => (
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
                  index={index}
                />
              ))}
            </ScrollRow>
          </Row>
        )}

        {rows.length > 0
          ? rows.map((row) => <CatalogRowSection key={row.key} row={row} kids={profile?.kids} />)
          : hydrated &&
            profile && (
              <>
                {['Em alta hoje', 'Séries para maratonar', 'Aclamados pela crítica'].map(
                  (title) => (
                    <Row key={title} title={title}>
                      <RowSkeleton />
                    </Row>
                  ),
                )}
              </>
            )}

        <section className="mx-auto mt-8 max-w-[1560px] px-4 sm:px-6 lg:px-10">
          <div className="relative overflow-hidden rounded-[24px] border border-white/[0.07] bg-[linear-gradient(120deg,rgba(233,148,44,0.10),rgba(255,255,255,0.02)_45%,rgba(120,150,200,0.07))] p-6 sm:p-8">
            <div className="absolute -right-16 -top-20 size-56 animate-float-slow rounded-full bg-amber-400/10 blur-3xl" />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-xl">
                <p className="eyebrow flex items-center gap-2 text-amber-200/80">
                  <Sparkles size={12} /> Feito com addons
                </p>
                <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                  Seu catálogo é o que você instalar
                </h2>
                <p className="mt-2 text-[12.5px] leading-5 text-ink-dim">
                  O Sessão lê manifestos do protocolo Stremio. Adicione catálogos, fontes e legendas
                  — ou conecte o addon comunitário que você já usa.
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {addons
                    .filter((addon) => addon.enabled)
                    .map((addon) => (
                      <span
                        key={addon.url}
                        className="rounded-full border border-white/10 bg-noir-950/30 px-2.5 py-1 text-[10.5px] text-ink-dim backdrop-blur"
                      >
                        {addonLabel(addon)}
                      </span>
                    ))}
                </div>
              </div>
              <Link
                href="/addons"
                className="btn-ghost h-10 shrink-0 self-start px-4 text-[12.5px] sm:self-center"
              >
                Gerenciar addons
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        </section>
      </div>

      <Footer addons={addons} />
    </div>
  )
}
