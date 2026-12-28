import type { PlayerPage } from '@/lib/api';
import { t } from '@/lib/messages';

export function unagreedText(count: number): string {
  return count === 1 ? t('me.unagreedOne') : t('me.unagreed', { count });
}

export function Reliability({ player }: { player: PlayerPage }) {
  const { reliability: percent, unagreedMatches } = player;
  return (
    <section className="px-4 pt-9">
      <h2 className="text-section">{t('me.reliability')}</h2>
      {unagreedMatches !== 0 && (
        <p className="mt-1 text-secondary text-ink-2">{unagreedText(unagreedMatches)}</p>
      )}
      <div
        role="img"
        aria-label={t('me.reliabilityLabel', { percent })}
        className="mt-2 mb-1.5 h-3 overflow-hidden rounded-full bg-step-rest"
      >
        <div className="h-full bg-btn" style={{ width: `${percent}%` }} />
      </div>
      <b className="tabular-nums">{t('me.reliabilityValue', { percent })}</b>
    </section>
  );
}
