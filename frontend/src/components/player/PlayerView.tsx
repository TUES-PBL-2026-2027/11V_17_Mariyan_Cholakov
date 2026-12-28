import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Header } from '@/components/Header';
import { unagreedText } from '@/components/me/Reliability';
import { PinnedBar } from '@/components/PinnedBar';
import type { PlayerPage, RatingHistory } from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { HeadToHeadSection } from './HeadToHeadSection';
import { PlayerStats } from './PlayerStats';

function subLine({ districtName: district, provisional }: PlayerPage) {
  return provisional ? t('me.sub', { district, standing: t('me.provisional') }) : district;
}

function PlayerHeader({ player }: { player: PlayerPage }) {
  const { displayName, unagreedMatches } = player;
  return (
    <Header
      title={displayName}
      sub={subLine(player)}
      portrait={<Avatar name={displayName} size="large" tone="header" />}
      back={backTarget()}
    >
      <div className="pb-5">
        <PlayerStats player={player} />
        {unagreedMatches !== 0 && (
          <p className="mt-3 text-secondary text-ink-2">{unagreedText(unagreedMatches)}</p>
        )}
      </div>
    </Header>
  );
}

interface PlayerViewProps {
  player: PlayerPage;
  /** The reader's own; null until it is read, and when it can't be. */
  history: RatingHistory | null;
}

export function PlayerView({ player, history }: PlayerViewProps) {
  const { headToHead, displayName } = player;
  return (
    <>
      <PlayerHeader player={player} />
      <main className="pb-9">
        {headToHead && (
          <HeadToHeadSection record={headToHead} name={displayName} history={history} />
        )}
      </main>
      <PinnedBar>
        <Button href="/games/new" size="large" isPinned>
          {t('games.post')}
        </Button>
      </PinnedBar>
    </>
  );
}
