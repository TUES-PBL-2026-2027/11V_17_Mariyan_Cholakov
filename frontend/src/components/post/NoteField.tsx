import { TextAreaField } from '@/components/TextAreaField';
import { NOTE_MAX_LENGTH } from '@/lib/limits';
import { t } from '@/lib/messages';

interface NoteFieldProps {
  value: string;
  onChange: (note: string) => void;
  error?: string;
}

export function NoteField({ value, onChange, error }: NoteFieldProps) {
  return (
    <TextAreaField
      label={t('post.note')}
      note={t('field.optional')}
      error={error}
      maxLength={NOTE_MAX_LENGTH}
      placeholder={t('post.notePlaceholder')}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
