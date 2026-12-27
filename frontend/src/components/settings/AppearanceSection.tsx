import { Segmented } from '@/components/Segmented';
import { t } from '@/lib/messages';
import { themeStore, useTheme } from '@/lib/theme';
import { Section } from './Section';

const OPTIONS = [
  { value: 'light', label: t('settings.light') },
  { value: 'dark', label: t('settings.dark') },
] as const;

/** Kept on the device and applied at once, so it has nothing to do with Save. */
export function AppearanceSection() {
  return (
    <Section title={t('settings.appearance')}>
      <Segmented
        legend={t('settings.appearance')}
        options={OPTIONS}
        value={useTheme()}
        onChange={themeStore.setTheme}
      />
    </Section>
  );
}
