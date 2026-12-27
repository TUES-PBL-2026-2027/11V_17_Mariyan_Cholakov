'use client';

import { Segmented } from '@/components/Segmented';
import { themeStore, useTheme } from '@/lib/theme';
import { THEME_LEGEND, THEMES } from './content';

export function ThemeDemo() {
  const theme = useTheme();
  return (
    <div className="px-4 pt-5">
      <Segmented
        legend={THEME_LEGEND}
        options={THEMES}
        value={theme}
        onChange={themeStore.setTheme}
      />
    </div>
  );
}
