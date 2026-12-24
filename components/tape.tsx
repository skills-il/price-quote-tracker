import Link from 'next/link';
import type { CSSProperties } from 'react';
import { amounts, money, type Quote } from '@/lib/book';
import { toCall, waited } from '@/lib/follow';
import { place, spanOf } from '@/lib/track';
import { vatRate } from '@/lib/vat';

const at = (percent: number) => ({ '--at': `${percent}%` }) as CSSProperties;

/**
 * A tape measure of days. Every waiting quote sits where its wait has reached. Hidden from screen
 * readers: the lists under it say the same, with the same links.
 */
export function Tape({ quotes, today, validDays, remindDays }: { quotes: Quote[]; today: string; validDays: number; remindDays: number }) {
  const days = quotes.map((q) => waited(q, today));
  const span = spanOf(days, validDays);
  const total = (q: Quote) => amounts(q, vatRate(q.sentOn!)).total;
  const placed = place(quotes.map((q, i) => ({ id: q.id, days: days[i], first: toCall(q, today, remindDays) !== null, weight: total(q) })), span);
  const step = span > 30 ? 10 : 5;
  const numbers = Array.from({ length: Math.ceil(span / step) }, (_, i) => i * step);

  return (
    <div className="track" aria-hidden="true">
      {quotes.map((q, i) => {
        const p = placed[i];
        return (
          <Link
            key={q.id} href={`/quote?id=${encodeURIComponent(q.id)}`} tabIndex={-1} className="mark"
            data-call={toCall(q, today, remindDays) ? true : undefined} data-row={p.row ?? 'none'} data-back={p.from < p.at ? true : undefined}
            data-low={p.at > 94.6 ? true : undefined} data-named={p.named ? true : undefined} style={at(p.at)}
          >
            <span className="who"><bdi>{q.client || `הצעה ${q.number}`}</bdi> <span>{money(total(q))}</span></span>
          </Link>
        );
      })}
      <div className="tape" style={{ '--days': span } as CSSProperties}>
        {numbers.map((n) => <span key={n} style={at((n / span) * 100)}>{n}</span>)}
      </div>
      <div className="ends"><span>נשלחה היום</span><span>ימים בלי תשובה</span><span>{span === validDays ? `תוקף ההצעה, ${span} יום` : `${span} יום${Math.max(...days) > span ? ' ויותר' : ''}`}</span></div>
    </div>
  );
}
