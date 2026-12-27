import type { Account, Profile, ProfileRequest } from '@/lib/api';

/** What the fields of the screen hold, saved or not. */
export interface Draft extends ProfileRequest {
  displayName: string;
}

export function draftOf({ displayName }: Account, profile: Profile): Draft {
  const { ntrp, birthYear, districtId } = profile;
  return { displayName, ntrp, birthYear, districtId };
}

/** The new name, or null when it is the saved one. */
export function changedName(draft: Draft, account: Account): string | null {
  const name = draft.displayName.trim();
  return name === account.displayName ? null : name;
}

/** The whole profile, because it is saved as one, or null when nothing in it changed. */
export function changedProfile(draft: Draft, profile: Profile): ProfileRequest | null {
  const { ntrp, birthYear, districtId } = draft;
  const isSame =
    ntrp === profile.ntrp && birthYear === profile.birthYear && districtId === profile.districtId;
  return isSame ? null : { ntrp, birthYear, districtId };
}
