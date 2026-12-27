import { listMyGroups } from '@/lib/api';
import { useLoad } from '@/lib/useLoad';

/** The player's groups, and whether the chosen one is known to be among them. */
export function useGroupChoice(chosenId: number | null) {
  const { result, retry } = useLoad(listMyGroups);
  const mine = result && 'value' in result ? result.value : null;
  const isMine = mine?.some((group) => group.id === chosenId) ?? false;
  return {
    result,
    retry,
    /** Null for everyone, which is also what a group that is not the player's comes to. */
    ownId: isMine ? chosenId : null,
    isUnchecked: chosenId !== null && !mine,
    isForeign: chosenId !== null && mine !== null && !isMine,
  };
}
