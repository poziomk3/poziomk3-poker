import { Segmented } from '@/shared/ui';
import type { AmountMode } from './format';
import { useText } from './messages';

interface Props {
  mode: AmountMode;
  onChange: (mode: AmountMode) => void;
}

/** Two buttons side by side: show amounts as chips or as big blinds. */
export function AmountModeControl({ mode, onChange }: Props) {
  const t = useText();
  const options = [
    { value: 'chips', label: t('mode.chips') },
    { value: 'bb', label: t('mode.bb') },
  ] as const;
  return <Segmented label={t('mode.label')} value={mode} options={options} onChange={onChange} />;
}
