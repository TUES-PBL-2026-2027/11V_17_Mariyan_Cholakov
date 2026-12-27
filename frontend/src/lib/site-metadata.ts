import type { Metadata } from 'next';
import siteCard from '@/assets/site-card.jpg';
import { t } from './messages';

/*
 * What a chat app shows for any address of the app that says nothing about itself. A share link's
 * page replaces these whole. The picture is docs/design/share/site.html at its own size.
 */
const title = t('app.name');
const description = t('app.description');
export const SITE_IMAGES = [
  {
    url: siteCard.src,
    width: siteCard.width,
    height: siteCard.height,
    type: 'image/jpeg',
    alt: t('app.imageAlt'),
  },
];

export const SITE_METADATA: Metadata = {
  title,
  description,
  openGraph: { title, description, type: 'website', siteName: title, images: SITE_IMAGES },
  twitter: { card: 'summary_large_image', title, description, images: SITE_IMAGES },
};
