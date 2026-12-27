import { useEffect, useRef, type KeyboardEvent, type MouseEvent } from 'react';

/** For a sheet of radios that closes once one is picked. Spread the result on what holds them. */
export function useClosingChoice(isOpen: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  // The dialog would focus the first choice, not the chosen one.
  useEffect(() => {
    if (isOpen) ref.current?.querySelector<HTMLElement>('input:checked')?.focus();
  }, [isOpen]);
  // Arrow keys move the choice and also click it, so only a pointer or Enter or Space closes.
  const onClick = ({ detail, target }: MouseEvent) => {
    if (detail > 0 && (target as Element).closest('label')) onClose();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    // Preventing the key also keeps a radio from being picked, so it is clicked here.
    (event.target as HTMLElement).click();
    onClose();
  };
  return { ref, onClick, onKeyDown };
}
