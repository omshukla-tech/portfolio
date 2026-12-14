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
    let prevChroma = '';
    let prevSkew = '';
    let prevAtmKey = '';

    const ease = () => {
      const { current, target, pointer, pointerTarget } = store;
      const k = 0.06;

      let dirty = false;
      for (let i = 0; i < 3; i += 1) {
        const dbg = target.bg[i] - current.bg[i];
        const dac = target.accent[i] - current.accent[i];
        if (Math.abs(dbg) > 0.0005) {
          current.bg[i] += dbg * k;
          dirty = true;
        } else if (dbg !== 0) {
          current.bg[i] = target.bg[i];
          dirty = true;
        }
        if (Math.abs(dac) > 0.0005) {
          current.accent[i] += dac * k;
          dirty = true;
        } else if (dac !== 0) {
          current.accent[i] = target.accent[i];
          dirty = true;
        }
      }

      const dfog = target.fog - current.fog;
      if (Math.abs(dfog) > 0.0005) {
        current.fog += dfog * k;
        dirty = true;
      } else {
        current.fog = target.fog;
      }

      current.dust += (target.dust - current.dust) * k;
      current.dustSpeed += (target.dustSpeed - current.dustSpeed) * k;

      const dpx = pointerTarget.x - pointer.x;
      const dpy = pointerTarget.y - pointer.y;
      if (Math.abs(dpx) > 0.0008 || Math.abs(dpy) > 0.0008) {
        pointer.x += dpx * 0.08;
        pointer.y += dpy * 0.08;
        dirty = true;
      }

      const sy = window.scrollY;
      const delta = sy - lastScrollY;
      lastScrollY = sy;
      const vel = Math.min(Math.abs(delta) / 48, 1.5);
      const dwarp = vel - store.warp;
      if (Math.abs(dwarp) > 0.001 || store.warp > 0.001) {
        store.warp = Math.abs(store.warp + dwarp * 0.12) < 0.001 && vel === 0 ? 0 : store.warp + dwarp * 0.12;
        dirty = true;
      }

      const targetSkew = Math.max(-2.2, Math.min(2.2, delta * 0.045));
      const dskew = targetSkew - signedSkew;
      if (Math.abs(dskew) > 0.001 || Math.abs(signedSkew) > 0.001) {
        signedSkew = Math.abs(signedSkew + dskew * 0.14) < 0.001 && targetSkew === 0 ? 0 : signedSkew + dskew * 0.14;
        dirty = true;
      }

      if (!dirty && prevAtmKey !== '') return;

      const root = document.documentElement;
      const nextChroma = `${(Math.round(store.warp * 45) / 10).toFixed(1)}px`;
      if (nextChroma !== prevChroma) {
        prevChroma = nextChroma;
        root.style.setProperty('--chroma', nextChroma);
      }
      const nextSkew = `${(Math.round(signedSkew * 20) / 20).toFixed(2)}deg`;
      if (nextSkew !== prevSkew) {
        prevSkew = nextSkew;
        root.style.setProperty('--scroll-skew', nextSkew);
      }

      const el = baseRef.current;
      if (el) {
        const bgStr = `${Math.round(current.bg[0] * 255)}, ${Math.round(current.bg[1] * 255)}, ${Math.round(current.bg[2] * 255)}`;
        const acStr = `${Math.round(current.accent[0] * 255)}, ${Math.round(current.accent[1] * 255)}, ${Math.round(current.accent[2] * 255)}`;
        const fogStr = current.fog.toFixed(3);
        const axStr = `${(50 + pointer.x * 8).toFixed(2)}%`;
        const ayStr = `${(42 + pointer.y * 8).toFixed(2)}%`;
        const key = `${bgStr}|${acStr}|${fogStr}|${axStr}|${ayStr}`;
        if (key !== prevAtmKey) {
          prevAtmKey = key;
          el.style.setProperty('--atm-bg', bgStr);
          el.style.setProperty('--atm-accent', acStr);
          el.style.setProperty('--atm-fog', fogStr);
          el.style.setProperty('--atm-x', axStr);
          el.style.setProperty('--atm-y', ayStr);
        }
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
