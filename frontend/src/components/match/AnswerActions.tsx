import { useState } from 'react';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { PinnedBar } from '@/components/PinnedBar';
import { acceptDispute, ApiError, CONFLICT_STATUS, getMatch, rejectDispute } from '@/lib/api';
import { t } from '@/lib/messages';
import { consequence, raiserName, type Answer, type Answering } from './answer';
import type { Answered } from './ConfirmBar';
import { deadlineText } from './status-text';

interface Question {
  answer: Answer;
  isOpen: boolean;
  /** Tells one asking from the next, and gives each its own buttons. */
  count: number;
}

const SENDS = { accept: acceptDispute, reject: rejectDispute };
const CONFIRMS = { accept: 'answer.acceptConfirm', reject: 'answer.rejectConfirm' } as const;

type AnswerActionsProps = Answering & Pick<Answered, 'show' | 'onOvertaken'>;

function send({ match, show, onOvertaken }: AnswerActionsProps, answer: Answer) {
  return SENDS[answer](match.id).then(show, async (error: unknown) => {
    if (!(error instanceof ApiError && error.status === CONFLICT_STATUS)) throw error;
    // Somebody else answered, or the time ran out.
    show(await getMatch(match.id));
    onOvertaken();
  });
}

/** A name can be long, and these buttons stand on top of each other. */
function Choice({ label, onClick, isMain }: { label: string; onClick: () => void; isMain?: true }) {
  return (
    <Button variant={isMain ? 'primary' : 'text'} size="large" isPinned onClick={onClick}>
      <span className="my-1.5 line-clamp-3 wrap-anywhere @max-[14em]:line-clamp-none">{label}</span>
    </Button>
  );
}

function useQuestion() {
  const [question, setQuestion] = useState<Question | null>(null);
  const ask = (answer: Answer) => () =>
    setQuestion((old) => ({ answer, isOpen: true, count: (old?.count ?? 0) + 1 }));
  const close = () => setQuestion((old) => old && { ...old, isOpen: false });
  return { question, ask, close };
}

/** Accept or reject, each asked about first: neither can be taken back. */
export function AnswerActions(props: AnswerActionsProps) {
  const { question, ask, close } = useQuestion();
  const name = raiserName(props);
  const labels = { accept: t('answer.accept', { name }), reject: t('answer.reject', { name }) };
  const when = deadlineText(props.match);
  return (
    <PinnedBar isTall>
      <p className="text-[0.8125rem] leading-[1.45] text-ink-2 wrap-anywhere">
        {t('answer.ifSilent', { name, when })}
      </p>
      {/* Further apart than other stacked buttons: a slip between these two is costly. */}
      <div className="grid gap-4">
        <Choice label={labels.accept} onClick={ask('accept')} isMain />
        <Choice label={labels.reject} onClick={ask('reject')} />
      </div>
      {question && (
        <ConfirmSheet
          key={question.count}
          isOpen={question.isOpen}
          isGuarded
          isPositive={question.answer === 'accept'}
          askId={question.count}
          title={t('answer.ask', { action: labels[question.answer] })}
          confirmLabel={t(CONFIRMS[question.answer])}
          keepLabel={t('answer.notYet')}
          send={() => send(props, question.answer)}
          onClose={close}
        >
          <p className="wrap-anywhere">{consequence(props, question.answer)}</p>
        </ConfirmSheet>
      )}
    </PinnedBar>
  );
}
