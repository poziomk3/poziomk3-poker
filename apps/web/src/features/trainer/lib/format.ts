import type { Text } from '../messages';

/** A share from 0 to 1 as a percentage with at most one decimal. */
export const percent = (t: Text, share: number): string => t('fmt.percent', { n: Math.round(share * 1000) / 10 });

export const round2 = (n: number): number => Math.round(n * 100) / 100;
