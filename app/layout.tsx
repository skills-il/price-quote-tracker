import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { DemoBanner } from '@/components/demo-banner';
import { BookProvider } from '@/components/book-provider';
import { Nav } from '@/components/nav';
import '@fontsource/ibm-plex-sans-hebrew/400.css';
import '@fontsource/ibm-plex-sans-hebrew/600.css';
import '@fontsource/ibm-plex-sans-hebrew/700.css';
import '@fontsource/karantina/700.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'מעקב הצעות מחיר',
  description: 'כותבים הצעות מחיר, שולחים, ורואים למי כדאי להתקשר היום.',
};

// Hebrew, right to left, by default. The Skills IL validator requires this exact <html> tag.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <body>
        <a className="skip-link" href="#main">דילוג לתוכן</a>
        <DemoBanner />
        <Nav />
        <main id="main"><BookProvider>{children}</BookProvider></main>
        <footer className="site-footer">
          <Link href="/accessibility">הצהרת נגישות</Link>
        </footer>
      </body>
    </html>
  );
}
