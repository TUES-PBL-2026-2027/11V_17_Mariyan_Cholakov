import type { ReactNode } from 'react';
import { Icon } from './Icon';

interface ErrorMessageProps {
  /** Lets a field point here with aria-describedby. */
  id?: string;
  children: ReactNode;
}

export function ErrorMessage({ id, children }: ErrorMessageProps) {
  return (
    <p
      id={id}
      role="alert"
      className="flex animate-appear items-start gap-2 text-secondary font-semibold text-error"
    >
      <Icon name="warning" size="small" className="mt-0.5" />
      {children}
    </p>
  );
}
