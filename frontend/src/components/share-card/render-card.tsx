import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import type { PublicGame } from '@/lib/api';
import type { ShareState } from '@/lib/share-state';
import { CARD_SIZE } from './card-format';
import { ShareCard } from './ShareCard';

// Good enough for the text's edges, and far below what chat apps drop a preview at.
const JPEG_QUALITY = 84;

// Read from the project folder, which `next start` runs in and output tracing copies from.
const ASSETS = join(process.cwd(), 'src/assets/share-card');

const FONT_FILES = [
  { file: 'Geist-SemiBold.ttf', weight: 600 },
  { file: 'Geist-Bold.ttf', weight: 700 },
  { file: 'Geist-ExtraBold.ttf', weight: 800 },
] as const;

function loadFonts() {
  return Promise.all(
    FONT_FILES.map(async ({ file, weight }) => ({
      name: 'Geist',
      weight,
      data: await readFile(join(ASSETS, file)),
    })),
  );
}

/*
 * court.jpg is docs/design/img/court-clean.jpg at the card's size, with the warm filter and the
 * two shades of docs/design/share/card.css already applied. Only the text is drawn per game.
 */
export async function renderCard(
  game: PublicGame,
  state: ShareState,
): Promise<Uint8Array<ArrayBuffer>> {
  const fonts = await loadFonts();
  const text = new ImageResponse(<ShareCard game={game} state={state} />, { ...CARD_SIZE, fonts });
  const card = await sharp(join(ASSETS, 'court.jpg'))
    .composite([{ input: Buffer.from(await text.arrayBuffer()) }])
    .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
    .toBuffer();
  return new Uint8Array(card);
}
