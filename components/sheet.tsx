import { addDays, amounts, heDate, lineTotal, money, qtyText, type Quote, type Settings } from '@/lib/book';
import { vatRate } from '@/lib/vat';

/** The quote as the client sees it. The PDF (lib/draw.ts) says the same: change both together. */
export function Sheet({ quote: q, settings: s, today }: { quote: Quote; settings: Settings; today: string }) {
  const day = q.sentOn ?? today;
  const rate = vatRate(day);
  const sum = amounts(q, rate);
  return (
    <article className="sheet" aria-labelledby="sheet-title">
      <header>
        <div><h1 id="sheet-title">הצעת מחיר {q.number}</h1><p className="hint">{heDate(day)}</p></div>
        <div className="from">
          <strong><bdi>{s.business}</bdi></strong>
          {s.businessId && <span className="hint">ח.פ. / עוסק <bdi>{s.businessId}</bdi></span>}
          {s.phone && <span className="hint"><bdi dir="ltr">{s.phone}</bdi></span>}
        </div>
      </header>
      <p className="for"><strong>לכבוד <bdi>{q.client || 'הלקוח'}</bdi></strong>{q.address && <span className="hint"><bdi>{q.address}</bdi></span>}{q.phone && <span className="hint"><bdi dir="ltr">{q.phone}</bdi></span>}</p>
      {q.title && <p className="what">{q.title}</p>}
      <table>
        <caption className="unseen">מה כולל המחיר</caption>
        <thead><tr><th scope="col">פירוט</th><th scope="col">כמות</th><th scope="col">מחיר</th><th scope="col">סה״כ</th></tr></thead>
        <tbody>
          {q.lines.map((l, i) => <tr key={i}><th scope="row"><bdi>{l.name}</bdi></th><td>{qtyText(l.qty)}</td><td>{money(l.agorot)}</td><td>{money(lineTotal(l))}</td></tr>)}
        </tbody>
      </table>
      <dl className="sums">
        {sum.discount > 0 && <><dt>סכום השורות</dt><dd>{money(sum.lines)}</dd><dt>הנחה</dt><dd>{money(-Math.min(sum.discount, sum.lines))}</dd></>}
        {q.vat && <><dt>לפני מע״מ</dt><dd>{money(sum.net)}</dd><dt>מע״מ {rate}%</dt><dd>{money(sum.vat)}</dd></>}
        <dt className="total">סה״כ לתשלום</dt><dd className="total">{money(sum.total)}</dd>
      </dl>
      <p><strong>ההצעה בתוקף עד {heDate(q.validUntil ?? addDays(day, q.validDays))}.</strong></p>
      {[q.note, s.note].filter(Boolean).map((n, i) => <p key={i} className="lines">{n}</p>)}
      <p className="hint">הצעת מחיר בלבד. לא חשבונית ולא קבלה.</p>
    </article>
  );
}
