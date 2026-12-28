import { useState } from 'react';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { PinnedBar } from '@/components/PinnedBar';
import {
  ApiError,
  CONFLICT_STATUS,
  getMatch,
  resolveMatch,
  type DisputeResolution,
} from '@/lib/api';
import { t } from '@/lib/messages';
import type { Answered } from './ConfirmBar';
import { consequence, sides, type Settling } from './settle';

interface Question {
  outcome: DisputeResolution;
  isOpen: boolean;
  /** Tells one asking from the next, and gives each its own buttons. */
  count: number;
}

const CONFIRMS = {
  USED_PROPOSAL: 'settle.useConfirm',
  KEPT_SCORE: 'settle.keepConfirm',
  VOIDED: 'settle.void',
} as const;

type SettleActionsProps = Settling & Pick<Answered, 'show' | 'onOvertaken'>;

function send({ match, show, onOvertaken }: SettleActionsProps, outcome: DisputeResolution) {
  return resolveMatch(match.id, outcome).then(show, async (error: unknown) => {
    if (!(error instanceof ApiError && error.status === CONFLICT_STATUS)) throw error;
    // Another admin was faster.
    show(await getMatch(match.id));
    onOvertaken();
  });
}

/** A name can be long, and three of these buttons stand on top of each other. */
function Choice({ label, onClick, isMain }: { label: string; onClick: () => void; isMain?: true }) {
  return (
    <Button variant={isMain ? 'primary' : 'secondary'} size="large" isPinned onClick={onClick}>
      <span className="my-1.5 line-clamp-3 wrap-anywhere">{label}</span>
    </Button>
  );
}

function labelsOf(props: SettleActionsProps): Record<DisputeResolution, string> {
  const { use, keep } = sides(props);
  return { USED_PROPOSAL: use, KEPT_SCORE: keep, VOIDED: t('settle.void') };
}

/** The three ways to settle, each asked about first: none of them can be taken back. */
export function SettleActions(props: SettleActionsProps) {
  const [question, setQuestion] = useState<Question | null>(null);
  const labels = labelsOf(props);
  const ask = (outcome: DisputeResolution) => () =>
    setQuestion((old) => ({ outcome, isOpen: true, count: (old?.count ?? 0) + 1 }));
  const close = () => setQuestion((old) => old && { ...old, isOpen: false });
  return (
    <PinnedBar isTall>
      {props.dispute.proposedSets && (
        <Choice label={labels.USED_PROPOSAL} onClick={ask('USED_PROPOSAL')} isMain />
      )}
      <Choice label={labels.KEPT_SCORE} onClick={ask('KEPT_SCORE')} />
      <Choice label={labels.VOIDED} onClick={ask('VOIDED')} />
      {question && (
        <ConfirmSheet
          key={question.count}
          isOpen={question.isOpen}
          isGuarded
          askId={question.count}
          title={t('settle.ask', { action: labels[question.outcome] })}
          confirmLabel={t(CONFIRMS[question.outcome])}
          keepLabel={t('settle.notYet')}
          send={() => send(props, question.outcome)}
          onClose={close}
        >
          <p className="wrap-anywhere">{consequence(props, question.outcome)}</p>
        </ConfirmSheet>
      )}
    </PinnedBar>
  );
}
