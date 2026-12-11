import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { shouldSkipIntro } from './introGate';

gsap.registerPlugin(ScrollTrigger);

/**
 * Central smooth-scroll + scroll-timeline foundation for the whole experience.
 *
 * - Drives the page with Lenis for inertial, "cinematic" scrolling.
 * - Bridges Lenis -> GSAP ScrollTrigger so every pinned scene stays in sync.
 * - Exposes the Lenis instance + a `scrollTo` helper via context so existing
 *   anchor navigation can hand off to Lenis instead of native window.scrollTo.
 * - Degrades gracefully: native scroll for reduced-motion users; Lenis is
 *   paused while the intro preloader holds the page.
 *
 * Reuses (does not replace) the existing IntersectionObserver reveal system —
 * Lenis still dispatches native 'scroll' events, so ScrollProgress and the hero
 * parallax keep working untouched.
 */

const SmoothScrollContext = createContext({
  lenis: null,
  scrollTo: () => {},
});

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}

export default function SmoothScrollProvider({ children, paused = false }) {
  const lenisRef = useRef(null);
  const [lenis, setLenis] = useState(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    // Mobile/touch and reduced-motion users keep 100% native OS touch/scroll
    // momentum (no wheel/touch interception from Lenis).
    if (prefersReduced || shouldSkipIntro()) {
      return undefined;
    }

    const instance = new Lenis({
      duration: 0.85,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // expo-out
      smoothWheel: true,
      syncTouch: false, // keep native momentum on touch devices
      touchMultiplier: 1.2,
    });

    lenisRef.current = instance;
    setLenis(instance);

    // Drive Lenis from GSAP's ticker for a single, synchronized rAF loop.
    const raf = (time) => instance.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    // Keep ScrollTrigger in lockstep with Lenis-driven scroll.
    instance.on('scroll', ScrollTrigger.update);

    return () => {
      gsap.ticker.remove(raf);
      instance.off('scroll', ScrollTrigger.update);
      instance.destroy();
      lenisRef.current = null;
      setLenis(null);
    };
  }, []);

  // Pause/resume in step with the intro preloader (which locks the page).
  useEffect(() => {
    const instance = lenisRef.current;
    if (!instance) return;
    if (paused) {
      instance.stop();
    } else {
      instance.start();
      // Recompute trigger positions once the layout is interactive again.
      requestAnimationFrame(() => ScrollTrigger.refresh());
    }
  }, [paused, lenis]);

  // Unified scroll-to that prefers Lenis, falls back to native smooth scroll.
  const scrollTo = useCallback((target, options = {}) => {
    const instance = lenisRef.current;
    if (instance) {
      instance.scrollTo(target, { offset: -52, duration: 1.2, ...options });
      return;
    }
    // Reduced-motion / no-Lenis fallback.
    const el =
      typeof target === 'string' ? document.querySelector(target) : target;
    if (el && el.getBoundingClientRect) {
      const top =
        el.getBoundingClientRect().top +
        window.pageYOffset +
        (options.offset ?? -52);
      window.scrollTo({ top, behavior: 'smooth' });
    }
  }, []);

  return (
    <SmoothScrollContext.Provider value={{ lenis, scrollTo }}>
      {children}
    </SmoothScrollContext.Provider>
  );
}
