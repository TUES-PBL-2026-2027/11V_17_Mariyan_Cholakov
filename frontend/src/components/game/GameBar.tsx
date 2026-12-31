import { useEffect, useRef, useState } from 'react';
import { useJoin } from '@/components/games/useJoin';
import { PinnedBar } from '@/components/PinnedBar';
import type { GameDetails } from '@/lib/api';
import { t } from '@/lib/messages';
import { BarContent, type BarJoin } from './BarContent';
import type { BarState } from './bar-state';
import { ConfirmSheet, type Question } from './ConfirmSheet';

interface GameBarProps {
  game: GameDetails;
  state: BarState;
  show: (game: GameDetails) => void;
  reload: () => void;
  /** Whether the viewer is one of the game's players. */
  isPlaying?: boolean;
}

/** When what was in the bar is replaced, focus moves to what took its place. */
function useBarFocus() {
  const ref = useRef<HTMLDivElement>(null);
  const [requests, setRequests] = useState(0);
  useEffect(() => {
    const bar = ref.current;
    if (!requests) return;
    // A cancelled game has no bar, so the notice that says so takes the focus.
    if (!bar) {
      document.querySelector<HTMLElement>('[data-cancelled]')?.focus();
      return;
    }
    if (bar.contains(document.activeElement)) return;
    const targets = bar.querySelectorAll<HTMLElement>('[data-focus], button');
    // Sharing is never what took the place of Join, Leave or Cancel.
    [...targets].find((target) => !target.closest('[data-share]'))?.focus();
  }, [requests]);
  const focusBar = () => setRequests((count) => count + 1);
  // For an answer that may come after the player has moved elsewhere.
  const keepFocus = () => {
    if (ref.current?.contains(document.activeElement)) focusBar();
  };
  return { ref, focusBar, keepFocus };
}

/** Join, and what the server said when it refused. */
function useBarJoin(
  { game, show, reload }: GameBarProps,
  onAnswer: () => void,
  announce: (text: string) => void,
): BarJoin {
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

// The question stays after the sheet closes, so its text doesn't change while it goes.
function useQuestion() {
  const [question, setQuestion] = useState<Question>({ action: 'leave', isOpen: false, askId: 0 });
  const ask = (action: Question['action']) =>
    setQuestion((old) => ({ action, isOpen: true, askId: old.askId + 1 }));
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
  const { game, state, reload, isPlaying = false } = props;
  const { ref, focusBar, keepFocus } = useBarFocus();
  const [announcement, announce] = useState('');
  const join = useBarJoin(props, keepFocus, announce);
  const { question, ask, finish, dismiss } = useSheet(props, focusBar, announce);
  const onAsk = () => ask(state === 'author' ? 'cancel' : 'leave');
  // Only a refusal that has yet to be read keeps a bar under a cancelled game.
  const effect = join.refusal?.effect;
  const hasBar = state !== 'cancelled' || effect === 'full' || effect === 'closed';
  return (
    <>
      {hasBar && (
        <PinnedBar>
          <div ref={ref} className="grid gap-2.5">
            <BarContent {...{ game, state, join, onAsk, isPlaying }} />
          </div>
        </PinnedBar>
      )}
      <span role="status" className="sr-only">
        {announcement}
      </span>
      <ConfirmSheet
        gameId={game.id}
        question={question}
        isAllowed={state === (question.action === 'leave' ? 'joined' : 'author')}
        onDone={finish}
        onRefused={reload}
        onClose={dismiss}
      />
    </>
  );
}
