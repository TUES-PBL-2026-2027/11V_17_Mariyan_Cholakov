import { useSetAccount } from '@/components/account/AccountContext';
import { renameMe, saveProfile, type Account, type Profile } from '@/lib/api';
import { changedName, changedProfile, type Draft } from './draft';

export interface Saved {
  account: Account;
  profile: Profile;
  setProfile: (profile: Profile) => void;
}

/** Sends what differs from the saved player, and keeps each answer as soon as it arrives. */
export function useSettingsRequests({ account, profile, setProfile }: Saved) {
  const setAccount = useSetAccount();
  return (draft: Draft) => {
    const displayName = changedName(draft, account);
    const change = changedProfile(draft, profile);
    return [
      displayName === null ? null : renameMe({ displayName }).then(setAccount),
      change && saveProfile(change).then(setProfile),
    ];
  };
}
