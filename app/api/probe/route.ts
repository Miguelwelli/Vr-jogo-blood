import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * Rota temporária de diagnóstico: consulta o manifest de vários addons
 * candidatos e devolve um resumo pequeno (nome, recursos, catálogos e uma
 * amostra de itens). Serve só para escolher o kit inicial; sai do projeto
 * assim que a lista estiver fechada.
 */
const CANDIDATES = [
  'https://animesfhd.net',
  'https://iracemaflix-addon.eu.cc',
  'https://addon.fastcine.cc',
  'https://pleiadesstream.duckdns.org',
  'https://pleiadesstream.duckdns.org/addon/pleiades',
  'https://animesub.duckdns.org',
  'https://torrentclaw.com/stremio',
  'https://top-streaming.stream',
  'https://streambr.onrender.com',
]

async function probe(base: string) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 9000)
  try {
    const res = await fetch(`${base.replace(/\/+$/, '')}/manifest.json`, {
      signal: controller.signal,
      headers: { accept: 'application/json' },
    })
    if (!res.ok) return { base, ok: false, status: res.status }
    const manifest = (await res.json()) as {
      name?: string
      version?: string
      resources?: unknown[]
      types?: string[]
      catalogs?: { type: string; id: string; name?: string }[]
    }
    const catalogs = (manifest.catalogs ?? []).filter((c) => c.type === 'movie' || c.type === 'series')
    let sample: unknown = null
    const first = catalogs[0]
    if (first) {
      const controller2 = new AbortController()
      const timer2 = setTimeout(() => controller2.abort(), 9000)
      try {
        const res2 = await fetch(
          `${base.replace(/\/+$/, '')}/catalog/${first.type}/${first.id}.json`,
          { signal: controller2.signal, headers: { accept: 'application/json' } },
        )
        if (res2.ok) {
          const data = (await res2.json()) as { metas?: { id?: string; name?: string; type?: string }[] }
          sample = {
            catalog: `${first.type}/${first.id}`,
            count: data.metas?.length ?? 0,
            ids: (data.metas ?? []).slice(0, 3).map((meta) => `${meta.id} ${meta.name}`),
          }
        } else {
          sample = { catalog: `${first.type}/${first.id}`, status: res2.status }
        }
      } finally {
        clearTimeout(timer2)
      }
    }
    return {
      base,
      ok: true,
      name: manifest.name,
      version: manifest.version,
      resources: (manifest.resources ?? []).map((resource) =>
        typeof resource === 'string' ? resource : (resource as { name?: string })?.name,
      ),
      types: manifest.types,
      catalogCount: catalogs.length,
      catalogs: catalogs.slice(0, 14).map((c) => `${c.type}/${c.id}`),
      sample,
    }
  } catch (error) {
    return { base, ok: false, error: error instanceof Error ? error.message : 'erro' }
  } finally {
    clearTimeout(timer)
  }
}

export async function GET() {
  const results = await Promise.all(CANDIDATES.map((base) => probe(base)))
  return NextResponse.json(results)
}
