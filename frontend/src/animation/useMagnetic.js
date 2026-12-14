import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

/**
 * Magnetic interaction + RGB click shockwave ripple.
 * Pulls toward the cursor on fine pointers and spawns a liquid RGB shockwave
 * ripple inside the button on click/tap.
 */
export default function useMagnetic({ strength = 0.35, scale = 1.04 } = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const isTouch = window.matchMedia('(pointer: coarse)').matches;

    const spawnRipple = (e) => {
      const rect = el.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2.2;
      const x = (e.clientX ? e.clientX - rect.left : rect.width * 0.5) - size * 0.5;
      const y = (e.clientY ? e.clientY - rect.top : rect.height * 0.5) - size * 0.5;

      const ripple = document.createElement('span');
      ripple.className = 'magnetic-ripple';
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      el.appendChild(ripple);

      const cleanup = () => ripple.remove();
      ripple.addEventListener('animationend', cleanup, { once: true });
      window.setTimeout(cleanup, 750);
    };

    el.addEventListener('pointerdown', spawnRipple, { passive: true });

    if (isTouch) {
      return () => {
        el.removeEventListener('pointerdown', spawnRipple);
      };
    }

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

    el.addEventListener('mousemove', onMove, { passive: true });
    el.addEventListener('mouseleave', onLeave, { passive: true });

    return () => {
      el.removeEventListener('pointerdown', spawnRipple);
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseleave', onLeave);
      gsap.killTweensOf(el);
    };
  }, [strength, scale]);

  return ref;
}
