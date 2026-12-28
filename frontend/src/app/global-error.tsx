'use client';

import { Geist } from 'next/font/google';
import { ErrorScreen } from '@/components/status/ErrorScreen';
import { t } from '@/lib/messages';
import { useTheme } from '@/lib/theme';
import './globals.css';

const geist = Geist({ variable: '--font-geist', subsets: ['latin', 'cyrillic'] });

/** Replaces the whole document when the root layout breaks, so it brings its own. */
export default function GlobalError({ retry }: { retry: () => void }) {
  const theme = useTheme();
  return (
    <html lang="en" data-theme={theme} className={`${geist.variable} antialiased`}>
      <head>
        <title>{t('failure.title')}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </head>
      <body>
        <div className="mx-auto flex min-h-dvh w-full max-w-column flex-col bg-ground">
          <ErrorScreen onRetry={retry} home={{ href: '/', label: t('failure.toStart') }} />
        </div>
      </body>
    </html>
  );
}
