import type { TableSettings } from '@poker/table';
import type { Text } from '../messages';

export interface InfoRow {
  id: 'blinds' | 'stack' | 'time' | 'seats' | 'refills' | 'hand';
  label: string;
  value: string;
}

const refills = (rule: TableSettings['rebuys'], t: Text): string => {
  if (rule.mode === 'off') return t('info.refills.off');
  if (rule.mode === 'unlimited') return t('info.refills.unlimited');
  return rule.max === 1 ? t('info.refills.once') : t('info.refills.limited', { max: rule.max });
};

/** The rules of a table as label and value pairs, for the table info panel. */
export function infoRows(settings: TableSettings, handNumber: number, t: Text): InfoRow[] {
  const { blinds, startingStack, turnSeconds, maxSeats, rebuys } = settings;
  return [
    { id: 'blinds', label: t('info.blinds'), value: t('info.blinds.value', { small: blinds.small, big: blinds.big }) },
    {
      id: 'stack',
      label: t('info.stack'),
      value: t('info.stack.value', { chips: startingStack, bb: Math.round(startingStack / blinds.big) }),
    },
    { id: 'time', label: t('info.time'), value: t('info.time.value', { n: turnSeconds }) },
    { id: 'seats', label: t('info.seats'), value: String(maxSeats) },
    { id: 'refills', label: t('info.refills'), value: refills(rebuys, t) },
    {
      id: 'hand',
      label: t('info.hand'),
      value: handNumber > 0 ? t('info.hand.value', { n: handNumber }) : t('info.hand.none'),
    },
  ];
}
