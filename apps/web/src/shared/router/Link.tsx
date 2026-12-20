import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { navigate } from './nav';

/**
 * A link inside the app: a plain click changes the page without a reload; new-tab clicks keep working as usual.
 * Addresses under /api/ (such as signing in with Google) are served by the Worker, so they are always a real load.
 */
export function Link({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    const plain = e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
    if (e.defaultPrevented || !plain || rest.target === '_blank' || href.startsWith('/api/')) return;
    e.preventDefault();
    navigate(href);
  };
  return <a href={href} onClick={go} {...rest} />;
}
