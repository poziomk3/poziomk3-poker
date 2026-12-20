import type { ReactNode } from 'react';
import s from './Tag.module.css';

export function Tag({ children }: { children: ReactNode }) {
  return <small className={s.tag}>{children}</small>;
}
