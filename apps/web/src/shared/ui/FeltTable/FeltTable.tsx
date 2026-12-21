import type { CSSProperties, ReactNode } from 'react';
import s from './FeltTable.module.css';

interface Props {
  /** What goes on the table. Children are placed with `position: absolute`, in percent of the table. */
  children: ReactNode;
  /** The space around the table, as CSS padding. A screen with controls over a corner leaves room for them here. */
  padding?: string;
  /** The same on a narrow, tall screen, where the table stands upright. */
  portraitPadding?: string;
}

/** The oval table: wooden rail, cloth, gold betting line and the logo. It fills its space and sizes its own text. */
export function FeltTable({ children, padding = '24px 3vw', portraitPadding = '48px 6vw' }: Props) {
  const style = {
    ['--felt-pad' as string]: padding,
    ['--felt-pad-portrait' as string]: portraitPadding,
  } as CSSProperties;
  return (
    <div className={s.feltWrap} style={style}>
      <div className={s.felt}>
        <div className={s.cloth} />
        <div className={s.logo} role="img" aria-label="p3poker" />
        <div className={s.piping} />
        {children}
      </div>
    </div>
  );
}
