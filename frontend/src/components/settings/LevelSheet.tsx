import { LevelPicker } from '@/components/profile/LevelPicker';
import { Sheet } from '@/components/Sheet';
import { t } from '@/lib/messages';
import { useClosingChoice } from '@/lib/useClosingChoice';

interface LevelSheetProps {
  isOpen: boolean;
  onClose: () => void;
  value: number;
  onChange: (ntrp: number) => void;
}

export function LevelSheet({ isOpen, onClose, value, onChange }: LevelSheetProps) {
  const choice = useClosingChoice(isOpen, onClose);

  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={t('settings.levelSheet')}>
      <div {...choice}>
        <LevelPicker value={value} onChange={onChange} />
      </div>
    </Sheet>
  );
}
