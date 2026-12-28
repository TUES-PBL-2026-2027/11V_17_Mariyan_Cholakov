import type { KeyboardEvent } from 'react';
import { cx } from '@/lib/class-names';

export interface TabOption<Value extends string> {
  value: Value;
  label: string;
}

interface TabsProps<Value extends string> {
  /** Ties the tabs to their panel; the panel takes the same one. */
  id: string;
  /** Names the list of tabs for screen readers. */
  label: string;
  tabs: readonly TabOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
}

const tabId = (id: string, value: string) => `${id}-tab-${value}`;

/** Spread on the element that shows the chosen tab's content. */
export function tabPanelProps(id: string, value: string) {
  return { role: 'tabpanel', id: `${id}-panel`, 'aria-labelledby': tabId(id, value) };
}

/** Where a key moves from one tab to, going round at the ends. */
function indexAfter(key: string, index: number, count: number): number | null {
  const moves: Record<string, number> = {
    ArrowLeft: (index - 1 + count) % count,
    ArrowRight: (index + 1) % count,
    Home: 0,
    End: count - 1,
  };
  return moves[key] ?? null;
}

interface TabProps {
  id: string;
  tab: TabOption<string>;
  isChosen: boolean;
  isTight: boolean;
  onClick: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

function Tab({ id, tab, isChosen, isTight, onClick, onKeyDown }: TabProps) {
  return (
    <button
      type="button"
      role="tab"
      id={tabId(id, tab.value)}
      aria-selected={isChosen}
      aria-controls={`${id}-panel`}
      tabIndex={isChosen ? 0 : -1}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={cx(
        'min-h-11 min-w-11 border-b-[3px] text-secondary',
        // Four names share a phone's width only with less around each.
        isTight ? 'px-2' : 'px-3',
        isChosen ? 'border-btn font-bold' : 'border-transparent font-medium',
      )}
    >
      {tab.label}
    </button>
  );
}

/** Underline tabs. The arrow keys move the focus and the choice together. */
export function Tabs<Value extends string>(props: TabsProps<Value>) {
  const { id, label, tabs, value, onChange } = props;
  const move = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = tabs[indexAfter(event.key, index, tabs.length) ?? -1];
    if (!next) return;
    event.preventDefault();
    document.getElementById(tabId(id, next.value))?.focus();
    onChange(next.value);
  };
  return (
    <div
      role="tablist"
      aria-label={label}
      // Two tabs pushed to the edges would not look like a pair.
      className={cx('-mx-4 flex flex-wrap px-2', tabs.length > 2 && 'justify-between')}
    >
      {tabs.map((tab, index) => (
        <Tab
          key={tab.value}
          id={id}
          tab={tab}
          isChosen={tab.value === value}
          isTight={tabs.length > 3}
          onClick={() => onChange(tab.value)}
          onKeyDown={(event) => move(event, index)}
        />
      ))}
    </div>
  );
}
