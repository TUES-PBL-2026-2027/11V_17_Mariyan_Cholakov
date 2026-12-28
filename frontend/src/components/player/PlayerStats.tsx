import type { PlayerPage } from '@/lib/api';
import { t } from '@/lib/messages';

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    // The label comes first in the markup, so that it is read first, and shows under the number.
    <div className="flex min-w-0 flex-[1_1_5.5rem] flex-col-reverse gap-0.5">
      <dt className="text-[0.8125rem] text-ink-2">{label}</dt>
      <dd className="text-[1.375rem] font-bold wrap-anywhere tabular-nums">{value}</dd>
    </div>
  );
}

export function PlayerStats({ player }: { player: PlayerPage }) {
  // As on Me: the level the rating has reached, and until there is one, the level picked.
  const level = player.levelProgress?.level ?? player.ntrp;
  return (
    <dl className="flex flex-wrap gap-x-2 gap-y-3">
      <Stat label={t('player.rating')} value={Math.round(player.rating)} />
      <Stat label={t('player.ntrp')} value={level.toFixed(1)} />
      <Stat label={t('player.reliable')} value={t('me.percent', { percent: player.reliability })} />
    </dl>
  );
}
