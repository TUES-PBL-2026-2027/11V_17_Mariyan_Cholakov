import { useState } from 'react';
import { ChoiceSheet, type ChoiceSheetProps } from '@/components/ChoiceSheet';
import { Chip } from '@/components/Chip';

type ScopeFilterProps<Value> = Omit<ChoiceSheetProps<Value>, 'isOpen' | 'onClose' | 'note'> & {
  /** What the chip says is chosen. */
  chip: string;
  /** Set for a filter that narrows the leaderboard and can be taken off again. */
  isOn?: boolean;
};

/** The one chip over a leaderboard, with the sheet it opens. The sheet's title names the filter. */
export function ScopeFilter<Value extends string | number | null>(props: ScopeFilterProps<Value>) {
  const { chip, isOn, ...sheet } = props;
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <div className="flex px-4 pt-4 pb-1.5">
        <Chip isExpanded={isOpen} isOn={isOn} onClick={() => setOpen(true)} hasChevron>
          {/* The choice alone does not tell a screen reader what it filters. */}
          <span className="sr-only">{sheet.title}: </span>
          <span className="max-w-[min(60vw,15rem)] truncate">{chip}</span>
        </Chip>
      </div>
      <ChoiceSheet<Value> {...sheet} isOpen={isOpen} onClose={() => setOpen(false)} />
    </>
  );
}
