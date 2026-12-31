import { useState } from 'react';
import { Chip } from '@/components/Chip';
import { ChoiceSheet, type ChoiceSheetProps } from '@/components/ChoiceSheet';

type ScopeFilterProps<Value> = Omit<ChoiceSheetProps<Value>, 'isOpen' | 'onClose' | 'note'> & {
  /** Names the leaderboard shown. */
  heading: string;
  /** Set for a filter that narrows the leaderboard and can be taken off again. */
  isOn?: boolean;
};

/** The filter pill over a leaderboard; opens the sheet that picks another scope. */
export function ScopeFilter<Value extends string | number | null>(props: ScopeFilterProps<Value>) {
  const { heading, isOn, ...sheet } = props;
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <div className="flex items-center justify-between px-4 pt-2.5 pb-2">
        <Chip isExpanded={isOpen} isOn={isOn} onClick={() => setOpen(true)} hasChevron>
          {/* The choice alone does not tell a screen reader what it filters. */}
          <span className="sr-only">{sheet.title}: </span>
          <span className="wrap-anywhere whitespace-normal">{heading}</span>
        </Chip>
      </div>
      <ChoiceSheet<Value> {...sheet} isOpen={isOpen} onClose={() => setOpen(false)} />
    </>
  );
}
