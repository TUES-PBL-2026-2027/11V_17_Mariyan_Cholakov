import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { JoinedStatus } from '@/components/games/JoinedStatus';
import { useJoin } from '@/components/games/useJoin';
import { PinnedBar } from '@/components/PinnedBar';
import type { GameDetails } from '@/lib/api';
import { isLateNotice } from '@/lib/late-notice';
import { t } from '@/lib/messages';
import type { BarState } from './bar-state';
import { ConfirmSheet, type Question } from './ConfirmSheet';

interface GameBarProps {
  game: GameDetails;
  state: BarState;
  show: (game: GameDetails) => void;
  reload: () => void;
}

/** When what was in the bar is replaced, focus moves to what took its place. */
function useBarFocus() {
  const ref = useRef<HTMLDivElement>(null);
  const [requests, setRequests] = useState(0);
  useEffect(() => {
    const bar = ref.current;
    if (!requests || !bar || bar.contains(document.activeElement)) return;
    bar.querySelector<HTMLElement>('[data-focus], button')?.focus();
  }, [requests]);
  const focusBar = () => setRequests((count) => count + 1);
  // For an answer that may come after the player has moved elsewhere.
  const keepFocus = () => {
    if (ref.current?.contains(document.activeElement)) focusBar();
  };
  return { ref, focusBar, keepFocus };
}

/** A text that stands where a button would, and can be given its focus. */
function Sentence({ children }: { children: ReactNode }) {
  return (
    <p
      data-focus
      tabIndex={-1}
      className="py-3 text-center font-semibold text-ink-2 outline-hidden"
    >
      {children}
    </p>
  );
}

/** Join, and what the server said when it refused. */
function useBarJoin(
  { game, show, reload }: GameBarProps,
  onAnswer: () => void,
  announce: (text: string) => void,
) {
  const { join, isPending, refusal } = useJoin(game.id, {
    onJoined: (_, answer) => {
      if (!answer) return reload();
      show(answer);
      announce(t('games.joined'));
    },
    onRefused: reload,
  });
  return { join: () => void join(onAnswer), isPending, refusal };
}

type ContentProps = Pick<GameBarProps, 'game' | 'state'> & {
  join: ReturnType<typeof useBarJoin>;
  onAsk: () => void;
};

const SENTENCES = {
  cancelled: 'game.cancelledBar',
  started: 'game.started',
  full: 'game.full',
} as const;

function JoinOffer({ game, join }: Pick<ContentProps, 'game' | 'join'>) {
  return (
    <>
      {join.refusal && <ErrorMessage>{join.refusal.text}</ErrorMessage>}
      <Button size="large" isPinned isPending={join.isPending} onClick={join.join}>
        {t(game.format === 'DOUBLES' ? 'game.joinDoubles' : 'game.join')}
      </Button>
    </>
  );
}

function BarContent({ game, state, join, onAsk }: ContentProps) {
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
  if (state === 'joined') return <Joined onLeave={onAsk} />;
  if (state === 'author') {
    return (
      <Button variant="danger" size="large" isPinned onClick={onAsk}>
        {t('game.cancel')}
      </Button>
    );
  }
  return <Sentence>{t(SENTENCES[state])}</Sentence>;
}

function Joined({ onLeave }: { onLeave: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <JoinedStatus data-focus tabIndex={-1} />
      <Button variant="secondary" onClick={onLeave}>
        {t('game.leave')}
      </Button>
    </div>
  );
}

function isCostly({ action, askedAt }: Question, game: GameDetails): boolean {
  const isAlone = action === 'cancel' && game.participants.length === 1;
  return !isAlone && isLateNotice(game.startsAt, askedAt);
}

// The question stays after the sheet closes, so its text doesn't change while it goes.
function useQuestion() {
  const [question, setQuestion] = useState<Question>(() => ({
    action: 'leave',
    isOpen: false,
    askedAt: new Date(),
  }));
  const ask = (action: Question['action']) =>
    setQuestion({ action, isOpen: true, askedAt: new Date() });
  const close = () => setQuestion((old) => ({ ...old, isOpen: false }));
  return { question, ask, close };
}

/** What the sheet asks, and what follows when it closes or the action goes through. */
function useSheet({ show }: GameBarProps, onDismiss: () => void, announce: (text: string) => void) {
  const { question, ask, close } = useQuestion();
  const finish = (answer: GameDetails) => {
    show(answer);
    close();
    announce(t(question.action === 'leave' ? 'game.leftDone' : 'game.cancelDone'));
  };
  const dismiss = () => {
    close();
    onDismiss();
  };
  return { question, ask, finish, dismiss };
}

// The sheet is not part of the bar's content, so a refusal stays in it when the bar changes.
export function GameBar(props: GameBarProps) {
  const { game, state, reload } = props;
  const { ref, focusBar, keepFocus } = useBarFocus();
  const [announcement, announce] = useState('');
  const join = useBarJoin(props, keepFocus, announce);
  const { question, ask, finish, dismiss } = useSheet(props, focusBar, announce);
  const onAsk = () => {
    ask(state === 'author' ? 'cancel' : 'leave');
    // Somebody may have joined since the page was loaded, and then cancelling has a cost.
    reload();
  };
  return (
    <PinnedBar>
      <div ref={ref} className="grid gap-3">
        <BarContent game={game} state={state} join={join} onAsk={onAsk} />
      </div>
      <span role="status" className="sr-only">
        {announcement}
      </span>
      <ConfirmSheet
        gameId={game.id}
        question={question}
        isCostly={isCostly(question, game)}
        isAllowed={state === (question.action === 'leave' ? 'joined' : 'author')}
        onDone={finish}
        onRefused={reload}
        onClose={dismiss}
      />
    </PinnedBar>
  );
}
