import { useEffect, useRef } from 'react';
import type { Failure } from './form-failure';

/** Moves to the first refused field, which can be far from the button that was pressed. */
export function useFocusOnFailure(failure: Failure) {
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [failure]);
  return formRef;
}
