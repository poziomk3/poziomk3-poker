import type { TableSettings } from '@poker/table';

export interface InfoRow {
  label: string;
  value: string;
}

const refills = (rule: TableSettings['rebuys']): string => {
  if (rule.mode === 'off') return 'Not allowed';
  if (rule.mode === 'unlimited') return 'Unlimited';
  return rule.max === 1 ? 'Once per player' : `Up to ${rule.max} per player`;
};

/** The rules of a table as label and value pairs, for the table info panel. */
export function infoRows(settings: TableSettings, handNumber: number): InfoRow[] {
  const { blinds, startingStack, turnSeconds, maxSeats, rebuys } = settings;
  return [
    { label: 'Blinds', value: `${blinds.small.toLocaleString()} / ${blinds.big.toLocaleString()}` },
    {
      label: 'Starting stack',
      value: `${startingStack.toLocaleString()} (${Math.round(startingStack / blinds.big)} big blinds)`,
    },
    { label: 'Time to act', value: `${turnSeconds} seconds` },
    { label: 'Seats', value: String(maxSeats) },
    { label: 'Refills', value: refills(rebuys) },
    { label: 'Hand', value: handNumber > 0 ? `#${handNumber}` : 'Not started' },
  ];
}
