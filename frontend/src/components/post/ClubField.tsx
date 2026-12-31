import { useState } from 'react';
import { Field, type FieldControl } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { ClubSheet } from './ClubSheet';
import { clubName, type useClubs } from './useClubs';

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
      className={cx(
        className,
        'flex cursor-pointer items-center justify-between gap-3 py-2 text-left transition-colors hover:bg-fill/80 active:bg-fill',
      )}
    >
      <span id={valueId} className="min-w-0 wrap-anywhere">
        {text}
      </span>
      <Icon name="down" size="small" />
    </button>
  );
}

interface ClubFieldProps {
  clubs: ReturnType<typeof useClubs>;
  value: number | null;
  onChange: (clubId: number) => void;
  error?: string;
}

/** Looks like the fields around it, and opens the clubs to pick from. */
export function ClubField({ clubs, value, onChange, error }: ClubFieldProps) {
  const [isOpen, setOpen] = useState(false);
  const { result, retry } = clubs;
  const text = clubName(result, value) ?? t('post.chooseClub');
  return (
    <>
      <Field label={t('post.club')} error={error}>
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
