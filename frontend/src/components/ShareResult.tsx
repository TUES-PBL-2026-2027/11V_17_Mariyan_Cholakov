import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import type { ShareOutcome } from '@/lib/useShareLink';

// Always there, because a screen reader only reads what is put into a region it already knows.
export function ShareResult({ outcome, url }: { outcome: ShareOutcome; url: string }) {
  return (
    <div
      role="status"
      className={cx(
        'col-span-full text-center',
        (outcome === 'idle' || outcome === 'shared') && 'sr-only',
      )}
    >
      {outcome === 'copied' && (
        <p className="animate-appear text-secondary font-semibold text-ink-2">
          {t('shareLink.copied')}
        </p>
      )}
      {outcome === 'manual' && (
        <div className="animate-appear">
          <p className="text-secondary text-ink-2">{t('shareLink.byHand')}</p>
          <p className="font-semibold wrap-anywhere select-all">{url}</p>
        </div>
      )}
    </div>
  );
}
