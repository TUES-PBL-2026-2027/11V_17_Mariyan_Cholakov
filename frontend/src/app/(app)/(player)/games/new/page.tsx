import type { Metadata } from 'next';
import { PostScreen } from '@/components/post/PostScreen';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('post.title') };

export default function PostGamePage() {
  return <PostScreen />;
}
