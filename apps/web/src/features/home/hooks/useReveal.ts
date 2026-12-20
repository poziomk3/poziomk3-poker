import { useEffect, useRef, useState } from 'react';

/** True once the element has scrolled into view (and stays true). Without IntersectionObserver it is true at once. */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [shown, setShown] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const el = ref.current;
    if (shown || !el) return;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setShown(true);
          watcher.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [shown]);
  return { ref, shown };
}
