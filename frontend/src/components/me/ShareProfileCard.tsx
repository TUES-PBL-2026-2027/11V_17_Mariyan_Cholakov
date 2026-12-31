'use client';

import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { LETTER_D_PATH, SEGMENT_PATH } from '@/components/logo-shapes';
import { Segmented } from '@/components/Segmented';
import { Sheet } from '@/components/Sheet';
import type { PlayerPage } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { levelName } from '@/lib/level';
import { t } from '@/lib/messages';

type CardFinish = 'metal' | 'fluted';

const FINISH_OPTIONS = [
  { value: 'metal', label: t('me.cardMetal') },
  { value: 'fluted', label: t('me.cardFluted') },
] as const;

interface ShareProfileCardProps {
  player: PlayerPage;
  displayName: string;
  rank: number | null;
}

function standingText(player: PlayerPage, rank: number | null): string {
  if (player.provisional) return t('me.provisional');
  if (rank !== null) return t('me.rank', { position: rank });
  return levelName(player.levelProgress?.level ?? player.ntrp);
}

/** Draws the player's shareable card onto a crisp 2x canvas and returns a PNG blob. */
async function renderCardPng(
  finish: CardFinish,
  name: string,
  rating: number,
  standing: string,
  level: string,
): Promise<Blob | null> {
  const width = 1080;
  const height = 680;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Background surface
  if (finish === 'metal') {
    const base = ctx.createLinearGradient(0, 0, width, height);
    base.addColorStop(0, '#1e211f');
    base.addColorStop(0.5, '#121413');
    base.addColorStop(1, '#090a09');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, width, height);

    // Brushed horizontal metal micro-lines
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < height; y += 4) ctx.fillRect(0, y, width, 1);

    // Specular metallic diagonal sheen
    const sheen = ctx.createLinearGradient(0, 0, width, height);
    sheen.addColorStop(0, 'rgba(255,255,255,0.11)');
    sheen.addColorStop(0.42, 'rgba(255,255,255,0.01)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.05)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, width, height);
  } else {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#0b0c0b');
    grad.addColorStop(0.24, '#161817');
    grad.addColorStop(0.48, '#5c1f12');
    grad.addColorStop(0.7, '#b33b1f');
    grad.addColorStop(0.88, '#e87a5e');
    grad.addColorStop(1, '#f4f3ef');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Vertical fluted glass ribs
    const pitch = 28;
    for (let x = 0; x < width; x += pitch) {
      const rib = ctx.createLinearGradient(x, 0, x + pitch, 0);
      rib.addColorStop(0, 'rgba(255,255,255,0.2)');
      rib.addColorStop(0.18, 'rgba(255,255,255,0.03)');
      rib.addColorStop(0.45, 'rgba(11,12,11,0.44)');
      rib.addColorStop(0.72, 'rgba(255,255,255,0.14)');
      rib.addColorStop(1, 'rgba(11,12,11,0.58)');
      ctx.fillStyle = rib;
      ctx.fillRect(x, 0, pitch, height);
    }

    // Left readability scrim
    const scrim = ctx.createLinearGradient(0, 0, width * 0.72, 0);
    scrim.addColorStop(0, 'rgba(11,12,11,0.52)');
    scrim.addColorStop(1, 'rgba(11,12,11,0.08)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, width, height);
  }

  // Chamfered inner rim
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, width - 4, height - 4);

  // Deuce split-ball symbol (top-left)
  ctx.save();
  ctx.translate(72, 72);
  ctx.scale(0.44, 0.44);
  ctx.translate(0, 34.13);
  ctx.fillStyle = finish === 'metal' ? '#C84B2F' : '#E87A5E';
  ctx.fill(new Path2D(SEGMENT_PATH));
  ctx.fillStyle = '#FFFDFC';
  ctx.fill(new Path2D(LETTER_D_PATH), 'evenodd');
  ctx.restore();

  // Top-right label
  ctx.fillStyle = 'rgba(255,253,252,0.62)';
  ctx.font = '600 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.fillText('40–40 · DEUCE.BG', width - 72, 114);

  // Giant rating numeral
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFDFC';
  ctx.font = '800 184px Geist, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(String(rating), 68, 392);

  // Player name & level
  ctx.font = '700 42px Geist, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(name, 72, 466);

  ctx.fillStyle = 'rgba(255,253,252,0.72)';
  ctx.font = '500 28px Geist, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(`${standing}  ·  ${level}`, 72, 514);

  // Bottom-left motto & bottom-right clay accent bar
  ctx.fillStyle = 'rgba(255,253,252,0.52)';
  ctx.font = '600 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(t('me.cardTagline').toUpperCase(), 72, height - 62);

  ctx.fillStyle = '#E87A5E';
  ctx.fillRect(width - 136, height - 72, 64, 5);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

function CardPreview({
  finish,
  name,
  rating,
  standing,
  level,
}: {
  finish: CardFinish;
  name: string;
  rating: number;
  standing: string;
  level: string;
}) {
  return (
    <div
      className={cx(
        'relative aspect-[16/10] w-full overflow-hidden rounded-[18px] p-5 text-[#FFFDFC] ring-1 ring-white/15 ring-inset',
        finish === 'metal' ? 'anodized-metal' : 'fluted-clay',
      )}
    >
      <div className="relative z-10 flex h-full flex-col justify-between">
        <div className="flex items-center justify-between">
          <Logo variant="symbol" tone="onPhoto" className="size-7" />
          <span className="font-mono text-[0.65rem] font-semibold tracking-[0.1em] text-white/65 uppercase">
            40–40 · DEUCE.BG
          </span>
        </div>

        <div>
          <p className="text-[3.1rem] leading-[0.9] font-[800] tracking-[-0.045em] tabular-nums">
            {rating}
          </p>
          <p className="mt-2 truncate text-[1.0625rem] font-bold tracking-[-0.015em]">{name}</p>
          <p className="mt-0.5 text-[0.78125rem] font-medium text-white/72">
            {standing} · {level}
          </p>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="font-mono text-[0.625rem] font-semibold tracking-[0.08em] text-white/55 uppercase">
            {t('me.cardTagline')}
          </span>
          <span aria-hidden="true" className="h-[3px] w-7 rounded-full bg-[#E87A5E]" />
        </div>
      </div>
    </div>
  );
}

export function ShareProfileCard({ player, displayName, rank }: ShareProfileCardProps) {
  const [open, setOpen] = useState(false);
  const [finish, setFinish] = useState<CardFinish>('metal');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const rating = Math.round(player.rating);
  const standing = standingText(player, rank);
  const level = levelName(player.levelProgress?.level ?? player.ntrp);

  const exportCard = async () => {
    setBusy(true);
    setSaved(false);
    try {
      const blob = await renderCardPng(finish, displayName, rating, standing, level);
      if (!blob) return;
      const file = new File([blob], `deuce-${rating}-${finish}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `${displayName} · ${rating}` });
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = file.name;
        link.click();
        URL.revokeObjectURL(url);
        setSaved(true);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        aria-label={t('me.shareCard')}
        onClick={() => {
          setSaved(false);
          setOpen(true);
        }}
        className="grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-fill active:bg-fill"
      >
        <Icon name="share" />
      </button>

      <Sheet isOpen={open} onClose={() => setOpen(false)} title={t('me.shareCardTitle')}>
        {open && (
          <div className="flex flex-col gap-4">
            <CardPreview
              finish={finish}
              name={displayName}
              rating={rating}
              standing={standing}
              level={level}
            />
            <Segmented
              legend={t('me.cardStyle')}
              options={FINISH_OPTIONS}
              value={finish}
              onChange={(next) => {
                setFinish(next);
                setSaved(false);
              }}
            />
            <Button size="large" isPending={busy} onClick={exportCard}>
              {saved ? t('me.cardSaved') : t('me.saveCard')}
            </Button>
          </div>
        )}
      </Sheet>
    </>
  );
}
