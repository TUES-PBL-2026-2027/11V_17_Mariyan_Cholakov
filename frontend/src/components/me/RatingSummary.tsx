import { RatingHelp } from '@/components/rating/RatingHelp';
import type { LevelProgress, PlayerPage } from '@/lib/api';
import { levelName } from '@/lib/level';
import { t } from '@/lib/messages';
import { LevelRing } from './LevelRing';
import { ProvisionalSteps } from './ProvisionalSteps';

interface RatingSummaryProps {
  player: PlayerPage;
  rank: number | null;
}

function Level({ player, progress }: { player: PlayerPage; progress: LevelProgress }) {
  const { ratedMatches: count } = player;
  const basis = count === 1 ? 'me.basisOne' : 'me.basis';
  return (
    <div className="mt-2.5 flex flex-col gap-0.5">
      <p className="text-[0.875rem] leading-[1.3] font-semibold text-ink">
        {levelName(progress.level)}
      </p>
      <p className="text-[0.78125rem] leading-[1.35] text-ink-2 tabular-nums">
        {t(basis, { count })}
      </p>
    </div>
  );
}

/** The rating, and either the level it has reached or how far it is from counting. */
export function RatingSummary({ player, rank }: RatingSummaryProps) {
  // A provisional rating has no level yet, and so no ring.
  const progress = player.provisional ? null : player.levelProgress;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 flex-[1_1_8.5rem]">
        <p className="text-[2.75rem] leading-[0.95] font-[800] tracking-[-0.04em] text-ink tabular-nums">
          <span className="sr-only">{t('me.rating')} </span>
          {Math.round(player.rating)}
        </p>
        {progress && <Level player={player} progress={progress} />}
      </div>
      <div className={progress ? 'flex items-start gap-0.5' : 'flex flex-[1_1_11rem] gap-1'}>
        {progress ? (
          <LevelRing progress={progress} />
        ) : (
          <ProvisionalSteps played={player.ratedMatches} />
        )}
        <div className="-mt-2 -mr-2">
          <RatingHelp player={player} rank={rank} />
        </div>
      </div>
    </div>
  );
}
