'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useBook } from './book-provider';
import { QuoteForm } from './quote-form';
import { QuoteView } from './quote-view';

/** /quote?id=... shows a quote, /quote?edit=... edits it, and /quote?edit=new starts one. */
export function QuotePage() {
  const { book } = useBook();
  const params = useSearchParams();
  const edit = params.get('edit');
  if (edit === 'new') return <QuoteForm key="new" quote={null} />;
  const quote = book.quotes.find((q) => q.id === (edit ?? params.get('id')));
  if (!quote) {
    return (
      <section className="first">
        <h1>ההצעה הזו לא נמצאת</h1>
        <p>אולי היא נמחקה, או שהקישור שייך לעותק אחר.</p>
        <Link className="button primary" href="/quotes">לכל ההצעות</Link>
      </section>
    );
  }
  return edit ? <QuoteForm key={quote.id} quote={quote} /> : <QuoteView key={quote.id} quote={quote} />;
}
