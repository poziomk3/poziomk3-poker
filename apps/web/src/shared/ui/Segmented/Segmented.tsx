import { cx } from '@/shared/lib';
import s from './Segmented.module.css';

interface Props<T extends string> {
  /** What the choice is about, read out by screen readers. */
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** A row of buttons of which exactly one is chosen, such as Chips or Big blinds. */
export function Segmented<T extends string>({ label, value, options, onChange }: Props<T>) {
  return (
    <div className={s.group} role="radiogroup" aria-label={label} style={{ ['--n' as string]: options.length }}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={cx(s.option, value === o.value && s.on)}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
