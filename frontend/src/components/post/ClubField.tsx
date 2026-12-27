import { useState } from 'react';
import { Field, type FieldControl } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { listClubs, listDistricts } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { useLoad, type Loaded } from '@/lib/useLoad';
import type { Clubs } from './club-groups';
import { ClubSheet } from './ClubSheet';

async function loadClubs(): Promise<Clubs> {
  const [clubs, districts] = await Promise.all([listClubs(), listDistricts()]);
  return { clubs, districts };
}

function chosenName(loaded: Loaded<Clubs>, clubId: number | null): string | undefined {
  if (!loaded || 'error' in loaded) return undefined;
  return loaded.value.clubs.find((club) => club.id === clubId)?.name;
}

type ClubButtonProps = FieldControl & { labelId: string; text: string; onOpen: () => void };

function ClubButton({ labelId, text, onOpen, className, ...control }: ClubButtonProps) {
  const valueId = `${control.id}-value`;
  return (
    <button
      {...control}
      type="button"
      aria-haspopup="dialog"
      aria-labelledby={`${labelId} ${valueId}`}
      onClick={onOpen}
      className={cx(className, 'flex items-center justify-between gap-3 py-2 text-left')}
    >
      <span id={valueId} className="min-w-0 wrap-anywhere">
        {text}
      </span>
      <Icon name="down" size="small" />
    </button>
  );
}

interface ClubFieldProps {
  value: number | null;
  onChange: (clubId: number) => void;
  error?: string;
}

/** Looks like the fields around it, and opens the clubs to pick from. */
export function ClubField({ value, onChange, error }: ClubFieldProps) {
  const [isOpen, setOpen] = useState(false);
  const { result, retry } = useLoad(loadClubs);
  const text = chosenName(result, value) ?? t('post.chooseClub');
  return (
    <>
      <Field label={t('post.club')} hint={t('post.clubHint')} error={error}>
        {(control, labelId) => (
          <ClubButton {...control} labelId={labelId} text={text} onOpen={() => setOpen(true)} />
        )}
      </Field>
      <ClubSheet
        isOpen={isOpen}
        onClose={() => setOpen(false)}
        loaded={result}
        onRetry={retry}
        value={value}
        onChange={onChange}
      />
    </>
  );
}
