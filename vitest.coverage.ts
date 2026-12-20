import type { CoverageOptions } from 'vitest/node';

/** The minimum every package must keep. `npm run coverage` fails when any of the four drops below it. */
export const MINIMUM = 80;

/**
 * One coverage setup for all packages, so the rule is the same everywhere. `exclude` lists what a package cannot
 * test in plain Node, with the reason, so an exclusion is a visible decision rather than a way to hide a gap.
 */
export function coverage(exclude: string[] = []): CoverageOptions {
  return {
    provider: 'v8',
    include: ['src/**/*.{ts,tsx}'],
    exclude: [
      '**/*.test.{ts,tsx}',
      '**/*.d.ts',
      'src/test/**',
      // Barrel files only re-export; there is nothing in them to run.
      'src/**/index.ts',
      ...exclude,
    ],
    reporter: ['text-summary', 'html'],
    reportsDirectory: './coverage',
    thresholds: { statements: MINIMUM, branches: MINIMUM, functions: MINIMUM, lines: MINIMUM },
  };
}
