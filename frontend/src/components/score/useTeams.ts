import { useAccount } from '@/components/account/AccountContext';
import type { GameDetails } from '@/lib/api';
import { t } from '@/lib/messages';
import { team, type Team } from './names';

/** The two rows while a score is entered: the player's side first. */
export function useTeams(game: GameDetails, partnerId: number | null) {
  const account = useAccount();
  const others = game.participants.filter((player) => player.userId !== account.id);
  const names = (players: typeof others) => players.map((player) => player.displayName);
  let teams: [Team, Team] = [team([account.displayName], true), team(names(others))];
  // Who leads the lower row; nobody known while the partner is not.
  let opponent = others[0]?.displayName ?? '';
  if (game.format === 'DOUBLES') {
    const partner = others.find((player) => player.userId === partnerId);
    const opponents = others.filter((player) => player !== partner);
    opponent = (partner && opponents[0]?.displayName) || '?';
    const mine = [account.displayName, partner?.displayName ?? t('score.yourPartner')];
    teams = [
      team(mine, true),
      partner ? team(names(opponents)) : { ...team([t('score.opponents')]), isPair: true },
    ];
  }
  const avatars = [account.displayName, opponent] as const;
  return { others, teams, avatars };
}
