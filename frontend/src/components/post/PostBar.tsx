import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { PinnedBar } from '@/components/PinnedBar';
import { t } from '@/lib/messages';

export function PostBar({ isPending, error }: { isPending: boolean; error?: string }) {
  return (
    <PinnedBar>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <Button type="submit" size="large" isPinned isPending={isPending}>
        {t('post.submit')}
      </Button>
    </PinnedBar>
  );
}
