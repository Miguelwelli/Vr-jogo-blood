/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.metahub.space' },
      { protocol: 'https', hostname: 'image.tmdb.org' },
      { protocol: 'https', hostname: '**.strem.io' },
      { protocol: 'https', hostname: '**.strem.fun' },
      { protocol: 'https', hostname: 'i.ytimg.com' },
      { protocol: 'https', hostname: '**.ytimg.com' },
      { protocol: 'https', hostname: '**.googleusercontent.com' },
    ],
  },
  poweredByHeader: false,
  experimental: {
    // importa só os ícones usados: bundle e first load menores
    optimizePackageImports: ['lucide-react'],
  },
}

export default nextConfig
