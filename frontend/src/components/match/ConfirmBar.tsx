import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { PinnedBar } from '@/components/PinnedBar';
import { ApiError, confirmMatch, CONFLICT_STATUS, getMatch, type MatchDetails } from '@/lib/api';
import { t } from '@/lib/messages';
import { useAsk } from '@/lib/useAsk';
import { deadlineText, senderText } from './status-text';

export interface Answered {
  match: MatchDetails;
  show: (match: MatchDetails) => void;
  /** Says that the score had changed before the answer reached the server. */
  onOvertaken: () => void;
}

function useConfirm({ match, show, onOvertaken }: Answered) {
  const send = async () => {
    try {
      show(await confirmMatch(match.id));
    } catch (error) {
      if (!(error instanceof ApiError && error.status === CONFLICT_STATUS)) throw error;
      show(await getMatch(match.id));
      onOvertaken();
    }
  };
  return useAsk({ askId: match.id, send });
}

function Terms({ match }: { match: MatchDetails }) {
  const key = match.format === 'DOUBLES' ? 'match.ifSilentDoubles' : 'match.ifSilent';
  return (
    <div className="wrap-anywhere">
      <p className="text-secondary font-[650]">{senderText(match)}</p>
      <p className="mt-0.5 text-[0.8125rem] leading-[1.45] text-ink-2">
        {t(key, { when: deadlineText(match) })} {t('match.ifWrong')}
      </p>
    </div>
  );
}

/** For a player of the side that has to answer. */
export function ConfirmBar(props: Answered) {
  const { ask, isPending, refusal } = useConfirm(props);
  return (
    <PinnedBar isTall>
      <Terms match={props.match} />
      {refusal && <ErrorMessage>{refusal}</ErrorMessage>}
      <Button size="large" isPinned isPending={isPending} onClick={ask}>
        {t('match.confirm')}
      </Button>
    </PinnedBar>
  );
}
