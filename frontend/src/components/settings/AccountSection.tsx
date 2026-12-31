import { useAccount } from '@/components/account/AccountContext';
import { t } from '@/lib/messages';
import { sessionStore } from '@/lib/session';
import { Section } from './Section';

const ROW_CLASSES = 'flex min-h-13 items-center gap-3 border-b border-line';

export function AccountSection() {
  const { email } = useAccount();
  return (
    <Section title={t('settings.account')}>
      <div className={ROW_CLASSES}>
        <span className="shrink-0 text-ink-2">{t('settings.email')}</span>
        <b className="ml-auto min-w-0 font-semibold wrap-anywhere">{email}</b>
      </div>
      <button
        type="button"
        onClick={sessionStore.signOut}
        className={`${ROW_CLASSES} w-full cursor-pointer text-left font-semibold text-error transition-colors hover:bg-fill/60 active:bg-fill`}
      >
        {t('settings.signOut')}
      </button>
    </Section>
  );
}
