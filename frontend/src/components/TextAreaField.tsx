'use client';

import type { ComponentProps } from 'react';
import { cx } from '@/lib/class-names';
import { Field, type FieldProps } from './Field';

type TextAreaFieldProps = ComponentProps<'textarea'> & FieldProps;

export function TextAreaField({ label, note, hint, error, id, ...area }: TextAreaFieldProps) {
  return (
    <Field label={label} note={note} hint={hint} error={error} id={id}>
      {(control) => (
        <textarea
          rows={3}
          {...area}
          {...control}
          className={cx(control.className, 'block resize-y py-3')}
        />
      )}
    </Field>
  );
}
