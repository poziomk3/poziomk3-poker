import type { TableSettings } from '@poker/table';

export interface SettingsForm {
  maxSeats: number;
  startingStack: number;
  small: number;
  big: number;
  turnSeconds: number;
  rebuyMode: 'off' | 'limited' | 'unlimited';
  rebuyMax: number;
}

export const DEFAULT_FORM: SettingsForm = { maxSeats: 6, startingStack: 200, small: 1, big: 2, turnSeconds: 30, rebuyMode: 'limited', rebuyMax: 2 };

export const toSettings = (s: SettingsForm): TableSettings => ({
  maxSeats: s.maxSeats,
  startingStack: s.startingStack,
  blinds: { small: s.small, big: s.big },
  turnSeconds: s.turnSeconds,
  rebuys: s.rebuyMode === 'limited' ? { mode: 'limited', max: s.rebuyMax } : { mode: s.rebuyMode },
});

export const fromSettings = (t: TableSettings): SettingsForm => ({
  maxSeats: t.maxSeats,
  startingStack: t.startingStack,
  small: t.blinds.small,
  big: t.blinds.big,
  turnSeconds: t.turnSeconds,
  rebuyMode: t.rebuys.mode,
  rebuyMax: t.rebuys.mode === 'limited' ? t.rebuys.max : 2,
});

export function SettingsFields({ value: s, onChange }: { value: SettingsForm; onChange: (s: SettingsForm) => void }) {
  const num = (k: keyof SettingsForm) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...s, [k]: Number(e.target.value) });
  return (
    <>
      <label>Seats<input type="number" min={2} max={9} value={s.maxSeats} onChange={num('maxSeats')} /></label>
      <label>Starting stack (chips)<input type="number" min={1} value={s.startingStack} onChange={num('startingStack')} /></label>
      <label>Small blind<input type="number" min={1} value={s.small} onChange={num('small')} /></label>
      <label>Big blind<input type="number" min={1} value={s.big} onChange={num('big')} /></label>
      <label>Time to act (seconds)<input type="number" min={5} max={600} value={s.turnSeconds} onChange={num('turnSeconds')} /></label>
      <label>
        Refills
        <select value={s.rebuyMode} onChange={(e) => onChange({ ...s, rebuyMode: e.target.value as SettingsForm['rebuyMode'] })}>
          <option value="off">Not allowed</option>
          <option value="limited">Limited</option>
          <option value="unlimited">Unlimited</option>
        </select>
      </label>
      {s.rebuyMode === 'limited' && (
        <label>Max refills per player<input type="number" min={1} value={s.rebuyMax} onChange={num('rebuyMax')} /></label>
      )}
    </>
  );
}
