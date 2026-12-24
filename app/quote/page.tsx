import type { Metadata } from 'next';
import { Suspense } from 'react';
import { BookGate } from '@/components/book-gate';
import { QuotePage } from '@/components/quote-page';

export const metadata: Metadata = { title: 'הצעת מחיר, מעקב הצעות מחיר' };

export default function Page() {
  return (
    <BookGate><Suspense><QuotePage /></Suspense></BookGate>
  );
}
