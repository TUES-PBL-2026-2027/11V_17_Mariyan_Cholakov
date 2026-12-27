import { Field } from '@/components/Field';
import { cx } from '@/lib/class-names';
import { NOTE_MAX_LENGTH } from '@/lib/limits';
import { t } from '@/lib/messages';

interface NoteFieldProps {
  value: string;
  onChange: (note: string) => void;
  error?: string;
}

export function NoteField({ value, onChange, error }: NoteFieldProps) {
  return (
    <Field label={t('post.note')} note={t('post.optional')} error={error}>
      {(control) => (
        <textarea
          {...control}
          rows={3}
          maxLength={NOTE_MAX_LENGTH}
          placeholder={t('post.notePlaceholder')}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={cx(control.className, 'block resize-y py-3')}
        />
      )}
    </Field>
  );
}
