import type { Book, Line, Quote, Status } from './book.ts';
import { decide, send } from './follow.ts';

/**
 * Demo mode (APP.md `demo.mode: sample-data`). The Live demo on agentskills.co.il runs with
 * NEXT_PUBLIC_DEMO_MODE=1: it opens on invented data, says so in a banner, and stores nothing.
 */
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === '1';

/** The demo is always this day, so its numbers make sense whenever it is opened. */
export const DEMO_TODAY = '2026-12-24';

const line = (name: string, shekels: number, qty = 1): Line => ({ name, qty: qty * 1000, agorot: shekels * 100 });

// Invented clients and amounts. The phone numbers are not real: 050-000 is not given out.
const CLIENTS: Array<[string, string, string]> = [
  ['משפחת לוי', '050-0000101', 'קריית טבעון'],
  ['סטודיו נועם', '050-0000102', 'חיפה'],
  ['רונית אזולאי', '050-0000103', 'חיפה'],
  ['דוד פרץ', '050-0000104', 'נשר'],
  ['ועד הבית, הגפן 8', '050-0000105', 'חיפה'],
  ['גן שקד', '050-0000106', 'יקנעם'],
];

const QUOTES: Array<[number, Status, number, string, string, Line[]]> = [
  [1041, 'won', 5, '2026-11-16', 'שולחן לחדר ישיבות', [line('שולחן אלון, 2.4 מטר', 7600), line('הובלה והרכבה', 900)]],
  [1042, 'won', 1, '2026-11-22', 'ספסל לגינה', [line('ספסל עץ מלא', 2600, 2)]],
  [1043, 'lost', 3, '2026-11-24', 'דלת הזזה', [line('דלת הזזה ומסילה', 5200)]],
  [1044, 'sent', 4, '2026-11-27', 'דלת כניסה ותיבות דואר', [line('דלת כניסה לבניין', 11500), line('ארון תיבות דואר, 16 דירות', 5650), line('התקנה', 1500)]],
  [1045, 'won', 2, '2026-12-02', 'ארון שירות', [line('ארון שירות', 7800), line('הובלה והרכבה', 1200)]],
  [1046, 'sent', 3, '2026-12-08', 'מטבחון', [line('ארונות תחתונים, מטר', 2100, 4), line('משטח עבודה', 1200)]],
  [1047, 'sent', 2, '2026-12-15', 'ארון קיר לחדר שינה', [line('ארון קיר, 3 מטר', 11200), line('מגירות טריקה שקטה', 2500), line('הובלה והרכבה', 1900)]],
  [1048, 'sent', 1, '2026-12-19', 'מדפים לסטודיו', [line('מדפים צפים', 450, 12), line('הובלה והרכבה', 1300)]],
  [1049, 'sent', 0, '2026-12-22', 'תיקון ארון מטבח', [line('החלפת דלתות', 590, 5), line('יום עבודה', 600)]],
  [1050, 'draft', 5, '2026-12-23', 'ארגזי חול מוצלים', [line('ארגז חול עם גג', 2900, 2)]],
];

function sample([number, status, who, day, title, lines]: (typeof QUOTES)[number]): Quote {
  const [client, phone, address] = CLIENTS[who];
  const draft: Quote = {
    id: `demo-${number}`, number, status: 'draft', title, client, phone, address, lines, discount: 0, vat: true, note: '',
    created: day, validDays: 30, sentOn: null, validUntil: null, remindOn: null, decidedOn: null,
  };
  if (status === 'draft') return draft;
  const sent = send(draft, day);
  if (status !== 'sent') return decide(sent, status, `2026-12-${number % 10 + 3}`.replace(/-(\d)$/, '-0$1'));
  // This client asked for time to think, so the reminder was moved.
  return number === 1046 ? { ...sent, remindOn: '2026-12-28' } : sent;
}

export const demoBook = (): Book => ({
  version: 1,
  settings: {
    business: 'נגרות אלון', businessId: '000000018', phone: '050-0000100', vat: true, validDays: 30, remindDays: 7,
    note: 'המחיר כולל אחריות לשנה. 30% מקדמה בהזמנה והיתרה בסיום.', lastBackup: null,
  },
  clients: CLIENTS.map(([name, phone, address], i) => ({ id: `client-${i}`, name, phone, address })),
  items: [['יום עבודה', 600], ['הובלה והרכבה', 1900], ['ארון קיר, מטר', 3700], ['ארונות תחתונים, מטר', 2100], ['מגירות טריקה שקטה', 2500]]
    .map(([name, price], i) => ({ id: `item-${i}`, name: String(name), agorot: Number(price) * 100 })),
  quotes: QUOTES.map(sample),
});
