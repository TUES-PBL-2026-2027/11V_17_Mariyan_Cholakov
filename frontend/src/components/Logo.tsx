import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import {
  LETTER_D_PATH,
  LETTERS_EUCE_PATH,
  LOGO_TRANSFORM,
  SEGMENT_PATH,
  WORDMARK_SIZE,
} from './logo-shapes';

const VIEW_BOXES = {
  wordmark: `0 0 ${WORDMARK_SIZE.width} ${WORDMARK_SIZE.height}`,
  symbol: '0 0 156 156',
};

interface LogoProps {
  variant?: keyof typeof VIEW_BOXES;
  className?: string;
  /** `onPhoto` is white letters with a peach segment, for the court photo. */
  tone?: keyof typeof TONES;
}

const TONES = {
  default: { svg: '', segment: 'fill-logo-seg' },
  onPhoto: { svg: 'text-on-photo', segment: 'fill-accent' },
  /** A green ball with a peach segment, for the stone ground. */
  ball: { svg: 'text-btn', segment: 'fill-accent' },
};

export function Logo({
  variant = 'wordmark',
  className = 'h-6 w-auto',
  tone = 'default',
}: LogoProps) {
  return (
    <svg
      role="img"
      aria-label={t('app.name')}
      viewBox={VIEW_BOXES[variant]}
      className={cx(TONES[tone].svg, className)}
    >
      <g transform={LOGO_TRANSFORM} fill="currentColor">
        <path d={SEGMENT_PATH} className={TONES[tone].segment} />
        <path d={LETTER_D_PATH} fillRule="evenodd" />
        {variant === 'wordmark' && <path d={LETTERS_EUCE_PATH} />}
      </g>
    </svg>
  );
}
