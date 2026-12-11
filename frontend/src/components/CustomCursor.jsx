import React, { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';

/**
 * Custom, element-aware cursor: a precise center dot plus a soft trailing ring
 * that lerps behind it. The ring grows and changes character when hovering
 * interactive elements, and can show a contextual label via data attributes:
 *
 *   <a data-cursor="view">…</a>          -> ring shows "view"
 *   <button data-cursor-grow>…</button>  -> ring just enlarges
 *
 * Rendered only on fine-pointer (mouse) devices and skipped for reduced-motion.
 */
function detectPointer() {
  if (typeof window === 'undefined') return false;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer: fine)').matches;
  return fine && !reduced;
}

export default function CustomCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const labelRef = useRef(null);
  const [enabled, setEnabled] = useState(detectPointer);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mqs = [
      window.matchMedia('(prefers-reduced-motion: reduce)'),
      window.matchMedia('(pointer: fine)'),
    ];
    const onChange = () => setEnabled(detectPointer());
    mqs.forEach((mq) => mq.addEventListener('change', onChange));
    return () => mqs.forEach((mq) => mq.removeEventListener('change', onChange));
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return undefined;

    document.documentElement.classList.add('has-custom-cursor');

    // Dot tracks quickly; ring eases for a trailing, weighty feel.
    const dotX = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3.out' });
    const dotY = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3.out' });
    const ringX = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3.out' });
    const ringY = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3.out' });

    let visible = false;
    const onMove = (e) => {
      if (!visible) {
        visible = true;
        gsap.to([dot, ring], { autoAlpha: 1, duration: 0.3 });
      }
      dotX(e.clientX);
      dotY(e.clientY);
      ringX(e.clientX);
      ringY(e.clientY);
    };

    const onLeaveWindow = (e) => {
      // Only hide when the pointer actually leaves the window.
      if (e.relatedTarget || e.toElement) return;
      visible = false;
      gsap.to([dot, ring], { autoAlpha: 0, duration: 0.3 });
    };

    // Delegated hover state for any interactive / opt-in element.
    const interactiveSel =
      'a, button, input, textarea, select, [data-cursor], [data-cursor-grow]';
    const onOver = (e) => {
      const target = e.target.closest && e.target.closest(interactiveSel);
      if (!target) return;
      const label = target.getAttribute('data-cursor');
      ring.classList.add('is-active');
      if (label && labelRef.current) {
        labelRef.current.textContent = label;
        ring.classList.add('has-label');
      }
    };
    const onOut = (e) => {
      const target = e.target.closest && e.target.closest(interactiveSel);
      if (!target) return;
      ring.classList.remove('is-active', 'has-label');
      if (labelRef.current) labelRef.current.textContent = '';
    };
    const onDown = () => ring.classList.add('is-down');
    const onUp = () => ring.classList.remove('is-down');

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseout', onLeaveWindow, { passive: true });
    document.addEventListener('mouseover', onOver, { passive: true });
    document.addEventListener('mouseout', onOut, { passive: true });
    window.addEventListener('mousedown', onDown, { passive: true });
    window.addEventListener('mouseup', onUp, { passive: true });

    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseout', onLeaveWindow);
      document.removeEventListener('mouseover', onOver);
      document.removeEventListener('mouseout', onOut);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      gsap.killTweensOf([dot, ring]);
      document.documentElement.classList.remove('has-custom-cursor');
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="cursor-root" aria-hidden="true">
      <div ref={ringRef} className="cursor-ring">
        <div className="cursor-ring-spinner" />
        <span ref={labelRef} className="cursor-label" />
      </div>
      <div ref={dotRef} className="cursor-dot" />
    </div>
  );
}
