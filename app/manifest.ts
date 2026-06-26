import type { MetadataRoute } from 'next';

// PWA manifest so housemates can install RentSplit to their home screen and open
// it like a native app, which is where this lives most of the time.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'RentSplit',
    short_name: 'RentSplit',
    description: 'Rent, utilities and shared expense splitting for shared housing in Singapore.',
    start_url: '/household',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#0f172a',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
  };
}
