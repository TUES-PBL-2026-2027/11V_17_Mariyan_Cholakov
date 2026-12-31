import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { JoinedStatus } from '@/components/games/JoinedStatus';
import type { useJoin } from '@/components/games/useJoin';
import { Sentence } from '@/components/Sentence';
import type { GameDetails } from '@/lib/api';
import { t } from '@/lib/messages';
import type { BarState } from './bar-state';
import { ResultOffer } from './ResultOffer';
import { ShareGameButton, WithShareLink } from './ShareGame';

export interface BarJoin {
  join: () => void;
  isPending: boolean;
  refusal: ReturnType<typeof useJoin>['refusal'];
}

interface BarContentProps {
  game: GameDetails;
  state: BarState;
  join: BarJoin;
  onAsk: () => void;
  /** Whether the viewer is one of the game's players. */
  isPlaying: boolean;
}

const SENTENCES = {
  started: 'game.started',
  full: 'game.full',
} as const;

function JoinOffer({ game, join }: Pick<BarContentProps, 'game' | 'join'>) {
  return (
    <>
      {join.refusal && <ErrorMessage>{join.refusal.text}</ErrorMessage>}
      <WithShareLink game={game}>
        <Button size="large" isPinned isPending={join.isPending} onClick={join.join}>
          {t(game.format === 'DOUBLES' ? 'game.joinDoubles' : 'game.join')}
        </Button>
      </WithShareLink>
    </>
  );
}

function Joined({ game, onLeave }: { game: GameDetails; onLeave: () => void }) {
  return (
    <WithShareLink game={game}>
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <JoinedStatus data-focus tabIndex={-1} />
        <Button variant="secondary" onClick={onLeave}>
          {t('game.leave')}
        </Button>
      </div>
    </WithShareLink>
  );
}

function Hosting({ game, onCancel }: { game: GameDetails; onCancel: () => void }) {
  return (
    <>
      {/* A full game has no place to offer anyone. */}
      {game.freeSpots > 0 && <ShareGameButton game={game} />}
      <Button variant="danger" size="large" isPinned onClick={onCancel}>
        {t('game.cancel')}
      </Button>
    </>
  );
}

/** What the bar offers for where the player stands with the game. */
export function BarContent({ game, state, join, onAsk, isPlaying }: BarContentProps) {
  const { refusal } = join;
  // These refusals say what the bar would say, and the game may not have been read again yet.
  if (refusal?.effect === 'full' || refusal?.effect === 'closed') {
    return (
      <div data-focus tabIndex={-1} className="outline-hidden">
        <ErrorMessage>{refusal.text}</ErrorMessage>
      </div>
    );
  }
  if (state === 'join') return <JoinOffer game={game} join={join} />;
  if (state === 'joined') return <Joined game={game} onLeave={onAsk} />;
  if (state === 'author') return <Hosting game={game} onCancel={onAsk} />;
  if (state === 'started' && isPlaying) return <ResultOffer gameId={game.id} />;
  // The notice above the facts says a cancelled game is one.
  if (state === 'cancelled') return null;
  return <Sentence>{t(SENTENCES[state])}</Sentence>;
}
