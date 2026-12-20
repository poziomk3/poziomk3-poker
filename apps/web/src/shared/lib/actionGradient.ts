export type ActionKind = 'fold' | 'call' | 'raise';

/**
 * The background of one square of a range chart: side by side, one colour per action, each as wide as the hand takes
 * that action. `mix` is how often each action is taken; it is scaled to fill the square even if it is a hair off 1.
 */
export function actionGradient(kinds: readonly ActionKind[], mix: readonly number[]): string {
  const total = mix.reduce((a, b) => a + Math.max(0, b), 0);
  if (total <= 0) return `var(--a-${kinds[0] ?? 'fold'})`;
  const stops: string[] = [];
  let from = 0;
  kinds.forEach((kind, i) => {
    const share = Math.max(0, mix[i] ?? 0) / total;
    if (share <= 0) return;
    const to = i === kinds.length - 1 ? 100 : Math.min(100, from + share * 100);
    stops.push(`var(--a-${kind}) ${round(from)}% ${round(to)}%`);
    from = to;
  });
  // A single colour needs no gradient.
  return stops.length === 1
    ? stops[0]!.replace(/ \d+(\.\d+)?% \d+(\.\d+)?%$/, '')
    : `linear-gradient(to right, ${stops.join(', ')})`;
}

const round = (n: number): number => Math.round(n * 10) / 10;
