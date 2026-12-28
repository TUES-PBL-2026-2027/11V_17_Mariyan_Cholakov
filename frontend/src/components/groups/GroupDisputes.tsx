import { useCallback } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { ListRow } from '@/components/ListRow';
import { dateText, teamsOf } from '@/components/match/sides';
import { orient } from '@/components/score/orient';
import {
  ApiError,
  FORBIDDEN_STATUS,
  getGroupDisputes,
  NOT_FOUND_STATUS,
  type MatchDetails,
} from '@/lib/api';
import { t } from '@/lib/messages';
import { useOnReturn } from '@/lib/useOnReturn';
import { useShown } from '@/lib/useShown';

/** No longer an admin, or no longer in the group: then there is nothing to settle. */
function none(error: unknown): MatchDetails[] {
  const statuses = [FORBIDDEN_STATUS, NOT_FOUND_STATUS];
  if (error instanceof ApiError && statuses.includes(error.status)) return [];
  throw error;
}

function DisputeRow({ match }: { match: MatchDetails }) {
  const { id } = useAccount();
  const [first, second] = teamsOf(orient(match, id));
  return (
    <ListRow
      href={`/matches/${match.id}`}
      title={t('settle.versus', { first: first.name, second: second.name })}
      meta={dateText(match, null)}
    />
  );
}

function Failed({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4">
      <ErrorMessage>{t('group.disputesFailed')}</ErrorMessage>
      <Button variant="secondary" onClick={onRetry}>
        {t('account.retry')}
      </Button>
    </div>
  );
}

/** The scores that wait for an admin. Nothing at all is shown while there are none. */
export function GroupDisputes({ groupId }: { groupId: number }) {
  const read = useCallback(() => getGroupDisputes(groupId).catch(none), [groupId]);
  const { shown, reload, retry } = useShown(read);
  useOnReturn(reload);
  if (!shown) return null;
  if (!('value' in shown)) return <Failed onRetry={retry} />;
  if (shown.value.length === 0) return null;
  return (
    <section className="pt-5">
      <h2 className="px-4 text-section">{t('group.disputes')}</h2>
      <ul>
        {shown.value.map((match) => (
          <DisputeRow key={match.id} match={match} />
        ))}
      </ul>
    </section>
  );
}
