import { orient } from '@/components/score/orient';
import type { MatchDetails } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';

function spoken(wins: boolean[]): string {
  const words = wins.map((won) => t(won ? 'me.formWon' : 'me.formLost')).join(', ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function tone(won: boolean, isNewest: boolean): string {
  if (!won) return 'font-semibold text-ink-2';
  return cx('font-extrabold', isNewest && 'bg-accent text-on-accent');
}

/** How the latest matches went, the newest first. */
export function FormStrip({ matches, playerId }: { matches: MatchDetails[]; playerId: number }) {
  if (matches.length === 0) return null;
  const wins = matches.map((match) => orient(match, playerId).winner === 0);
  const count = wins.length;
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <span className="text-[0.8125rem] font-medium text-ink-2">
        {count === 1 ? t('me.formOne') : t('me.form', { count })}
      </span>
      <div role="img" aria-label={spoken(wins)} className="flex flex-wrap gap-2">
        {wins.map((won, index) => (
          <span
            key={matches[index]!.id}
            aria-hidden="true"
            className={cx('min-w-7 rounded-tag px-1 py-0.5 text-center', tone(won, index === 0))}
          >
            {t(won ? 'me.winLetter' : 'me.lossLetter')}
          </span>
        ))}
      </div>
    </div>
  );
}
