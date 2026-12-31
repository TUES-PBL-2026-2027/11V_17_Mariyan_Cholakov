import { listClubs, listDistricts } from '@/lib/api';
import { useLoad } from '@/lib/useLoad';
import type { Clubs } from './club-groups';

async function loadClubs(): Promise<Clubs> {
  const [clubs, districts] = await Promise.all([listClubs(), listDistricts()]);
  return { clubs, districts };
}

export const useClubs = () => useLoad(loadClubs);

export function clubName(
  loaded: ReturnType<typeof useClubs>['result'],
  clubId: number | null,
): string | undefined {
  if (!loaded || 'error' in loaded) return undefined;
  return loaded.value.clubs.find((club) => club.id === clubId)?.name;
}
