'use client';

import type { ComponentProps } from 'react';
import { Field, type FieldProps } from './Field';

type TextFieldProps = ComponentProps<'input'> & FieldProps;

export function TextField(props: TextFieldProps) {
  const { label, note, hint, error, isLabelHidden, id, ...input } = props;
  return (
    <Field {...{ label, note, hint, error, isLabelHidden, id }}>
      {(control) => <input {...input} {...control} />}
    </Field>
  );
}
