import { useId } from 'react';
import type { HeadToHead, RatingHistory } from '@/lib/api';
import { t } from '@/lib/messages';
import { HeadToHeadMatches } from './HeadToHeadMatches';

interface Totals {
  wins: number;
  losses: number;
  name: string;
}

function standingText({ wins, losses, name }: Totals): string {
  if (wins === losses) return t('player.even', { count: wins });
  if (wins > losses) return t('player.youLead', { leader: wins, trailer: losses });
  return t('player.theyLead', { name, leader: losses, trailer: wins });
}

// A side without a win has no part at all, which would still leave the gap beside it.
function Bar(totals: Totals) {
  const { wins, losses } = totals;
  return (
    <div
      role="img"
      aria-label={standingText(totals)}
      className="mt-2.5 flex h-2.5 gap-[3px] overflow-hidden rounded-full"
    >
      {wins > 0 && <div className="bg-btn" style={{ flex: wins }} />}
      {losses > 0 && <div className="bg-ink-2/45" style={{ flex: losses }} />}
    </div>
  );
}

function Score(totals: Totals) {
  const { wins, losses, name } = totals;
  return (
    <div className="mt-3 rounded-group bg-board px-4 py-3.5 ring-1 ring-line ring-inset">
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 font-bold">
        <span>{t('game.you')}</span>
        <span className="text-[1.75rem] font-extrabold tabular-nums">
          {t('player.score', { wins, losses })}
        </span>
        <span className="min-w-0 wrap-anywhere">{name}</span>
      </p>
      <Bar {...totals} />
    </div>
  );
}

interface HeadToHeadProps {
  record: HeadToHead;
  name: string;
  history: RatingHistory | null;
}

export function HeadToHeadSection({ record, name, history }: HeadToHeadProps) {
  const titleId = useId();
  const { wins, losses, matches } = record;
  const played = wins + losses;
  return (
    <section aria-labelledby={titleId} className="px-4 pt-9">
      <h2 id={titleId} className="text-section wrap-anywhere">
        {t('player.versus', { name })}
      </h2>
      {played === 0 ? (
        <p className="mt-2 text-ink-2">{t('player.neverPlayed')}</p>
      ) : (
        <>
          <Score wins={wins} losses={losses} name={name} />
          {played > matches.length && (
            <p className="mt-3 text-secondary text-ink-2 tabular-nums">
              {t('player.latest', { count: matches.length })}
            </p>
          )}
          <HeadToHeadMatches matches={matches} history={history} />
        </>
      )}
    </section>
  );
}
