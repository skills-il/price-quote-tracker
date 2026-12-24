import type { Metadata } from 'next';
import { BookGate } from '@/components/book-gate';
import { ClientsAndPrices } from '@/components/records';

export const metadata: Metadata = { title: 'לקוחות ומחירון, מעקב הצעות מחיר' };

export default function Page() {
  return (
    <>
      <header className="page-header"><h1>לקוחות ומחירון</h1></header>
      <BookGate><ClientsAndPrices /></BookGate>
    </>
  );
}
