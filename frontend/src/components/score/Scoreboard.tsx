import type { ReactNode } from 'react';
import { Avatar } from '@/components/Avatar';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { SIDES, type Column, type Side } from './board';
import { BoardCell, type CellEntry } from './BoardCell';

interface ScoreboardProps {
  names: readonly [string, string];
  /** A column for each set; null keeps the place of one that is not offered yet. */
  columns: readonly (Column | null)[];
  /** Makes the cells buttons. */
  entry?: (set: number, side: Side) => CellEntry;
  /** Who the avatars before the names stand for, on a screen that shows them. */
  avatars?: readonly [string, string];
}

/*
 * A table by its roles rather than its tags: a long name, or large text, has to move above its
 * numbers, which the rows of a table cannot do.
 */
interface RowProps {
  lead: ReactNode;
  children: ReactNode;
  isHeading?: boolean;
}

function Row({ lead, children, isHeading }: RowProps) {
  return (
    <div
      role="row"
      className={cx(
        'flex flex-wrap items-center gap-x-1.5 gap-y-1',
        isHeading ? 'min-h-[28px]' : 'min-h-[72px] border-b border-line py-2.5',
      )}
    >
      {lead}
      <div role="presentation" className="ml-auto flex gap-1.5">
        {children}
      </div>
    </div>
  );
}

function Heading({ column, number }: { column: Column | null; number: number }) {
  if (!column) return <span aria-hidden="true" className="w-[clamp(44px,13vw,52px)]" />;
  const { isMatchTiebreak } = column;
  return (
    <span
      role="columnheader"
      aria-label={isMatchTiebreak ? t('score.matchTiebreak') : t('score.set', { number })}
      className="w-[clamp(44px,13vw,52px)] text-center text-label text-ink-2 tabular-nums"
    >
      {isMatchTiebreak ? t('score.matchTiebreakShort') : number}
    </span>
  );
}

function PlayerRow({ side, ...board }: ScoreboardProps & { side: Side }) {
  const { names, columns, entry, avatars } = board;
  const lead = (
    <span role="rowheader" className="flex min-w-0 flex-[1_1_auto] items-center gap-3">
      {/* The narrowest phones have room for the name or the avatar beside three sets. */}
      {avatars && (
        <span className="max-[359px]:hidden">
          <Avatar name={avatars[side]} size="tiny" tone="header" />
        </span>
      )}
      <span className="min-w-0 font-[650] wrap-anywhere">{names[side]}</span>
    </span>
  );
  return (
    <Row lead={lead}>
      {columns.map((column, set) =>
        column ? (
          <span key={set} role="cell">
            <BoardCell cell={column.cells[side]} entry={entry?.(set, side)} />
          </span>
        ) : (
          <span key={set} aria-hidden="true" className="w-[clamp(44px,13vw,52px)]" />
        ),
      )}
    </Row>
  );
}

/** The score as on a court: players in rows, sets in columns. */
export function Scoreboard(props: ScoreboardProps) {
  const lead = (
    <span role="columnheader" className="flex-1">
      <span className="sr-only">{t('score.player')}</span>
    </span>
  );
  return (
    <div
      role="table"
      aria-label={t('score.board')}
      className="mx-4 mt-4 grid grid-cols-[minmax(0,1fr)]"
    >
      <Row lead={lead} isHeading>
        {props.columns.map((column, set) => (
          <Heading key={set} column={column} number={set + 1} />
        ))}
      </Row>
      {SIDES.map((side) => (
        <PlayerRow key={side} side={side} {...props} />
      ))}
    </div>
  );
}
