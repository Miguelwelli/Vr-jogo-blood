import { NextResponse } from 'next/server'
import { SITE_URL } from '@/lib/site'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
// Catálogos grandes (listas de M3U, por exemplo) passam de 10 s na primeira
// chamada; o cache do CDN resolve as seguintes.
export const maxDuration = 60

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:'])

function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (!host) return true
  if (host === 'localhost' || host === '::1' || host === '0.0.0.0') return true
  if (host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.localhost')) return true

  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])]
    if (a === 10 || a === 127 || a === 0) return true
    if (a === 169 && b === 254) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
  }

  if (host.includes(':')) return true // raw IPv6 literal
  return false
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const base = searchParams.get('u')
  const path = searchParams.get('p')

  if (!base || !path) {
    return NextResponse.json({ error: 'Parâmetros u e p são obrigatórios.' }, { status: 400 })
  }

  let baseUrl: URL
  try {
    baseUrl = new URL(base)
  } catch {
    return NextResponse.json({ error: 'URL do addon inválida.' }, { status: 400 })
  }

  if (!ALLOWED_PROTOCOLS.has(baseUrl.protocol) || isPrivateHost(baseUrl.hostname)) {
    return NextResponse.json({ error: 'Destino não permitido.' }, { status: 403 })
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  if (!/^\/(manifest\.json|catalog\/|meta\/|stream\/|subtitles\/)/.test(normalizedPath)) {
    return NextResponse.json({ error: 'Rota de addon não suportada.' }, { status: 400 })
  }

  const target = new URL(baseUrl.toString())
  target.pathname = `${baseUrl.pathname.replace(/\/+$/, '')}${normalizedPath}`

  try {
    const response = await fetch(target, {
      headers: {
        accept: 'application/json',
        'user-agent': `Sessao/1.0 (+${SITE_URL})`,
      },
      signal: AbortSignal.timeout(25000),
      next: { revalidate: 600 },
    })

    if (!response.ok) {
      return NextResponse.json(
        { error: `Addon respondeu ${response.status}.` },
        { status: response.status === 404 ? 404 : 502 },
      )
    }

    const payload = await response.text()
    return new NextResponse(payload, {
      status: 200,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'public, s-maxage=600, stale-while-revalidate=86400',
        'x-addon-host': baseUrl.hostname,
      },
    })
  } catch {
    return NextResponse.json({ error: 'Não foi possível falar com o addon.' }, { status: 504 })
  }
}
