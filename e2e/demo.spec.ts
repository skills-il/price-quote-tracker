import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

// These run on a build made with NEXT_PUBLIC_DEMO_MODE=1 (see the CI workflow and AGENTS.md).

const PAGES = ['/', '/quotes', '/quote?id=demo-1047', '/quote?id=demo-1050', '/quote?edit=new', '/quote?id=missing', '/clients', '/settings', '/accessibility'];

for (const path of PAGES) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`no accessibility violations on ${path}, ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      await expect(page.locator('h1, .answer').first()).toBeVisible();
      await expect(page.getByText('פותחים את ההצעות')).toHaveCount(0);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(violations.map((v) => `${v.id} (${v.nodes.length}) ${v.nodes[0].target}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const small = await page.locator('button:visible, a.button:visible, select:visible, nav a, input:not([type=checkbox]):not(.file):visible').evaluateAll((all) =>
        all.filter((e) => { const r = e.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).map((e) => e.outerHTML.slice(0, 120)));
      expect(small).toEqual([]);
    });
  }
}

const call = (page: Page, name: string) => page.locator('.calls > li', { hasText: name });
const row = (page: Page, i: number) => page.locator('.items li').nth(i);
async function line(page: Page, i: number, name: string, qty: string, price: string) {
  await row(page, i).getByLabel(/^פירוט/).fill(name);
  await row(page, i).getByLabel(/^כמות/).fill(qty);
  await row(page, i).getByLabel(/^מחיר/).fill(price);
}

test('the page is Hebrew, right to left', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'he');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});

test('the demo opens on who to call today, under a banner', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.demo-banner')).toContainText('גרסת הדגמה');
  await expect(page.locator('.answer')).toHaveText('היום כדאי להתקשר לשניים');
  await expect(page.locator('.top')).toContainText('63,838');
  await expect(page.locator('.calls h3')).toContainText([/הגפן 8.*22,007/, /רונית אזולאי.*18,408/]);
  await expect(call(page, 'הגפן 8')).toContainText('התוקף נגמר בעוד 3 ימים');
  await expect(call(page, 'רונית')).toContainText('הגיע הזמן להזכיר');
  await expect(page.locator('.wait')).toHaveText([/^מחכה\s*27\s*ימים$/, /^מחכה\s*9\s*ימים$/, /^מחכה\s*16\s*ימים$/, /^מחכה\s*5\s*ימים$/, /^מחכה\s*2\s*ימים$/]);
  // Asked for time to think: 16 days, but the reminder was moved.
  await expect(page.locator('.later > li').first()).toContainText(/דוד פרץ.*נזכיר ב-28\.12\.2026/);
  // The reminder comes a week after sending.
  await expect(page.locator('.later > li').nth(1)).toContainText(/סטודיו נועם.*נזכיר ב-26\.12\.2026/);
});

test('each waiting quote is on the page once, and nothing covers it on a phone', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main h3')).toHaveCount(5);
  await expect(page.getByRole('link', { name: 'רונית אזולאי' })).toHaveCount(1);
  expect(await page.getByRole('link', { name: 'הצעה חדשה' }).evaluate((e) => getComputedStyle(e).position)).toBe('static');
});

test('an answer takes the quote off the list, and can be taken back', async ({ page }) => {
  await page.goto('/');
  await call(page, 'רונית').getByRole('button', { name: 'אושרה', exact: true }).click();
  await expect(page.locator('.answer')).toHaveText(/^היום כדאי להתקשר אל .*הגפן 8/);
  await expect(page.locator('.top')).toContainText('45,430');
  await expect(page.locator('.tally')).toContainText('4 אושרו החודש');
  await page.getByRole('button', { name: 'ביטול' }).click();
  await expect(page.locator('.answer')).toHaveText('היום כדאי להתקשר לשניים');
});

test('a reminder can be moved and a quote extended, until nobody is left to call', async ({ page }) => {
  await page.goto('/');
  await call(page, 'רונית').getByRole('button', { name: 'להזכיר בעוד 3 ימים' }).click();
  await expect(page.locator('.notice')).toContainText('27.12.2026');
  await call(page, 'הגפן').getByRole('button', { name: 'הארכה ב-30 יום' }).click();
  await expect(page.locator('.notice')).toContainText('23.1.2027');
  await expect(page.locator('.answer')).toHaveText('היום אין למי להתקשר');
});

test('in the demo the WhatsApp message is shown, not sent', async ({ page, context }) => {
  await page.goto('/');
  await call(page, 'רונית').getByRole('button', { name: 'הודעה בוואטסאפ' }).click();
  await expect(call(page, 'רונית').locator('.bubble')).toContainText('רונית');
  expect(context.pages()).toHaveLength(1);
});

test('a new quote: prices fill in, the total adds up, and it is found again', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'הצעה חדשה' }).click();
  await expect(page.getByLabel('מספר ההצעה')).toHaveValue('1051');
  await page.getByLabel('שם הלקוח').fill('גן שקד');
  await expect(page.getByLabel(/^טלפון/)).toHaveValue('050-0000106');
  await row(page, 0).getByLabel(/^פירוט/).fill('יום עבודה');
  await expect(row(page, 0).getByLabel(/^מחיר/)).toHaveValue('600');
  await row(page, 0).getByLabel(/^כמות/).fill('2.5');
  await page.getByRole('button', { name: 'עוד שורה' }).click();
  await expect(row(page, 1).getByLabel(/^פירוט/)).toBeFocused();
  await line(page, 1, 'חומרים', '1', '1,000');
  await page.getByLabel(/^הנחה/).fill('100');
  // 1,500 + 1,000 - 100 = 2,400, and 18% is 432.
  await expect(page.locator('.finish')).toContainText('2,832');
  await page.getByLabel('להוסיף מע״מ').uncheck();
  await expect(page.locator('.finish')).toContainText('2,400');
  await page.getByLabel('להוסיף מע״מ').check();
  await page.getByRole('button', { name: 'שמירת ההצעה' }).click();
  await expect(page.locator('.sheet .sums')).toContainText('2,832');
  await expect(page.locator('.state')).toContainText('טיוטה');
  await page.getByRole('button', { name: 'כבר שלחתי, לסמן כנשלחה' }).click();
  await expect(page.locator('.state')).toContainText('מחכה לתשובה');
  await expect(page.locator('.sheet')).toContainText('בתוקף עד 23.1.2027');
  await page.getByRole('link', { name: 'כל ההצעות' }).click();
  await page.getByLabel('חיפוש').fill('1051 שקד');
  await expect(page.locator('.rows li')).toHaveCount(1);
});

test('mistakes are explained next to the field, and nothing is saved', async ({ page }) => {
  await page.goto('/quote?edit=new');
  await page.getByRole('button', { name: 'שמירת ההצעה' }).click();
  await expect(page.getByLabel('שם הלקוח')).toBeFocused();
  await expect(page.locator('#client-error')).toBeVisible();
  await expect(page.locator('.items .error')).toContainText('לפחות שורה אחת');
  await page.getByLabel('שם הלקוח').fill('דנה');
  await line(page, 0, 'עבודה', '0', 'מאה');
  await page.getByRole('button', { name: 'שמירת ההצעה' }).click();
  await expect(row(page, 0).getByLabel(/^כמות/)).toBeFocused();
  await line(page, 0, 'עבודה', '1', '100');
  await page.getByLabel(/^הנחה/).fill('500');
  await page.getByRole('button', { name: 'שמירת ההצעה' }).click();
  await expect(page.locator('#discount-error')).toContainText('גדולה מהסכום');
});

test('leaving a half-written quote and coming back continues it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'הצעה חדשה' }).click();
  await page.getByLabel('שם הלקוח').fill('דנה');
  await page.getByRole('link', { name: 'לקוחות ומחירון' }).click();
  await page.getByRole('link', { name: 'כל ההצעות' }).click();
  await page.getByRole('link', { name: 'הצעה חדשה' }).click();
  await expect(page.getByLabel('שם הלקוח')).toHaveValue('דנה');
  await page.getByRole('button', { name: 'להתחיל מחדש' }).click();
  await expect(page.getByLabel('שם הלקוח')).toHaveValue('');
});

test('a quote can be copied, and deleted and brought back', async ({ page }) => {
  await page.goto('/quote?id=demo-1047');
  await page.getByRole('button', { name: 'שכפול' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('הצעת מחיר 1051');
  await expect(page.locator('.state')).toContainText('טיוטה');
  await page.getByRole('button', { name: 'מחיקה' }).click();
  await expect(page.locator('.rows li')).toHaveCount(10);
  await page.getByRole('button', { name: 'ביטול' }).click();
  await expect(page.locator('.rows li')).toHaveCount(11);
});

test('the PDF is a real one, and a long quote gets more pages', async ({ page }) => {
  const pdf = async () => {
    const waiting = page.waitForEvent('download');
    await page.getByRole('button', { name: 'הורדת PDF' }).click();
    const file = await waiting;
    expect(file.suggestedFilename()).toBe('quote-1047.pdf');
    return (await readFile(await file.path())).toString('latin1');
  };
  await page.goto('/quote?id=demo-1047');
  const short = await pdf();
  expect(short.startsWith('%PDF-1.')).toBe(true);
  expect(short).toContain('/Count 1');
  await page.getByRole('link', { name: 'עריכה' }).click();
  for (let i = 3; i < 30; i++) {
    await page.getByRole('button', { name: 'עוד שורה' }).click();
    await line(page, i, `פריט ${i}`, '1', '10');
  }
  await page.getByRole('button', { name: 'שמירת השינוי' }).click();
  await expect(page.locator('.sheet tbody tr')).toHaveCount(30);
  expect(await pdf()).toContain('/Count 2');
});

test('clients and prices can be added, changed, deleted and brought back', async ({ page }) => {
  await page.goto('/clients');
  const prices = page.getByRole('region', { name: 'מחירון' });
  await prices.getByLabel('עבודה או מוצר').fill('ליטוש');
  await prices.getByRole('button', { name: 'הוספה למחירון' }).click();
  await expect(prices.locator('.error')).toBeVisible();
  await prices.getByLabel(/^מחיר/).fill('350');
  await prices.getByRole('button', { name: 'הוספה למחירון' }).click();
  await expect(prices.locator('.records li')).toHaveCount(6);
  await prices.getByRole('button', { name: 'עריכה, ליטוש' }).click();
  await prices.getByLabel(/^מחיר/).fill('400');
  await prices.getByRole('button', { name: 'שמירה' }).click();
  await expect(prices.locator('.records li', { hasText: 'ליטוש' })).toContainText('400');
  await prices.getByRole('button', { name: 'מחיקה, ליטוש' }).click();
  await expect(prices.locator('.records li')).toHaveCount(5);
  await page.getByRole('button', { name: 'ביטול' }).click();
  await expect(prices.locator('.records li')).toHaveCount(6);
});

test('settings change the next quote', async ({ page }) => {
  await page.goto('/settings');
  await page.getByLabel('שם העסק').fill('נגרות חדשה');
  await page.getByLabel('תוקף של הצעה, בימים').fill('14');
  await page.getByLabel(/להוסיף מע״מ להצעות חדשות/).uncheck();
  await page.getByRole('button', { name: 'שמירת ההגדרות' }).click();
  await page.getByRole('link', { name: 'כל ההצעות' }).click();
  await page.getByRole('link', { name: 'הצעה חדשה' }).click();
  await expect(page.getByLabel('תוקף, בימים')).toHaveValue('14');
  await expect(page.getByLabel('להוסיף מע״מ')).not.toBeChecked();
  await page.getByRole('link', { name: 'כל ההצעות' }).click();
  await page.locator('.rows a').first().click();
  await expect(page.locator('.sheet .from')).toContainText('נגרות חדשה');
});

test('a backup can be downloaded and restored, and another file is refused', async ({ page }) => {
  await page.goto('/settings');
  const waiting = page.waitForEvent('download');
  await page.getByRole('button', { name: 'הורדת גיבוי' }).click();
  const path = await (await waiting).path();
  await page.getByRole('button', { name: 'מחיקת כל הנתונים' }).click();
  await page.getByRole('button', { name: 'כן, למחוק הכול' }).click();
  await expect(page.getByLabel('שם העסק')).toHaveValue('');
  await page.getByLabel('בחירת קובץ גיבוי').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(page.locator('#file-error')).toBeVisible();
  await page.getByLabel('בחירת קובץ גיבוי').setInputFiles(path);
  await page.getByRole('button', { name: 'החלפת הכול' }).click();
  await expect(page.getByLabel('שם העסק')).toHaveValue('נגרות אלון');
  await page.getByRole('link', { name: 'מחכות' }).click();
  await expect(page.locator('.top')).toContainText('63,838');
});

test('demo mode stores nothing and calls nothing outside the App', async ({ page, context }) => {
  const outside: string[] = [];
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (!['blob:', 'data:'].includes(url.protocol) && url.hostname !== 'localhost') outside.push(r.url());
  });
  await page.goto('/');
  await call(page, 'רונית').getByRole('button', { name: 'אושרה', exact: true }).click();
  await page.waitForLoadState('networkidle');
  expect(outside).toEqual([]);
  expect(await page.evaluate(async () => ({ local: localStorage.length, session: sessionStorage.length, idb: (await indexedDB.databases()).length })))
    .toEqual({ local: 0, session: 0, idb: 0 });
  expect(await context.cookies()).toEqual([]);
});

test('the site can frame the demo, and nobody else can', async ({ request }) => {
  expect((await request.get('/')).headers()['content-security-policy']).toBe("frame-ancestors 'self' agentskills.co.il *.agentskills.co.il");
});
