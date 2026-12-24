import type { Metadata } from 'next';
import { BookGate } from '@/components/book-gate';
import { SettingsPanels } from '@/components/settings';

export const metadata: Metadata = { title: 'הגדרות, מעקב הצעות מחיר' };

export default function Page() {
  return (
    <>
      <header className="page-header"><h1>הגדרות</h1></header>
      <BookGate><SettingsPanels /></BookGate>
    </>
  );
}
