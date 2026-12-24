import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) throw new Error('These tests delete every account. They run only against a local Supabase.');
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
const visitor = () => createClient(url, publicKey, options);

const EMAIL = 'noa@example.com';
const PASSWORD = 'correct-horse-battery';
const CODE = process.env.SETUP_CODE!;

test.describe.configure({ mode: 'serial' });
test.beforeAll(async () => {
  const { data } = await admin.auth.admin.listUsers();
  for (const u of data.users) await admin.auth.admin.deleteUser(u.id);
});

async function fill(page: Page, email: string, password: string) {
  await page.getByLabel('מייל').fill(email);
  await page.getByLabel('סיסמה').fill(password);
}
async function create(page: Page, email: string, password: string, code: string) {
  await fill(page, email, password);
  await page.getByLabel('קוד הקמה').fill(code);
  await page.getByRole('button', { name: 'יצירת החשבון' }).click();
}
async function open(browser: Browser) {
  const page = await (await browser.newContext()).newPage();
  await page.goto('/');
  await fill(page, EMAIL, PASSWORD);
  await page.getByRole('button', { name: 'כניסה', exact: true }).click();
  await expect(page.locator('.answer')).toBeVisible();
  return page;
}
/** Moves between pages by the links: a reload would drop what was not saved yet. */
const all = async (page: Page) => { await page.getByRole('link', { name: 'כל ההצעות', exact: true }).click(); return page.locator('.rows li'); };
async function add(page: Page, price: string, client = 'לקוח') {
  await all(page);
  await page.getByRole('link', { name: 'הצעה חדשה' }).click();
  await page.getByLabel('שם הלקוח').fill(client);
  await page.getByLabel(/^פירוט/).fill('עבודה');
  await page.getByLabel(/^מחיר/).fill(price);
  await page.getByRole('button', { name: 'שמירת ההצעה' }).click();
  await expect(page.locator('.sheet')).toBeVisible();
}
async function remove(page: Page, client: string) {
  await (await all(page)).filter({ hasText: client }).getByRole('link').click();
  await page.getByRole('button', { name: 'מחיקה' }).click();
}
const withVat = { vat: true };
const quote = (id: string) => ({
  ...withVat,
  id, number: 1, status: 'draft', title: '', client: 'לקוח', phone: '', address: '', lines: [{ name: 'עבודה', qty: 1000, agorot: 100 }],
  discount: 0, note: '', created: '2026-01-01', validDays: 30, sentOn: null, validUntil: null, remindOn: null, decidedOn: null,
});
const changes = (quotes: unknown[], more = {}) => ({ quotes: { upsert: quotes, remove: [] }, clients: { upsert: [], remove: [] }, items: { upsert: [], remove: [] }, ...more });
const TABLES = ['quotes', 'clients', 'items', 'settings', 'members'];
const accessible = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
};
const stored = async () => (await admin.auth.admin.listUsers()).data.users.length;

test('a new copy asks for an owner, refuses a weak password, and opens an empty book', async ({ page, browser }) => {
  const late = await (await browser.newContext()).newPage();
  await late.goto('/');
  await expect(late.getByRole('button', { name: 'יצירת החשבון' })).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /נשאר ליצור חשבון/ })).toBeVisible();
  await accessible(page);
  // Whoever finds the address first does not have the code, so they can not take the copy.
  for (const wrong of ['', 'not-the-code', `${CODE}x`]) {
    await create(page, 'stranger@example.com', PASSWORD, wrong);
    await expect(page.locator('#account-error')).toContainText('קוד ההקמה לא נכון');
  }
  expect(await stored()).toBe(0);
  await create(page, EMAIL, 'short', CODE);
  await expect(page.locator('#account-error')).toContainText('10 תווים');
  expect(await stored()).toBe(0);
  await create(page, EMAIL, PASSWORD, ` ${CODE} `);
  await expect(page.getByRole('heading', { name: 'נכתוב את ההצעה הראשונה' })).toBeVisible();
  await add(page, '1,250.50', 'נועה');
  await expect(page.locator('.sheet')).toContainText('1,475.59');
  await page.waitForLoadState('networkidle');
  await page.reload();
  await expect(page.locator('.sheet')).toContainText('נועה');
  // The client was kept too, for the next quote.
  await page.getByRole('link', { name: 'לקוחות ומחירון' }).click();
  await expect(page.locator('.records li')).toContainText('נועה');
  // Someone else had the same form open. It must not make a second owner, or leave an account behind.
  await create(late, 'late@example.com', PASSWORD, CODE);
  await expect(late.locator('#account-error')).toContainText('כבר יש בעלים');
  expect(await stored()).toBe(1);
});

test('after that nobody can become the owner, only sign in', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'כניסה להצעות המחיר' })).toBeVisible();
  await accessible(page);
  await fill(page, EMAIL, 'not-the-password');
  await page.getByRole('button', { name: 'כניסה', exact: true }).click();
  await expect(page.locator('#account-error')).toContainText('לא נכונים');
  // And if two requests get past that check together, the database still allows one owner.
  const { data } = await admin.auth.admin.createUser({ email: 'second@example.com', password: PASSWORD, email_confirm: true });
  expect((await admin.from('members').insert({ user_id: data.user!.id, is_owner: true })).error?.code).toBe('23505');
  await admin.auth.admin.deleteUser(data.user!.id);
});

test('two devices see each other and keep each other\'s quotes', async ({ browser }) => {
  const [phone, computer] = [await open(browser), await open(browser)];
  await add(phone, '100', 'מהטלפון');
  await add(computer, '200', 'מהמחשב');
  await phone.waitForLoadState('networkidle');
  await computer.waitForLoadState('networkidle');
  await phone.reload();
  await expect(await all(phone)).toHaveCount(3);
  await remove(phone, 'מהמחשב');
  await phone.waitForLoadState('networkidle');
  await computer.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(await all(computer)).toHaveCount(2);
});

test('a tab that is behind does not undo what another device changed', async ({ browser }) => {
  const [behind, other] = [await open(browser), await open(browser)];
  await other.goto('/settings');
  await other.getByLabel('שם העסק').fill('סטודיו נועה');
  await other.getByRole('button', { name: 'שמירת ההגדרות' }).click();
  await other.waitForLoadState('networkidle');
  await add(behind, '1', 'זמני');
  await behind.waitForLoadState('networkidle');
  await other.reload();
  await expect(other.getByLabel('שם העסק')).toHaveValue('סטודיו נועה');
  await remove(behind, 'זמני');
  await behind.waitForLoadState('networkidle');
});

test('a stranger with the public key can read and write nothing', async () => {
  const nobody = visitor();
  for (const table of TABLES) expect((await nobody.from(table).select('*')).error).not.toBeNull();
  expect((await nobody.rpc('read_book')).error).not.toBeNull();

  // Supabase lets anyone sign up through its own address. It must not be worth anything.
  const stranger = visitor();
  const { data, error } = await stranger.auth.signUp({ email: 'stranger@example.com', password: PASSWORD });
  expect(error).toBeNull();
  const me = data.user!.id;
  expect((await stranger.rpc('read_book')).data).toBeNull();
  for (const table of TABLES) expect((await stranger.from(table).select('*')).data).toEqual([]);
  expect((await stranger.from('quotes').insert({ id: 'x', number: 1, status: 'draft', vat: true, created: '2026-01-01', valid_days: 30 })).error?.code).toBe('42501');
  expect((await stranger.from('clients').insert({ id: 'x', name: 'x' })).error?.code).toBe('42501');
  expect((await stranger.from('items').insert({ id: 'x', name: 'x', agorot: 1 })).error?.code).toBe('42501');
  expect((await stranger.from('settings').insert({ data: {} })).error?.code).toBe('42501');
  expect((await stranger.from('members').insert({ user_id: me })).error?.code).toBe('42501');
  expect((await stranger.rpc('save_book', { changes: changes([quote('x')]), owner: me })).error?.code).toBe('42501');
});

test('a member can not reach another member\'s quotes', async () => {
  const { data } = await admin.auth.admin.listUsers();
  const [owner, other] = [EMAIL, 'stranger@example.com'].map((e) => data.users.find((u) => u.email === e)!.id);
  expect((await admin.from('members').insert({ user_id: other })).error).toBeNull();
  const db = visitor();
  await db.auth.signInWithPassword({ email: 'stranger@example.com', password: PASSWORD });
  expect((await db.rpc('read_book')).data).toMatchObject({ owner: other, quotes: [], clients: [], items: [], settings: {} });
  for (const table of ['quotes', 'clients', 'items', 'settings']) {
    expect((await db.from(table).select('*')).data).toEqual([]);
    await db.from(table).delete().eq('user_id', owner);
  }
  expect((await db.from('clients').insert({ user_id: owner, id: 'y', name: 'y' })).error?.code).toBe('42501');
  // The account changed while a request was on its way: the other person's changes are refused whole.
  expect((await db.rpc('save_book', { changes: changes([quote('z')], { replace: true }), owner })).error?.code).toBe('42501');
  expect((await db.rpc('read_book')).data.quotes).toEqual([]);
  const mine = visitor();
  await mine.auth.signInWithPassword({ email: EMAIL, password: PASSWORD });
  const book = (await mine.rpc('read_book')).data;
  expect(book.quotes).toHaveLength(2);
  expect(book.clients.length).toBeGreaterThan(0);
  expect(book.settings.business).toBe('סטודיו נועה');
  await admin.auth.admin.deleteUser(other);
});

test('someone who is not a member is told so', async ({ page }) => {
  await admin.auth.admin.createUser({ email: 'dan@example.com', password: PASSWORD, email_confirm: true });
  await page.goto('/');
  await fill(page, 'dan@example.com', PASSWORD);
  await page.getByRole('button', { name: 'כניסה', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'לחשבון הזה אין גישה להצעות' })).toBeVisible();
  await page.getByRole('button', { name: 'כניסה עם חשבון אחר' }).click();
  await expect(page.getByRole('heading', { name: 'כניסה להצעות המחיר' })).toBeVisible();
});

test('a change that was not saved says so, survives, and is saved later', async ({ browser }) => {
  const page = await open(browser);
  await page.route('**/rpc/save_book', (r) => r.abort());
  await add(page, '300', 'בלי רשת');
  await expect(page.locator('.alert')).toContainText('עוד לא נשמר');
  // Coming back to the tab must not replace it with the older book from the database.
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(await all(page)).toHaveCount(3);
  await page.unroute('**/rpc/save_book');
  await page.getByRole('button', { name: 'שמירה עכשיו' }).click();
  await expect(page.locator('.alert')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.rows li')).toHaveCount(3);
});

test('a database that can not be reached is explained, and trying again works', async ({ browser }) => {
  const page = await open(browser);
  await page.route('**/rpc/read_book', (r) => r.abort());
  await page.reload();
  await expect(page.getByRole('heading', { name: 'אין חיבור למסד הנתונים' })).toBeVisible();
  await accessible(page);
  await page.unroute('**/rpc/read_book');
  await page.getByRole('button', { name: 'ניסיון נוסף' }).click();
  await expect(await all(page)).toHaveCount(3);
});

test('a backup of 1,500 quotes is restored whole, and comes back whole', async ({ browser }) => {
  const page = await open(browser);
  await page.goto('/settings');
  const quotes = Array.from({ length: 1500 }, (_, i) => ({ ...quote(`q${i}`), number: i + 1 }));
  const settings = { business: 'מהגיבוי', businessId: '', phone: '', vat: false, validDays: 14, remindDays: 5, note: '', lastBackup: null };
  await page.getByLabel('בחירת קובץ גיבוי').setInputFiles({
    name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ version: 1, settings, clients: [], items: [], quotes })),
  });
  const saved = page.waitForResponse('**/rpc/save_book');
  await page.getByRole('button', { name: 'החלפת הכול' }).click();
  expect((await saved).ok()).toBe(true);
  await page.reload();
  await expect(page.getByLabel('שם העסק')).toHaveValue('מהגיבוי');
  // Added on another device, so this tab does not know about it. Deleting everything includes it.
  const other = visitor();
  await other.auth.signInWithPassword({ email: EMAIL, password: PASSWORD });
  const owner = (await other.rpc('read_book')).data.owner;
  expect((await other.rpc('save_book', { owner, changes: changes([quote('extra')]) })).error).toBeNull();
  expect((await other.rpc('read_book')).data.quotes).toHaveLength(1501);
  await page.getByRole('button', { name: 'מחיקת כל הנתונים' }).click();
  await expect(page.getByText('ממסד הנתונים, בכל המכשירים')).toBeVisible();
  const cleared = page.waitForResponse('**/rpc/save_book');
  await page.getByRole('button', { name: 'כן, למחוק הכול' }).click();
  await cleared;
  expect((await other.rpc('read_book')).data).toMatchObject({ quotes: [], clients: [], items: [] });
});

test('a save that gets no answer is reported too, and can be tried again', async ({ browser }) => {
  test.setTimeout(45_000);
  const page = await open(browser);
  await page.route('**/rpc/save_book', () => {});
  await add(page, '77');
  await expect(page.locator('.alert')).toContainText('עוד לא נשמר', { timeout: 25_000 });
  await page.unroute('**/rpc/save_book');
  await page.getByRole('button', { name: 'שמירה עכשיו' }).click();
  await expect(page.locator('.alert')).toHaveCount(0);
  await page.reload();
  await remove(page, 'לקוח');
  await page.waitForLoadState('networkidle');
});

test('signing in as someone else after an unsaved change does not carry it over', async ({ browser }) => {
  const { data } = await admin.auth.admin.createUser({ email: 'maya@example.com', password: PASSWORD, email_confirm: true });
  await admin.from('members').insert({ user_id: data.user!.id });
  const page = await open(browser);
  await page.route('**/rpc/save_book', (r) => r.abort());
  await add(page, '55', 'סודי');
  await expect(page.locator('.alert')).toBeVisible();
  const tab = await page.context().newPage();
  await tab.goto('/settings');
  await tab.getByRole('button', { name: 'יציאה' }).click();
  await expect(page.getByRole('heading', { name: 'כניסה להצעות המחיר' })).toBeVisible();
  await expect(page.getByText('יש שינוי שעוד לא נשמר')).toBeVisible();
  await page.unroute('**/rpc/save_book');
  await fill(page, 'maya@example.com', PASSWORD);
  await page.getByRole('button', { name: 'כניסה', exact: true }).click();
  await expect(page.locator('h1, .answer').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'כניסה להצעות המחיר' })).toHaveCount(0);
  await expect(page.locator('.alert')).toHaveCount(0);
  await expect(await all(page)).toHaveCount(0);
  await expect(page.getByText('סודי')).toHaveCount(0);
  await add(page, '5');
  await page.waitForLoadState('networkidle');
  expect((await admin.auth.admin.deleteUser(data.user!.id)).error).toBeNull();
});

test('the next person to sign in gets no half-written quote and no undo from the last one', async ({ browser }) => {
  const { data } = await admin.auth.admin.createUser({ email: 'gil@example.com', password: PASSWORD, email_confirm: true });
  await admin.from('members').insert({ user_id: data.user!.id });
  const page = await open(browser);
  await add(page, '66', 'למחיקה');
  await remove(page, 'למחיקה');
  await expect(page.getByRole('button', { name: 'ביטול' })).toBeVisible();
  await page.getByRole('link', { name: 'הצעה חדשה' }).click();
  await page.getByLabel('שם הלקוח').fill('סודי');
  await page.waitForLoadState('networkidle');
  await page.getByRole('link', { name: 'הגדרות' }).click();
  await page.getByRole('button', { name: 'יציאה' }).click();
  await expect(page.getByRole('heading', { name: 'כניסה להצעות המחיר' })).toBeVisible();
  await fill(page, 'gil@example.com', PASSWORD);
  await page.getByRole('button', { name: 'כניסה', exact: true }).click();
  await expect(page.getByLabel('שם העסק')).toBeVisible();
  await expect(page.locator('.notice')).toBeHidden();
  await all(page);
  await page.getByRole('link', { name: 'הצעה חדשה' }).click();
  await expect(page.getByLabel('שם הלקוח')).toHaveValue('');
  expect((await admin.auth.admin.deleteUser(data.user!.id)).error).toBeNull();
});

test('quotes from before the database was connected can be copied to the account', async ({ browser }) => {
  const page = await open(browser);
  // The last test left clients behind for this account. Only an empty book is offered the copy.
  await page.goto('/settings');
  await page.getByRole('button', { name: 'מחיקת כל הנתונים' }).click();
  const cleared = page.waitForResponse('**/rpc/save_book');
  await page.getByRole('button', { name: 'כן, למחוק הכול' }).click();
  await cleared;
  await page.evaluate((q) => localStorage.setItem('price-quote-tracker', JSON.stringify({
    version: 1, clients: [], items: [], quotes: [q],
    settings: { business: 'ותיק', businessId: '', phone: '', vat: true, validDays: 30, remindDays: 7, note: '', lastBackup: null },
  })), { ...quote('old'), client: 'ותיק' });
  await page.goto('/quotes');
  await page.getByRole('button', { name: 'העתקה לחשבון' }).click();
  await expect(page.locator('.rows li')).toContainText('ותיק');
  await page.waitForLoadState('networkidle');
  await expect(await all(await open(browser))).toContainText('ותיק');
  // Now in the account. Leaving it here would offer it to the next person who signs in.
  await expect.poll(() => page.evaluate(() => localStorage.getItem('price-quote-tracker'))).toBeNull();
});

test('signing out leaves nothing of the quotes on the screen or in the browser', async ({ browser }) => {
  const page = await open(browser);
  await page.goto('/settings');
  await accessible(page);
  await expect(page.getByText(EMAIL)).toBeVisible();
  await page.getByRole('button', { name: 'יציאה' }).click();
  await expect(page.getByRole('heading', { name: 'כניסה להצעות המחיר' })).toBeVisible();
  await page.goto('/');
  await expect(page.locator('.answer')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});
