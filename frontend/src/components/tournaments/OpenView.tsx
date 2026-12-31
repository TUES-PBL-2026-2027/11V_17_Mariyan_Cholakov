'use client';

import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Header } from '@/components/Header';
import { PinnedBar } from '@/components/PinnedBar';
import {
  enterTournament,
  makeDraw,
  withdrawFromTournament,
  type DrawRequest,
  type TournamentDetails,
} from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { useAsk } from '@/lib/useAsk';
import { DeleteTournament } from './DeleteTournament';
import { DrawSheet } from './DrawSheet';
import { EntrantList } from './EntrantList';
import { metaText } from './tournament-text';
import type { DeleteRefusal, Loaded, TitleProps } from './TournamentLoader';
import { useSheet } from './useSheet';

function Entered({ tournament }: { tournament: TournamentDetails }) {
  return (
    <section aria-labelledby="tournament-entered" className="pt-5">
      <h2 id="tournament-entered" className="px-4 text-section">
        {t('tournaments.entered')}
      </h2>
      {tournament.entrants.length === 0 ? (
        <p className="px-4 pt-2 text-secondary text-ink-2">{t('tournaments.nobody')}</p>
      ) : (
        <EntrantList entrants={tournament.entrants} />
      )}
    </section>
  );
}

/** Enter or withdraw, whichever the server's answer allows. */
function useEntry({ tournament, bracket, show, reload }: Loaded) {
  const { id, entered } = tournament;
  const send = async () => {
    try {
      const change = entered ? withdrawFromTournament : enterTournament;
      show({ tournament: await change(id), bracket });
    } catch (error) {
      await reload();
      throw error;
    }
  };
  return useAsk({ askId: entered, send });
}

function Bar(props: Loaded & { onDraw: () => void }) {
  const { tournament, onDraw } = props;
  const { ask, isPending, refusal } = useEntry(props);
  const { entered, canEnter, canManage } = tournament;
  const isFull = tournament.full && !entered && !canEnter;
  if (!entered && !canEnter && !canManage && !isFull && !refusal) return null;
  return (
    <PinnedBar>
      {refusal && <ErrorMessage>{refusal}</ErrorMessage>}
      {isFull && <p className="text-center text-secondary text-ink-2">{t('tournaments.full')}</p>}
      {(entered || canEnter) && (
        <Button
          size="large"
          isPinned
          variant={entered ? 'secondary' : 'primary'}
          isPending={isPending}
          onClick={ask}
        >
          {t(entered ? 'tournaments.withdraw' : 'tournaments.enter')}
        </Button>
      )}
      {canManage && (
        <Button size="large" isPinned variant={canEnter ? 'secondary' : 'primary'} onClick={onDraw}>
          {t('tournaments.draw')}
        </Button>
      )}
    </PinnedBar>
  );
}

/** While entries are open. */
export function OpenView(all: Loaded & TitleProps & DeleteRefusal) {
  const { titleRef, deleteRefused, onDeleteRefused, ...props } = all;
  const { tournament, reload } = props;
  const sheet = useSheet();
  const draw = async (request: DrawRequest) => {
    // A refusal can mean that the screen is behind, so it is read again either way.
    try {
      await makeDraw(tournament.id, request);
    } finally {
      await reload();
    }
  };
  return (
    <>
      <Header
        title={tournament.name}
        titleRef={titleRef}
        sub={<span className="tabular-nums">{metaText(tournament)}</span>}
        back={backTarget(`/groups/${tournament.groupId}?tab=tournaments`)}
      />
      <main className="pb-9">
        <Entered tournament={tournament} />
        <DeleteTournament
          {...{ tournament, reload }}
          refused={deleteRefused}
          onRefused={onDeleteRefused}
        />
      </main>
      <Bar {...props} onDraw={sheet.open} />
      {tournament.canManage && (
        <DrawSheet
          startsOn={tournament.startsOn}
          isOpen={sheet.isOpen}
          askId={sheet.askId}
          send={draw}
          onClose={sheet.close}
        />
      )}
    </>
  );
}
