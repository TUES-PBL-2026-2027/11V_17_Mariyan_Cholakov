'use client';

import { useEffect, useState } from 'react';
import {
  getRankings,
  listMembers,
  listTournaments,
  type GroupSummary,
  type Member,
  type RankingEntry,
  type TournamentSummary,
} from '@/lib/api';

export interface GroupPulse {
  members: Member[];
  meRank: RankingEntry | null;
  leader: RankingEntry | null;
}

export interface GroupTournament {
  groupId: number;
  groupName: string;
  tournament: TournamentSummary;
}

interface PulseState {
  byGroup: Record<number, GroupPulse>;
  tournaments: GroupTournament[];
}

const EMPTY: PulseState = { byGroup: {}, tournaments: [] };

async function safe<T>(fn: () => Promise<T> | undefined): Promise<T | null> {
  try {
    const result = await fn();
    return result ?? null;
  } catch {
    return null;
  }
}

/** Loads member previews, your rank, and active tournaments for each group without blocking the list. */
export function useGroupSummaries(groups: readonly GroupSummary[]): PulseState {
  const [state, setState] = useState<PulseState>(EMPTY);
  const key = groups.map((g) => g.id).join(',');

  useEffect(() => {
    if (groups.length === 0) return;
    let cancelled = false;
    void Promise.all(
      groups.map(async (group) => {
        const [members, rankings, tournaments] = await Promise.all([
          safe(() => listMembers(group.id)),
          safe(() => getRankings({ scope: 'group', key: group.id, page: 0, size: 1 })),
          safe(() => listTournaments(group.id)),
        ]);
        return { group, members, rankings, tournaments };
      }),
    ).then((rows) => {
      if (cancelled) return;
      const byGroup: Record<number, GroupPulse> = {};
      const tournaments: GroupTournament[] = [];
      for (const { group, members, rankings, tournaments: list } of rows) {
        if (members || rankings) {
          byGroup[group.id] = {
            members: members ?? [],
            meRank: rankings?.me ?? null,
            leader: rankings?.entries[0] ?? null,
          };
        }
        for (const tournament of list ?? []) {
          if (tournament.status === 'RUNNING' || tournament.status === 'OPEN') {
            tournaments.push({ groupId: group.id, groupName: group.name, tournament });
          }
        }
      }
      tournaments.sort((a, b) => {
        if (a.tournament.status !== b.tournament.status) {
          return a.tournament.status === 'RUNNING' ? -1 : 1;
        }
        return a.tournament.startsOn.localeCompare(b.tournament.startsOn);
      });
      setState({ byGroup, tournaments });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by group ids so stable lists don't refetch.
  }, [key]);

  return groups.length === 0 ? EMPTY : state;
}
