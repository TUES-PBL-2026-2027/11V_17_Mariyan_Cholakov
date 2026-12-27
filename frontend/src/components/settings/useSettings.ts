import { useState, type SubmitEvent } from 'react';
import { changedName, changedProfile, draftOf, type Draft } from './draft';
import type { Saved } from './useSettingsRequests';
import { useSettingsSave } from './useSettingsSave';

export function useSettings(saved: Saved) {
  const { account, profile } = saved;
  const [draft, setDraft] = useState(() => draftOf(account, profile));
  const { save, reset, isSaved, ...state } = useSettingsSave(saved);

  const edit = (change: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...change }));
    reset();
  };
  const onSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    void save(draft);
  };
  // Something typed while the save was on its way is not saved yet.
  const isChanged = changedName(draft, account) !== null || changedProfile(draft, profile);
  return { draft, edit, onSubmit, isSaved: isSaved && !isChanged, ...state };
}
