import type { ReactNode } from 'react';
import { cx } from '@/shared/lib';
import s from './Page.module.css';

/** Centered one- or two-column content area. */
export function Page({
  narrow,
  children,
  as: Tag = 'div',
}: {
  narrow?: boolean;
  children: ReactNode;
  as?: 'div' | 'main';
}) {
  return <Tag className={cx(s.page, narrow && s.narrow)}>{children}</Tag>;
}
