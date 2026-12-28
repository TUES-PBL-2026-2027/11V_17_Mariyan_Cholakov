import { Avatar } from '@/components/Avatar';
import { orient } from '@/components/score/orient';
import { WinLine } from '@/components/score/WinLine';
import type { SetScore } from '@/lib/api';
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
}

function Claim({ answering, title, userId, sets, comment }: ClaimProps) {
  const { score, win } = reading(answering, sets);
  const name = playerOf(answering.match, userId)?.displayName;
  return (
    <section className="mb-2.5 grid gap-2 rounded-group bg-card p-4 shadow-card wrap-anywhere">
      <div className="flex flex-wrap items-center gap-2.5">
        {name && <Avatar name={name} />}
        <h3 className="min-w-0 flex-[1_1_6rem] font-bold">{title}</h3>
      </div>
      <p className="text-[1.75rem] leading-tight font-extrabold tracking-[-0.02em] tabular-nums">
        {score}
      </p>
      {win && <WinLine {...win} />}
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
    <div className="px-4 pt-6">
      {notice && (
        <p data-focus tabIndex={-1} className="mb-3 font-semibold wrap-anywhere outline-hidden">
          {notice}
        </p>
      )}
      <h2 className="text-section wrap-anywhere">
        {t('answer.versus', { first: first.name, second: second.name })}
      </h2>
      <p className="mt-1 mb-3 text-secondary text-ink-2 wrap-anywhere">{t('answer.order')}</p>
      <Claims answering={answering} />
      {match.format === 'SINGLES' && (
        <p className="mt-4 text-[0.8125rem] text-ink-2">{t('disputed.ratingsWait')}</p>
      )}
    </div>
  );
}
