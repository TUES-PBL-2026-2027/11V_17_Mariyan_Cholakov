import { useCallback } from 'react';
import { getGame } from '@/lib/api';
import { useShown } from '@/lib/useShown';

export function useGame(id: number) {
  const read = useCallback(() => getGame(id), [id]);
  return useShown(read);
}
