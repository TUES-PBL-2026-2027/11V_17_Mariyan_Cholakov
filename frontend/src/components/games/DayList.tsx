import { useId } from 'react';
import type { FeedItem } from '@/lib/api';
import { dateText, dayOf, dayTitle } from '@/lib/sofia-time';
import { GameRow } from './GameRow';

interface DayListProps {
  games: FeedItem[];
  now: Date;
  onJoined: (id: number) => void;
  onGone: () => void;
}

type DayProps = Omit<DayListProps, 'games'> & { day: string; games: FeedItem[] };

// The server sends the soonest first, and a Map keeps that order.
function byDay(games: FeedItem[]) {
  const days = new Map<string, FeedItem[]>();
  for (const game of games) {
    const day = dayOf(game.startsAt);
    days.set(day, [...(days.get(day) ?? []), game]);
  }
  return [...days];
}

function Day({ day, games, now, onJoined, onGone }: DayProps) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 px-4 pt-9 pb-2.5">
        <h2 id={titleId} className="text-section">
          {dayTitle(day, now)}
        </h2>
        <span className="text-[0.8125rem] text-ink-2">{dateText(day)}</span>
      </div>
      <ul>
        {games.map((game) => (
          <GameRow key={game.id} game={game} onJoined={onJoined} onGone={onGone} />
        ))}
      </ul>
    </section>
  );
}

export function DayList({ games, ...rest }: DayListProps) {
  return byDay(games).map(([day, ofDay]) => <Day key={day} day={day} games={ofDay} {...rest} />);
}
