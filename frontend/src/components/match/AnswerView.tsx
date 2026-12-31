import { Fragment } from 'react';
import { Avatar } from '@/components/Avatar';
import { orient } from '@/components/score/orient';
import { WinLine } from '@/components/score/WinLine';
import type { SetScore } from '@/lib/api';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { headings, reading, type Answering } from './answer';
import { Quote } from './DisputedView';
import { playerOf, teamsOf } from './sides';

interface ClaimProps {
  answering: Answering;
  title: string;
  userId: number;
  sets: readonly SetScore[];
  comment?: string | null;
  /** For the score being decided on: the one it would replace, to mark what differs. */
  replaces?: readonly SetScore[];
}

interface ScoreLineProps {
  score: string;
  /** Undefined for the score that was sent first, which stands back. */
  before?: string;
}

/** The score as one line; in the proposed one the sets that differ are in the accent. */
function ScoreLine({ score, before }: ScoreLineProps) {
  if (before === undefined) {
    return <p className="text-section text-ink-2 tabular-nums [word-spacing:0.3em]">{score}</p>;
  }
  const old = before.split(' ');
  return (
    <p className="text-[2.5rem] leading-tight font-extrabold tracking-[-0.025em] tabular-nums [word-spacing:0.2em]">
      {score.split(' ').map((set, index) => (
        <Fragment key={index}>
          {index > 0 && ' '}
          <span className={set === old[index] ? undefined : 'text-green'}>{set}</span>
        </Fragment>
      ))}
    </p>
  );
}

function Claim({ answering, title, userId, sets, comment, replaces }: ClaimProps) {
  const { score, win } = reading(answering, sets);
  const name = playerOf(answering.match, userId)?.displayName;
  const isProposed = replaces !== undefined;
  return (
    <section className="grid gap-2 border-b border-line py-5 wrap-anywhere">
      <div className="flex flex-wrap items-center gap-2.5">
        {name && <Avatar name={name} size={isProposed ? 'medium' : 'tiny'} />}
        <h3
          className={cx(
            'min-w-0 flex-[1_1_6rem]',
            isProposed ? 'text-section' : 'text-secondary font-semibold text-ink-2',
          )}
        >
          {title}
        </h3>
      </div>
      <ScoreLine score={score} before={replaces && reading(answering, replaces).score} />
      {win && (
        <div className={isProposed ? 'font-semibold' : 'text-secondary text-ink-2'}>
          <WinLine {...win} />
        </div>
      )}
      {comment && (
        <div className="text-secondary text-ink-2">
          <Quote text={comment} />
        </div>
      )}
    </section>
  );
}

function Claims({ answering }: { answering: Answering }) {
  const { match, dispute } = answering;
  const titles = headings(answering);
  return (
    <>
      <Claim answering={answering} title={titles.sent} userId={match.enteredBy} sets={match.sets} />
      <Claim
        answering={answering}
        title={titles.says}
        userId={dispute.raisedBy}
        sets={dispute.proposedSets!}
        replaces={match.sets}
        comment={dispute.comment}
      />
    </>
  );
}

interface AnswerViewProps {
  answering: Answering;
  /** Why the screen is not the one the viewer was answering, if it is not. */
  notice: string | null;
}

/** Both scores of a dispute, for the player who has to accept or reject the new one. */
export function AnswerView({ answering, notice }: AnswerViewProps) {
  const { match, viewerId } = answering;
  const [first, second] = teamsOf(orient(match, viewerId));
  return (
    <div className="px-4 pt-4">
      {notice && (
        <p data-focus tabIndex={-1} className="mb-3 font-semibold wrap-anywhere outline-hidden">
          {notice}
        </p>
      )}
      <h2 className="text-secondary font-semibold text-ink-2 wrap-anywhere">
        {t('answer.versus', { first: first.name, second: second.name })}
      </h2>
      <p className="text-[0.8125rem] text-ink-2 wrap-anywhere">{t('answer.order')}</p>
      <Claims answering={answering} />
      {match.format === 'SINGLES' && (
        <p className="mt-4 text-[0.8125rem] text-ink-2">{t('disputed.ratingsWait')}</p>
      )}
    </div>
  );
}
