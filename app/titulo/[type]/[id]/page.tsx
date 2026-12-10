import { Suspense } from 'react'
import type { Metadata } from 'next'
import { TitleDetail } from '@/components/TitleDetail'

export const metadata: Metadata = {
  title: 'Detalhes',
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
