import { createContext, useContext } from 'react';
import type { Account } from '@/lib/api';

export const AccountContext = createContext<Account | null>(null);

/** The signed-in player, on any screen behind the guard. */
export function useAccount(): Account {
  const account = useContext(AccountContext);
  if (!account) throw new Error('useAccount needs a screen behind the AuthGuard');
  return account;
}
