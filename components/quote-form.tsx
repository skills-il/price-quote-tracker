'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useBook } from './book-provider';
import { addDays, amounts, lineTotal, MAX, money, nextNumber, parseAmount, parseQty, qtyText, type Line, type Quote } from '@/lib/book';
import { vatRate } from '@/lib/vat';

type Row = { key: string; name: string; qty: string; price: string };
type Form = { client: string; phone: string; address: string; title: string; number: string; rows: Row[]; discount: string; vat: boolean; validDays: string; note: string };

/** Forms that were left before saving, for as long as the page is open, and only for who wrote them. */
const left = new Map<string, Form>();
let owner = '';

const shekels = (agorot: number) => String(agorot / 100);
const row = (l?: Line): Row => ({ key: crypto.randomUUID(), name: l?.name ?? '', qty: l ? qtyText(l.qty) : '1', price: l ? String(l.agorot / 100) : '' });
const blank = (r: Row) => r.name.trim() === '' && r.price.trim() === '';
/** Null when the row can not be read. */
function read(r: Row): Line | null {
  const [qty, agorot] = [parseQty(r.qty), parseAmount(r.price)];
  return r.name.trim() && qty !== null && agorot !== null ? { name: r.name.trim(), qty, agorot } : null;
}

export function QuoteForm({ quote }: { quote: Quote | null }) {
  const { book, today, who, update, say } = useBook();
  if (owner !== who) { left.clear(); owner = who; }
  const router = useRouter();
  const key = quote?.id ?? 'new';
  const { settings } = book;
  const [resumed, setResumed] = useState(left.has(key));
  const fresh = (): Form => quote
    ? { client: quote.client, phone: quote.phone, address: quote.address, title: quote.title, number: String(quote.number), rows: quote.lines.length ? quote.lines.map(row) : [row()], discount: quote.discount ? shekels(quote.discount) : '',
        vat: quote.vat, validDays: String(quote.validDays), note: quote.note }
    : { client: '', phone: '', address: '', title: '', number: String(nextNumber(book)), rows: [row()], discount: '', vat: settings.vat, validDays: String(settings.validDays), note: '' };
  const [form, setForm] = useState<Form>(() => left.get(key) ?? fresh());
  const [checked, setChecked] = useState(false);
  const [dirty, setDirty] = useState(left.has(key));
  /** The line that was just added, so the cursor goes to it the moment it appears. */
  const [added, setAdded] = useState('');
  const formRef = useRef<HTMLFormElement>(null);

  // Always from the latest form, not the one this screen was drawn with: two changes can come together.
  const alter = (change: (f: Form) => Partial<Form>) => {
    setForm((f) => ({ ...f, ...change(f) }));
    setDirty(true);
  };
  const set = (change: Partial<Form>) => alter(() => change);
  const setRow = (k: string, change: Partial<Row>) => alter((f) => ({ rows: f.rows.map((r) => (r.key === k ? { ...r, ...change } : r)) }));

  const done = useRef(false);
  useEffect(() => { if (dirty && !done.current) left.set(key, form); }, [dirty, form, key]);
  const forget = () => { done.current = true; left.delete(key); };

  useEffect(() => {
    if (!dirty) return;
    const leaving = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', leaving);
    return () => window.removeEventListener('beforeunload', leaving);
  }, [dirty]);

  const used = form.rows.filter((r) => !blank(r));
  const lines = used.map(read);
  const discount = form.discount.trim() ? parseAmount(form.discount) : 0;
  const validDays = /^\d{1,3}$/.test(form.validDays) && Number(form.validDays) >= 1 && Number(form.validDays) <= MAX.days ? Number(form.validDays) : null;
  const number = /^\d{1,8}$/.test(form.number) && Number(form.number) >= 1 ? Number(form.number) : null;
  const good = lines.filter((l) => l !== null);
  const sum = amounts({ lines: good, discount: discount ?? 0, vat: form.vat }, vatRate(quote?.sentOn ?? today));

  const errors = {
    client: form.client.trim() ? '' : 'כתבו למי ההצעה.',
    lines: used.length ? '' : 'הוסיפו לפחות שורה אחת, עם פירוט ומחיר.',
    discount: discount === null ? 'כתבו סכום, למשל 200.' : discount > sum.lines && lines.every(Boolean) ? 'ההנחה גדולה מהסכום.' : '',
    validDays: validDays === null ? `כתבו מספר ימים, בין 1 ל-${MAX.days}.` : '',
    number: number === null ? 'כתבו מספר, למשל 1001.' : '',
  };

  const pickClient = (name: string) => {
    const known = book.clients.find((c) => c.name === name.trim());
    set({ client: name, ...(known && { phone: known.phone, address: known.address }) });
  };
  const pickItem = (r: Row, name: string) => {
    const known = book.items.find((i) => i.name === name.trim());
    setRow(r.key, { name, ...(known && { price: String(known.agorot / 100) }) });
  };

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    setChecked(true);
    if (Object.values(errors).some(Boolean) || lines.includes(null) || validDays === null || number === null || discount === null) {
      // After the errors are on the page.
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    const next: Quote = {
      ...(quote ?? { id: crypto.randomUUID(), status: 'draft', created: today, sentOn: null, validUntil: null, remindOn: null, decidedOn: null }),
      number, title: form.title.trim(), client: form.client.trim(), phone: form.phone.trim(), address: form.address.trim(),
      lines: good, discount, vat: form.vat, note: form.note.trim(), validDays,
    };
    if (quote?.sentOn && quote.validDays !== validDays) next.validUntil = addDays(quote.sentOn, validDays);
    update((b) => {
      const known = b.clients.find((c) => c.name === next.client);
      const client = { id: known?.id ?? crypto.randomUUID(), name: next.client, phone: next.phone || known?.phone || '', address: next.address || known?.address || '' };
      return { ...b, quotes: [...b.quotes.filter((q) => q.id !== next.id), next], clients: [...b.clients.filter((c) => c.id !== client.id), client] };
    });
    forget();
    say(quote ? 'השינוי נשמר.' : `הצעה ${next.number} נשמרה. עכשיו אפשר לשלוח אותה.`);
    router.push(`/quote?id=${encodeURIComponent(next.id)}`);
  };

  const field = (id: keyof typeof errors) => (checked && errors[id] ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } as const : {});
  const error = (id: keyof typeof errors) => checked && errors[id] && <p id={`${id}-error`} className="error">{errors[id]}</p>;

  return (
    <form ref={formRef} className="write" onSubmit={submit} noValidate aria-labelledby="form-title">
      <h1 id="form-title">{quote ? `עריכת הצעה ${quote.number}` : 'הצעה חדשה'}</h1>
      {quote && quote.status !== 'draft' && <p className="hint">ההצעה הזו כבר נשלחה. אחרי שינוי, שלחו ללקוח את הגרסה החדשה.</p>}
      {resumed && <p className="hint">המשכנו מהמקום שבו הפסקתם. <button type="button" className="link" onClick={() => { left.delete(key); setForm(fresh()); setDirty(false); setResumed(false); }}>להתחיל מחדש</button></p>}

      <fieldset className="panel">
        <legend>ללקוח</legend>
        <div className="grid">
          <div className="field">
            <label htmlFor="client">שם הלקוח</label>
            <input id="client" list="clients" autoComplete="off" maxLength={MAX.text} value={form.client} onChange={(e) => pickClient(e.target.value)} {...field('client')} />
            <datalist id="clients">{book.clients.map((c) => <option key={c.id} value={c.name} />)}</datalist>
            {error('client')}
          </div>
          <div className="field">
            <label htmlFor="phone">טלפון <span className="optional">(לוואטסאפ)</span></label>
            <input id="phone" type="tel" dir="ltr" autoComplete="off" maxLength={MAX.text} value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="address">כתובת <span className="optional">(לא חובה)</span></label>
            <input id="address" autoComplete="off" maxLength={MAX.text} value={form.address} onChange={(e) => set({ address: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="title">על מה ההצעה <span className="optional">(לא חובה)</span></label>
            <input id="title" autoComplete="off" maxLength={MAX.text} value={form.title} onChange={(e) => set({ title: e.target.value })} />
          </div>
        </div>
      </fieldset>

      <fieldset className="panel">
        <legend>מה כולל המחיר{form.vat && ', לפני מע״מ'}</legend>
        <ol className="items">
          {form.rows.map((r, i) => {
            const show = checked && !blank(r);
            const line = read(r);
            const none = checked && errors.lines && i === 0;
            const bad = { name: none || (show && !r.name.trim()), qty: show && parseQty(r.qty) === null, price: show && parseAmount(r.price) === null };
            const about = bad.name || bad.qty || bad.price ? `row-${r.key}` : undefined;
            return (
              <li key={r.key}>
                <div className="field name">
                  <label htmlFor={`name-${r.key}`}>פירוט<span className="unseen"> בשורה {i + 1}</span></label>
                  <input id={`name-${r.key}`} autoFocus={r.key === added} list="items" autoComplete="off" maxLength={MAX.text} value={r.name} aria-invalid={bad.name || undefined} aria-describedby={about} onChange={(e) => pickItem(r, e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor={`qty-${r.key}`}>כמות<span className="unseen"> בשורה {i + 1}</span></label>
                  <input id={`qty-${r.key}`} inputMode="decimal" dir="ltr" autoComplete="off" value={r.qty} aria-invalid={bad.qty || undefined} aria-describedby={about} onChange={(e) => setRow(r.key, { qty: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor={`price-${r.key}`}>מחיר בש״ח<span className="unseen"> בשורה {i + 1}</span></label>
                  <input id={`price-${r.key}`} inputMode="decimal" dir="ltr" autoComplete="off" value={r.price} aria-invalid={bad.price || undefined} aria-describedby={about} onChange={(e) => setRow(r.key, { price: e.target.value })} />
                </div>
                <output aria-label={`סכום שורה ${i + 1}`}>{line ? money(lineTotal(line)) : ''}</output>
                {form.rows.length > 1 && <button type="button" className="icon" aria-label={`הסרת שורה ${i + 1}`} title="הסרה" onClick={() => alter((f) => ({ rows: f.rows.filter((x) => x.key !== r.key) }))}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" /></svg></button>}
                {about && <p id={about} className="error">{none ? errors.lines : bad.name ? 'חסר פירוט.' : bad.qty ? 'כתבו כמות גדולה מאפס, למשל 1 או 2.5.' : 'כתבו מחיר, למשל 1,200 או 80.50.'}</p>}
              </li>
            );
          })}
        </ol>
        <datalist id="items">{book.items.map((i) => <option key={i.id} value={i.name} />)}</datalist>
        {form.rows.length < MAX.lines && <button type="button" className="secondary" onClick={() => {
          const next = row();
          alter((f) => ({ rows: [...f.rows, next] }));
          setAdded(next.key);
        }}>עוד שורה</button>}
      </fieldset>

      <fieldset className="panel">
        <legend>תנאים</legend>
        <div className="grid">
          <div className="field">
            <label htmlFor="discount">הנחה בש״ח <span className="optional">(לא חובה)</span></label>
            <input id="discount" inputMode="decimal" dir="ltr" autoComplete="off" value={form.discount} onChange={(e) => set({ discount: e.target.value })} {...field('discount')} />
            {error('discount')}
          </div>
          <div className="field">
            <label htmlFor="validDays">תוקף, בימים</label>
            <input id="validDays" inputMode="numeric" dir="ltr" autoComplete="off" value={form.validDays} onChange={(e) => set({ validDays: e.target.value })} {...field('validDays')} />
            {error('validDays')}
          </div>
          <div className="field">
            <label htmlFor="number">מספר ההצעה</label>
            <input id="number" inputMode="numeric" dir="ltr" autoComplete="off" value={form.number} onChange={(e) => set({ number: e.target.value })} {...field('number')} />
            {error('number')}
          </div>
        </div>
        <label className="check"><input type="checkbox" checked={form.vat} onChange={(e) => set({ vat: e.target.checked })} /><span>להוסיף מע״מ</span></label>
        <div className="field">
          <label htmlFor="note">הערה ללקוח <span className="optional">(לא חובה)</span></label>
          <textarea id="note" rows={3} maxLength={MAX.note} value={form.note} onChange={(e) => set({ note: e.target.value })} />
        </div>
      </fieldset>

      <div className="finish">
        <p>סה״כ <strong>{money(sum.total)}</strong>{form.vat && <span className="hint"> כולל {money(sum.vat)} מע״מ</span>}</p>
        <div className="actions">
          <button type="submit" className="primary">{quote ? 'שמירת השינוי' : 'שמירת ההצעה'}</button>
          <Link className="button secondary" href={quote ? `/quote?id=${encodeURIComponent(quote.id)}` : '/'} onClick={forget}>ביטול</Link>
        </div>
      </div>
    </form>
  );
}
