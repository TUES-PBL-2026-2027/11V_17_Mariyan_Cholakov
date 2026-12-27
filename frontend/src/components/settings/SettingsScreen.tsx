'use client';

import { useAccount, useProfile } from '@/components/account/AccountContext';
import { Header } from '@/components/Header';
import { t } from '@/lib/messages';
import { AccountSection } from './AccountSection';
import { AppearanceSection } from './AppearanceSection';
import { ProfileFields } from './ProfileFields';
import { SaveBar } from './SaveBar';
import { useSettings } from './useSettings';
import type { Saved } from './useSettingsRequests';

function SettingsForm({ saved }: { saved: Saved }) {
  const { formRef, onSubmit, draft, edit, fieldErrors, formError, ...state } = useSettings(saved);
  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-1 flex-col">
      <ProfileFields profile={saved.profile} draft={draft} edit={edit} errors={fieldErrors} />
      <AppearanceSection />
      <AccountSection />
      <div className="h-4" />
      <SaveBar isPending={state.isPending} isSaved={state.isSaved} error={formError} />
    </form>
  );
}

export function SettingsScreen() {
  const account = useAccount();
  const { profile, setProfile } = useProfile();
  return (
    <>
      <Header title={t('settings.title')} back={{ href: '/me' }} />
      <main className="flex flex-1 flex-col">
        {/* The gate above lets nobody in without a profile; this tells the compiler. */}
        {profile && <SettingsForm saved={{ account, profile, setProfile }} />}
      </main>
    </>
  );
}
