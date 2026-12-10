import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Sessão — cinema sem fim',
    short_name: 'Sessão',
    description:
      'Catálogos e metadados do Stremio em uma experiência de cinema sob medida: perfis, listas e busca instantânea.',
    start_url: '/',
    display: 'standalone',
    background_color: '#07080A',
    theme_color: '#07080A',
    lang: 'pt-BR',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  }
}
