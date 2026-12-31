import { useState } from 'react';
import { SelectField } from '@/components/SelectField';
import { TextField } from '@/components/TextField';
import { ApiError, type DrawRequest } from '@/lib/api';
import { COURT_COUNTS, MATCH_LENGTHS } from '@/lib/limits';
import { t } from '@/lib/messages';
import { dayOf } from '@/lib/sofia-time';
import { fieldOrErrorText, FormSheet } from './FormSheet';

const DEFAULTS: DrawRequest = { courts: 2, firstMatchAt: '10:00', matchMinutes: 60 };

// The server's sentence does not say what to change.
const STARTS_IN_PAST = 'The first match would start in the past';

function refusalText(error: unknown): string {
  const isPast = error instanceof ApiError && error.detail === STARTS_IN_PAST;
  return isPast ? t('tournaments.startInPast') : fieldOrErrorText(error);
}

interface DrawSheetProps {
  /** The tournament's date. */
  startsOn: string;
  isOpen: boolean;
  askId: number;
  send: (draw: DrawRequest) => Promise<void>;
  onClose: () => void;
}

interface FieldsProps {
  draft: DrawRequest;
  today: string;
  edit: (change: Partial<DrawRequest>) => void;
}

function Fields({ draft, today, edit }: FieldsProps) {
  return (
    <>
      <TextField
        type="date"
        name="startsOn"
        label={t('tournaments.startsOn')}
        autoComplete="off"
        min={today}
        value={draft.startsOn}
        onChange={(event) => edit({ startsOn: event.target.value })}
      />
      <SelectField
        name="courts"
        label={t('tournaments.courts')}
        value={draft.courts}
        onChange={(event) => edit({ courts: Number(event.target.value) })}
      >
        {COURT_COUNTS.map((count) => (
          <option key={count} value={count}>
            {count}
          </option>
        ))}
      </SelectField>
      <TextField
        type="time"
        name="firstMatchAt"
        label={t('tournaments.firstMatch')}
        autoComplete="off"
        value={draft.firstMatchAt}
        onChange={(event) => edit({ firstMatchAt: event.target.value })}
      />
      <SelectField
        name="matchMinutes"
        label={t('tournaments.matchLength')}
        value={draft.matchMinutes}
        onChange={(event) => edit({ matchMinutes: Number(event.target.value) })}
      >
        {MATCH_LENGTHS.map((count) => (
          <option key={count} value={count}>
            {t('tournaments.minutes', { count })}
          </option>
        ))}
      </SelectField>
    </>
  );
}

export function DrawSheet({ startsOn, send, ...sheet }: DrawSheetProps) {
  const [draft, setDraft] = useState(DEFAULTS);
  const today = dayOf(new Date());
  // A date that has passed gives way to today, until one is chosen.
  const day = draft.startsOn ?? (startsOn < today ? today : startsOn);
  const filled = { ...draft, startsOn: day };
  return (
    <FormSheet
      {...sheet}
      title={t('tournaments.draw')}
      submitLabel={t('tournaments.drawSubmit')}
      isReady={day !== ''}
      refusalText={refusalText}
      send={() => send(filled)}
    >
      <Fields
        draft={filled}
        today={today}
        edit={(change) => setDraft((old) => ({ ...old, ...change }))}
      />
    </FormSheet>
  );
}
