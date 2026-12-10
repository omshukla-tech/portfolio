/**
 * Determines whether the fullscreen intro video should be bypassed so mobile,
 * touch, desktop-site phone browsers, and reduced-motion visitors land
 * directly on the page without an opaque video lock.
 */
export function shouldSkipIntro() {
  if (typeof window === 'undefined') return true;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const anyCoarseNoFine =
    window.matchMedia('(any-pointer: coarse)').matches &&
    !window.matchMedia('(pointer: fine)').matches;
  const noHover = window.matchMedia('(hover: none)').matches;
  const small = window.matchMedia('(max-width: 900px)').matches;
  const ua = navigator.userAgent || '';
  const mobileUA =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return reduced || coarse || anyCoarseNoFine || noHover || small || mobileUA;
}
