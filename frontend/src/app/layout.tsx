import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import { AppSetup } from '@/components/AppSetup';
import { t } from '@/lib/messages';
import { APP_ORIGIN } from '@/lib/origins';
import { SESSION_SCRIPT } from '@/lib/session-script';
import { SITE_METADATA } from '@/lib/site-metadata';
import { THEME_SCRIPT } from '@/lib/theme-script';
import './globals.css';

const geist = Geist({ variable: '--font-geist', subsets: ['latin', 'cyrillic'] });

// The browser reads theme-color before any CSS, so this repeats the light --ground from globals.css.
const THEME_COLOR = '#F7F3EB';

export const metadata: Metadata = {
  // Chat apps only follow absolute addresses, such as the preview image's.
  metadataBase: new URL(APP_ORIGIN),
  ...SITE_METADATA,
  applicationName: t('app.name'),
  // The default status bar stays above the page, so its dark text never lies on a dark ground.
  appleWebApp: { capable: true, title: t('app.name'), statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: THEME_COLOR,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // The scripts below may add data attributes before React takes over.
    <html lang="en" className={`${geist.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SESSION_SCRIPT }} />
      </head>
      <body>
        <AppSetup />
        <div className="mx-auto flex min-h-dvh w-full max-w-column flex-col bg-ground ring-1 ring-line">
          {children}
        </div>
      </body>
    </html>
  );
}
