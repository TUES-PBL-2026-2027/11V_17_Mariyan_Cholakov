import { Icon } from '@/components/Icon';
import type { DisputeDetails, MatchDetails } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { disputeSummary } from './dispute-text';
import { playerOf } from './sides';
import { deadlineText, opposing } from './status-text';

type Step = 'done' | 'current' | 'todo';

const DOTS: Record<Step, string> = {
  done: 'bg-btn text-on-btn',
  current: 'bg-btn',
  todo: 'ring-[1.5px] ring-inset ring-line-strong',
};

function TimelineStep({ step, title }: { step: Step; title: string }) {
  return (
    <li aria-current={step === 'current' ? 'step' : undefined} className="group flex gap-3.5">
      {/* The line under a dot reaches the next one however tall the title grows. */}
      <div aria-hidden="true" className="flex flex-col items-center">
        <span
          className={cx('grid size-[22px] shrink-0 place-items-center rounded-full', DOTS[step])}
        >
          {step === 'done' && <Icon name="check" size="small" />}
        </span>
        <span className="w-0.5 flex-1 bg-line group-last:hidden" />
      </div>
      <span
        className={cx(
          'min-w-0 pb-6 group-last:pb-0 wrap-anywhere',
          step === 'todo' ? 'font-medium text-ink-2' : 'font-[650]',
        )}
      >
        {title}
      </span>
    </li>
  );
}

interface DisputedViewProps {
  match: MatchDetails;
  dispute: DisputeDetails;
  viewerId: number;
}

/** The players whose answer the proposed score waits for. */
const answerers = ({ match, dispute }: DisputedViewProps) =>
  opposing([match.side1, match.side2], dispute.raisedBy);

function Timeline(props: DisputedViewProps) {
  const { match, dispute, viewerId } = props;
  const name = playerOf(match, dispute.raisedBy)?.displayName ?? '';
  const raised =
    dispute.raisedBy === viewerId ? t('disputed.youDisputed') : t('disputed.disputed', { name });
  return (
    <ol aria-label={t('disputed.progress')} className="mx-4 mt-6">
      <TimelineStep step="done" title={raised} />
      <TimelineStep step="current" title={t('disputed.waitingFor', { names: answerers(props) })} />
      <TimelineStep step="todo" title={t('disputed.settled')} />
    </ol>
  );
}

/** Where a disputed score stands, for everyone who can read the match and not answer it. */
export function DisputedView(props: DisputedViewProps) {
  const { match, dispute, viewerId } = props;
  const silence = { names: answerers(props), when: deadlineText(match) };
  return (
    <>
      <Timeline {...props} />
      <div className="mx-4 mt-6 grid gap-2 text-secondary text-ink-2 wrap-anywhere">
        <p>{disputeSummary({ match, dispute, viewerId })}</p>
        {dispute.comment && <Quote text={dispute.comment} />}
        <p>{t('disputed.onlyThey', silence)}</p>
      </div>
    </>
  );
}

/** A player's own words, as they typed them. */
export function Quote({ text }: { text: string }) {
  return (
    <blockquote className="border-l-2 border-line-strong pl-3 wrap-anywhere whitespace-pre-wrap">
      {text}
    </blockquote>
  );
}
