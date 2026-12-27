import { useState } from 'react';
import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Sheet } from '@/components/Sheet';
import { cancelGame, leaveGame, type GameDetails } from '@/lib/api';
import { errorText } from '@/lib/error-text';
import { LATE_NOTICE_COST, LATE_NOTICE_HOURS } from '@/lib/late-notice';
import { t } from '@/lib/messages';
import { useSendState } from '@/lib/useSendState';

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

function useConfirm({ gameId, question, onDone, onRefused }: ConfirmSheetProps) {
  const { isSending, isPending, setSending } = useSendState();
  const [refusal, setRefusal] = useState<{ text: string; askedAt: Date } | null>(null);
  const confirm = async () => {
    if (isSending.current) return;
    setSending(true);
    setRefusal(null);
    const { askedAt } = question;
    try {
      onDone(await ACTIONS[question.action].send(gameId));
    } catch (error) {
      setRefusal({ text: errorText(error), askedAt });
      onRefused();
    } finally {
      setSending(false);
    }
  };
  const text = refusal?.askedAt === question.askedAt ? refusal.text : null;
  return { confirm, isPending, refusal: text };
}

/** Asks before a player gives up a place or calls a game off. */
export function ConfirmSheet(props: ConfirmSheetProps) {
  const { question, isCostly, isAllowed, onClose } = props;
  const { confirm, isPending, refusal } = useConfirm(props);
  const texts = ACTIONS[question.action];
  const cost = { hours: LATE_NOTICE_HOURS, points: LATE_NOTICE_COST };
  return (
    <Sheet isOpen={question.isOpen} onClose={onClose} title={t(texts.title)}>
      <p>{t(texts.text)}</p>
      {isCostly && <p className="mt-2 font-bold">{t(texts.late, cost)}</p>}
      <div className="mt-5 grid gap-3">
        {refusal && <ErrorMessage>{refusal}</ErrorMessage>}
        {isAllowed && (
          <Button variant="danger" size="large" isPinned isPending={isPending} onClick={confirm}>
            {t(texts.confirm)}
          </Button>
        )}
        {/* Keeping the place can't be promised once the request has left. */}
        <Button size="large" isPinned disabled={isPending} onClick={onClose}>
          {t(isAllowed ? texts.keep : 'game.close')}
        </Button>
      </div>
    </Sheet>
  );
}
