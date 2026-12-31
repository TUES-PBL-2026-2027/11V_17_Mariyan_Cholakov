'use client';

import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Sheet } from '@/components/Sheet';
import type { LevelProgress, PlayerPage } from '@/lib/api';
import { levelName } from '@/lib/level';
import { AUTO_CONFIRM_HOURS, PROVISIONAL_MATCHES } from '@/lib/limits';
import { t } from '@/lib/messages';

function Block({ title, children }: { title: string; children: string }) {
  return (
    <div>
      <h3 className="text-body font-bold tabular-nums">{title}</h3>
      <p className="mt-1 text-secondary">{children}</p>
    </div>
  );
}

function levelText({ nextLevel, percent }: LevelProgress): string {
  const basis = t('ratingHelp.levelText');
  if (nextLevel === null) return basis;
  return `${basis} ${t('ratingHelp.levelNext', { percent, next: levelName(nextLevel) })}`;
}

/** The reader's own numbers, leaving out those they don't have yet. */
function OwnNumbers({ player, rank }: { player: PlayerPage; rank: number | null }) {
  const { rating, levelProgress } = player;
  return (
    <>
      <Block title={t('ratingHelp.rating', { rating: Math.round(rating) })}>
        {t('ratingHelp.ratingText')}
      </Block>
      {levelProgress && (
        <Block title={t('ratingHelp.level', { level: levelName(levelProgress.level) })}>
          {levelText(levelProgress)}
        </Block>
      )}
      {rank !== null && (
        <Block title={t('ratingHelp.rank', { position: rank })}>{t('ratingHelp.rankText')}</Block>
      )}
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
      className="grid size-11 cursor-pointer place-items-center rounded-full transition-colors hover:bg-fill active:bg-fill"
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
