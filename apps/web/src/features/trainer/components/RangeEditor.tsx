import { topPercentClasses } from '@poker/review';
import { Button, RangeGrid } from '@/shared/ui';
import type { RangeInput } from '../hooks/useRangeInput';
import { percent } from '../lib/format';
import { shareOfHands } from '../lib/setup';
import { useText } from '../messages';
import s from './Equity.module.css';

const PRESETS = [10, 25, 50] as const;

interface Props {
  name: string;
  range: RangeInput;
  /** How many two-card hands the range comes to. */
  combos: number;
}

/** The grid, a text box and a few quick ranges, all editing the same range. */
export function RangeEditor({ name, range, combos }: Props) {
  const t = useText();
  return (
    <div className={s.rangeEditor}>
      <RangeGrid label={t('range.grid', { name })} selected={range.classes} onChange={range.setClasses} />
      <div className={s.presets} role="group" aria-label={t('range.presets')}>
        {PRESETS.map((n) => (
          <Button key={n} variant="pre" small onClick={() => range.setClasses(new Set(topPercentClasses(n)))}>
            {t('range.top', { n })}
          </Button>
        ))}
        <Button variant="pre" small onClick={() => range.setClasses(new Set(topPercentClasses(100)))}>
          {t('range.any')}
        </Button>
        <Button small variant="link" onClick={() => range.setClasses(new Set())}>
          {t('range.clear')}
        </Button>
      </div>
      <input
        className={s.rangeText}
        aria-label={t('range.text')}
        placeholder={t('range.placeholder')}
        value={range.text}
        onChange={(e) => range.setText(e.target.value)}
        spellCheck={false}
      />
      {range.invalid.length > 0 && (
        <p className="u-error">{t('range.invalid', { tokens: range.invalid.join(', ') })}</p>
      )}
      <p className={s.stats}>{t('range.stats', { combos, percent: percent(t, shareOfHands(combos)) })}</p>
    </div>
  );
}
