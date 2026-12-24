'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useBook, useStore } from './book-provider';
import { emptyBook, heDate, isEmpty, MAX, parseBook, type Book } from '@/lib/book';
import { HAS_DATABASE } from '@/lib/database';
import { DEMO_MODE } from '@/lib/demo';
import { download } from '@/lib/download';
import { vatRate, vatSource } from '@/lib/vat';

const count = (b: Book) => `הצעות: ${b.quotes.length}, לקוחות: ${b.clients.length}, פריטים במחירון: ${b.items.length}`;

function Details() {
  const { book, today, update, say } = useBook();
  const s = book.settings;
  const [form, setForm] = useState({ business: s.business, businessId: s.businessId, phone: s.phone, note: s.note, vat: s.vat, validDays: String(s.validDays), remindDays: String(s.remindDays) });
  const [error, setError] = useState('');
  const text = (key: 'business' | 'businessId' | 'phone' | 'validDays' | 'remindDays') => ({ id: key, value: form[key], onChange: (e: ChangeEvent<HTMLInputElement>) => { const value = e.target.value; setForm((f) => ({ ...f, [key]: value })); } });
  const days = (v: string) => (/^\d{1,3}$/.test(v) && Number(v) >= 1 && Number(v) <= MAX.days ? Number(v) : null);

  const save = (ev: FormEvent) => {
    ev.preventDefault();
    const [validDays, remindDays] = [days(form.validDays), days(form.remindDays)];
    if (validDays === null || remindDays === null) {
      setError(`כתבו מספר ימים, בין 1 ל-${MAX.days}.`);
      return document.getElementById(validDays === null ? 'validDays' : 'remindDays')?.focus();
    }
    setError('');
    update((b) => ({ ...b, settings: { ...b.settings, business: form.business.trim(), businessId: form.businessId.trim(), phone: form.phone.trim(), note: form.note.trim(), vat: form.vat, validDays, remindDays } }));
    say('ההגדרות נשמרו. הן חלות על הצעות חדשות.');
  };
  const wrong = (key: 'validDays' | 'remindDays') => (error && days(form[key]) === null ? { 'aria-invalid': true, 'aria-describedby': 'days-error' } as const : {});

  return (
    <form className="panel wide" onSubmit={save} noValidate aria-labelledby="details-title">
      <h2 id="details-title">מה מופיע בהצעה</h2>
      <div className="grid">
        <div className="field"><label htmlFor="business">שם העסק</label><input maxLength={MAX.text} autoComplete="organization" {...text('business')} /></div>
        <div className="field"><label htmlFor="businessId">מספר עוסק או ח.פ.</label><input maxLength={MAX.text} dir="ltr" autoComplete="off" {...text('businessId')} /></div>
        <div className="field"><label htmlFor="phone">טלפון של העסק</label><input type="tel" maxLength={MAX.text} dir="ltr" autoComplete="tel" {...text('phone')} /></div>
        <div className="field"><label htmlFor="validDays">תוקף של הצעה, בימים</label><input inputMode="numeric" dir="ltr" {...text('validDays')} {...wrong('validDays')} /></div>
        <div className="field"><label htmlFor="remindDays">להזכיר להתקשר אחרי, בימים</label><input inputMode="numeric" dir="ltr" {...text('remindDays')} {...wrong('remindDays')} /></div>
      </div>
      {error && <p id="days-error" className="error">{error}</p>}
      <div className="field">
        <label htmlFor="footer">טקסט קבוע בסוף כל הצעה <span className="optional">(לא חובה)</span></label>
        <textarea id="footer" rows={3} maxLength={MAX.note} value={form.note} onChange={(e) => { const note = e.target.value; setForm((f) => ({ ...f, note })); }} />
      </div>
      <label className="check"><input type="checkbox" checked={form.vat} onChange={(e) => { const vat = e.target.checked; setForm((f) => ({ ...f, vat })); }} /><span>להוסיף מע״מ להצעות חדשות. עוסק פטור? בטלו את הסימון.</span></label>
      <p className="hint">שיעור המע״מ בהצעות הוא {vatRate(today)}%. <a href={vatSource(today)}>המקור</a></p>
      <button type="submit" className="primary">שמירת ההגדרות</button>
    </form>
  );
}

export function SettingsPanels() {
  const { book, today, update, replace, say } = useBook();
  const { account, unsaved } = useStore();
  const [incoming, setIncoming] = useState<Book | null>(null);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  const save = () => {
    const next = { ...book, settings: { ...book.settings, lastBackup: today } };
    download(`price-quotes-backup-${today}.json`, JSON.stringify(next, null, 2), 'application/json');
    update((b) => ({ ...b, settings: { ...b.settings, lastBackup: today } }));
    say('הגיבוי ירד למכשיר שלכם.');
  };
  const read = async (ev: ChangeEvent<HTMLInputElement>) => {
    const picked = ev.target.files?.[0];
    ev.target.value = '';
    if (!picked) return;
    const parsed = parseBook(await picked.text());
    setIncoming(parsed);
    setError(parsed ? '' : 'הקובץ הזה אינו גיבוי של האפליקציה. בחרו קובץ שהורדתם מכאן, ששמו מתחיל ב-price-quotes-backup.');
  };
  const swap = (next: Book, text: string) => {
    replace(next);
    say(text);
    setIncoming(null);
    setClearing(false);
    setVersion(version + 1);
  };

  return (
    <div className="panels">
      <Details key={version} />
      <section className="panel" aria-labelledby="save-title">
        <h2 id="save-title">גיבוי</h2>
        <p>
          {DEMO_MODE ? 'בעותק משלכם ההצעות נשמרות, ואפשר להוריד מכאן גיבוי של הכול. כאן בהדגמה שום דבר לא נשמר.' : HAS_DATABASE
            ? 'ההצעות שמורות במסד הנתונים שלכם. במסלול החינמי Supabase לא נותן גיבויים להורדה, אז הורידו גיבוי מכאן פעם בחודש.'
            : 'ההצעות נמצאות רק בדפדפן הזה. אם תמחקו את נתוני הגלישה או תחליפו מכשיר, הן ייעלמו. הורידו גיבוי פעם בחודש ושמרו אותו במקום אחר.'}
        </p>
        <p className="hint">{book.settings.lastBackup ? `הגיבוי האחרון ירד ב-${heDate(book.settings.lastBackup)}.` : 'עוד לא הורדתם גיבוי.'}</p>
        <button type="button" className="primary" onClick={save}>הורדת גיבוי</button>
      </section>
      <section className="panel" aria-labelledby="load-title">
        <h2 id="load-title">שחזור מגיבוי</h2>
        <p>הקובץ יחליף את כל מה שיש עכשיו באפליקציה.</p>
        <input id="file" type="file" className="file" accept="application/json,.json" onChange={read} aria-describedby={error ? 'file-error' : undefined} />
        <label htmlFor="file" className="button secondary">בחירת קובץ גיבוי</label>
        {error && <p id="file-error" className="error" role="alert">{error}</p>}
        {incoming && (
          <div className="confirm" role="group" aria-label="אישור שחזור">
            <p>בקובץ יש {count(incoming)}. מה שיש עכשיו יימחק ({count(book)}).</p>
            <div className="actions">
              <button type="button" className="danger" onClick={() => swap(incoming, 'הגיבוי שוחזר.')}>החלפת הכול</button>
              <button type="button" className="secondary" onClick={() => setIncoming(null)}>ביטול</button>
            </div>
          </div>
        )}
      </section>
      <section className="panel" aria-labelledby="clear-title">
        <h2 id="clear-title">מחיקת הכול</h2>
        {clearing ? (
          <div className="confirm" role="group" aria-label="אישור מחיקה">
            <p>כל ההצעות, הלקוחות, המחירון וההגדרות יימחקו {DEMO_MODE ? 'מההדגמה' : HAS_DATABASE ? 'ממסד הנתונים, בכל המכשירים' : 'מהדפדפן הזה'}. אי אפשר לבטל.</p>
            <div className="actions">
              <button type="button" className="danger" onClick={() => swap(emptyBook(), 'הכול נמחק.')}>כן, למחוק הכול</button>
              <button type="button" className="secondary" onClick={() => setClearing(false)}>ביטול</button>
            </div>
          </div>
        ) : (
          <button type="button" className="secondary" disabled={isEmpty(book)} onClick={() => setClearing(true)}>מחיקת כל הנתונים</button>
        )}
        {DEMO_MODE && <p className="hint">בגרסת ההדגמה הנתונים לדוגמה חוזרים כשטוענים את הדף מחדש.</p>}
      </section>
      {account && (
        <section className="panel" aria-labelledby="account-title">
          <h2 id="account-title">החשבון</h2>
          <p>נכנסתם עם <bdi>{account.email}</bdi>.</p>
          <button type="button" className="secondary" disabled={unsaved} onClick={account.signOut}>יציאה</button>
          {unsaved && <p className="hint">אפשר לצאת אחרי שהשינוי האחרון יישמר.</p>}
        </section>
      )}
    </div>
  );
}
