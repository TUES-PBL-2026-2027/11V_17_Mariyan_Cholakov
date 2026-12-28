import { cx } from '@/lib/class-names';

const PATHS = {
  games: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM5 5.5c4 3 4 10 0 13M19 5.5c-4 3-4 10 0 13',
  rankings: 'M5 20v-8M12 20V5M19 20V9',
  plus: 'M12 5v14M5 12h14',
  groups:
    'M9 5a3 3 0 1 0 0 6a3 3 0 1 0 0-6zM17 6.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5zM3 19c0-3 3-5 6-5s6 2 6 5M16 14c3 0 5 2 5 5',
  me: 'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM4 20c0-4 4-6 8-6s8 2 8 6',
  back: 'M15 6l-6 6 6 6',
  share: 'M12 15V4M8 8l4-4 4 4M5 13v6h14v-6',
  chevron: 'M9 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  check: 'M5 12.5l4.5 4.5L19 7',
  settings:
    'M10 3h4l.5 2.6 1.4.8 2.5-.9 2 3.4-2 1.8v2.6l2 1.8-2 3.4-2.5-.9-1.4.8-.5 2.6h-4l-.5-2.6-1.4-.8-2.5.9-2-3.4 2-1.8v-2.6l-2-1.8 2-3.4 2.5.9 1.4-.8zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
  bell: 'M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',
  calendar:
    'M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM4 10h16M9 3v4M15 3v4',
  clock: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 7v5l3 2',
  pin: 'M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11zM12 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z',
  court: 'M5 3h14v18H5zM5 12h14M12 3v18M8 7v10M16 7v10',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 5-5',
  flag: 'M6 21V4M6 5h11l-2 4 2 4H6',
  warning: 'M12 4l9 16H3zM12 10v4M12 17v.01',
  info: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 11v5.5M12 7.5v.5',
};

const SIZES = { medium: 'size-6', small: 'size-[18px]' };

interface IconProps {
  name: keyof typeof PATHS;
  size?: keyof typeof SIZES;
  className?: string;
}

export function Icon({ name, size = 'medium', className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cx('shrink-0', SIZES[size], className)}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
