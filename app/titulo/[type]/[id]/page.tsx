import { Suspense } from 'react'
import type { Metadata } from 'next'
import { TitleDetail } from '@/components/TitleDetail'
import { ANIME_KITSU_URL, CINEMETA_URL, apiMediaType } from '@/lib/addons'
import type { MediaType, MetaDetail } from '@/lib/types'

/**
 * Metadados do título direto da Cinemeta no servidor: assim o link
 * compartilhado mostra nome, sinopse e arte do filme/série de verdade.
 */
async function loadMeta(type: MediaType, id: string): Promise<MetaDetail | null> {
  // Kitsu tem metadados próprios; o resto sai da Cinemeta.
  const bases = /^kitsu/i.test(id) ? [ANIME_KITSU_URL, CINEMETA_URL] : [CINEMETA_URL]
  const path = `/meta/${apiMediaType(type, id)}/${encodeURIComponent(id)}.json`
  for (const base of bases) {
    try {
      const res = await fetch(`${base}${path}`, { next: { revalidate: 86400 } })
      if (!res.ok) continue
      const data: unknown = await res.json()
      const meta =
        data && typeof data === 'object' && 'meta' in data
          ? (data as { meta?: MetaDetail }).meta
          : undefined
      if (meta && typeof meta.name === 'string') return meta
    } catch {
      /* tenta a próxima base */
    }
  }
  return null
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string; id: string }>
}): Promise<Metadata> {
  const { type, id } = await params
  const mediaType: MediaType = type === 'series' ? 'series' : 'movie'
  const meta = await loadMeta(mediaType, id)

  if (!meta) return { title: 'Detalhes' }

  const description = (meta.description ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200)
  const image =
    meta.background ||
    meta.poster ||
    `https://images.metahub.space/background/medium/${id}/img`
  const label = `${meta.name} (${meta.releaseInfo || meta.year || ''})`.replace(' ()', '')

  return {
    title: meta.name,
    description,
    alternates: { canonical: `/titulo/${mediaType}/${id}` },
    openGraph: {
      type: 'video.movie',
      title: `${label} · Sessão`,
      description,
      images: [{ url: image, alt: meta.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${label} · Sessão`,
      description,
      images: [image],
    },
  }
}

export default async function TitlePage({
  params,
}: {
  params: Promise<{ type: string; id: string }>
}) {
  const { type, id } = await params
  const mediaType = type === 'series' ? 'series' : 'movie'

  return (
    <Suspense
      fallback={
        <div className="min-h-screen">
          <div className="h-[54vh] w-full bg-noir-900 sm:h-[62vh]" />
        </div>
      }
    >
      <TitleDetail type={mediaType} id={id} />
    </Suspense>
  )
}
