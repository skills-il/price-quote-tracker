import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'הצהרת נגישות' };

// Running your own copy? Replace the address below with your own contact.
export default function Accessibility() {
  return (
    <article className="prose">
      <h1>הצהרת נגישות</h1>
      <p>
        האפליקציה נבנתה כך שתהיה נגישה לכולם, בהתאם לתקן הישראלי 5568 ולהנחיות WCAG 2.0 ברמה AA.
      </p>
      <h2>מה עשינו</h2>
      <ul>
        <li>אפשר להפעיל את כל האפליקציה מהמקלדת, וסדר המעבר בין השדות הגיוני.</li>
        <li>לכל שדה יש תווית, והתוצאה מוקראת לקוראי מסך כשהיא משתנה.</li>
        <li>הטקסט בניגודיות מספקת, והדף עובד גם בהגדלה של 200%.</li>
        <li>האפליקציה עוצבה מימין לשמאל ובעברית כברירת מחדל.</li>
      </ul>
      <h2>נתקלתם בבעיה?</h2>
      <p>
        אם משהו לא נגיש לכם, ספרו לנו ונטפל בזה: <a href="mailto:alex@agentskills.co.il">alex@agentskills.co.il</a>.
      </p>
      <p>עדכון אחרון של ההצהרה: 24.12.2026.</p>
      <p>
        <Link href="/">חזרה לאפליקציה</Link>
      </p>
    </article>
  );
}
