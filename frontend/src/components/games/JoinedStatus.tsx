import type { ComponentProps } from 'react';
import { Icon } from '@/components/Icon';
import { t } from '@/lib/messages';

/** Where the player stands, as plain text: it can't be tapped, so it has no button shape. */
export function JoinedStatus(props: ComponentProps<'span'>) {
  return (
    <span
      {...props}
      className="flex min-h-11 items-center gap-2 text-secondary font-[650] text-green outline-hidden"
    >
      <Icon name="check" size="small" />
      {t('games.joined')}
    </span>
  );
}
