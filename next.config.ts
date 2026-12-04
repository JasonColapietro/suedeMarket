import type { NextConfig } from 'next'

const MUSIC_HUB = 'https://suedeai.ai/music'

const nextConfig: NextConfig = {
  // The marketplace is retired: every path, the guides included, 308s to
  // Suede's music hub in one hop (owner direction, 2026-12-04).
  async redirects() {
    return [{ source: '/:path*', destination: MUSIC_HUB, permanent: true }]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
}

export default nextConfig
