/**
 * Generates src/data/pushfold.json: the heads-up push-or-fold equilibrium for every stack from 1 to 20 big blinds in
 * steps of half a blind. Needs src/data/equity169.json first. Run with `npm run gen:pushfold -w @poker/solver`.
 */
import { writeFileSync } from 'node:fs';
import { CLASSES } from '../src/classes';
import { solvePushFold } from '../src/pushFold';
import { loadTables } from '../src/tables';

const ITERATIONS = Number(process.argv[2] ?? 4000);
const tables = loadTables();
const stacks: number[] = [];
for (let s = 1; s <= 20; s += 0.5) stacks.push(s);

const round = (xs: number[], places: number) => xs.map((x) => Math.round(x * 10 ** places) / 10 ** places);
const charts = stacks.map((stack) => {
  const c = solvePushFold(stack, tables, ITERATIONS);
  console.log(`${stack}bb exploitability ${c.exploitability.toExponential(2)}`);
  return {
    stack,
    push: round(c.push, 3),
    call: round(c.call, 3),
    evPush: round(c.evPush, 4),
    evCall: round(c.evCall, 4),
  };
});
writeFileSync(
  new URL('../src/data/pushfold.json', import.meta.url),
  JSON.stringify({ iterations: ITERATIONS, classes: CLASSES, charts }) + '\n',
);
