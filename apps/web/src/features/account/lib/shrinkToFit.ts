export interface Attempt {
  /** Side of the square picture, in pixels. */
  side: number;
  /** Compression quality from 0 to 1. */
  quality: number;
}

/** From best to smallest. A picture of a face at 192 px is a few KB, so the first try nearly always fits. */
export const ATTEMPTS: readonly Attempt[] = [
  { side: 192, quality: 0.85 },
  { side: 192, quality: 0.7 },
  { side: 160, quality: 0.6 },
  { side: 128, quality: 0.5 },
];

/** Tries each size in turn until the result is small enough, or null if even the smallest is too big. */
export async function shrinkToFit<T extends { size: number }>(
  render: (attempt: Attempt) => Promise<T | null>,
  maxBytes: number,
  attempts: readonly Attempt[] = ATTEMPTS,
): Promise<T | null> {
  for (const attempt of attempts) {
    const out = await render(attempt);
    if (out && out.size > 0 && out.size <= maxBytes) return out;
  }
  return null;
}
