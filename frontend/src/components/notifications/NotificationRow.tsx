import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { agoText } from '@/lib/ago';
import { cx } from '@/lib/class-names';
import type { Described } from './notification-text';

interface NotificationRowProps {
  described: Described;
  createdAt: string;
  isUnread: boolean;
  onOpen: () => void;
}

/** The section's heading says whether it is new, so the colour is not the only sign of it. */
export function NotificationRow({ described, createdAt, isUnread, onOpen }: NotificationRowProps) {
  const { href, icon, before, name, after } = described;
  return (
    <li className="border-b border-line">
      <Link
        href={href}
        onClick={onOpen}
        className={cx(
          'grid cursor-pointer grid-cols-[2.25rem_minmax(0,1fr)] items-start gap-3 px-4 py-3.5 transition-colors hover:bg-fill/60 active:bg-fill',
          isUnread && 'bg-card',
        )}
      >
        <span
          className={cx(
            'grid size-9 place-items-center rounded-full',
            isUnread ? 'bg-btn text-on-btn' : 'bg-fill text-ink-2',
          )}
        >
          <Icon name={icon} size="small" />
        </span>
        <span className="block min-w-0 wrap-anywhere">
          <span className="block text-secondary leading-[1.35]">
            {before}
            {name && <b className="font-bold">{name}</b>}
            {after}
          </span>
          <span className="mt-0.5 block text-[0.8125rem] text-ink-2 tabular-nums">
            {agoText(createdAt, new Date())}
          </span>
        </span>
      </Link>
    </li>
  );
}
