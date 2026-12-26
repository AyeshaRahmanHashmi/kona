import { useEffect, useRef } from 'react';

/** Adds the "in" class when the element scrolls into view (see .reveal in animations.css). */
export function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let timer;
    const show = () => {
      el.classList.add('in');
      const delay = parseInt(getComputedStyle(el).getPropertyValue('--delay'), 10) || 0;
      timer = setTimeout(() => el.classList.add('done'), 750 + delay);
    };
    if (!('IntersectionObserver' in window)) { show(); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { show(); io.disconnect(); } }, { threshold: 0.12 });
    io.observe(el);
    return () => { io.disconnect(); clearTimeout(timer); };
  }, []);
  return ref;
}
