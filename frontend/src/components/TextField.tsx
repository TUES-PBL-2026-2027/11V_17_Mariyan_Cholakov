'use client';

import type { ComponentProps } from 'react';
import { Field, type FieldProps } from './Field';

type TextFieldProps = ComponentProps<'input'> & FieldProps;

export function TextField({ label, hint, error, id, ...input }: TextFieldProps) {
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      {(control) => <input {...input} {...control} />}
    </Field>
  );
}
