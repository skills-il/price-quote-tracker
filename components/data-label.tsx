/**
 * The Data label: what personal data the App uses and where it is kept. It must say the same as
 * the `data` block in APP.md; the Skills IL listing shows that block next to the App.
 */
export type DataLabelProps = {
  personal: string[];
  storedIn: 'user-database' | 'browser' | 'none';
};

const WHERE: Record<DataLabelProps['storedIn'], string> = {
  'user-database': 'במסד נתונים ב-Supabase, בחשבון של מי שהקים את העותק הזה. שום דבר לא נשלח ל-Skills\u00a0IL',
  browser: 'בדפדפן שלכם בלבד. שום דבר לא נשלח אלינו או לאף אחד אחר',
  none: 'בשום מקום. מה שתזינו נמחק כשתסגרו את הדף',
};

const NAMES: Record<string, string> = {
  client_name: 'שמות לקוחות', business_id: 'מספר העוסק שלכם, אם רשמתם', phone: 'מספרי טלפון', address: 'כתובות, אם רשמתם', email: 'המייל שלכם, לכניסה',
};

export function DataLabel({ personal, storedIn }: DataLabelProps) {
  return (
    <section className="data-label" aria-labelledby="data-label-title">
      <h2 id="data-label-title">אילו נתונים האפליקציה שומרת</h2>
      <dl>
        <dt>מידע אישי</dt>
        <dd>{personal.length ? personal.map((p) => NAMES[p] ?? p).join(', ') : 'אין. האפליקציה לא מבקשת מידע אישי.'}</dd>
        <dt>היכן נשמר</dt>
        <dd>{WHERE[storedIn]}</dd>
      </dl>
    </section>
  );
}
