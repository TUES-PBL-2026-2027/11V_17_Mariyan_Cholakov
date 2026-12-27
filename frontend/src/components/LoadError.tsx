import { errorText } from '@/lib/error-text';
import { t } from '@/lib/messages';
import { Button } from './Button';
import { ErrorMessage } from './ErrorMessage';

export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 px-4">
      <ErrorMessage>{errorText(error)}</ErrorMessage>
      <Button variant="secondary" onClick={onRetry}>
        {t('account.retry')}
      </Button>
    </div>
  );
}
