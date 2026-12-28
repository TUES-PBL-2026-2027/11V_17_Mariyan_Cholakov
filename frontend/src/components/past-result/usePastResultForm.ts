import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { missing, type Problem } from '@/components/score/check';
import { EMPTY_DRAFT, enteredSets } from '@/components/score/draft';
import { refusedSet } from '@/components/score/refused-set';
import { useScoreDraft, type ScoreFailure } from '@/components/score/useScoreDraft';
import {
  addPastResult,
  ApiError,
  FORBIDDEN_STATUS,
  listMembers,
  NOT_FOUND_STATUS,
  type Member,
  type PastResultRequest,
} from '@/lib/api';
import { errorText } from '@/lib/error-text';
import { t } from '@/lib/messages';
import { useSendState } from '@/lib/useSendState';
import { dayProblem, playedAt } from './played-at';

/* The server's sentences that need another one, or another screen. */
const NO_PROFILE = 'This player has no profile yet';
const NOT_MEMBER = 'Every player must be a member of the group';

export const FIRST_PLACE = 'player-1';
export const SECOND_PLACE = 'player-2';
export const DAY_PLACE = 'played-day';
export const FIELD_PLACES: readonly string[] = [FIRST_PLACE, SECOND_PLACE, DAY_PLACE];

export type Choice = readonly [number | null, number | null];

const isStatus = (error: unknown, status: number) =>
  error instanceof ApiError && error.status === status;

const detailOf = (error: unknown) => (error instanceof ApiError ? error.detail : undefined);

/** A group and a player without a profile are both "not found". */
const isGroupGone = (error: unknown) =>
  isStatus(error, NOT_FOUND_STATUS) && detailOf(error) !== NO_PROFILE;

function refusal(error: unknown, sent: PastResultRequest): ScoreFailure {
  const detail = detailOf(error);
  if (detail === NO_PROFILE) return { message: t('pastResult.noProfile') };
  if (detail === NOT_MEMBER) return { message: t('pastResult.notMember') };
  if (isStatus(error, FORBIDDEN_STATUS)) return { message: t('pastResult.notAdminNow') };
  return { message: errorText(error), refused: refusedSet(detail, sent.sets) };
}

export interface FormProps {
  groupId: number;
  initial: Member[];
  /** The group was deleted, or the admin is not in it any more. */
  onGone: () => void;
}

/** The members, read again when the server says one of them is not among them any more. */
function useMembers({ groupId, initial, onGone }: FormProps) {
  const [members, setMembers] = useState(initial);
  const readAgain = async () => {
    try {
      setMembers(await listMembers(groupId));
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      // Otherwise the refusal already shown stands, and sending again asks again.
      if (error.status === NOT_FOUND_STATUS) onGone();
    }
  };
  return { groupId, members, onGone, readAgain };
}

type Members = ReturnType<typeof useMembers>;

/** Sends once, and keeps what was entered whatever the answer. */
function useSendResult(group: Members, fail: (failure: ScoreFailure) => void) {
  const router = useRouter();
  const { isSending, isPending, setSending } = useSendState();
  const send = async (body: PastResultRequest) => {
    if (isSending.current) return;
    setSending(true);
    try {
      const match = await addPastResult(group.groupId, body);
      // Stays pending: the screen is being left.
      router.replace(`/matches/${match.id}`);
    } catch (error) {
      if (isGroupGone(error)) return group.onGone();
      fail(refusal(error, body));
      if (detailOf(error) === NOT_MEMBER) await group.readAgain();
      setSending(false);
    }
  };
  return { send, isPending };
}

/** The two players and the day, as chosen on the screen. A change clears what was refused. */
function useFields(members: Member[], clear: () => void) {
  const [choice, setChoice] = useState<Choice>([null, null]);
  const [day, setDay] = useState('');
  const find = (id: number | null) => members.find((member) => member.userId === id);
  const chosen = [find(choice[0]), find(choice[1])] as const;
  const choose = (side: 0 | 1, id: number | null) => {
    setChoice((old) => (side === 0 ? [id, old[1]] : [old[0], id]));
    clear();
  };
  const changeDay = (next: string) => {
    setDay(next);
    clear();
  };
  return { chosen, choose, day, changeDay };
}

type Fields = ReturnType<typeof useFields>;

/** The first thing left out above the score. */
function fieldProblem({ chosen: [first, second], day }: Fields, now: Date): Problem | null {
  if (!first) return { message: t('pastResult.needFirst'), place: FIRST_PLACE };
  if (!second) return { message: t('pastResult.needSecond'), place: SECOND_PLACE };
  const message = dayProblem(day, now);
  return message ? { message, place: DAY_PLACE } : null;
}

export function usePastResultForm(props: FormProps) {
  const group = useMembers(props);
  const entry = useScoreDraft(EMPTY_DRAFT);
  const fields = useFields(group.members, () => entry.fail(null));
  const { send, isPending } = useSendResult(group, entry.fail);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    // The clock is read now: the form may have stood open over noon or midnight.
    const now = new Date();
    const problem = fieldProblem(fields, now) ?? missing(entry.draft, false);
    if (problem) return entry.show(problem);
    const [first, second] = fields.chosen.map((member) => member!.userId);
    const sets = enteredSets(entry.draft);
    const when = playedAt(fields.day, now);
    void send({ format: 'SINGLES', playedAt: when, side1: [first!], side2: [second!], sets });
  };
  return { entry, members: group.members, ...fields, submit, isPending };
}

export type PastResultForm = ReturnType<typeof usePastResultForm>;
