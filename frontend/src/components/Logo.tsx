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
  /** `onPhoto` is white letters, for a dark photo. The segment is clay on every ground. */
  tone?: keyof typeof TONES;
}

const TONES = {
  default: '',
  onPhoto: 'text-on-photo',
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
      className={cx(TONES[tone], className)}
    >
      <g transform={LOGO_TRANSFORM} fill="currentColor">
        <path d={SEGMENT_PATH} className="fill-logo-seg" />
        <path d={LETTER_D_PATH} fillRule="evenodd" />
        {variant === 'wordmark' && <path d={LETTERS_EUCE_PATH} />}
      </g>
    </svg>
  );
}
