import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import {
  ApiError,
  getGroup,
  listMembers,
  NOT_FOUND_STATUS,
  type GroupDetails,
  type Member,
} from '@/lib/api';

interface State {
  group: GroupDetails;
  /** Null until they have arrived. */
  members: Member[] | null;
  error?: unknown;
  /** The group was deleted, or the player is not in it any more. */
  isGone?: boolean;
}

function failed(state: State, error: unknown): State {
  const isGone = error instanceof ApiError && error.status === NOT_FOUND_STATUS;
  return { ...state, error, isGone };
}

/** Puts what was read into the state, unless something was asked for after it. */
function useLatestRead(setState: Dispatch<SetStateAction<State>>) {
  // Counts the askings, so that an older answer that comes late is dropped.
  const asked = useRef(0);
  return useCallback(
    async (read: () => Promise<Partial<State>>) => {
      const asking = ++asked.current;
      try {
        const answer = await read();
        if (asking !== asked.current) return;
        setState((old) => ({ ...old, ...answer, error: undefined }));
      } catch (error) {
        if (asking === asked.current) setState((old) => failed(old, error));
      }
    },
    [setState],
  );
}

async function readBoth(id: number) {
  const [group, members] = await Promise.all([getGroup(id), listMembers(id)]);
  return { group, members };
}

/** A group and its members as they are now, read again after anything changes. */
export function useGroupState(initial: GroupDetails) {
  const [state, setState] = useState<State>({ group: initial, members: null });
  const load = useLatestRead(setState);
  const { id } = initial;
  const loadMembers = useCallback(
    () => load(async () => ({ members: await listMembers(id) })),
    [id, load],
  );
  const reload = useCallback(() => load(() => readBoth(id)), [id, load]);
  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);
  const showGroup = (group: GroupDetails) => setState((old) => ({ ...old, group }));

  return { ...state, reload, showGroup };
}

export type GroupState = ReturnType<typeof useGroupState>;
