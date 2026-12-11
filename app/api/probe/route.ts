import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * Rota temporária de diagnóstico.
 *
 * mode=probe&u=<base>&u=<base>…: consulta o manifest de cada addon e devolve
 *   nome, recursos, tipos, catálogos e uma amostra de ids do primeiro catálogo
 *   (para saber se servem ids do IMDb, que é o que o app aceita).
 *
 * mode=collection: resumo compacto da coleção oficial de addons.
 */
const COLLECTION = 'https://api.strem.io/addonscollection.json'

type Manifest = {
  name?: string
  version?: string
  resources?: unknown[]
  types?: string[]
  catalogs?: { type?: string; id?: string; name?: string }[]
  behaviorHints?: { configurationRequired?: boolean }
}

type Entry = { transportUrl?: string; manifest?: Manifest }

function resourceNames(manifest: Manifest): string[] {
  return (manifest.resources ?? []).map((resource) =>
    typeof resource === 'string' ? resource : ((resource as { name?: string })?.name ?? '?'),
  )
}

const BROWSER_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'

async function probeBase(base: string) {
  const clean = base.replace(/\/+$/, '')
  try {
    const res = await fetch(`${clean}/manifest.json`, {
      headers: { accept: 'application/json', 'user-agent': BROWSER_UA },
      signal: AbortSignal.timeout(12000),
      cache: 'no-store',
    })
    if (!res.ok) return { base, ok: false, status: res.status }
    const manifest = (await res.json()) as Manifest
    const catalogs = (manifest.catalogs ?? []).filter(
      (catalog) => catalog.type === 'movie' || catalog.type === 'series' || catalog.type === 'anime',
    )
    let sample: unknown = null
    const first = catalogs[0]
    if (first) {
      try {
        const res2 = await fetch(`${clean}/catalog/${first.type}/${first.id}.json`, {
          headers: { accept: 'application/json', 'user-agent': BROWSER_UA },
          signal: AbortSignal.timeout(12000),
          cache: 'no-store',
        })
        if (res2.ok) {
          const data = (await res2.json()) as { metas?: { id?: string; name?: string }[] }
          sample = {
            catalog: `${first.type}/${first.id}`,
            count: data.metas?.length ?? 0,
            ids: (data.metas ?? []).slice(0, 3).map((meta) => `${meta.id} | ${meta.name}`),
          }
        } else {
          sample = { catalog: `${first.type}/${first.id}`, status: res2.status }
        }
      } catch {
        sample = { catalog: `${first.type}/${first.id}`, error: true }
      }
    }
    return {
      base,
      ok: true,
      name: manifest.name,
      version: manifest.version,
      resources: resourceNames(manifest),
      types: manifest.types,
      catalogs: catalogs.slice(0, 24).map((catalog) => `${catalog.type}/${catalog.id}`),
      sample,
    }
  } catch (error) {
    return { base, ok: false, error: error instanceof Error ? error.message : 'erro' }
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const mode = url.searchParams.get('mode') ?? 'collection'

  if (mode === 'probe') {
    const bases = url.searchParams.getAll('u').flatMap((value) => value.split(','))
    if (!bases.length) return NextResponse.json({ error: 'faltou u' }, { status: 400 })
    return NextResponse.json(await Promise.all(bases.map((base) => probeBase(base))))
  }

  try {
    const res = await fetch(COLLECTION, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(20000),
      cache: 'no-store',
    })
    if (!res.ok) throw new Error(`coleção ${res.status}`)
    const entries = (await res.json()) as Entry[]
    const rows = entries.map((entry) => {
      const manifest = entry.manifest ?? {}
      const resources = resourceNames(manifest)
      return {
        name: manifest.name ?? '(sem nome)',
        url: entry.transportUrl ?? '',
        res: resources.join(','),
        types: (manifest.types ?? []).join(','),
        cats: (manifest.catalogs ?? []).length,
        needConfig: Boolean(manifest.behaviorHints?.configurationRequired),
      }
    })
    return NextResponse.json({
      total: rows.length,
      rows: rows.filter((row) => row.res.includes('catalog') || row.res.includes('stream')),
    })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'erro' },
      { status: 500 },
    )
  }
}
