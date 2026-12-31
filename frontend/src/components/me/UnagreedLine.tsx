import { t } from '@/lib/messages';

interface UnagreedLineProps {
  count: number;
  /** The space around the line, which differs from screen to screen. */
  className: string;
}

/** How many of the player's matches never got an agreed score; nothing when all did. */
export function UnagreedLine({ count, className }: UnagreedLineProps) {
  if (count === 0) return null;
  const text = count === 1 ? t('me.unagreedOne') : t('me.unagreed', { count });
  return <p className={`text-secondary text-ink-2 tabular-nums ${className}`}>{text}</p>;
}
