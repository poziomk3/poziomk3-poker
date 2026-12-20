const DENOMS = [
  { v: 25000, c: '#f08a24' },
  { v: 5000, c: '#2b6fd6' },
  { v: 1000, c: '#e4b712' },
  { v: 500, c: '#7e3fb8' },
  { v: 100, c: '#25282e' },
  { v: 25, c: '#25a14d' },
  { v: 5, c: '#d23b3b' },
  { v: 1, c: '#e9e9ec' },
] as const;

export interface ChipColumn {
  /** CSS colour of the chips. */
  c: string;
  /** Face value. */
  v: number;
  /** How many chips to draw. */
  count: number;
}

/** Greedy chip breakdown, capped so huge pots still render as a tidy pile. */
export function breakdown(amount: number): ChipColumn[] {
  const out: ChipColumn[] = [];
  let rest = Math.max(0, Math.floor(amount));
  for (const d of DENOMS) {
    const count = Math.floor(rest / d.v);
    if (count > 0) {
      out.push({ ...d, count: Math.min(count, 8) });
      rest -= count * d.v;
    }
  }
  return out.slice(0, 4);
}
