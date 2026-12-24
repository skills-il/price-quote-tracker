import { expect, test, type Page } from '@playwright/test';

const KEY = 'price-quote-tracker';

async function add(page: Page, client: string, price: string, phone = '') {
  await page.getByRole('link', { name: 'כל ההצעות' }).click();
  await page.getByRole('link', { name: 'הצעה חדשה' }).click();
  await page.getByLabel('שם הלקוח').fill(client);
  await page.getByLabel(/^טלפון/).fill(phone);
  await page.getByLabel(/^פירוט/).fill('עבודה');
  await page.getByLabel(/^מחיר/).fill(price);
  await page.getByRole('button', { name: 'שמירת ההצעה' }).click();
  await expect(page.locator('.sheet')).toBeVisible();
}

test('a new copy opens empty, without the demo banner', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'נכתוב את ההצעה הראשונה' })).toBeVisible();
  await expect(page.locator('.demo-banner')).toHaveCount(0);
  await expect(page.locator('.data-label')).toContainText('בדפדפן שלכם בלבד');
});

test('nobody else can frame a real copy', async ({ request }) => {
  expect((await request.get('/')).headers()['content-security-policy']).toBe("frame-ancestors 'self'");
});

test('what was written is there after closing and opening again', async ({ page, context }) => {
  await page.goto('/');
  await add(page, 'נועה', '1,250.50');
  await page.close();
  const again = await context.newPage();
  await again.goto('/quotes');
  await expect(again.locator('.rows li')).toContainText('נועה');
  // 1,250.50 with 18% VAT.
  await expect(again.locator('.rows li')).toContainText('1,475.59');
});

test('WhatsApp opens with the message written to the client, and the quote is then waiting', async ({ page, context }) => {
  await context.route(/wa\.me/, (r) => r.fulfill({ body: 'ok' }));
  await page.goto('/');
  await add(page, 'נועה', '100', '050-000 0101');
  const opened = context.waitForEvent('page');
  await page.getByRole('link', { name: 'הודעה בוואטסאפ' }).click();
  const url = new URL((await opened).url());
  expect(url.pathname).toBe('/972500000101');
  expect(url.searchParams.get('text')).toContain('נועה');
  await expect(page.locator('.state')).toContainText('מחכה לתשובה');
  await page.getByRole('button', { name: 'ביטול' }).click();
  await expect(page.locator('.state')).toContainText('טיוטה');
});

test('a quote left without an answer is on the call list a week later', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-05T10:00:00'));
  await page.goto('/');
  await add(page, 'נועה', '100', '0500000101');
  await page.getByRole('button', { name: 'כבר שלחתי, לסמן כנשלחה' }).click();
  await page.getByRole('link', { name: 'מחכות' }).click();
  await expect(page.locator('.answer')).toHaveText('היום אין למי להתקשר');
  await page.clock.setFixedTime(new Date('2027-01-12T10:00:00'));
  await page.reload();
  await expect(page.locator('.answer')).toHaveText('היום כדאי להתקשר אל נועה');
  await expect(page.getByRole('link', { name: 'חיוג' })).toHaveAttribute('href', 'tel:+972500000101');
});

test('two open tabs do not overwrite each other', async ({ page, context }) => {
  await page.goto('/quotes');
  const other = await context.newPage();
  await other.goto('/quotes');
  await add(page, 'אחת', '100');
  await add(other, 'שתיים', '200');
  for (const tab of [page, other]) {
    await tab.getByRole('link', { name: 'כל ההצעות' }).click();
    await expect(tab.locator('.rows li')).toHaveCount(2);
  }
  // The second tab saw the first one's quote, so the numbers differ.
  await expect(page.locator('.number')).toHaveText(['1002', '1001']);
});

test('data that cannot be read is shown and never overwritten', async ({ page }) => {
  await page.addInitScript((k) => localStorage.setItem(k, '{"version":1,"quotes":[{'), KEY);
  await page.goto('/');
  await expect(page.getByText('לא הצלחנו לקרוא את ההצעות')).toBeVisible();
  await expect(page.getByLabel('הנתונים כפי שנשמרו')).toHaveValue('{"version":1,"quotes":[{');
});

test('when the browser refuses to save, the page says so', async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('full'); }; });
  await page.goto('/');
  await add(page, 'נועה', '100');
  await expect(page.locator('.alert')).toContainText('לא מאפשר לשמור');
});
