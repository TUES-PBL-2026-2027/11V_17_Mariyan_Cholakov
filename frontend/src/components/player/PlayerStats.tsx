import type { PlayerPage } from '@/lib/api';
import { levelName } from '@/lib/level';
import { t } from '@/lib/messages';

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    // The label comes first in the markup, so that it is read first, and shows under the number.
    // No `min-w-0`: a level's word takes a line of its own before it has to break.
    <div className="flex max-w-full flex-[1_1_5.5rem] flex-col-reverse gap-0.5">
      <dt className="text-[0.8125rem] text-ink-2">{label}</dt>
      <dd className="text-[1.375rem] font-bold wrap-break-word tabular-nums">{value}</dd>
    </div>
  );
}

export function PlayerStats({ player }: { player: PlayerPage }) {
  // As on Me: the level the rating has reached, and until there is one, the level picked.
  const level = player.levelProgress?.level ?? player.ntrp;
  return (
    <dl className="flex flex-wrap gap-x-2 gap-y-3">
      <Stat label={t('player.rating')} value={Math.round(player.rating)} />
      <Stat label={t('player.level')} value={levelName(level)} />
    </dl>
  );
}
