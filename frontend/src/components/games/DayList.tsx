import { useId } from 'react';
import { cx } from '@/lib/class-names';
import type { FeedItem } from '@/lib/api';
import { dateText, dayOf, dayTitle } from '@/lib/sofia-time';
import { GameCard } from './GameCard';

interface DayListProps {
  games: FeedItem[];
  now: Date;
  onJoined: (id: number) => void;
  onGone: () => void;
}

type DayProps = Omit<DayListProps, 'games'> & {
  day: string;
  games: FeedItem[];
  /** Its place in the list. The first sits close to the filters, which are about what is under them. */
  index: number;
};

// The server sends the soonest first, and a Map keeps that order.
function byDay(games: FeedItem[]) {
  const days = new Map<string, FeedItem[]>();
  for (const game of games) {
    const day = dayOf(game.startsAt);
    days.set(day, [...(days.get(day) ?? []), game]);
  }
  return [...days];
}

// The days on the first screen come in one after another. The rest are below it and do not wait.
const delayOf = (index: number) => (index < 5 ? `${index * 55}ms` : undefined);

function Day({ day, games, now, index, onJoined, onGone }: DayProps) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} style={{ animationDelay: delayOf(index) }}>
      <div
        className={cx(
          'flex flex-wrap items-baseline justify-between gap-x-3 px-4 pb-2',
          index === 0 ? 'pt-2' : 'pt-5',
        )}
      >
        <h2 id={titleId} className="text-section">
          {dayTitle(day, now)}
        </h2>
        <span className="text-[0.75rem] font-medium text-ink-2 tabular-nums">{dateText(day)}</span>
      </div>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 px-4">
        {games.map((game) => (
          <GameCard key={game.id} game={game} onJoined={onJoined} onGone={onGone} />
        ))}
      </ul>
    </section>
  );
}

export function DayList({ games, ...rest }: DayListProps) {
  return byDay(games).map(([day, ofDay], index) => (
    <Day key={day} day={day} games={ofDay} index={index} {...rest} />
  ));
}
