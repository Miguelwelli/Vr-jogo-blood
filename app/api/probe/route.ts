import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * Rota temporária de diagnóstico.
 *
 * mode=collection: baixa a coleção oficial de addons da comunidade Stremio e
 * devolve só um resumo compacto (nome, URL, recursos, catálogos), filtrando
 * addons configuráveis/quebrados. Serve para montar o kit do Sessão.
 *
 * mode=probe: testa uma URL de manifest específica.
 */
const COLLECTION = 'https://api.strem.io/addonscollection.json'

type Manifest = {
  name?: string
  id?: string
  version?: string
  description?: string
  resources?: unknown[]
  types?: string[]
  catalogs?: { type?: string; id?: string; name?: string }[]
  behaviorHints?: { configurationRequired?: boolean; configurable?: boolean }
}

type Entry = { transportUrl?: string; manifest?: Manifest }

function resourceNames(manifest: Manifest): string[] {
  return (manifest.resources ?? []).map((resource) =>
    typeof resource === 'string' ? resource : ((resource as { name?: string })?.name ?? '?'),
  )
}

async function fetchCollection() {
  const res = await fetch(COLLECTION, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(20000),
  })
  if (!res.ok) throw new Error(`coleção ${res.status}`)
  return (await res.json()) as Entry[]
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const mode = url.searchParams.get('mode') ?? 'collection'

  if (mode === 'probe') {
    const base = url.searchParams.get('u')
    if (!base) return NextResponse.json({ error: 'faltou u' }, { status: 400 })
    try {
      const res = await fetch(`${base.replace(/\/+$/, '')}/manifest.json`, {
        headers: {
          accept: 'application/json',
          'user-agent':
            'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
        },
        signal: AbortSignal.timeout(12000),
      })
      if (!res.ok) return NextResponse.json({ base, ok: false, status: res.status })
      const manifest = (await res.json()) as Manifest
      return NextResponse.json({
        base,
        ok: true,
        name: manifest.name,
        version: manifest.version,
        resources: resourceNames(manifest),
        types: manifest.types,
        catalogs: (manifest.catalogs ?? []).slice(0, 20).map((c) => `${c.type}/${c.id}`),
      })
    } catch (error) {
      return NextResponse.json({
        base,
        ok: false,
        error: error instanceof Error ? error.message : 'erro',
      })
    }
  }

  try {
    const entries = await fetchCollection()
    const rows = entries.map((entry) => {
      const manifest = entry.manifest ?? {}
      const resources = resourceNames(manifest)
      const catalogs = manifest.catalogs ?? []
      return {
        name: manifest.name ?? '(sem nome)',
        url: entry.transportUrl ?? '',
        res: resources.join(','),
        types: (manifest.types ?? []).join(','),
        cats: catalogs.length,
        needConfig: Boolean(manifest.behaviorHints?.configurationRequired),
      }
    })
    return NextResponse.json({
      total: rows.length,
      withStream: rows.filter((row) => row.res.includes('stream')).length,
      withCatalog: rows.filter((row) => row.res.includes('catalog')).length,
      rows: rows.filter((row) => row.res.includes('catalog') || row.res.includes('stream')),
    })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'erro' },
      { status: 500 },
    )
  }
}
