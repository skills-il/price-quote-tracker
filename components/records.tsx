'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import { useBook } from './book-provider';
import { MAX, money, parseAmount, type Client, type Item } from '@/lib/book';

type Field = { key: string; label: string; ltr?: boolean; required?: string };
type Props<T extends { id: string }> = {
  title: string; intro: string; add: string; empty: string; fields: Field[]; rows: T[];
  show: (r: T) => { name: string; detail: string };
  toText: (r: T) => Record<string, string>;
  /** An error, or the record to save. */
  read: (text: Record<string, string>, id: string) => T | { error: string; field: string };
  save: (rows: T[]) => void;
};

function Records<T extends { id: string }>({ title, intro, add, empty, fields, rows, show, toText, read, save }: Props<T>) {
  const { say } = useBook();
  const base = useId();
  const blank = Object.fromEntries(fields.map((f) => [f.key, '']));
  const [editing, setEditing] = useState<string | null>(null);
  const [text, setText] = useState<Record<string, string>>(blank);
  const [error, setError] = useState<{ error: string; field: string } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const focus = (key: string) => formRef.current?.querySelector<HTMLInputElement>(`[name="${key}"]`)?.focus();
  const close = () => { setEditing(null); setText(blank); setError(null); };

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const next = read(text, editing ?? crypto.randomUUID());
    if ('error' in next) { setError(next); return focus(next.field); }
    save([...rows.filter((r) => r.id !== next.id), next]);
    say(`${show(next).name} נשמר.`);
    close();
    focus(fields[0].key);
  };
  const sorted = [...rows].sort((a, b) => show(a).name.localeCompare(show(b).name, 'he'));

  return (
    <section aria-labelledby={`${base}-title`}>
      <h2 id={`${base}-title`}>{title}</h2>
      <p>{intro}</p>
      <form ref={formRef} className="panel" onSubmit={submit} noValidate aria-label={editing ? 'עריכה' : add}>
        <div className="grid">
          {fields.map((f) => (
            <div className="field" key={f.key}>
              <label htmlFor={`${base}-${f.key}`}>{f.label}</label>
              <input
                id={`${base}-${f.key}`} name={f.key} autoComplete="off" maxLength={MAX.text} dir={f.ltr ? 'ltr' : undefined} value={text[f.key]}
                aria-invalid={error?.field === f.key || undefined} aria-describedby={error?.field === f.key ? `${base}-error` : undefined}
                onChange={(e) => { const value = e.target.value; setText((t) => ({ ...t, [f.key]: value })); }}
              />
            </div>
          ))}
        </div>
        {error && <p id={`${base}-error`} className="error">{error.error}</p>}
        <div className="actions">
          <button type="submit" className="primary">{editing ? 'שמירה' : add}</button>
          {editing && <button type="button" className="secondary" onClick={close}>ביטול</button>}
        </div>
      </form>
      {rows.length === 0 && <p className="hint">{empty}</p>}
      <ul className="records">
        {sorted.map((r) => {
          const { name, detail } = show(r);
          return (
            <li key={r.id}>
              <span><bdi>{name}</bdi>{detail && <span className="hint"><bdi>{detail}</bdi></span>}</span>
              <button type="button" className="icon" title="עריכה" aria-label={`עריכה, ${name}`} onClick={() => { setEditing(r.id); setText(toText(r)); setError(null); focus(fields[0].key); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" /></svg></button>
              <button type="button" className="icon" title="מחיקה" aria-label={`מחיקה, ${name}`} onClick={() => { save(rows.filter((x) => x.id !== r.id)); if (editing === r.id) close(); say(`${name} נמחק. הצעות שכבר נכתבו לא משתנות.`, () => save(rows)); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" /></svg></button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ClientsAndPrices() {
  const { book, update } = useBook();
  return (
    <div className="columns even">
      <Records<Client>
        title="לקוחות" intro="לקוח נוסף לכאן לבד כשכותבים לו הצעה." add="הוספת לקוח" empty="עוד אין לקוחות." rows={book.clients}
        fields={[{ key: 'name', label: 'שם הלקוח' }, { key: 'phone', label: 'טלפון', ltr: true }, { key: 'address', label: 'כתובת' }]}
        show={(c) => ({ name: c.name, detail: [c.phone, c.address].filter(Boolean).join(', ') })}
        toText={({ name, phone, address }) => ({ name, phone, address })}
        read={(t, id) => (t.name.trim() ? { id, name: t.name.trim(), phone: t.phone.trim(), address: t.address.trim() } : { error: 'כתבו את שם הלקוח.', field: 'name' })}
        save={(clients) => update((b) => ({ ...b, clients }))}
      />
      <Records<Item>
        title="מחירון" intro="מה שחוזר אצלכם מהצעה להצעה. כשתכתבו את השם בהצעה, המחיר יתמלא לבד." add="הוספה למחירון" empty="עוד אין פריטים במחירון." rows={book.items}
        fields={[{ key: 'name', label: 'עבודה או מוצר' }, { key: 'price', label: 'מחיר בש״ח, לפני מע״מ', ltr: true }]}
        show={(i) => ({ name: i.name, detail: money(i.agorot) })}
        toText={(i) => ({ name: i.name, price: String(i.agorot / 100) })}
        read={(t, id) => {
          const agorot = parseAmount(t.price);
          if (!t.name.trim()) return { error: 'כתבו מה העבודה או המוצר.', field: 'name' };
          return agorot === null ? { error: 'כתבו מחיר, למשל 1,200 או 80.50.', field: 'price' } : { id, name: t.name.trim(), agorot };
        }}
        save={(items) => update((b) => ({ ...b, items }))}
      />
    </div>
  );
}
