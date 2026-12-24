'use client';

import type { ReactNode } from 'react';
import { CreateOwner, SignIn } from './account-forms';
import { Notice, useStore } from './book-provider';
import { HAS_DATABASE } from '@/lib/database';

/** Shows its children once the book is open. The page's title and legal notice stay outside it. */
export function BookGate({ children }: { children: ReactNode }) {
  const { book, closed, today, unsaved, retry, account } = useStore();
  const again = <button type="button" className="primary" onClick={retry}>ניסיון נוסף</button>;

  switch (closed?.why) {
    case 'sign-in':
      return <SignIn unsaved={unsaved} />;
    case 'create-owner':
      return <CreateOwner />;
    case 'damaged':
      return (
        <section className="panel" role="alert">
          <h2>לא הצלחנו לקרוא את ההצעות</h2>
          <p>הנתונים בדפדפן נפגעו, ולכן לא שינינו בהם כלום. העתיקו אותם לפני שמנסים משהו אחר.</p>
          <label htmlFor="damaged">הנתונים כפי שנשמרו</label>
          <textarea id="damaged" readOnly dir="ltr" rows={8} value={closed.raw} />
        </section>
      );
    case 'not-member':
      return (
        <section className="panel" role="alert">
          <h2>לחשבון הזה אין גישה להצעות</h2>
          <p>נכנסתם עם <bdi>{account?.email}</bdi>. רק מי שהקים את העותק הזה יכול להשתמש בו.</p>
          <button type="button" className="primary" onClick={() => account?.signOut()}>כניסה עם חשבון אחר</button>
        </section>
      );
    case 'not-configured':
      return (
        <section className="panel" role="alert">
          <h2>חסרה הגדרה אחת</h2>
          <p>
            האפליקציה מחוברת ל-Supabase, אבל חסר לה המפתח הסודי. ב-Vercel, תחת Settings ואז Environment Variables,
            הוסיפו את <bdi dir="ltr">SUPABASE_SECRET_KEY</bdi> ופרסמו מחדש.
          </p>
          {again}
        </section>
      );
    case 'unreachable':
      return (
        <section className="panel" role="alert">
          <h2>אין חיבור למסד הנתונים</h2>
          <p>בדקו שיש אינטרנט ונסו שוב.</p>
          <p>
            לא עזר? במסלול החינמי, Supabase משהה פרויקט אחרי כשבוע כמעט בלי שימוש. הנתונים נשמרים.{' '}
            <a href="https://supabase.com/dashboard">פתחו את הפרויקט ב-Supabase</a> ולחצו על <bdi>Resume project</bdi>. אפשר לעשות את זה עד 90 יום מההשהיה.
          </p>
          {again}
        </section>
      );
  }
  if (!book || !today) return <p className="hint" role="status">פותחים את ההצעות…</p>;

  const found = account?.inBrowser;
  return (
    <>
      {unsaved && (
        <div className="alert" role="alert">
          {HAS_DATABASE ? (
            <>
              <p>השינוי האחרון עוד לא נשמר. אל תסגרו את הדף.</p>
              <button type="button" className="secondary" onClick={retry}>שמירה עכשיו</button>
            </>
          ) : (
            <p>הדפדפן לא מאפשר לשמור, אז מה שתרשמו יימחק כשתסגרו את הדף. הורידו גיבוי, או צאו ממצב גלישה פרטית.</p>
          )}
        </div>
      )}
      {found && (
        <section className="panel" aria-labelledby="found-title">
          <h2 id="found-title">מצאנו הצעות קודמות בדפדפן הזה</h2>
          <p>הצעות: {found.quotes.length}, לקוחות: {found.clients.length}. אפשר להעתיק הכול לחשבון שלכם, וזה יופיע בכל מכשיר. אחרי ההעתקה זה יימחק מהדפדפן.</p>
          <button type="button" className="primary" onClick={account.copyFromBrowser}>העתקה לחשבון</button>
        </section>
      )}
      <Notice />
      {children}
    </>
  );
}
