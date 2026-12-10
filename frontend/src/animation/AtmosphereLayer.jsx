import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { getAtmosphereStore } from './atmosphere';
import { useSceneDirector } from './SceneDirector';
import WebGLBoundary from './WebGLBoundary';
import SectionEmblem from '../components/SectionEmblem';

// Code-split: the whole three.js bundle only downloads on capable devices.
const DustCanvas = lazy(() => import('./DustCanvas'));

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

/**
 * AtmosphereLayer — the single unified environment behind the entire film.
 *
 * Two stacked layers:
 *  1. A CSS gradient/fog base whose colors are driven every frame from the
 *     atmosphere store. This produces the morphing-color environment and is the
 *     graceful fallback when WebGL is unavailable.
 *  2. A lazy WebGL dust field layered on top for depth (capable devices only).
 *
 * Owns the single easing loop (on the shared GSAP ticker) that eases `current`
 * toward each scene's `target`, so transitions feel connected, never snapped.
 */
export default function AtmosphereLayer() {
  const { cinematic, reducedMotion } = useSceneDirector();
  const baseRef = useRef(null);
  const [showWebGL] = useState(() => (typeof window !== 'undefined' ? supportsWebGL() : false));

  useEffect(() => {
    const store = getAtmosphereStore();
    let lastScrollY = window.scrollY;
    let signedSkew = 0;

    const ease = () => {
      const { current, target, pointer, pointerTarget } = store;
      const k = 0.06;
      current.bg = current.bg.map((v, i) => v + (target.bg[i] - v) * k);
      current.accent = current.accent.map((v, i) => v + (target.accent[i] - v) * k);
      current.fog += (target.fog - current.fog) * k;
      current.dust += (target.dust - current.dust) * k;
      current.dustSpeed += (target.dustSpeed - current.dustSpeed) * k;
      pointer.x += (pointerTarget.x - pointer.x) * 0.08;
      pointer.y += (pointerTarget.y - pointer.y) * 0.08;

      const sy = window.scrollY;
      const delta = sy - lastScrollY;
      lastScrollY = sy;
      const vel = Math.min(Math.abs(delta) / 48, 1.5);
      store.warp += (vel - store.warp) * 0.12;

      const targetSkew = Math.max(-2.2, Math.min(2.2, delta * 0.045));
      signedSkew += (targetSkew - signedSkew) * 0.14;

      const root = document.documentElement;
      root.style.setProperty('--chroma', `${(store.warp * 4.5).toFixed(2)}px`);
      root.style.setProperty('--scroll-skew', `${signedSkew.toFixed(3)}deg`);

      const el = baseRef.current;
      if (el) {
        const toRGB = (c) =>
          `${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)}`;
        el.style.setProperty('--atm-bg', toRGB(current.bg));
        el.style.setProperty('--atm-accent', toRGB(current.accent));
        el.style.setProperty('--atm-fog', current.fog.toFixed(3));
        el.style.setProperty('--atm-x', `${50 + pointer.x * 8}%`);
        el.style.setProperty('--atm-y', `${42 + pointer.y * 8}%`);
      }
    };

    gsap.ticker.add(ease);
    return () => gsap.ticker.remove(ease);
  }, []);

  // Outside cinematic mode (mobile / reduced-motion) the normal themed page and
  // its existing BackgroundGrid are used untouched — render no atmosphere.
  if (!cinematic) return null;

  return (
    <>
      <div className="atmosphere-layer" ref={baseRef} aria-hidden="true">
        <div className="atmosphere-base" />
        {showWebGL && !reducedMotion && (
          <WebGLBoundary>
            <Suspense fallback={null}>
              <div className="atmosphere-webgl">
                <DustCanvas />
              </div>
            </Suspense>
          </WebGLBoundary>
        )}
      </div>
      <SectionEmblem />
    </>
  );
}
