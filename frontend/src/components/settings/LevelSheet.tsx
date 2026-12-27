import { useEffect, useRef, type KeyboardEvent, type MouseEvent } from 'react';
import { LevelPicker } from '@/components/profile/LevelPicker';
import { Sheet } from '@/components/Sheet';
import { t } from '@/lib/messages';

interface LevelSheetProps {
  isOpen: boolean;
  onClose: () => void;
  value: number;
  onChange: (ntrp: number) => void;
}

// Arrow keys move the choice and also click it, so only a pointer or Enter or Space closes.
function useClosingChoice(onClose: () => void) {
  const onClick = ({ detail, target }: MouseEvent) => {
    if (detail > 0 && (target as Element).closest('label')) onClose();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onClose();
  };
  return { onClick, onKeyDown };
}

export function LevelSheet({ isOpen, onClose, value, onChange }: LevelSheetProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const handlers = useClosingChoice(onClose);

  // The dialog would focus the first level, not the chosen one.
  useEffect(() => {
    if (isOpen) contentRef.current?.querySelector<HTMLElement>('input:checked')?.focus();
  }, [isOpen]);

  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={t('settings.levelSheet')}>
      <div ref={contentRef} {...handlers}>
        <LevelPicker value={value} onChange={onChange} />
      </div>
    </Sheet>
  );
}
