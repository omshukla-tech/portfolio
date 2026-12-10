import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#%&$*<>';

/**
 * Decodes an element's text through cybernetic glyphs once when it enters view.
 * Always restores the exact original text.
 */
export function useScrambleScope(scopeRef, enabled = true, selector = '.section-label') {
  useEffect(() => {
    if (!enabled || !scopeRef.current) return undefined;
    const targets = Array.from(scopeRef.current.querySelectorAll(selector));
    if (!targets.length) return undefined;

    const cleanups = [];

    targets.forEach((el) => {
      const original = el.dataset.originalText || el.textContent;
      el.dataset.originalText = original;
      let rafId = 0;

      const trigger = ScrollTrigger.create({
        trigger: el,
        start: 'top 95%',
        once: true,
        onEnter: () => {
          const start = performance.now();
          const duration = 680;

          const tick = (now) => {
            const p = Math.min((now - start) / duration, 1);
            const resolved = Math.floor(p * original.length);
            let out = '';
            for (let i = 0; i < original.length; i += 1) {
              const ch = original[i];
              if (ch === ' ' || ch === '/' || i < resolved) {
                out += ch;
              } else {
                out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
              }
            }
            el.textContent = out;
            if (p < 1) {
              rafId = requestAnimationFrame(tick);
            } else {
              el.textContent = original;
            }
          };

          rafId = requestAnimationFrame(tick);
        },
      });

      cleanups.push(() => {
        cancelAnimationFrame(rafId);
        trigger.kill();
        el.textContent = original;
      });
    });

    return () => cleanups.forEach((fn) => fn());
  }, [scopeRef, enabled, selector]);
}
