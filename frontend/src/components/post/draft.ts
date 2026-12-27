import type { CreateGameRequest, GameFormat } from '@/lib/api';
import { NTRP_MAX, NTRP_STEP } from '@/lib/limits';
import { addDays, dayOf, instantAt } from '@/lib/sofia-time';
import type { Levels } from './range';

const DEFAULT_START = 18 * 60;
const DEFAULT_LENGTH = 60;
const MINUTE_MS = 60_000;

/** What the fields of the form hold. */
export interface Draft {
  format: GameFormat;
  day: string;
  /** Minutes after midnight on Sofia's clocks. */
  start: number;
  /** In minutes. */
  length: number;
  clubId: number | null;
  levels: Levels;
  groupId: number | null;
  note: string;
}

export function firstDraft(ntrp: number, now: Date): Draft {
  return {
    format: 'SINGLES',
    day: addDays(dayOf(now), 1),
    start: DEFAULT_START,
    length: DEFAULT_LENGTH,
    clubId: null,
    levels: { levelMin: ntrp, levelMax: Math.min(ntrp + NTRP_STEP, NTRP_MAX) },
    groupId: null,
    note: '',
  };
}

export function toRequest(draft: Draft, clubId: number): CreateGameRequest {
  const startsAt = instantAt(draft.day, draft.start);
  return {
    clubId,
    groupId: draft.groupId ?? undefined,
    format: draft.format,
    startsAt: startsAt.toISOString(),
    endsAt: new Date(startsAt.getTime() + draft.length * MINUTE_MS).toISOString(),
    ...draft.levels,
    note: draft.note.trim() || undefined,
  };
}
