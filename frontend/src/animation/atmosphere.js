/**
 * Global atmosphere store — the shared "lighting desk" for the whole film.
 *
 * Scenes write a TARGET atmosphere (background color, fog, dust density/speed,
 * accent light) based on their scroll progress; the AtmosphereLayer reads this
 * every animation frame and eases `current` toward `target`, so the environment
 * morphs continuously between scenes — a single unified atmosphere.
 *
 * It's a module singleton (not React state) on purpose: the WebGL render loop
 * reads it 60×/sec and must never trigger React re-renders.
 *
 * Colors are [r, g, b] in 0..1.
 */

export const RESTING_ATMOSPHERE = {
  bg: [0.03, 0.03, 0.04], // near-black void
  fog: 0.18,
  dust: 0.0, // particle opacity/density 0..1
  dustSpeed: 0.05,
  accent: [0.16, 0.59, 1.0], // cool apple-blue light
};

const cloneAtmosphere = (a) => ({
  ...a,
  bg: [...a.bg],
  accent: [...a.accent],
});

const store = {
  current: cloneAtmosphere(RESTING_ATMOSPHERE),
  target: cloneAtmosphere(RESTING_ATMOSPHERE),
  pointer: { x: 0, y: 0 }, // normalized -1..1, eased
  pointerTarget: { x: 0, y: 0 },
  warp: 0, // scroll-velocity warp intensity 0..1.5
  activeScene: 'home',
};

const sceneListeners = new Set();

export function setActiveScene(sceneId) {
  if (!sceneId || store.activeScene === sceneId) return;
  store.activeScene = sceneId;
  sceneListeners.forEach((fn) => fn(sceneId));
}

export function subscribeActiveScene(fn) {
  sceneListeners.add(fn);
  return () => sceneListeners.delete(fn);
}

export function setAtmosphere(partial) {
  Object.assign(store.target, partial);
}

export function resetAtmosphere() {
  store.target = { ...RESTING_ATMOSPHERE };
}

export function getAtmosphereStore() {
  return store;
}

/** Linear blend between two atmosphere descriptors by t (0..1). */
export function blendAtmosphere(a, b, t) {
  const lerp = (x, y) => x + (y - x) * t;
  const lerpArr = (x, y) => x.map((v, i) => lerp(v, y[i]));
  return {
    bg: lerpArr(a.bg, b.bg),
    fog: lerp(a.fog, b.fog),
    dust: lerp(a.dust, b.dust),
    dustSpeed: lerp(a.dustSpeed, b.dustSpeed),
    accent: lerpArr(a.accent, b.accent),
  };
}

/** Begin tracking the pointer for parallax/depth. Returns a cleanup fn. */
export function trackPointer() {
  const onMove = (e) => {
    store.pointerTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
    store.pointerTarget.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  return () => window.removeEventListener('pointermove', onMove);
}
