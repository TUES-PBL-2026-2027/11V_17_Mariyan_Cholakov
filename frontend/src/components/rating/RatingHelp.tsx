'use client';

import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Sheet } from '@/components/Sheet';
import type { LevelProgress, PlayerPage } from '@/lib/api';
import { LATE_NOTICE_HOURS } from '@/lib/late-notice';
import { AUTO_CONFIRM_HOURS, NTRP_MAX, NTRP_MIN, PROVISIONAL_MATCHES } from '@/lib/limits';
import { t } from '@/lib/messages';

function Block({ title, children }: { title: string; children: string }) {
  return (
    <div>
      <h3 className="text-body font-bold">{title}</h3>
      <p className="mt-1 text-secondary">{children}</p>
    </div>
  );
}

function levelText({ nextLevel, percent }: LevelProgress): string {
  const scale = t('ratingHelp.levelText', { min: NTRP_MIN.toFixed(1), max: NTRP_MAX.toFixed(1) });
  if (nextLevel === null) return scale;
  const next = nextLevel.toFixed(1);
  return `${scale} ${t('ratingHelp.levelNext', { percent, next })}`;
}

/** The reader's own numbers, leaving out those they don't have yet. */
function OwnNumbers({ player, rank }: { player: PlayerPage; rank: number | null }) {
  const { rating, levelProgress, reliability } = player;
  return (
    <>
      <Block title={t('ratingHelp.rating', { rating: Math.round(rating) })}>
        {t('ratingHelp.ratingText')}
      </Block>
      {levelProgress && (
        <Block title={t('ratingHelp.level', { level: levelProgress.level.toFixed(1) })}>
          {levelText(levelProgress)}
        </Block>
      )}
      {rank !== null && (
        <Block title={t('ratingHelp.rank', { position: rank })}>{t('ratingHelp.rankText')}</Block>
      )}
      <Block title={t('ratingHelp.reliability', { percent: reliability })}>
        {t('ratingHelp.reliabilityText', { hours: LATE_NOTICE_HOURS })}
      </Block>
    </>
  );
}

function Rules() {
  return (
    <>
      <Block title={t('ratingHelp.newPlayers')}>
        {t('ratingHelp.newPlayersText', { count: PROVISIONAL_MATCHES })}
      </Block>
      <Block title={t('ratingHelp.confirming')}>
        {t('ratingHelp.confirmingText', { hours: AUTO_CONFIRM_HOURS })}
      </Block>
    </>
  );
}

function InfoButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={t('ratingHelp.button')}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-full"
    >
      <Icon name="info" />
    </button>
  );
}

/** The button that explains the numbers on the player's page, and the sheet it opens. */
export function RatingHelp({ player, rank }: { player: PlayerPage; rank: number | null }) {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  return (
    <>
      <InfoButton onClick={() => setIsOpen(true)} />
      <Sheet isOpen={isOpen} onClose={close} title={t('ratingHelp.title')}>
        {/* Nothing until asked for, so the page doesn't say its numbers twice. */}
        {isOpen && (
          <>
            <div className="grid gap-4">
              <OwnNumbers player={player} rank={rank} />
              <Rules />
            </div>
            <div className="mt-6">
              <Button size="large" isPinned onClick={close}>
                {t('ratingHelp.done')}
              </Button>
            </div>
          </>
        )}
      </Sheet>
    </>
  );
}
