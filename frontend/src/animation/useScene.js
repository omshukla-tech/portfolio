import { useLayoutEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { setAtmosphere, blendAtmosphere } from './atmosphere';

gsap.registerPlugin(ScrollTrigger);

/**
 * useScene — turns a section into a pinned, scroll-scrubbed cinematic scene
 * over the single unified atmosphere.
 *
 * The FADE ENVELOPE is the overlap fix: because the sections are transparent
 * over a shared atmosphere, each scene starts invisible until it pins and fully
 * dissolves back to the atmosphere before it releases — so the pin handoff
 * shows `Scene A → atmosphere → Scene B`, never two scenes at once. The
 * envelope is part of the scrubbed timeline so it tracks scroll position.
 *
 * @param {React.RefObject} scopeRef  element to pin (and gsap.context scope)
 * @param {object} opts
 * @param {boolean} opts.enabled      false → no-op (fallback layout renders)
 * @param {number|function} opts.distance  pinned scroll length (px or fn)
 * @param {{from:object,to:object}} [opts.atmosphere]  env to lerp across scene
 * @param {(tl:gsap.core.Timeline, self:object)=>void} opts.build  choreography
 * @param {boolean} [opts.fadeIn=true]   start invisible, fade in once pinned
 * @param {boolean} [opts.fadeOut=true]  fade out to atmosphere before releasing
 * @param {Array}   [deps]            re-run when these change
 */
export default function useScene(
  scopeRef,
  { enabled, distance, atmosphere, build, fadeIn = true, fadeOut = true },
  deps = []
) {
  useLayoutEffect(() => {
    if (!enabled || !scopeRef.current) return undefined;

    const ctx = gsap.context((self) => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: scopeRef.current,
          start: 'top top',
          end:
            typeof distance === 'function'
              ? () => `+=${distance()}`
              : `+=${distance}`,
          scrub: 1,
          pin: true,
          pinSpacing: true, // each scene owns a unique, sequential scroll range
          anticipatePin: 0, // never engage a pin before its start
          invalidateOnRefresh: true,
          onUpdate: atmosphere
            ? (st) =>
                setAtmosphere(
                  blendAtmosphere(atmosphere.from, atmosphere.to, st.progress)
                )
            : undefined,
        },
      });

      build(tl, self);

      // Fade envelope (added AFTER build so it brackets the full timeline).
      const el = scopeRef.current;
      const dur = tl.totalDuration() || 1;
      if (fadeOut) {
        tl.to(el, { autoAlpha: 0, ease: 'power1.in', duration: dur * 0.12 }, dur * 0.88);
      }
      if (fadeIn) {
        tl.fromTo(
          el,
          { autoAlpha: 0 },
          { autoAlpha: 1, ease: 'power1.out', duration: dur * 0.1 },
          0
        );
      }
    }, scopeRef);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, distance, ...deps]);
}
