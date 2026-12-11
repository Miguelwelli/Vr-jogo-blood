import type { Metadata, Viewport } from 'next'
import '@fontsource-variable/instrument-sans'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import './globals.css'
import { StoreProvider } from '@/lib/store'
import { ToastProvider } from '@/components/Toast'
import { AppShell } from '@/components/AppShell'
import { SITE_URL } from '@/lib/site'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Sessão — cinema sem fim',
    template: '%s · Sessão',
  },
  description:
    'Um app de cinema movido por addons do Stremio: catálogos, metadados do IMDb, perfis, listas e fontes em um só lugar.',
  applicationName: 'Sessão',
  keywords: ['filmes', 'séries', 'streaming', 'Stremio', 'addons', 'catálogo', 'IMDb'],
  authors: [{ name: 'Sessão' }],
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: 'Sessão',
    title: 'Sessão — cinema sem fim',
    description:
      'Catálogos e metadados do Stremio em uma experiência de cinema sob medida. Perfis, listas e busca instantânea.',
    images: [
      {
        url: '/og.png',
        width: 1200,
        height: 630,
        alt: 'Sessão — seu cinema, do seu jeito',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sessão — cinema sem fim',
    description: 'Seu cinema, do seu jeito. Catálogos do Stremio com uma interface feita para descobrir.',
    images: ['/og.png'],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Sessão',
  },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
  },
}

export const viewport: Viewport = {
  themeColor: '#07080A',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <head>
        {/* pôsteres e fundos vêm desses hosts: abrir a conexão antes ajuda o 1º card */}
        <link rel="preconnect" href="https://image.tmdb.org" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://images.metahub.space" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://i.ytimg.com" />
      </head>
      <body className="min-h-screen bg-noir text-ink antialiased">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-noir"
        >
          Pular para o conteúdo
        </a>
        <StoreProvider>
          <ToastProvider>
            <AppShell>{children}</AppShell>
          </ToastProvider>
        </StoreProvider>
      </body>
    </html>
  )
}
