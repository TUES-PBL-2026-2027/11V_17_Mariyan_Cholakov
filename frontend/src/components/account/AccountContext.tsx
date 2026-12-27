'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Account, Profile } from '@/lib/api';

export interface Player {
  account: Account;
  /** Null until the player has finished onboarding. */
  profile: Profile | null;
}

interface PlayerValue extends Player {
  setAccount: (account: Account) => void;
  setProfile: (profile: Profile) => void;
}

const PlayerContext = createContext<PlayerValue | null>(null);

export function PlayerProvider({ player, children }: { player: Player; children: ReactNode }) {
  const [account, setAccount] = useState(player.account);
  const [profile, setProfile] = useState(player.profile);
  return (
    <PlayerContext value={{ account, profile, setAccount, setProfile }}>{children}</PlayerContext>
  );
}

function usePlayer(): PlayerValue {
  const player = useContext(PlayerContext);
  if (!player) throw new Error('The player is only known on a screen behind the AuthGuard');
  return player;
}

/** The signed-in player, on any screen behind the guard. */
export function useAccount(): Account {
  return usePlayer().account;
}

export function useSetAccount() {
  return usePlayer().setAccount;
}

export function useProfile() {
  const { profile, setProfile } = usePlayer();
  return { profile, setProfile };
}
