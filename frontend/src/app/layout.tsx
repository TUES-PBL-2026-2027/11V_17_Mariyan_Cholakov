import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import { AppSetup } from '@/components/AppSetup';
import { t } from '@/lib/messages';
import { THEME_SCRIPT } from '@/lib/theme-script';
import './globals.css';

const geist = Geist({ variable: '--font-geist', subsets: ['latin', 'cyrillic'] });

// The browser reads theme-color before any CSS, so this repeats the light --ground from globals.css.
const THEME_COLOR = '#F7F3EB';

export const metadata: Metadata = {
  title: t('app.name'),
  description: t('app.description'),
};

export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: THEME_COLOR,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // The script below may add data-theme before React takes over.
    <html lang="en" className={`${geist.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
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
