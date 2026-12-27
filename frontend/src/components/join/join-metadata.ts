import type { Metadata } from 'next';
import { t } from '@/lib/messages';
import { SITE_IMAGES } from '@/lib/site-metadata';

/** The tags a chat app builds the preview of an invite from. */
export function joinMetadata(inviteCode: string, groupName: string): Metadata {
  const title = groupName;
  const description = t('join.description');
  const url = `/j/${inviteCode}`;
  const images = SITE_IMAGES;
  return {
    title,
    description,
    openGraph: { title, description, url, type: 'website', siteName: t('app.name'), images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}
