import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Grateful',
    short_name: 'Grateful',
    description: 'A shared daily gratitude journal for individuals and couples',
    start_url: '/',
    display: 'standalone',
    background_color: '#fdf8f0',
    theme_color: '#d4913d',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  }
}
