/** Where each waiting quote sits on the tape measure, and which of them have room for a name. */
export type Mark = { id: string; days: number; first: boolean; weight: number };
export type Placed = {
  id: string;
  /** How far along the tape, in percent. */
  at: number;
  /** The height of the name above the tape, 0 is lowest. Null when there is no room for it. */
  row: number | null;
  /** What the name covers, in percent. */
  from: number;
  to: number;
  /** The same question for a phone, where the tape stands and names are beside it. */
  named: boolean;
};

const WIDTH = 14;
const ROWS = 3;
const HEIGHT = 5.4;

export function spanOf(waits: number[], validDays: number): number {
  const usual = Math.max(10, validDays);
  const longest = Math.max(0, ...waits);
  return Math.min(60, longest > usual ? Math.ceil(longest / 5) * 5 : usual);
}

export function place(marks: Mark[], span: number): Placed[] {
  const done: Placed[] = [];
  const order = [...marks].sort((a, b) => Number(b.first) - Number(a.first) || b.weight - a.weight);
  for (const m of order) {
    const at = Math.min(100, (m.days / span) * 100);
    const [from, to] = at + WIDTH > 100 ? [at - WIDTH, at] : [at, at + WIDTH];
    const fits = (row: number) => done.every((o) => {
      if (o.row === null) return true;
      if (o.row === row) return from >= o.to || o.from >= to;
      // The line of the higher name goes down past the lower one.
      return o.row > row ? o.at <= from || o.at >= to : at <= o.from || at >= o.to;
    });
    const row = [0, 1, 2].slice(0, ROWS).find(fits) ?? null;
    const top = at + HEIGHT > 100 ? at - HEIGHT : at;
    const named = done.every((o) => !o.named || Math.abs((o.at + HEIGHT > 100 ? o.at - HEIGHT : o.at) - top) >= HEIGHT);
    done.push({ id: m.id, at, row, from, to, named });
  }
  return marks.map((m) => done.find((d) => d.id === m.id)!);
}
