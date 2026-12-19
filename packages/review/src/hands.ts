import { RANKS } from '@poker/engine';

/** Starting-hand classes such as "AA", "AKs", "T9o". */
export function classOfIds(a: number, b: number): string {
  let ra = a >> 2;
  let rb = b >> 2;
  const suited = (a & 3) === (b & 3);
  if (ra < rb) [ra, rb] = [rb, ra];
  const hi = RANKS[ra]!;
  const lo = RANKS[rb]!;
  return ra === rb ? `${hi}${lo}` : `${hi}${lo}${suited ? 's' : 'o'}`;
}

/** Number of concrete two-card combos in a class: 6 pairs, 4 suited, 12 offsuit. */
export const comboCount = (cls: string): number => (cls.length === 2 ? 6 : cls[2] === 's' ? 4 : 12);

/** All concrete combos (as id pairs) of a class. */
export function combosOfClass(cls: string): [number, number][] {
  const r1 = RANKS.indexOf(cls[0] as (typeof RANKS)[number]);
  const r2 = RANKS.indexOf(cls[1] as (typeof RANKS)[number]);
  const out: [number, number][] = [];
  for (let s1 = 0; s1 < 4; s1++) {
    for (let s2 = 0; s2 < 4; s2++) {
      if (r1 === r2) {
        if (s1 < s2) out.push([r1 * 4 + s1, r2 * 4 + s2]);
      } else if (cls[2] === 's' ? s1 === s2 : s1 !== s2) out.push([r1 * 4 + s1, r2 * 4 + s2]);
    }
  }
  return out;
}

/** All 169 class names. */
export function allClasses(): string[] {
  const out: string[] = [];
  for (let i = RANKS.length - 1; i >= 0; i--) {
    for (let j = i; j >= 0; j--) {
      out.push(i === j ? `${RANKS[i]}${RANKS[j]}` : `${RANKS[i]}${RANKS[j]}s`);
      if (i !== j) out.push(`${RANKS[i]}${RANKS[j]}o`);
    }
  }
  return out;
}
