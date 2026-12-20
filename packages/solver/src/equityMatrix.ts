import { scoreIds } from '@poker/engine';
import { N, dealPairs } from './classes';

/**
 * Class `a`'s share of the pot against class `b` when all five board cards come out and neither player folds, by
 * dealing `samples` random hands from the two classes (any that share no card) and random boards. Ties count half.
 */
export function classEquity(a: number, b: number, samples: number, rng: () => number): number {
  const pairs = dealPairs(a, b);
  const deck = new Int8Array(52);
  const x = new Int8Array(7);
  const y = new Int8Array(7);
  let total = 0;
  for (let s = 0; s < samples; s++) {
    const [h, v] = pairs[Math.floor(rng() * pairs.length)]!;
    let n = 0;
    for (let id = 0; id < 52; id++) if (id !== h[0] && id !== h[1] && id !== v[0] && id !== v[1]) deck[n++] = id;
    for (let k = 0; k < 5; k++) {
      const j = k + Math.floor(rng() * (n - k));
      const t = deck[k]!;
      deck[k] = deck[j]!;
      deck[j] = t;
    }
    x[0] = h[0];
    x[1] = h[1];
    y[0] = v[0];
    y[1] = v[1];
    for (let k = 0; k < 5; k++) x[2 + k] = y[2 + k] = deck[k]!;
    const sx = scoreIds(x, 7);
    const sy = scoreIds(y, 7);
    total += sx > sy ? 1 : sx === sy ? 0.5 : 0;
  }
  return total / samples;
}

/**
 * The whole 169 x 169 table: `m[a * N + b]` is class a's equity against class b. Only half is worked out; the other
 * half is one minus it, and a class against itself is exactly a half.
 */
export function estimateMatrix(samples: number, rng: () => number, onRow?: (row: number) => void): Float32Array {
  const m = new Float32Array(N * N);
  for (let a = 0; a < N; a++) {
    m[a * N + a] = 0.5;
    for (let b = a + 1; b < N; b++) {
      const e = classEquity(a, b, samples, rng);
      m[a * N + b] = e;
      m[b * N + a] = 1 - e;
    }
    onRow?.(a);
  }
  return m;
}
