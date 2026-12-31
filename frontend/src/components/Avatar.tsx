import { cx } from '@/lib/class-names';
import { initials } from '@/lib/initials';

const SIZES = {
  tiny: 'size-8 text-[0.75rem]',
  small: 'size-10 text-[0.875rem]',
  medium: 'size-11 text-[0.875rem]',
  large: 'size-16 text-[1.375rem]',
};
const TONES = {
  row: 'bg-avatar-row text-on-avatar-row',
  header: 'bg-avatar text-ink',
  own: 'bg-accent text-on-accent',
};

interface AvatarProps {
  name: string;
  size?: keyof typeof SIZES;
  tone?: keyof typeof TONES;
  /** Only where no name stands beside it; otherwise the avatar is decoration. */
  label?: string;
}

export function Avatar({ name, size = 'small', tone = 'row', label }: AvatarProps) {
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx(
        'grid shrink-0 place-items-center rounded-full font-bold',
        SIZES[size],
        TONES[tone],
      )}
    >
      {initials(name)}
    </span>
  );
}
