import type { ClubSummary, DistrictSummary } from '@/lib/api';
import { sortByName } from '@/lib/sort-by-name';

export interface Clubs {
  clubs: ClubSummary[];
  districts: DistrictSummary[];
}

export interface ClubGroup {
  name: string;
  clubs: ClubSummary[];
}

export interface ClubSearch {
  query: string;
  ownDistrictId: number;
  /** The heading of the clubs that have no district. */
  otherName: string;
}

const folded = (text: string) => text.trim().toLocaleLowerCase('bg');

function matches(club: ClubSummary, districtName: string, query: string): boolean {
  return [club.name, club.address, districtName].some((text) => folded(text).includes(query));
}

// The player's own district first, then the others by name.
function ordered(districts: DistrictSummary[], ownDistrictId: number): DistrictSummary[] {
  const isOwn = (district: DistrictSummary) => Number(district.id === ownDistrictId);
  return sortByName(districts).sort((a, b) => isOwn(b) - isOwn(a));
}

/** The clubs that match the search, under their districts; a district with none is left out. */
export function groupClubs({ clubs, districts }: Clubs, search: ClubSearch): ClubGroup[] {
  const query = folded(search.query);
  const known = new Set(districts.map(({ id }) => id));
  const sorted = sortByName(clubs);
  const groupOf = (name: string, has: (club: ClubSummary) => boolean) => ({
    name,
    clubs: sorted.filter((club) => has(club) && matches(club, name, query)),
  });
  const groups = ordered(districts, search.ownDistrictId).map(({ id, name }) =>
    groupOf(name, (club) => club.districtId === id),
  );
  const other = groupOf(search.otherName, ({ districtId }) => !known.has(districtId ?? NaN));
  return [...groups, other].filter((group) => group.clubs.length > 0);
}
