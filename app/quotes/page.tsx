import type { Metadata } from 'next';
import { Suspense } from 'react';
import { BookGate } from '@/components/book-gate';
import { AllQuotes } from '@/components/all-quotes';

export const metadata: Metadata = { title: 'כל ההצעות, מעקב הצעות מחיר' };

export default function Page() {
  return (
    <>
      <header className="page-header"><h1>כל ההצעות</h1></header>
      <BookGate><Suspense><AllQuotes /></Suspense></BookGate>
    </>
  );
}
