import { Avatar } from '@/components/Avatar';
import { orient } from '@/components/score/orient';
import { WinLine } from '@/components/score/WinLine';
import type { SetScore } from '@/lib/api';
import { t } from '@/lib/messages';
import { REASON_LABELS } from './dispute-text';
import { Quote } from './DisputedView';
import { reading, sides, type Settling } from './settle';
import { playerOf, teamsOf } from './sides';

interface ClaimProps {
  settling: Settling;
  title: string;
  userId: number;
  sets: readonly SetScore[] | null;
  tag?: string;
  comment?: string | null;
}

function Claim({ settling, title, userId, sets, tag, comment }: ClaimProps) {
  const read = sets && reading(settling, sets);
  const name = playerOf(settling.match, userId)?.displayName;
  return (
    <section className="mb-2.5 grid gap-2 rounded-group bg-card p-4 shadow-card wrap-anywhere">
      <div className="flex flex-wrap items-center gap-2.5">
        {name && <Avatar name={name} />}
        <h3 className="min-w-0 flex-[1_1_6rem] font-bold">{title}</h3>
        {tag && <span className="rounded-full bg-tint px-2.5 py-0.5 text-xs font-bold">{tag}</span>}
      </div>
      {read && (
        <p className="text-[1.75rem] leading-tight font-extrabold tracking-[-0.02em] tabular-nums">
          {read.score}
        </p>
      )}
      {read?.win && <WinLine {...read.win} />}
      {comment && (
        <div className="text-secondary text-ink-2">
          <Quote text={comment} />
        </div>
      )}
    </section>
  );
}

function Claims({ settling }: { settling: Settling }) {
  const { match, dispute } = settling;
  const titles = sides(settling);
  return (
    <>
      <Claim settling={settling} title={titles.sent} userId={match.enteredBy} sets={match.sets} />
      <Claim
        settling={settling}
        title={titles.says}
        userId={dispute.raisedBy}
        sets={dispute.proposedSets}
        tag={t(REASON_LABELS[dispute.reason])}
        comment={dispute.comment}
      />
    </>
  );
}

/** Both sides of a dispute, for the admin who has to choose between them. */
export function SettleView({ settling, date }: { settling: Settling; date: string }) {
  const { match, adminId } = settling;
  const [first, second] = teamsOf(orient(match, adminId));
  const versus = { first: first.name, second: second.name };
  return (
    <div className="px-4 pt-6">
      <h2 className="text-section wrap-anywhere">{t('settle.versus', versus)}</h2>
      <p className="mt-1 text-secondary text-ink-2 wrap-anywhere">{date}</p>
      <p className="mt-1 mb-3 text-secondary text-ink-2 wrap-anywhere">
        {t(first.isViewer ? 'settle.orderYours' : 'settle.order', versus)}
      </p>
      <Claims settling={settling} />
      {match.format === 'SINGLES' && (
        <p className="mt-4 text-[0.8125rem] text-ink-2">{t('settle.ratingsWait')}</p>
      )}
    </div>
  );
}
