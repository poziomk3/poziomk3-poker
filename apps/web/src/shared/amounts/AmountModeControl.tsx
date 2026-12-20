import { cx } from '@/shared/lib';
import type { AmountMode } from './format';
import { useText } from './messages';
import s from './AmountModeControl.module.css';

const MODES: AmountMode[] = ['chips', 'bb'];

interface Props {
  mode: AmountMode;
  onChange: (mode: AmountMode) => void;
}

/** Two buttons side by side: show amounts as chips or as big blinds. */
export function AmountModeControl({ mode, onChange }: Props) {
  const t = useText();
  return (
    <div className={s.group} role="radiogroup" aria-label={t('mode.label')}>
      {MODES.map((m) => (
        <button
          key={m}
          type="button"
          role="radio"
          aria-checked={mode === m}
          className={cx(s.option, mode === m && s.on)}
          onClick={() => onChange(m)}
        >
          {t(`mode.${m}`)}
        </button>
      ))}
    </div>
  );
}
