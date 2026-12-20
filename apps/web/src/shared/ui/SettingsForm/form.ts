import type { TableSettings } from '@poker/table';

/** The editable form shape of the table rules (everything is a plain number or string). */
export interface SettingsFormValue {
  maxSeats: number;
  startingStack: number;
  small: number;
  big: number;
  turnSeconds: number;
  rebuyMode: 'off' | 'limited' | 'unlimited';
  rebuyMax: number;
}

export const DEFAULT_FORM: SettingsFormValue = {
  maxSeats: 6,
  startingStack: 200,
  small: 1,
  big: 2,
  turnSeconds: 30,
  rebuyMode: 'limited',
  rebuyMax: 2,
};

export const toSettings = (s: SettingsFormValue): TableSettings => ({
  maxSeats: s.maxSeats,
  startingStack: s.startingStack,
  blinds: { small: s.small, big: s.big },
  turnSeconds: s.turnSeconds,
  rebuys: s.rebuyMode === 'limited' ? { mode: 'limited', max: s.rebuyMax } : { mode: s.rebuyMode },
});

export const fromSettings = (t: TableSettings): SettingsFormValue => ({
  maxSeats: t.maxSeats,
  startingStack: t.startingStack,
  small: t.blinds.small,
  big: t.blinds.big,
  turnSeconds: t.turnSeconds,
  rebuyMode: t.rebuys.mode,
  rebuyMax: t.rebuys.mode === 'limited' ? t.rebuys.max : 2,
});
