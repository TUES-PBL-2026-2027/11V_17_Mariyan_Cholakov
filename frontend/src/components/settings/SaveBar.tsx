import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { PinnedBar } from '@/components/PinnedBar';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';

interface SaveBarProps {
  isPending: boolean;
  isSaved: boolean;
  error?: string;
}

export function SaveBar({ isPending, isSaved, error }: SaveBarProps) {
  return (
    <PinnedBar>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {/* Always present, so that a screen reader notices when the text arrives. */}
      <p role="status" className={cx(isSaved ? 'text-center font-semibold' : 'sr-only')}>
        {isSaved && t('settings.saved')}
      </p>
      <Button type="submit" size="large" isPinned isPending={isPending}>
        {t('settings.save')}
      </Button>
    </PinnedBar>
  );
}
