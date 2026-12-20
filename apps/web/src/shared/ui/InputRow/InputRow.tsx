import type { FormHTMLAttributes } from 'react';
import { cx } from '@/shared/lib';
import s from './InputRow.module.css';

/** A form laid out as one input plus its submit button. */
export function InputRow({ className, ...rest }: FormHTMLAttributes<HTMLFormElement>) {
  return <form className={cx(s.row, className)} {...rest} />;
}
