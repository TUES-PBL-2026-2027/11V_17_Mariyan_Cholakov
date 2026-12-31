import { cx } from '@/lib/class-names';
import { PROVISIONAL_MATCHES } from '@/lib/limits';
import { t } from '@/lib/messages';

const STEPS = Array.from({ length: PROVISIONAL_MATCHES }, (_, index) => index);

/** The rated matches played of those it takes to be ranked. */
export function ProvisionalSteps({ played }: { played: number }) {
  const params = { count: played, total: PROVISIONAL_MATCHES };
  return (
    <div className="min-w-0 flex-1">
      <div role="img" aria-label={t('me.steps', params)} className="flex gap-1">
        {STEPS.map((step) => (
          <i
            key={step}
            className={cx(
              'h-1.5 flex-1 rounded-full',
              step < played ? 'bg-green' : 'ring-1 ring-line-strong ring-inset',
            )}
          />
        ))}
      </div>
      <p className="mt-1.5 text-[0.8125rem] leading-[1.35] text-balance text-ink-2 tabular-nums">
        {t('me.stepsNote', params)}
      </p>
    </div>
  );
}
