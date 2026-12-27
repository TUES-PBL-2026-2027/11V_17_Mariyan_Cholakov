'use client';

import type { ComponentProps } from 'react';
import { Field, type FieldProps } from './Field';

type TextFieldProps = ComponentProps<'input'> & FieldProps;

export function TextField({ label, note, hint, error, id, ...input }: TextFieldProps) {
  return (
    <Field label={label} note={note} hint={hint} error={error} id={id}>
      {(control) => <input {...input} {...control} />}
    </Field>
  );
}
