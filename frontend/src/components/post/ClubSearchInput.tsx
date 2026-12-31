import type { KeyboardEvent } from 'react';
import { CONTROL_CLASSES } from '@/components/Field';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';

interface ClubSearchInputProps {
  count: number;
  value: string;
  onChange: (query: string) => void;
}

// The sheet lies inside the form, which Enter in a text field would otherwise send.
function keepFormUnsent(event: KeyboardEvent) {
  if (event.key === 'Enter') event.preventDefault();
}

export function ClubSearchInput({ count, value, onChange }: ClubSearchInputProps) {
  const label = t('post.search', { count });
  return (
    <input
      type="search"
      name="clubSearch"
      autoComplete="off"
      spellCheck={false}
      aria-label={label}
      placeholder={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={keepFormUnsent}
      className={cx(
        CONTROL_CLASSES,
        'mb-3.5 ring-1 ring-line transition-colors focus-visible:ring-green',
      )}
    />
  );
}
