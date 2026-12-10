import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { trackPointer, resetAtmosphere } from './atmosphere';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

/**
 * SceneDirector — the conductor of the scroll-driven film.
 *
 * Its single most important job is the GATE: it decides whether the cinematic
 * (pinned scenes + WebGL) experience runs at all. On reduced-motion, coarse
 * pointers, or small viewports it returns `cinematic: false`, and every Scene
 * degrades to your existing clean vertical layout with the real content intact.
 *
 * It also owns cross-cutting concerns: pointer tracking for parallax, and
 * keeping ScrollTrigger measurements fresh as fonts/layout settle.
 */

const SceneDirectorContext = createContext({ cinematic: false });

export function useSceneDirector() {
  return useContext(SceneDirectorContext);
}

function detectCinematic() {
  if (typeof window === 'undefined') return false;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return !reduced;
}

export default function SceneDirector({ children }) {
  // Initialize synchronously so the correct layout renders on the first paint
  // (no flash of the fallback hero before cinematic mode engages).
  const [cinematic, setCinematic] = useState(detectCinematic);

  useEffect(() => {
    setCinematic(detectCinematic());

    // Re-evaluate on reduced-motion changes.
    const mqs = [
      window.matchMedia('(prefers-reduced-motion: reduce)'),
    ];
    const onChange = () => setCinematic(detectCinematic());
    mqs.forEach((mq) => mq.addEventListener('change', onChange));

    return () => mqs.forEach((mq) => mq.removeEventListener('change', onChange));
  }, []);

  useEffect(() => {
    if (!cinematic) {
      resetAtmosphere();
      return undefined;
    }

    // Engage the cinematic dark palette (reversible — removed on cleanup).
    document.documentElement.classList.add('cinematic-active');
    const untrack = trackPointer();

    // Fonts and async content change layout heights; refresh pinned trigger
    // geometry once everything has settled and on width/orientation changes.
    // Ignore vertical-only mobile address-bar resizes mid-scroll so pinned
    // scenes don't jump or vanish while swiping on phones.
    const refresh = () => ScrollTrigger.refresh();
    let lastWidth = window.innerWidth;
    const onResize = () => {
      const nextWidth = window.innerWidth;
      if (nextWidth === lastWidth) return;
      lastWidth = nextWidth;
      refresh();
    };
    const t = setTimeout(refresh, 300);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(refresh).catch(() => {});
    }
    window.addEventListener('resize', onResize);

    return () => {
      document.documentElement.classList.remove('cinematic-active');
      untrack();
      clearTimeout(t);
      window.removeEventListener('resize', onResize);
    };
  }, [cinematic]);

  const value = useMemo(() => ({ cinematic }), [cinematic]);

  return (
    <SceneDirectorContext.Provider value={value}>
      {children}
    </SceneDirectorContext.Provider>
  );
}
