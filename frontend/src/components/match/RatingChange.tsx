import { useCallback } from 'react';
import { LoadError } from '@/components/LoadError';
import { getRankings, getRatingHistory, type RatingHistory } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { PROVISIONAL_MATCHES } from '@/lib/limits';
import { t } from '@/lib/messages';
import { useLoad } from '@/lib/useLoad';
import { ratingChange, signed } from './rating';

const QUIET = 'mt-2 text-secondary text-ink-2';

// Only the reader's own place is wanted, not the board it comes with.
const readRankings = () => getRankings({ scope: 'city', page: 0, size: 1 });

function CityRank() {
  const { result } = useLoad(readRankings);
  if (!result) return null;
  if ('error' in result) return <p className={QUIET}>{t('match.rankFailed')}</p>;
  const { me } = result.value;
  return me && <p className={QUIET}>{t('match.rank', { position: me.position })}</p>;
}

/** Where the player stands today, so it belongs only under the latest rated match. */
function Standing({ history }: { history: RatingHistory }) {
  if (!history.provisional) return <CityRank />;
  const count = PROVISIONAL_MATCHES - history.ratedMatches;
  if (count < 1) return null;
  const key = count === 1 ? 'match.rankAfterOne' : 'match.rankAfter';
  return <p className={QUIET}>{t(key, { count })}</p>;
}

function plateTone(change: number): string {
  if (change > 0) return 'bg-accent text-on-accent';
  if (change < 0) return 'ring-1 ring-inset ring-accent';
  return 'ring-1 ring-inset ring-line-strong';
}

interface Numbers {
  before: number;
  after: number;
  change: number;
}

function Value({ before, after, change }: Numbers) {
  const spoken = t('match.ratingSpoken', { before, after, change: signed(change) });
  return (
    <p className="mt-1.5 text-[1.75rem] leading-[1.1] font-extrabold tracking-[-0.02em] tabular-nums">
      <span className="sr-only">{spoken}</span>
      <span aria-hidden="true" className="flex flex-wrap items-center gap-x-2.5">
        <span>
          {before} → {after}
        </span>
        <span
          className={cx(
            'rounded-[6px] px-1.5 py-px text-xs font-bold tracking-normal',
            plateTone(change),
          )}
        >
          {signed(change)}
        </span>
      </span>
    </p>
  );
}

function Outcome({ history, matchId }: { history: RatingHistory; matchId: number }) {
  const entry = history.entries.find((one) => one.matchId === matchId);
  if (!entry) return <p className={QUIET}>{t('match.noRating')}</p>;
  const isLatest = history.entries.at(-1) === entry;
  return (
    <>
      <Value {...ratingChange(entry)} />
      {isLatest && <Standing history={history} />}
    </>
  );
}

/** What a rated match did to the reader's own rating. */
export function RatingChange({ matchId, playerId }: { matchId: number; playerId: number }) {
  const load = useCallback(() => getRatingHistory(playerId), [playerId]);
  const { result, retry } = useLoad(load);
  return (
    <section className="mx-4 mt-7 border-t border-line pt-5">
      <h2 className="text-label text-ink-2">{t('match.ratingLabel')}</h2>
      {!result && (
        <p role="status" className={QUIET}>
          {t('match.ratingLoading')}
        </p>
      )}
      {result && 'error' in result && (
        <div className="mt-2">
          <LoadError error={result.error} onRetry={retry} />
        </div>
      )}
      {result && 'value' in result && <Outcome history={result.value} matchId={matchId} />}
    </section>
  );
}
