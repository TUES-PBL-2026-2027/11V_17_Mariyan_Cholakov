'use client';

import { DrawnView } from './DrawnView';
import { OpenView } from './OpenView';
import { TournamentLoader, type Loaded } from './TournamentLoader';
import { useTitleFocus } from './useTitleFocus';

function Found(loaded: Loaded) {
  // The draw replaces the whole screen, the button that asked for it included.
  const titleRef = useTitleFocus(loaded.tournament.status);
  if (loaded.tournament.status === 'OPEN') return <OpenView {...loaded} titleRef={titleRef} />;
  return <DrawnView {...loaded} titleRef={titleRef} />;
}

export function TournamentScreen({ id }: { id: string }) {
  return <TournamentLoader id={id}>{(loaded) => <Found {...loaded} />}</TournamentLoader>;
}
