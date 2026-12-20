import { type Combo } from './ranges';
import { PREFLOP_ORDER } from './preflopRank';
import { combosOfClass } from './hands';

/** Ranks from strongest to weakest, the way range notation reads them. */
const ORDER = 'AKQJT98765432';
const idx = (r: string) => ORDER.indexOf(r);

export interface ParsedRange {
  /** Starting-hand classes such as `AA`, `AKs`, `T9o`. */
  classes: Set<string>;
  /** The pieces of the text that could not be read. */
  invalid: string[];
}

const END = /^([AKQJT98765432])([AKQJT98765432])([so])?$/;

interface End {
  hi: number;
  lo: number;
  /** `s`, `o`, or null for both. */
  kind: 's' | 'o' | null;
}

function readEnd(text: string): End | null {
  const m = END.exec(text);
  if (!m) return null;
  let hi = idx(m[1]!);
  let lo = idx(m[2]!);
  if (hi > lo) [hi, lo] = [lo, hi];
  const kind = (m[3] as 's' | 'o' | undefined) ?? null;
  if (hi === lo && kind) return null; // a pair is neither suited nor offsuit
  return { hi, lo, kind };
}

const classOf = (hi: number, lo: number, kind: 's' | 'o' | null): string[] => {
  const a = ORDER[hi]!;
  const b = ORDER[lo]!;
  if (hi === lo) return [a + b];
  return kind ? [a + b + kind] : [a + b + 's', a + b + 'o'];
};

/** Reads one piece of range notation (`77+`, `ATs+`, `A5s-A2s`, `JJ-88`, `AKo`) into the classes it names. */
function expand(token: string): string[] | null {
  const plus = token.endsWith('+');
  const parts = (plus ? token.slice(0, -1) : token).split('-');
  if (parts.length > 2 || (plus && parts.length === 2)) return null;
  const first = readEnd(parts[0]!);
  if (!first) return null;
  const out: string[] = [];
  if (parts.length === 1) {
    if (!plus) return classOf(first.hi, first.lo, first.kind);
    if (first.hi === first.lo) for (let r = first.hi; r >= 0; r--) out.push(...classOf(r, r, null));
    else for (let k = first.lo; k > first.hi; k--) out.push(...classOf(first.hi, k, first.kind));
    return out;
  }
  const second = readEnd(parts[1]!);
  if (!second || first.kind !== second.kind) return null;
  if (first.hi === first.lo) {
    if (second.hi !== second.lo) return null;
    for (let r = Math.min(first.hi, second.hi); r <= Math.max(first.hi, second.hi); r++)
      out.push(...classOf(r, r, null));
    return out;
  }
  if (second.hi === second.lo) return null;
  if (first.hi === second.hi) {
    for (let k = Math.min(first.lo, second.lo); k <= Math.max(first.lo, second.lo); k++)
      out.push(...classOf(first.hi, k, first.kind));
    return out;
  }
  const gap = first.lo - first.hi;
  if (gap !== second.lo - second.hi) return null;
  for (let h = Math.min(first.hi, second.hi); h <= Math.max(first.hi, second.hi); h++)
    out.push(...classOf(h, h + gap, first.kind));
  return out;
}

/** Reads range text such as "QQ+, AKs, A5s-A2s, KJo" (commas or spaces between the parts). */
export function parseRange(text: string): ParsedRange {
  const classes = new Set<string>();
  const invalid: string[] = [];
  for (const raw of text.split(/[\s,]+/).filter(Boolean)) {
    // Ranks and the s/o suffix are written in either case: AKS, aks and AKs all mean the same.
    const found = expand(raw.toUpperCase().replace(/(?<=[AKQJT2-9]{2})[SO]/g, (c) => c.toLowerCase()));
    if (found) for (const c of found) classes.add(c);
    else invalid.push(raw);
  }
  return { classes, invalid };
}

/** Runs of consecutive numbers in ascending order, as [first, last] pairs. */
function runs(values: number[]): [number, number][] {
  const sorted = [...values].sort((a, b) => a - b);
  const out: [number, number][] = [];
  for (const v of sorted) {
    const last = out[out.length - 1];
    if (last && last[1] === v - 1) last[1] = v;
    else out.push([v, v]);
  }
  return out;
}

/** Writes a set of classes as short notation, the inverse of `parseRange`: "QQ+, ATs+, A5s-A2s, KJo". */
export function formatRange(classes: Iterable<string>): string {
  const set = new Set(classes);
  const parts: string[] = [];

  const pairs = runs(ORDER.split('').flatMap((r, i) => (set.has(r + r) ? [i] : [])));
  for (const [from, to] of pairs.reverse()) {
    const strong = ORDER[from]!;
    const weak = ORDER[to]!;
    if (from === to) parts.push(strong + strong);
    else if (from === 0) parts.push(`${weak}${weak}+`);
    else parts.push(`${strong}${strong}-${weak}${weak}`);
  }

  for (let hi = 0; hi < 12; hi++) {
    const kickers = (kind: 's' | 'o') =>
      ORDER.split('').flatMap((r, lo) => (lo > hi && set.has(ORDER[hi]! + r + kind) ? [lo] : []));
    const suited = kickers('s');
    const offsuit = kickers('o');
    const emit = (list: number[], suffix: string) => {
      for (const [from, to] of runs(list)) {
        const top = ORDER[hi]!;
        const a = top + ORDER[from]! + suffix;
        const b = top + ORDER[to]! + suffix;
        if (from === to) parts.push(a);
        else if (from === hi + 1) parts.push(`${b}+`);
        else parts.push(`${a}-${b}`);
      }
    };
    // The same kickers suited and offsuit are written once without a suffix ("AT+"); otherwise each kind on its own.
    if (suited.length > 0 && suited.join() === offsuit.join()) emit(suited, '');
    else {
      emit(suited, 's');
      emit(offsuit, 'o');
    }
  }
  return parts.join(', ');
}

/** Every concrete two-card combo of the given classes. */
export function classesToCombos(classes: Iterable<string>): Combo[] {
  return [...classes].flatMap((c) => combosOfClass(c));
}

const CUMULATIVE_SHARE: number[] = [];
{
  let sum = 0;
  for (const c of PREFLOP_ORDER) CUMULATIVE_SHARE.push((sum += c.length === 2 ? 6 : c[2] === 's' ? 4 : 12));
}

/** The strongest starting hands that make up about `percent`% of all hands, best first. */
export function topPercentClasses(percent: number): string[] {
  const limit = (Math.max(1, Math.min(100, percent)) / 100) * 1326;
  return PREFLOP_ORDER.filter((_, i) => i === 0 || CUMULATIVE_SHARE[i - 1]! < limit);
}
