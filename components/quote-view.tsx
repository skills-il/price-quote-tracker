'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useBook } from './book-provider';
import { Sheet } from './sheet';
import { WhatsApp } from './whatsapp';
import { heDate, nextNumber, type Quote } from '@/lib/book';
import { decide, extend, reminded, send, waited } from '@/lib/follow';
import { download } from '@/lib/download';
import { quotePdf } from '@/lib/draw';
import { followUp, offer } from '@/lib/message';
import { STATUS } from '@/lib/status';

export function QuoteView({ quote: q }: { quote: Quote }) {
  const { book, today, change, put, remove, say } = useBook();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [canShare, setCanShare] = useState(false);
  const { settings } = book;
  const draft = q.status === 'draft';
  const open = q.status === 'sent';
  const name = `quote-${q.number}.pdf`;
  const twin = book.quotes.some((x) => x.id !== q.id && x.number === q.number);

  useEffect(() => {
    // Known only in the browser. Mostly phones: their share sheet is how a file gets to WhatsApp.
    const probe = new File([''], 'x.pdf', { type: 'application/pdf' });
    setCanShare(matchMedia('(pointer: coarse)').matches && Boolean(navigator.canShare?.({ files: [probe] })));
  }, []);

  const markSent = () => change(q, send(q, today), `הצעה ${q.number} סומנה כנשלחה. נזכיר אם לא תגיע תשובה.`);
  const pdf = async (share: boolean) => {
    setBusy(true);
    setProblem('');
    try {
      const bytes = await quotePdf(q, settings, today);
      if (!share) return download(name, bytes, 'application/pdf');
      await navigator.share({ files: [new File([bytes], name, { type: 'application/pdf' })], title: `הצעת מחיר ${q.number}` });
      if (draft) markSent();
    } catch (e) {
      // Closing the share sheet is not a problem.
      if (!(e instanceof Error && e.name === 'AbortError')) setProblem('לא הצלחנו להכין את הקובץ. נסו שוב, או הדפיסו את הדף ובחרו שמירה כ-PDF.');
    } finally {
      setBusy(false);
    }
  };
  const copy = () => {
    const twinOf: Quote = { ...q, id: crypto.randomUUID(), number: nextNumber(book), status: 'draft', created: today, sentOn: null, validUntil: null, remindOn: null, decidedOn: null };
    put(twinOf);
    say(`נוצר עותק, הצעה ${twinOf.number}.`);
    router.push(`/quote?id=${encodeURIComponent(twinOf.id)}`);
  };

  return (
    <div className="quote">
      <Sheet quote={q} settings={settings} today={today} />
      <aside aria-label="מה עושים עם ההצעה">
        <p className="state" data-status={q.status}><strong>{STATUS[q.status]}</strong>
          {open && <span>{waited(q, today) === 0 ? 'נשלחה היום' : `נשלחה ב-${heDate(q.sentOn!)}`}{q.remindOn && q.remindOn > today && `. תזכורת ב-${heDate(q.remindOn)}`}</span>}
          {q.decidedOn && <span>{heDate(q.decidedOn)}</span>}
        </p>
        {!settings.business && <p className="hint">בהצעה עוד לא מופיע שם העסק. <Link href="/settings">הוספת פרטי העסק</Link></p>}
        {twin && <p className="error">יש עוד הצעה עם המספר {q.number}. אפשר לשנות אותו בעריכה.</p>}

        {(draft || open) && (
          <div className="stack">
            <h2>{draft ? 'שליחה ללקוח' : 'תזכורת ללקוח'}</h2>
            {canShare && <button type="button" className="primary" disabled={busy} onClick={() => pdf(true)}>שליחת ה-PDF</button>}
            {draft
              ? <WhatsApp phone={q.phone} text={offer(q, settings, today)} label="הודעה בוואטסאפ" onOpen={markSent} />
              : <WhatsApp phone={q.phone} text={followUp(q, settings, today)} label="הודעה בוואטסאפ" onOpen={() => change(q, reminded(q, today, settings.remindDays), 'נזכיר שוב אם לא תגיע תשובה.')} />}
            {draft && <button type="button" className="secondary" onClick={markSent}>כבר שלחתי, לסמן כנשלחה</button>}
          </div>
        )}
        {open && (
          <div className="stack">
            <h2>הגיעה תשובה?</h2>
            <div className="actions">
              <button type="button" className="secondary" onClick={() => change(q, decide(q, 'won', today), `הצעה ${q.number} אושרה.`)}>אושרה</button>
              <button type="button" className="secondary" onClick={() => change(q, decide(q, 'lost', today), `הצעה ${q.number} סומנה כלא אושרה.`)}>לא אושרה</button>
            </div>
            <button type="button" className="secondary" onClick={() => change(q, extend(q, today, settings.remindDays), 'התוקף הוארך. עדכנו גם את הלקוח.')}>הארכת התוקף ב-{q.validDays} יום</button>
          </div>
        )}
        <div className="stack">
          <h2>ההצעה עצמה</h2>
          <button type="button" className="secondary" disabled={busy} onClick={() => pdf(false)}>{busy ? 'מכינים…' : 'הורדת PDF'}</button>
          <div className="actions">
            <Link className="button secondary" href={`/quote?edit=${encodeURIComponent(q.id)}`}>עריכה</Link>
            <button type="button" className="secondary" onClick={copy}>שכפול</button>
            <button type="button" className="danger" onClick={() => { remove(q); router.push('/quotes'); }}>מחיקה</button>
          </div>
          {(q.status === 'won' || q.status === 'lost') && q.sentOn && <button type="button" className="secondary" onClick={() => change(q, { ...q, status: 'sent', decidedOn: null }, 'ההצעה חזרה לרשימת המחכות.')}>החזרה למחכות</button>}
        </div>
        <p role="alert" className="error">{problem}</p>
      </aside>
    </div>
  );
}
