'use client';

import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { createOwner } from '@/app/actions';
import { MIN_PASSWORD, type OwnerResult } from '@/lib/account';
import { database } from '@/lib/database';

const CREATE_ERRORS: Record<Exclude<OwnerResult, 'created'>, string> = {
  exists: 'לעותק הזה כבר יש בעלים. טענו את הדף מחדש והיכנסו עם החשבון שלכם.',
  'email-taken': 'כתובת המייל הזאת כבר רשומה ב-Supabase. מחקו אותה שם, תחת Authentication ואז Users, או השתמשו בכתובת אחרת.',
  'weak-password': `בחרו סיסמה של ${MIN_PASSWORD} תווים לפחות, שלא קל לנחש.`,
  'wrong-code': 'קוד ההקמה לא נכון. זה הקוד שבחרתם ב-Vercel. אפשר לראות אותו שם, בהגדרות הפרויקט, תחת Environment Variables.',
  'code-not-set': 'לעותק הזה אין קוד הקמה. ב-Vercel, בהגדרות הפרויקט, תחת Environment Variables, הוסיפו SETUP_CODE עם קוד שתבחרו, ופרסמו מחדש.',
  'code-too-short': 'קוד ההקמה שבחרתם קצר מדי. ב-Vercel, בהגדרות הפרויקט, תחת Environment Variables, החליפו את SETUP_CODE בקוד של 8 תווים לפחות, ופרסמו מחדש.',
  'not-configured': 'חסר המפתח הסודי של Supabase. הוסיפו אותו ב-Vercel ופרסמו מחדש.',
  failed: 'לא הצלחנו ליצור את החשבון. נסו שוב בעוד רגע.',
};

/** Returns an error to show, or null when the person is in. */
async function signIn(email: string, password: string): Promise<string | null> {
  const { error } = await (await database()).auth.signInWithPassword({ email, password });
  if (!error) return null;
  if (error.code === 'invalid_credentials') return 'המייל או הסיסמה לא נכונים.';
  if (error.status === 429) return 'היו יותר מדי ניסיונות. חכו כמה דקות ונסו שוב.';
  return 'הכניסה לא הצליחה. בדקו את החיבור לאינטרנט ונסו שוב.';
}

type Props = { title: string; children: ReactNode; button: string; busy: string; isNew: boolean; submit: (email: string, password: string, code: string) => Promise<string | null> };

function AccountForm({ title, children, button, busy, isNew, submit }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);

  const go = async (ev: FormEvent) => {
    ev.preventDefault();
    if (working) return;
    setError('');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('כתבו כתובת מייל מלאה, למשל name@example.com.');
      return emailRef.current?.focus();
    }
    setWorking(true);
    // On success the book opens and this form goes away.
    const problem = await submit(email.trim(), password, code).catch(() => CREATE_ERRORS.failed);
    setWorking(false);
    if (problem) setError(problem);
  };

  return (
    <form className="panel account" onSubmit={go} noValidate aria-labelledby="account-title">
      <h2 id="account-title">{title}</h2>
      {children}
      <div className="field">
        <label htmlFor="email">מייל</label>
        <input id="email" ref={emailRef} type="email" dir="ltr" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} aria-describedby="account-error" />
      </div>
      <div className="field">
        <label htmlFor="password">סיסמה</label>
        <input
          id="password" type="password" dir="ltr" autoComplete={isNew ? 'new-password' : 'current-password'} value={password}
          onChange={(e) => setPassword(e.target.value)} aria-describedby={isNew ? 'password-hint account-error' : 'account-error'}
        />
        {isNew && <p id="password-hint" className="hint">{MIN_PASSWORD} תווים לפחות. שמרו אותה במנהל סיסמאות: אין כאן איפוס במייל.</p>}
      </div>
      {isNew && (
        <div className="field">
          <label htmlFor="setup-code">קוד הקמה</label>
          <input id="setup-code" type="text" dir="ltr" autoComplete="off" autoCapitalize="none" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} aria-describedby="code-hint account-error" />
          <p id="code-hint" className="hint">הקוד שבחרתם כשהקמתם את העותק ב-Vercel. צריך אותו רק הפעם.</p>
        </div>
      )}
      <p id="account-error" className="error" role="alert">{error}</p>
      <button type="submit" className="primary" disabled={working}>{working ? busy : button}</button>
    </form>
  );
}

export function SignIn({ unsaved }: { unsaved: boolean }) {
  return (
    <AccountForm title="כניסה להצעות המחיר" button="כניסה" busy="נכנסים…" isNew={false} submit={signIn}>
      <p>ההצעות שמורות בחשבון, ונפתחות בכל מכשיר שנכנסים ממנו.</p>
      {unsaved && <p className="error">יש שינוי שעוד לא נשמר. היכנסו עם אותו חשבון כדי לשמור אותו. כניסה עם חשבון אחר תמחק אותו.</p>}
    </AccountForm>
  );
}

/** Only in a copy that has no owner yet. */
export function CreateOwner() {
  const create = async (email: string, password: string, code: string) => {
    const result = await createOwner(email, password, code);
    return result === 'created' ? signIn(email, password) : CREATE_ERRORS[result];
  };
  return (
    <AccountForm title="האפליקציה מוכנה. נשאר ליצור חשבון" button="יצירת החשבון" busy="יוצרים…" isNew submit={create}>
      <p>החשבון הזה הוא הבעלים של העותק, ואחריו אי אפשר להירשם.</p>
    </AccountForm>
  );
}
