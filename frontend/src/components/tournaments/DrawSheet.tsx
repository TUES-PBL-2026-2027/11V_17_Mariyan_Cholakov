import { useState } from 'react';
import { SelectField } from '@/components/SelectField';
import { TextField } from '@/components/TextField';
import type { DrawRequest } from '@/lib/api';
import { COURT_COUNTS, MATCH_LENGTHS } from '@/lib/limits';
import { t } from '@/lib/messages';
import { FormSheet } from './FormSheet';

const DEFAULTS: DrawRequest = { courts: 2, firstMatchAt: '10:00', matchMinutes: 60 };

interface DrawSheetProps {
  isOpen: boolean;
  askId: number;
  send: (draw: DrawRequest) => Promise<void>;
  onClose: () => void;
}

function Fields({ draft, edit }: { draft: DrawRequest; edit: (d: Partial<DrawRequest>) => void }) {
  return (
    <>
      <SelectField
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
        label={t('tournaments.firstMatch')}
        value={draft.firstMatchAt}
        onChange={(event) => edit({ firstMatchAt: event.target.value })}
      />
      <SelectField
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

export function DrawSheet({ send, ...sheet }: DrawSheetProps) {
  const [draft, setDraft] = useState(DEFAULTS);
  return (
    <FormSheet
      {...sheet}
      title={t('tournaments.draw')}
      submitLabel={t('tournaments.drawSubmit')}
      send={() => send(draft)}
    >
      <Fields draft={draft} edit={(change) => setDraft((old) => ({ ...old, ...change }))} />
    </FormSheet>
  );
}
