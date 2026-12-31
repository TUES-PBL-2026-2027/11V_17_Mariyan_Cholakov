'use client';

import type { ComponentProps } from 'react';
import { cx } from '@/lib/class-names';
import { Field, type FieldProps } from './Field';
import { Icon } from './Icon';

type SelectFieldProps = ComponentProps<'select'> & FieldProps;

function Chevron() {
  return (
    <Icon
      name="down"
      size="small"
      className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2"
    />
  );
}

export function SelectField(props: SelectFieldProps) {
  const { label, note, hint, error, isLabelHidden, id, children, ...select } = props;
  return (
    <Field {...{ label, note, hint, error, isLabelHidden, id }}>
      {(control) => (
        <div className="relative">
          <select
            {...select}
            {...control}
            className={cx(control.className, 'cursor-pointer appearance-none pr-11 text-ink')}
          >
            {children}
          </select>
          <Chevron />
        </div>
      )}
    </Field>
  );
}
