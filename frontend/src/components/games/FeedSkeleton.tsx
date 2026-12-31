import { t } from '@/lib/messages';

const ROWS = [1, 2, 3];

/** The shape of the list to come, standing still, so that nothing jumps when it arrives. */
export function FeedSkeleton() {
  return (
    <div role="status" className="px-4 pt-12">
      <span className="sr-only">{t('games.loading')}</span>
      <div className="grid grid-cols-1 gap-3">
        {ROWS.map((row) => (
          <div
            key={row}
            aria-hidden="true"
            className="rounded-[20px] bg-card shadow-card ring-1 ring-card-ring ring-inset"
          >
            <div className="px-4 pt-4 pb-3.5">
              <div className="flex items-center justify-between">
                <div className="h-5 w-28 rounded-small bg-fill" />
                <div className="h-3.5 w-12 rounded-small bg-fill" />
              </div>
              <div className="mt-3 h-4 w-3/4 rounded-small bg-fill" />
            </div>
            <div className="mx-3 h-[50px] rounded-[13px] bg-tray" />
            <div className="flex items-center justify-between px-4 py-3">
              <div className="h-3.5 w-28 rounded-small bg-fill" />
              <div className="h-9 w-[74px] rounded-[10px] bg-fill" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
