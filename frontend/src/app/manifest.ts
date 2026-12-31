import type { MetadataRoute } from 'next';
import { t } from '@/lib/messages';

// A manifest cannot use the design tokens: this is the light --ground from globals.css.
const GROUND = '#F4F3EF';

const icon = (file: string, size: number) => ({
  src: `/icons/${file}`,
  sizes: `${size}x${size}`,
  type: 'image/png',
});

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: t('app.name'),
    short_name: t('app.name'),
    description: t('app.description'),
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: GROUND,
    theme_color: GROUND,
    icons: [
      icon('icon-192.png', 192),
      icon('icon-512.png', 512),
      // The symbol stays inside the safe zone, so a launcher can cut any shape out of it.
      { ...icon('icon-maskable-512.png', 512), purpose: 'maskable' },
    ],
  };
}
