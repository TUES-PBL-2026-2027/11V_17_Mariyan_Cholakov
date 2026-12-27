import {
  LETTER_D_PATH,
  LETTERS_EUCE_PATH,
  LOGO_TRANSFORM,
  SEGMENT_PATH,
  WORDMARK_SIZE,
} from '@/components/logo-shapes';
import { CARD_COLORS } from './card-colors';

const HEIGHT = 46;
const WIDTH = Math.round((HEIGHT * WORDMARK_SIZE.width) / WORDMARK_SIZE.height);

/** The logo as the image can draw it, without the classes Logo is coloured with. */
export function CardLogo() {
  const viewBox = `0 0 ${WORDMARK_SIZE.width} ${WORDMARK_SIZE.height}`;
  return (
    <svg width={WIDTH} height={HEIGHT} viewBox={viewBox}>
      <g transform={LOGO_TRANSFORM}>
        <path d={SEGMENT_PATH} fill={CARD_COLORS.peach} />
        <path d={LETTER_D_PATH} fill={CARD_COLORS.onPhoto} fillRule="evenodd" />
        <path d={LETTERS_EUCE_PATH} fill={CARD_COLORS.onPhoto} />
      </g>
    </svg>
  );
}
