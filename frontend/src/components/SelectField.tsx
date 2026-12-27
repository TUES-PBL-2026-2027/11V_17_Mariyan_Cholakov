'use client';

import type { ComponentProps } from 'react';
import { cx } from '@/lib/class-names';
import { Field, type FieldProps } from './Field';
import { Icon } from './Icon';

type SelectFieldProps = ComponentProps<'select'> & FieldProps;

export function SelectField({ label, hint, error, id, children, ...select }: SelectFieldProps) {
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      {(control) => (
        <div className="relative">
          <select
            {...select}
            {...control}
            className={cx(control.className, 'appearance-none pr-11')}
          >
            {children}
          </select>
          <Icon
            name="down"
            size="small"
            className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2"
          />
        </div>
      )}
    </Field>
  );
}
