import type { BracketMatch, BracketRound } from '@/lib/api';
import { t } from '@/lib/messages';
import { gridRow, rowCount } from './draw';
import { MatchCard, type CardContext } from './MatchCard';
import { roundTitle } from './tournament-text';

/** The lines from the two matches before, which stand a quarter and three quarters down. */
function Lines({ match, previous }: { match: BracketMatch; previous?: BracketRound }) {
  const feeders = previous?.matches.filter((one) => match.feeders.includes(one.id)) ?? [];
  if (feeders.length === 0) return null;
  return (
    <span aria-hidden="true">
      {feeders.map((feeder) => (
        <span
          key={feeder.id}
          className={
            feeder.position % 2 === 1
              ? 'absolute top-1/4 bottom-1/2 -left-6 w-3 rounded-tr-md border-t-2 border-r-2 border-line-strong'
              : 'absolute top-1/2 bottom-1/4 -left-6 w-3 rounded-br-md border-r-2 border-b-2 border-line-strong'
          }
        />
      ))}
      <span className="absolute top-1/2 -left-3 w-3 border-t-2 border-line-strong" />
    </span>
  );
}

interface RoundProps {
  round: BracketRound;
  previous?: BracketRound;
  rows: number;
  context: CardContext;
}

function Round({ round, previous, rows, context }: RoundProps) {
  const headingId = `draw-round-${round.number}`;
  return (
    <section
      aria-labelledby={headingId}
      className="flex w-[min(14.5rem,80vw)] shrink-0 snap-start flex-col"
    >
      <h2 id={headingId} className="mb-2.5 text-label text-ink-2 uppercase">
        {roundTitle(round)}
      </h2>
      <ol
        className="grid flex-1 grid-cols-[minmax(0,1fr)]"
        style={{ gridTemplateRows: `repeat(${rows}, minmax(6.5rem, 1fr))` }}
      >
        {round.matches.map((match) => {
          const { start, span } = gridRow(match);
          return (
            <li
              key={match.id}
              className="relative flex items-center py-2"
              style={{ gridRow: `${start} / span ${span}` }}
            >
              <Lines match={match} previous={previous} />
              <MatchCard placed={{ round, match }} context={context} />
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** The bracket, round beside round, scrolled sideways. */
export function EliminationDraw({ context }: { context: CardContext }) {
  const { rounds } = context.bracket;
  const rows = rowCount(rounds);
  return (
    <div
      role="group"
      aria-label={t('tournaments.drawTab')}
      tabIndex={0}
      className="flex snap-x scroll-px-4 gap-6 overflow-x-auto px-4 pt-4 pb-3"
    >
      {rounds.map((round, index) => (
        <Round key={round.number} {...{ round, rows, context }} previous={rounds[index - 1]} />
      ))}
    </div>
  );
}
