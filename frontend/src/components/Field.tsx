'use client';

import { useId, type ReactNode } from 'react';
import { cx } from '@/lib/class-names';
import { ErrorMessage } from './ErrorMessage';

// An iPhone zooms the page into a field whose text is smaller than 16px.
export const CONTROL_CLASSES =
  'min-h-[46px] w-full rounded-large bg-fill px-3.5 text-[max(1rem,16px)] leading-[1.45] ring-inset focus-visible:rounded-large focus-visible:outline-0 focus-visible:ring-2';

export interface FieldProps {
  label: string;
  /** A few words beside the label, saying what the answer is used for. */
  note?: string;
  hint?: string;
  error?: string;
  /** The id of an error about this field that is shown elsewhere, such as beside the button. */
  errorElsewhere?: string;
  /** For a field that a heading above already names for the eye. */
  isLabelHidden?: boolean;
}

/** What the input or select of a field needs to be named, described and styled. */
export interface FieldControl {
  id: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
  className: string;
}

interface LabelProps {
  controlId: string;
  labelId: string;
  noteId: string | undefined;
  label: string;
  note: string | undefined;
  isHidden: boolean | undefined;
}

interface Props extends FieldProps {
  id?: string;
  /** The label's id is for a control that has a text of its own to be named with. */
  children: (control: FieldControl, labelId: string) => ReactNode;
}

function useFieldIds({ id, note, hint, error }: Props) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const idFor = (part: string, text?: string) => (text ? `${controlId}-${part}` : undefined);
  return {
    controlId,
    labelId: `${controlId}-label`,
    noteId: idFor('note', note),
    hintId: idFor('hint', hint),
    errorId: idFor('error', error),
  };
}

function Label({ controlId, labelId, noteId, label, note, isHidden }: LabelProps) {
  return (
    <div className={isHidden ? 'sr-only' : 'flex flex-wrap items-baseline justify-between gap-x-3'}>
      <label id={labelId} htmlFor={controlId} className="text-secondary font-[650]">
        {label}
      </label>
      {note && (
        <span id={noteId} className="text-[0.8125rem] font-medium text-ink-2">
          {note}
        </span>
      )}
    </div>
  );
}

export function Field(props: Props) {
  const { label, note, hint, error, errorElsewhere, isLabelHidden: isHidden, children } = props;
  const { controlId, labelId, noteId, hintId, errorId } = useFieldIds(props);
  const isInvalid = Boolean(error || errorElsewhere);
  const ring = isInvalid
    ? 'ring-[1.5px] ring-error focus-visible:ring-[3px]'
    : 'ring-1 ring-line focus-visible:ring-green';
  const control: FieldControl = {
    id: controlId,
    'aria-invalid': isInvalid || undefined,
    'aria-describedby': cx(noteId, hintId, errorId, errorElsewhere) || undefined,
    className: cx(CONTROL_CLASSES, ring),
  };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2 wrap-anywhere">
      <Label {...{ controlId, labelId, noteId, label, note, isHidden }} />
      {children(control, labelId)}
      {hint && (
        <p id={hintId} className="text-secondary text-ink-2">
          {hint}
        </p>
      )}
      {errorId && <ErrorMessage id={errorId}>{error}</ErrorMessage>}
    </div>
  );
}
