import type { TableRow } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import type { CardContext } from './MatchCard';
import { MatchRows } from './MatchRows';
import { roundTitle } from './tournament-text';
import { YouTag } from './YouTag';

const COLUMNS = [
  { short: 'tournaments.playedShort', full: 'tournaments.played' },
  { short: 'tournaments.winsShort', full: 'tournaments.winsColumn' },
  { short: 'tournaments.lossesShort', full: 'tournaments.losses' },
  { short: 'tournaments.sets', full: 'tournaments.sets' },
  { short: 'tournaments.games', full: 'tournaments.games' },
] as const;

const tally = (won: number, lost: number) => t('tournaments.tally', { won, lost });

function Line({ row, isOwn }: { row: TableRow; isOwn: boolean }) {
  const cells = [
    row.played,
    row.wins,
    row.losses,
    tally(row.setsWon, row.setsLost),
    tally(row.gamesWon, row.gamesLost),
  ];
  return (
    <tr className={cx('border-t border-line', isOwn && 'bg-board')}>
      <td className="py-2.5 pl-2 text-ink-2">{row.position}</td>
      <th scope="row" className="w-full min-w-24 px-2 py-2.5 text-left font-[650] wrap-anywhere">
        <span className="flex flex-wrap items-center gap-x-1.5">
          <span className="min-w-0">{row.displayName}</span>
          {isOwn && <YouTag />}
        </span>
      </th>
      {cells.map((cell, index) => (
        <td key={index} className="px-1 py-2.5 text-right whitespace-nowrap last:pr-2">
          {cell}
        </td>
      ))}
    </tr>
  );
}

function Table({ rows, viewerId }: { rows: TableRow[]; viewerId: number }) {
  return (
    <div
      role="group"
      aria-label={t('tournaments.table')}
      tabIndex={0}
      className="overflow-x-auto px-2"
    >
      <table className="w-full border-collapse text-[0.875rem] tabular-nums">
        <caption className="sr-only">{t('tournaments.table')}</caption>
        <thead className="text-label text-ink-2">
          <tr>
            <th scope="col" className="py-2 pl-2 text-left">
              <span aria-hidden="true">#</span>
              <span className="sr-only">{t('tournaments.place')}</span>
            </th>
            <th scope="col" className="px-2 text-left">
              {t('tournaments.player')}
            </th>
            {COLUMNS.map(({ short, full }) => (
              <th key={full} scope="col" aria-label={t(full)} className="px-1 text-right last:pr-2">
                {t(short)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <Line key={row.userId} row={row} isOwn={row.userId === viewerId} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The table, then the matches round by round. */
export function RoundRobinDraw({ context }: { context: CardContext }) {
  const { rounds, standings } = context.bracket;
  return (
    <div className="pt-3">
      <Table rows={standings ?? []} viewerId={context.viewerId} />
      <div className="px-4">
        {rounds.map((round) => (
          <section
            key={round.number}
            aria-labelledby={`draw-round-${round.number}`}
            className="pt-6"
          >
            <h2 id={`draw-round-${round.number}`} className="text-section">
              {roundTitle(round)}
            </h2>
            <MatchRows
              matches={round.matches.map((match) => ({ round, match }))}
              context={context}
            />
          </section>
        ))}
      </div>
    </div>
  );
}
