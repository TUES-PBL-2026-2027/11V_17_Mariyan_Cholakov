'use client';

import { useState } from 'react';
import { DrawnView } from './DrawnView';
import { OpenView } from './OpenView';
import { TournamentLoader, type Loaded } from './TournamentLoader';
import { useTitleFocus } from './useTitleFocus';

function Found(loaded: Loaded) {
  // The draw replaces the whole screen, and a full or deleted-from tournament loses its button.
  const { status, entered, canEnter, canDelete } = loaded.tournament;
  const titleRef = useTitleFocus([status, entered, canEnter, canDelete].join());
  const [deleteRefused, onDeleteRefused] = useState<string | null>(null);
  const View = status === 'OPEN' ? OpenView : DrawnView;
  return <View {...loaded} {...{ titleRef, deleteRefused, onDeleteRefused }} />;
}

export function TournamentScreen({ id }: { id: string }) {
  return <TournamentLoader id={id}>{(loaded) => <Found {...loaded} />}</TournamentLoader>;
}
