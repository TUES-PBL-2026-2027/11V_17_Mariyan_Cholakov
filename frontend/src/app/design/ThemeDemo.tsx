'use client';

import { useEffect, useState } from 'react';
import { Segmented } from '@/components/Segmented';
import { THEME_LEGEND, THEMES } from './content';

export function ThemeDemo() {
  const [theme, setTheme] = useState<(typeof THEMES)[number]['value']>('light');

  useEffect(() => {
    const { dataset } = document.documentElement;
    dataset.theme = theme;
    return () => {
      delete dataset.theme;
    };
  }, [theme]);

  return (
    <div className="px-4 pt-5">
      <Segmented legend={THEME_LEGEND} options={THEMES} value={theme} onChange={setTheme} />
    </div>
  );
}
