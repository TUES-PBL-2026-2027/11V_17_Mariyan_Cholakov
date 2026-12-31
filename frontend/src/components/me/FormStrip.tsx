import { orient } from '@/components/score/orient';
import type { MatchDetails } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';

function spoken(wins: boolean[]): string {
  const words = wins.map((won) => t(won ? 'me.formWon' : 'me.formLost')).join(', ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function tone(won: boolean, isNewest: boolean): string {
  if (!won) return 'bg-card font-semibold text-ink-2 ring-1 ring-card-ring ring-inset';
  return isNewest
    ? 'bg-gradient-to-b from-btn-top to-btn font-bold text-on-btn shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]'
    : 'bg-ink font-bold text-ground';
}

/** How the latest matches went, the newest first. */
export function FormStrip({ matches, playerId }: { matches: MatchDetails[]; playerId: number }) {
  if (matches.length === 0) return null;
  const wins = matches.map((match) => orient(match, playerId).winner === 0);
  const count = wins.length;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <span className="text-[0.8125rem] font-medium text-ink-2 tabular-nums">
        {count === 1 ? t('me.formOne') : t('me.form', { count })}
      </span>
      <div role="img" aria-label={spoken(wins)} className="flex flex-wrap gap-1.5">
        {wins.map((won, index) => (
          <span
            key={matches[index]!.id}
            aria-hidden="true"
            className={cx(
              'grid size-7 place-items-center rounded-[8px] text-[0.75rem] leading-none',
              tone(won, index === 0),
            )}
          >
            {t(won ? 'me.winLetter' : 'me.lossLetter')}
          </span>
        ))}
      </div>
    </div>
  );
}
