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
        // Equal widths, unless a name at a large text size needs more or a line of its own.
        'relative flex min-h-11 min-w-max flex-1 cursor-pointer items-center justify-center pb-0.5 text-center text-secondary transition-colors focus-visible:-outline-offset-2',
        // Four names share a phone's width only in smaller letters with less around each.
        isTight ? 'px-1 text-[0.8125rem]' : 'px-2',
        isChosen ? 'font-[650] text-green' : 'font-medium text-ink-2 hover:text-ink',
      )}
    >
      {tab.label}
      {isChosen && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[2.5px] animate-underline rounded-t-full bg-green forced-colors:bg-[HighlightText]"
        />
      )}
    </button>
  );
}

/** Tabs flush with the bottom edge, with an underline on the chosen one. The arrow keys move the focus and the choice together. */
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
    <div role="tablist" aria-label={label} className="-mb-px flex flex-wrap gap-1">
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
