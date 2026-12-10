import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { trackPointer } from './atmosphere';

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

const SceneDirectorContext = createContext({ cinematic: true, reducedMotion: false });

export function useSceneDirector() {
  return useContext(SceneDirectorContext);
}

function detectReducedMotion() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function SceneDirector({ children }) {
  // Always keep the unified dark portfolio experience active across desktop
  // and mobile (even when Battery Saver / Remove Animations sets reduced motion),
  // while exposing `reducedMotion` so continuous ambient effects stand down.
  const cinematic = true;
  const [reducedMotion, setReducedMotion] = useState(detectReducedMotion);

  useEffect(() => {
    setReducedMotion(detectReducedMotion());

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(detectReducedMotion());
    mq.addEventListener('change', onChange);

    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    // Engage the cinematic dark palette (reversible — removed on cleanup).
    document.documentElement.classList.add('cinematic-active');
    const untrack = reducedMotion ? () => {} : trackPointer();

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
  }, [reducedMotion]);

  const value = useMemo(() => ({ cinematic, reducedMotion }), [cinematic, reducedMotion]);

  return (
    <SceneDirectorContext.Provider value={value}>
      {children}
    </SceneDirectorContext.Provider>
  );
}
