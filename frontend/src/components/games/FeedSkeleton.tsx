import { t } from '@/lib/messages';

const ROWS = [1, 2, 3, 4];

/** The shape of the list to come, standing still, so that nothing jumps when it arrives. */
export function FeedSkeleton() {
  return (
    <div role="status" className="px-4 pt-[4.375rem]">
      <span className="sr-only">{t('games.loading')}</span>
      {ROWS.map((row) => (
        <div
          key={row}
          aria-hidden="true"
          className="flex items-center gap-3.5 border-b border-line py-[1.125rem] last:border-b-0"
        >
          <div className="h-5 w-[3.875rem] rounded-small bg-fill" />
          <div className="grid flex-1 gap-2">
            <div className="h-5 w-3/4 rounded-small bg-fill" />
            <div className="h-4 w-1/2 rounded-small bg-fill" />
          </div>
        </div>
      ))}
    </div>
  );
}
