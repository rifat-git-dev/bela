import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';
const base = process.env.NEXT_PUBLIC_BASE ?? '';
export default function manifest(): MetadataRoute.Manifest {
  return { name: 'Bela', short_name: 'Bela', description: 'Extra food, gifted or sold in time.', start_url: `${base}/`, scope: `${base}/`, display: 'standalone', background_color: '#ffffff', theme_color: '#c5203d', icons: [{ src: `${base}/icon.svg`, sizes: 'any', type: 'image/svg+xml' }, { src: `${base}/apple-icon.png`, sizes: '512x512', type: 'image/png' }] };
}
