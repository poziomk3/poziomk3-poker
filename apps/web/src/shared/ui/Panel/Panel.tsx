import type { HTMLAttributes } from 'react';
import { cx } from '@/shared/lib';
import s from './Panel.module.css';

export function Panel({ className, ...rest }: HTMLAttributes<HTMLElement>) {
  return <section className={cx(s.panel, className)} {...rest} />;
}
