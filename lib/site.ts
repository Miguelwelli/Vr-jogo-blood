/**
 * Resolve a URL pública do app. Na Vercel usamos a URL de produção do
 * projeto (custom domain ou *.vercel.app) para que metadados, OG image e
 * sitemap apontem sempre para o domínio correto — inclusive em previews.
 */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL
  if (explicit) return explicit.replace(/\/+$/, '')

  const vercel =
    process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL
  if (vercel) {
    const host = vercel.replace(/^https?:\/\//, '').replace(/\/+$/, '')
    return `https://${host}`
  }

  return 'http://localhost:3000'
}

export const SITE_URL = resolveSiteUrl()

/** Host legível (sem protocolo) para textos de interface e OG image. */
export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, '')
