import { useState } from 'react';
import type { Problem } from './check';
import { keepSelectionOffered, type Draft } from './draft';

export interface ScoreFailure {
  message: string;
  place?: string;
  /** The set the server's sentence names, where it can only be one. */
  refused?: number | null;
}

/** A score while it is entered, whatever it is then sent as. */
export function useScoreDraft(initial: Draft) {
  const [draft, setDraft] = useState<Draft>(initial);
  const [failure, fail] = useState<ScoreFailure | null>(null);
  const edit = (change: (old: Draft) => Draft) => {
    setDraft((old) => keepSelectionOffered(change(old)));
    fail(null);
  };
  const select = (selected: Draft['selected']) => setDraft((old) => ({ ...old, selected }));
  const show = ({ message, place, select: cell }: Problem) => {
    if (cell) select(cell);
    fail({ message, place });
  };
  return { draft, failure, edit, select, show, fail };
}

export type ScoreEntry = Pick<
  ReturnType<typeof useScoreDraft>,
  'draft' | 'failure' | 'edit' | 'select'
>;
