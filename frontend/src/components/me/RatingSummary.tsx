import { RatingHelp } from '@/components/rating/RatingHelp';
import type { LevelProgress, PlayerPage } from '@/lib/api';
import { t } from '@/lib/messages';
import { LevelRing } from './LevelRing';
import { ProvisionalSteps } from './ProvisionalSteps';

interface RatingSummaryProps {
  player: PlayerPage;
  rank: number | null;
}

function Level({ player, progress }: { player: PlayerPage; progress: LevelProgress }) {
  const { reliability, ratedMatches: count } = player;
  const basis = count === 1 ? 'me.basisOne' : 'me.basis';
  return (
    <div className="mt-1.5 text-[0.8125rem] leading-[1.35] text-ink-2">
      <p>{t('me.level', { level: progress.level.toFixed(1) })}</p>
      <p className="mt-1.5">{t(basis, { reliability, count })}</p>
    </div>
  );
}

/** The rating, and either the level it has reached or how far it is from counting. */
export function RatingSummary({ player, rank }: RatingSummaryProps) {
  // A provisional rating has no level yet, and so no ring.
  const progress = player.provisional ? null : player.levelProgress;
  return (
    <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0 flex-[1_1_9rem]">
        <p className="text-rating tabular-nums">
          <span className="sr-only">{t('me.rating')} </span>
          {Math.round(player.rating)}
        </p>
        {progress && <Level player={player} progress={progress} />}
      </div>
      <div className={progress ? 'flex items-start gap-1' : 'flex flex-[1_1_11rem] gap-1'}>
        {progress ? (
          <LevelRing progress={progress} />
        ) : (
          <ProvisionalSteps played={player.ratedMatches} />
        )}
        <RatingHelp player={player} rank={rank} />
      </div>
    </div>
  );
}
