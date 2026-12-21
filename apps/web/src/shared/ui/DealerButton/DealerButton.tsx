import s from './DealerButton.module.css';

interface Props {
  /** Where it sits, in percent of the table. It slides when these change. */
  x: number;
  y: number;
  title: string;
}

/** The dealer button: a pearl disc with a gold ring, resting on the rail beside its player. */
export function DealerButton({ x, y, title }: Props) {
  return (
    <div className={s.dealerBtn} style={{ left: `${x}%`, top: `${y}%` }} title={title}>
      <span>D</span>
    </div>
  );
}
