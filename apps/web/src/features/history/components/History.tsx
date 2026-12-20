import type { HandRecordView } from '@poker/table';
import { cx } from '@/shared/lib';
import { Drawer } from '@/shared/ui';
import { HandCard } from './HandCard';
import s from './History.module.css';

/** Drawer listing the last finished hands, newest first. */
export function History({ hands, onClose }: { hands: HandRecordView[]; onClose: () => void }) {
  return (
    <Drawer title="Hand history" onClose={onClose}>
      {hands.length === 0 && <p className={cx('u-muted', s.pad)}>No finished hands yet.</p>}
      <div className={s.hlist}>
        {hands.map((h, i) => (
          <HandCard key={h.number} hand={h} open={i === 0} />
        ))}
      </div>
    </Drawer>
  );
}
