import { addDays, amounts, heDate, lineTotal, money, qtyText, type Quote, type Settings } from './book';
import { pdfOf, type Page } from './pdf';
import { vatRate } from './vat';

/** An A4 page at 200 dots per inch, laid out in units of 1/1240 of its width. */
const W = 1240;
const H = 1754;
const SCALE = 1654 / W;
const EDGE = 100;
const BOTTOM = H - 130;
const INK = '#22262e';
const MUTED = '#555d6b';
const BODY = '"IBM Plex Sans Hebrew"';

/** Draws the quote with the browser's own Hebrew, page by page, and returns it as a PDF. */
export async function quotePdf(q: Quote, s: Settings, today: string): Promise<Uint8Array<ArrayBuffer>> {
  await Promise.all(['700 80px Karantina', `400 28px ${BODY}`, `600 28px ${BODY}`, `700 28px ${BODY}`].map((f) => document.fonts.load(f, 'אב₪1')));
  const pages: HTMLCanvasElement[] = [];
  let c!: CanvasRenderingContext2D;
  let y = 0;

  const page = () => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(W * SCALE);
    canvas.height = Math.round(H * SCALE);
    c = canvas.getContext('2d')!;
    c.scale(SCALE, SCALE);
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, W, H);
    c.direction = 'rtl';
    c.textBaseline = 'alphabetic';
    pages.push(canvas);
    y = 150;
  };
  const room = (height: number) => { if (y + height > BOTTOM) page(); };
  const font = (weight: number, size: number, color = INK) => { c.font = `${weight} ${size}px ${BODY}`; c.fillStyle = color; };
  /** `edge` is measured from the right, where Hebrew starts. */
  const start = (text: string, edge = EDGE) => { c.textAlign = 'right'; c.fillText(text, W - edge, y); };
  const end = (text: string, edge = EDGE) => { c.textAlign = 'left'; c.fillText(text, edge, y); };
  const rule = (color: string, width: number) => { c.fillStyle = color; c.fillRect(EDGE, y, W - EDGE * 2, width); };
  const wrap = (text: string, width: number) => text.split('\n').flatMap((paragraph) => {
    const out: string[] = [];
    let line = '';
    for (const word of paragraph.split(/\s+/)) {
      let rest = word;
      // A word wider than the page, such as a long address, is cut.
      while (c.measureText(rest).width > width) {
        let n = rest.length - 1;
        while (n > 1 && c.measureText(rest.slice(0, n)).width > width) n--;
        if (line) { out.push(line); line = ''; }
        out.push(rest.slice(0, n));
        rest = rest.slice(n);
      }
      const longer = line ? `${line} ${rest}` : rest;
      if (c.measureText(longer).width > width) { out.push(line); line = rest; } else line = longer;
    }
    return [...out, line];
  });

  page();
  const day = q.sentOn ?? today;
  c.font = '700 96px Karantina';
  c.fillStyle = INK;
  start(`הצעת מחיר ${q.number}`);
  font(700, 32);
  end(s.business);
  y += 48;
  font(400, 26, MUTED);
  start(heDate(day));
  for (const detail of [s.businessId && `ח.פ. / עוסק ${s.businessId}`, s.phone]) if (detail) { end(detail); y += 38; }
  y = Math.max(y, 270);
  font(700, 32);
  for (const l of wrap(`לכבוד ${q.client || 'הלקוח'}`, W - EDGE * 2)) { start(l); y += 44; }
  font(400, 26, MUTED);
  for (const detail of [q.address, q.phone]) if (detail) { start(detail); y += 38; }
  if (q.title) { y += 22; font(600, 32); for (const l of wrap(q.title, W - EDGE * 2)) { start(l); y += 44; } }
  y += 14;

  // Where each column begins, measured from the right.
  const QTY = 640;
  const PRICE = 780;
  const heads = () => {
    font(600, 26, MUTED);
    start('פירוט');
    start('כמות', QTY);
    start('מחיר', PRICE);
    end('סה״כ');
    y += 16;
    rule(INK, 3);
    y += 48;
  };
  heads();
  for (const l of q.lines) {
    font(400, 28);
    const name = wrap(l.name, QTY - EDGE - 30);
    if (y + name.length * 40 + 20 > BOTTOM) { page(); heads(); font(400, 28); }
    start(qtyText(l.qty), QTY);
    start(money(l.agorot), PRICE);
    end(money(lineTotal(l)));
    for (const part of name) { start(part); y += 40; }
    y -= 18;
    rule('#c5cad3', 1);
    y += 46;
  }

  const rate = vatRate(day);
  const sum = amounts(q, rate);
  room(260);
  y += 10;
  const row = (name: string, value: number, strong = false) => {
    font(strong ? 700 : 400, strong ? 38 : 28, strong ? INK : MUTED);
    start(name, QTY);
    end(money(value));
    y += strong ? 60 : 44;
  };
  if (sum.discount) { row('סכום השורות', sum.lines); row('הנחה', -Math.min(sum.discount, sum.lines)); }
  if (q.vat) { row('לפני מע״מ', sum.net); row(`מע״מ ${rate}%`, sum.vat); y += 10; }
  row('סה״כ לתשלום', sum.total, true);

  y += 20;
  font(600, 28);
  room(60);
  start(`ההצעה בתוקף עד ${heDate(q.validUntil ?? addDays(day, q.validDays))}.`);
  y += 50;
  font(400, 26, MUTED);
  for (const note of [q.note, s.note]) if (note) {
    for (const l of wrap(note, W - EDGE * 2)) { room(40); font(400, 26, MUTED); start(l); y += 38; }
    y += 14;
  }

  const drawn: Page[] = [];
  for (const [i, canvas] of pages.entries()) {
    c = canvas.getContext('2d')!;
    y = H - 60;
    font(400, 22, MUTED);
    start('הצעת מחיר בלבד. לא חשבונית ולא קבלה.');
    if (pages.length > 1) end(`עמוד ${i + 1} מתוך ${pages.length}`);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.9));
    if (!blob) throw new Error('the page could not be drawn');
    drawn.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height });
  }
  return pdfOf(drawn, `הצעת מחיר ${q.number}`);
}
