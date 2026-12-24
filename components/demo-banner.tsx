import { DEMO_MODE } from '@/lib/demo';

/** Shown on every page in demo mode, so nobody mistakes sample data for their own. */
export function DemoBanner() {
  if (!DEMO_MODE) return null;
  return (
    <div className="demo-banner" role="status">
      <strong>גרסת הדגמה.</strong> הלקוחות והסכומים כאן לדוגמה בלבד, ושום דבר שתזינו לא נשמר.
    </div>
  );
}
