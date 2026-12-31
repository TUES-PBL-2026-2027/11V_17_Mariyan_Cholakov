'use client';

import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react';

interface SheetProps {
  isOpen: boolean;
  /** Called however the sheet closes: Escape, a tap on the backdrop or a change of isOpen. */
  onClose: () => void;
  title: string;
  children: ReactNode;
}

// The dialog has no padding of its own, so an event that lands on it can only be the backdrop.
function isOnBackdrop({ target, currentTarget }: MouseEvent<HTMLDialogElement>) {
  return target === currentTarget;
}

export function Sheet({ isOpen, onClose, title, children }: SheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isPressOnBackdrop = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open === isOpen) return;
    if (isOpen) dialog.showModal();
    else dialog.close();
  }, [isOpen]);

  // A drag from inside to the backdrop, such as selecting text, also ends in a click on the dialog.
  const closeOnBackdropTap = (event: MouseEvent<HTMLDialogElement>) => {
    if (isPressOnBackdrop.current && isOnBackdrop(event)) event.currentTarget.close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onPointerDown={(event) => {
        isPressOnBackdrop.current = isOnBackdrop(event);
      }}
      onClick={closeOnBackdropTap}
      className="inset-0 mx-auto mt-auto mb-0 max-h-[88dvh] w-full max-w-column overflow-y-auto overscroll-contain rounded-t-sheet bg-sheet p-0 text-ink shadow-sheet backdrop:bg-scrim open:animate-sheet-up open:backdrop:animate-fade-in"
    >
      <div className="px-4 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+16px)]">
        <div
          aria-hidden="true"
          className="mx-auto mb-[18px] h-[5px] w-[38px] rounded-full bg-handle"
        />
        <h2 id={titleId} className="mb-4 text-sheet-title wrap-anywhere">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
