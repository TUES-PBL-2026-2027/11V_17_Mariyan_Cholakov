import { getBracket, getTournament, type Bracket, type TournamentDetails } from '@/lib/api';

export interface LoadedTournament {
  tournament: TournamentDetails;
  bracket: Bracket;
}

export async function readTournament(id: number): Promise<LoadedTournament> {
  const [tournament, bracket] = await Promise.all([getTournament(id), getBracket(id)]);
  return { tournament, bracket };
}
