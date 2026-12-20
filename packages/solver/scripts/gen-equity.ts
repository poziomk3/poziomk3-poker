/**
 * Generates src/data/equity169.json: every starting-hand class's equity against every other, all-in before the flop.
 * It is a Monte Carlo estimate, so it takes a few minutes. Run with `npm run gen:equity -w @poker/solver`.
 */
import { writeFileSync } from 'node:fs';
import { mulberry32 } from '@poker/review';
import { CLASSES, N } from '../src/classes';
import { estimateMatrix } from '../src/equityMatrix';

const SAMPLES = Number(process.argv[2] ?? 30000);
const started = Date.now();
const m = estimateMatrix(SAMPLES, mulberry32(20261220), (row) => {
  if (row % 10 === 0) console.log(`row ${row}/${N}  ${Math.round((Date.now() - started) / 1000)}s`);
});
const rows = Array.from({ length: N }, (_, a) =>
  Array.from({ length: N }, (_, b) => Math.round(m[a * N + b]! * 10000) / 10000),
);
writeFileSync(
  new URL('../src/data/equity169.json', import.meta.url),
  JSON.stringify({ samples: SAMPLES, classes: CLASSES, equity: rows }) + '\n',
);
console.log(`done in ${Math.round((Date.now() - started) / 1000)}s`);
