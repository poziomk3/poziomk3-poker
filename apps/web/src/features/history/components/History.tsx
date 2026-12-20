import type { HandRecordView } from '@poker/table';
import { cx } from '@/shared/lib';
import { Drawer } from '@/shared/ui';
import { useText } from '../messages';
import { HandCard } from './HandCard';
import s from './History.module.css';

/** Drawer listing the last finished hands, newest first. */
export function History({ hands, onClose }: { hands: HandRecordView[]; onClose: () => void }) {
  const t = useText();
  return (
    <Drawer title={t('title')} onClose={onClose}>
      {hands.length === 0 && <p className={cx('u-muted', s.pad)}>{t('empty')}</p>}
      <div className={s.hlist}>
        {hands.map((h, i) => (
          <HandCard key={h.number} hand={h} open={i === 0} />
        ))}
      </div>
    </Drawer>
  );
}
