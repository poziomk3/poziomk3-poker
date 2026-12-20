import equityData from './data/equity169.json';
import { N, dealWeights } from './classes';
import type { Tables } from './pushFold';

/** The solver's inputs: the equity of every class against every other (generated, see `gen:equity`) and the deal weights. */
export function loadTables(): Tables {
  const equity = new Float32Array(N * N);
  equityData.equity.forEach((row, a) => row.forEach((e, b) => (equity[a * N + b] = e)));
  return { equity, weights: dealWeights() };
}
