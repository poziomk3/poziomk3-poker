import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { cx } from '@/shared/lib';
import type { SettingsFormValue } from './form';
import s from './SettingsForm.module.css';

interface Props {
  value: SettingsFormValue;
  onChange: (value: SettingsFormValue) => void;
  onSubmit: (e: FormEvent) => void;
  /** Single-column layout for narrow containers such as a drawer. */
  compact?: boolean;
  /** Rendered after the fields: usually an error message and the submit button. */
  children?: ReactNode;
}

/** The table rules as a form, shared by "create table" and the host's settings drawer. */
export function SettingsForm({ value: v, onChange, onSubmit, compact, children }: Props) {
  const num = (k: keyof SettingsFormValue) => (e: ChangeEvent<HTMLInputElement>) =>
    onChange({ ...v, [k]: Number(e.target.value) });
  return (
    <form className={cx(s.form, compact && s.compact)} onSubmit={onSubmit}>
      <label>
        Seats
        <input type="number" min={2} max={9} value={v.maxSeats} onChange={num('maxSeats')} />
      </label>
      <label>
        Starting stack (chips)
        <input type="number" min={1} value={v.startingStack} onChange={num('startingStack')} />
      </label>
      <label>
        Small blind
        <input type="number" min={1} value={v.small} onChange={num('small')} />
      </label>
      <label>
        Big blind
        <input type="number" min={1} value={v.big} onChange={num('big')} />
      </label>
      <label>
        Time to act (seconds)
        <input type="number" min={5} max={600} value={v.turnSeconds} onChange={num('turnSeconds')} />
      </label>
      <label>
        Refills
        <select
          value={v.rebuyMode}
          onChange={(e) => onChange({ ...v, rebuyMode: e.target.value as SettingsFormValue['rebuyMode'] })}
        >
          <option value="off">Not allowed</option>
          <option value="limited">Limited</option>
          <option value="unlimited">Unlimited</option>
        </select>
      </label>
      {v.rebuyMode === 'limited' && (
        <label>
          Max refills per player
          <input type="number" min={1} value={v.rebuyMax} onChange={num('rebuyMax')} />
        </label>
      )}
      {children}
    </form>
  );
}
