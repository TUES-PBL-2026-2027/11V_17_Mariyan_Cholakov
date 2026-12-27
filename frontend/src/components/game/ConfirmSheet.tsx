import { ConfirmSheet as Confirmation } from '@/components/ConfirmSheet';
import { cancelGame, leaveGame, type GameDetails } from '@/lib/api';
import { LATE_NOTICE_COST, LATE_NOTICE_HOURS } from '@/lib/late-notice';
import { t } from '@/lib/messages';

const ACTIONS = {
  leave: {
    send: leaveGame,
    title: 'game.leaveTitle',
    text: 'game.leaveText',
    late: 'game.leaveLate',
    confirm: 'game.leaveConfirm',
    keep: 'game.keepPlace',
  },
  cancel: {
    send: cancelGame,
    title: 'game.cancelTitle',
    text: 'game.cancelText',
    late: 'game.cancelLate',
    confirm: 'game.cancel',
    keep: 'game.keepGame',
  },
} as const;

export interface Question {
  action: keyof typeof ACTIONS;
  isOpen: boolean;
  /** Also tells one asking from the next, so that a late refusal is not shown again. */
  askedAt: Date;
}

interface ConfirmSheetProps {
  gameId: number;
  question: Question;
  isCostly: boolean;
  /** False once the game has changed so that the action can no longer be taken. */
  isAllowed: boolean;
  onDone: (game: GameDetails) => void;
  onRefused: () => void;
  onClose: () => void;
}

/** Asks before a player gives up a place or calls a game off. */
export function ConfirmSheet(props: ConfirmSheetProps) {
  const { gameId, question, isCostly, isAllowed, onDone, onRefused, onClose } = props;
  const texts = ACTIONS[question.action];
  const cost = { hours: LATE_NOTICE_HOURS, points: LATE_NOTICE_COST };
  const send = () =>
    texts.send(gameId).then(onDone, (error: unknown) => {
      onRefused();
      throw error;
    });
  return (
    <Confirmation
      isOpen={question.isOpen}
      askId={question.askedAt}
      title={t(texts.title)}
      confirmLabel={t(texts.confirm)}
      keepLabel={t(texts.keep)}
      isAllowed={isAllowed}
      send={send}
      onClose={onClose}
    >
      <p>{t(texts.text)}</p>
      {isCostly && <p className="mt-2 font-bold">{t(texts.late, cost)}</p>}
    </Confirmation>
  );
}
