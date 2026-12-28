'use client';

import type { ReactNode } from 'react';
import type { RatingHistory } from '@/lib/api';
import { PROVISIONAL_MATCHES } from '@/lib/limits';
import { t } from '@/lib/messages';
import { scaleFor } from './chart-geometry';
import {
  chartDate,
  chartValues,
  hasEntries,
  latestOf,
  readoutText,
  sinceText,
  summaryText,
  type Entries,
} from './chart-text';
import { ChartPlot, TickLabels } from './ChartPlot';
import { useInspect, type Inspection } from './useInspect';

function Section({ children }: { children: ReactNode }) {
  return (
    <section className="mt-9 px-4">
      <h2 className="text-section">{t('ratingChart.title')}</h2>
      {children}
    </section>
  );
}

/** The days of the first and the last rated match, said once when they are the same. */
function Dates({ entries, now }: { entries: Entries; now: Date }) {
  const first = chartDate(entries[0].ratedAt, now);
  const last = chartDate(latestOf(entries).ratedAt, now);
  return (
    <div className="col-start-2 flex justify-between text-xs text-ink-2 tabular-nums">
      <span>{first === last ? null : first}</span>
      <span>{last}</span>
    </div>
  );
}

interface PlotAreaProps {
  entries: Entries;
  now: Date;
}

/** The line itself, which a pointer or the arrow keys can walk along. */
function PlotArea({ entries, now, active, handlers }: PlotAreaProps & Inspection) {
  const values = chartValues(entries);
  const shown = active ?? values.length - 1;
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={summaryText(entries)}
      aria-valuemin={0}
      aria-valuemax={values.length - 1}
      aria-valuenow={shown}
      aria-valuetext={readoutText(entries, shown, now)}
      className="relative h-32 touch-pan-y select-none"
      {...handlers}
    >
      <ChartPlot values={values} scale={scaleFor(values)} active={active} />
    </div>
  );
}

function Chart({ entries }: { entries: Entries }) {
  const now = new Date();
  const inspection = useInspect(entries.length + 1);
  const { active } = inspection;
  return (
    <>
      {/* One line whatever it says, so the chart below never moves. */}
      <p className="mt-1 truncate text-secondary text-ink-2 tabular-nums">
        {active === null ? sinceText(entries, now) : readoutText(entries, active, now)}
      </p>
      <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-y-2 rounded-group bg-board py-5 pr-5 pl-3">
        <TickLabels scale={scaleFor(chartValues(entries))} />
        <PlotArea entries={entries} now={now} {...inspection} />
        <Dates entries={entries} now={now} />
      </div>
    </>
  );
}

/** How the player's rating moved, one point for each rated match. */
export function RatingChart({ history }: { history: RatingHistory }) {
  const { provisional, entries } = history;
  return (
    <Section>
      {!provisional && hasEntries(entries) ? (
        <Chart entries={entries} />
      ) : (
        <p className="mt-1 text-secondary text-ink-2">
          {t('ratingChart.notYet', { count: PROVISIONAL_MATCHES })}
        </p>
      )}
    </Section>
  );
}
