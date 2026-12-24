'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useBook } from './book-provider';
import { amounts, heDate, money, type Status } from '@/lib/book';
import { STATUS } from '@/lib/status';
import { vatRate } from '@/lib/vat';

const FILTERS = ['all', 'draft', 'sent', 'won', 'lost'] as const;
type Filter = (typeof FILTERS)[number];

export function AllQuotes() {
  const { book, today } = useBook();
  const asked = useSearchParams().get('status') as Filter;
  const [filter, setFilter] = useState<Filter>(FILTERS.includes(asked) ? asked : 'all');
  const [search, setSearch] = useState('');

  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = book.quotes
    .filter((q) => filter === 'all' || q.status === filter)
    .filter((q) => { const text = [q.number, q.client, q.title, q.phone].join(' ').toLowerCase(); return words.every((w) => text.includes(w)); })
    .sort((a, b) => b.number - a.number || b.created.localeCompare(a.created));
  const count = (s: Status) => book.quotes.filter((q) => q.status === s).length;

  return (
    <>
      <div className="filters">
        <div className="field">
          <label htmlFor="search">חיפוש</label>
          <input id="search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="status">מה להציג</label>
          <select id="status" value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
            {FILTERS.map((f) => <option key={f} value={f}>{f === 'all' ? `הכול (${book.quotes.length})` : `${STATUS[f]} (${count(f)})`}</option>)}
          </select>
        </div>
        <Link className="button primary" href="/quote?edit=new">הצעה חדשה</Link>
      </div>
      <p role="status" className="hint">{found.length === 0 ? (book.quotes.length === 0 ? 'עוד לא כתבתם הצעות.' : 'לא מצאנו הצעות כאלה.') : found.length === 1 ? 'הצעה אחת' : `${found.length} הצעות`}</p>
      <ul className="rows">
        {found.map((q) => (
          <li key={q.id}>
            <Link href={`/quote?id=${encodeURIComponent(q.id)}`}>
              <span className="number">{q.number}</span>
              <span><bdi>{q.client}</bdi>{q.title && <span className="hint"><bdi>{q.title}</bdi></span>}</span>
              <span className="state" data-status={q.status}><strong>{STATUS[q.status]}</strong><span className="hint">{heDate(q.decidedOn ?? q.sentOn ?? q.created)}</span></span>
              <strong>{money(amounts(q, vatRate(q.sentOn ?? today)).total)}</strong>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
