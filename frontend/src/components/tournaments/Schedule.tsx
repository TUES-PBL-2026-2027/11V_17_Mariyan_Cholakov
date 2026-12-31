import { scheduleOf } from './draw';
import type { CardContext } from './MatchCard';
import { MatchRows } from './MatchRows';
import { dayText } from './tournament-text';

export function Schedule({ context }: { context: CardContext }) {
  return (
    <div className="px-4">
      {scheduleOf(context.bracket).map(({ day, matches }) => (
        <section key={day} aria-labelledby={`day-${day}`} className="pt-5">
          <h2 id={`day-${day}`} className="text-section tabular-nums">
            {dayText(day)}
          </h2>
          <MatchRows matches={matches} context={context} withTitle />
        </section>
      ))}
    </div>
  );
}
