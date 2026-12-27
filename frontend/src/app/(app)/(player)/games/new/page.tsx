import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PostScreen } from '@/components/post/PostScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('post.title') };

export default function PostGamePage() {
  // The group to post in is read from the address, which needs a Suspense boundary to prerender.
  return (
    <Suspense>
      <PostScreen />
    </Suspense>
  );
}
