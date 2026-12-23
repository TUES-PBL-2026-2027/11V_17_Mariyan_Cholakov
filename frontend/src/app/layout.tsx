import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import { t } from '@/lib/messages';
import './globals.css';

const geist = Geist({ variable: '--font-geist', subsets: ['latin', 'cyrillic'] });

// The browser reads theme-color before any CSS, so these repeat --ground from globals.css.
const THEME_COLOR = { light: '#F7F3EB', dark: '#15130F' };

export const metadata: Metadata = {
  title: t('app.name'),
  description: t('app.description'),
};

export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: THEME_COLOR.light },
    { media: '(prefers-color-scheme: dark)', color: THEME_COLOR.dark },
  ],
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geist.variable} antialiased`}>
      <body>
        <div className="mx-auto flex min-h-dvh w-full max-w-column flex-col bg-ground ring-1 ring-line">
          {children}
        </div>
      </body>
    </html>
  );
}
