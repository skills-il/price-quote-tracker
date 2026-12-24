'use client';

import Link from 'next/link';
import { useBook } from './book-provider';
import { WhatsApp } from './whatsapp';
import { addDays, amounts, heDate, money, type Quote } from '@/lib/book';
import { decide, extend, nextCall, reminded, toCall, waited, waiting, type Reason } from '@/lib/follow';
import { followUp, waNumber } from '@/lib/message';
import { vatRate } from '@/lib/vat';

const LATER = 3;
const days = (n: number) => (n === 0 ? 'היום' : n === 1 ? 'יום אחד' : n === 2 ? 'יומיים' : `${n} ימים`);
const total = (q: Quote) => amounts(q, vatRate(q.sentOn!)).total;
const nameOf = (q: Quote) => q.client || `הצעה ${q.number}`;

function title(calls: Quote[], count: number) {
  if (count === 0) return 'אין הצעות שמחכות לתשובה';
  if (calls.length === 0) return 'היום אין למי להתקשר';
  if (calls.length === 1) return <>היום כדאי להתקשר אל <bdi>{nameOf(calls[0])}</bdi></>;
  return `היום כדאי להתקשר ${calls.length === 2 ? 'לשניים' : calls.length === 3 ? 'לשלושה' : `ל-${calls.length} לקוחות`}`;
}

function reason({ why, days: n }: Reason, q: Quote) {
  if (why === 'expired') return `התוקף נגמר ב-${heDate(q.validUntil!)}, ועוד אין תשובה.`;
  if (why === 'ending') return n === 0 ? 'התוקף נגמר היום.' : `התוקף נגמר בעוד ${days(n)}, ב-${heDate(q.validUntil!)}.`;
  return 'הגיע הזמן להזכיר.';
}

/** How long a quote has waited, in words. Yellow when it needs a call today. */
function Wait({ days: n, call }: { days: number; call?: boolean }) {
  return (
    <p className="wait" data-call={call || undefined}>
      {n === 0 ? <>נשלחה <b className="word">היום</b></> : <>מחכה <b>{n}</b> {n === 1 ? 'יום' : 'ימים'}</>}
    </p>
  );
}

export function Home() {
  const { book, today, change } = useBook();
  const { remindDays } = book.settings;
  const open = waiting(book.quotes);
  const why = new Map(open.map((q) => [q.id, toCall(q, today, remindDays)]));
  const calls = open.filter((q) => why.get(q.id)).sort((a, b) => a.validUntil!.localeCompare(b.validUntil!));
  const rest = open.filter((q) => !why.get(q.id));
  const drafts = book.quotes.filter((q) => q.status === 'draft').length;
  const won = book.quotes.filter((q) => q.status === 'won' && q.decidedOn?.slice(0, 7) === today.slice(0, 7));

  if (book.quotes.length === 0) {
    return (
      <section className="first">
        <h2 className="answer">נכתוב את ההצעה הראשונה</h2>
        <p>כותבים הצעת מחיר, שולחים אותה ללקוח, והאפליקציה מזכירה לכם להתקשר אם לא הגיעה תשובה.</p>
        <div className="actions">
          <Link className="button primary" href="/quote?edit=new">הצעה חדשה</Link>
          {!book.settings.business && <Link className="button secondary" href="/settings">קודם פרטי העסק</Link>}
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="top" aria-labelledby="answer">
        <div>
          <h2 id="answer" className="answer">{title(calls, open.length)}</h2>
          {open.length > 0 && <p>{open.length === 1 ? 'הצעה אחת מחכה לתשובה' : `${open.length} הצעות מחכות לתשובה, ביחד`} <strong className="sum">{money(open.reduce((s, q) => s + total(q), 0))}</strong>.</p>}
        </div>
        <Link className="button primary new" href="/quote?edit=new">הצעה חדשה</Link>
      </section>

      <div className="waits">
        {calls.length > 0 && (
          <section aria-labelledby="calls">
            <h2 id="calls">להתקשר היום</h2>
            <ul className="calls">
              {calls.map((q) => {
                const r = why.get(q.id)!;
                const phone = waNumber(q.phone);
                const next = reminded(q, today, remindDays);
                return (
                  <li key={q.id}>
                    <Wait days={waited(q, today)} call />
                    <div>
                      <h3><Link href={`/quote?id=${encodeURIComponent(q.id)}`}><bdi>{nameOf(q)}</bdi></Link> <span>{money(total(q))}</span></h3>
                      <p>{reason(r, q)} {q.title && <bdi>{q.title}</bdi>}</p>
                      <div className="actions">
                        <WhatsApp phone={q.phone} text={followUp(q, book.settings, today)} label="הודעה בוואטסאפ" onOpen={() => change(q, next, `נזכיר שוב לגבי ${nameOf(q)} ב-${heDate(next.remindOn!)}.`)} />
                        {phone && <a className="button secondary" href={`tel:+${phone}`}>חיוג</a>}
                        <button type="button" className="secondary" onClick={() => change(q, decide(q, 'won', today), `הצעה ${q.number} אושרה.`)}>אושרה</button>
                        <button type="button" className="secondary" onClick={() => change(q, decide(q, 'lost', today), `הצעה ${q.number} סומנה כלא אושרה.`)}>לא אושרה</button>
                        {r.why === 'quiet'
                          ? <button type="button" className="secondary" onClick={() => change(q, reminded(q, today, LATER), `נזכיר ב-${heDate(reminded(q, today, LATER).remindOn!)}.`)}>להזכיר בעוד {LATER} ימים</button>
                          : <button type="button" className="secondary" onClick={() => change(q, extend(q, today, remindDays), `התוקף הוארך עד ${heDate(addDays(today, q.validDays))}. עדכנו גם את הלקוח.`)}>הארכה ב-{q.validDays} יום</button>}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {(rest.length > 0 || open.length === 0) && (
          <section aria-labelledby="rest">
            <h2 id="rest">{calls.length > 0 ? 'עוד מחכות לתשובה' : 'מחכות לתשובה'}</h2>
            {open.length === 0 && <p className="hint">שלחתם הצעה? פתחו אותה וסמנו שנשלחה, והיא תופיע כאן.</p>}
            <ul className="later">
              {rest.map((q) => (
                <li key={q.id}>
                  <Wait days={waited(q, today)} />
                  <div>
                    <h3><Link href={`/quote?id=${encodeURIComponent(q.id)}`}><bdi>{nameOf(q)}</bdi></Link> <span>{money(total(q))}</span></h3>
                    <p>נזכיר ב-{heDate(nextCall(q, remindDays))}. {q.title && <bdi>{q.title}</bdi>}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        <ul className="tally">
          {won.length > 0 && <li><Link href="/quotes?status=won"><span><strong className="good">{won.length === 1 ? 'אחת אושרה' : `${won.length} אושרו`} החודש</strong>, {money(won.reduce((s, q) => s + total(q), 0))}</span></Link></li>}
          {drafts > 0 && <li><Link href="/quotes?status=draft">{drafts === 1 ? 'טיוטה אחת שעוד לא נשלחה' : `${drafts} טיוטות שעוד לא נשלחו`}</Link></li>}
        </ul>
      </div>
    </>
  );
}
