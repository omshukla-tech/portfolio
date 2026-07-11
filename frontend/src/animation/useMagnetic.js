import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

/**
 * Magnetic interaction: the element softly pulls toward the cursor while it is
 * nearby, then springs back on leave. Returns a ref to spread onto any element.
 *
 *   const ref = useMagnetic();
 *   <a ref={ref} className="btn-primary">…</a>
 *
 * Disabled automatically for touch devices and reduced-motion users.
 */
export default function useMagnetic({ strength = 0.35, scale = 1 } = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (prefersReduced || isTouch) return undefined;

    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.45)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.45)' });

    const onMove = (e) => {
      const rect = el.getBoundingClientRect();
      const relX = e.clientX - (rect.left + rect.width / 2);
      const relY = e.clientY - (rect.top + rect.height / 2);
      xTo(relX * strength);
      yTo(relY * strength);
      if (scale !== 1) gsap.to(el, { scale, duration: 0.3, ease: 'power3.out' });
    };

    const onLeave = () => {
      xTo(0);
      yTo(0);
      if (scale !== 1) gsap.to(el, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.4)' });
    };

    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', onLeave);

    return () => {
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseleave', onLeave);
      gsap.killTweensOf(el);
    };
  }, [strength, scale]);

  return ref;
}
