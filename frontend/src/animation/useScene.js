import { useLayoutEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { setAtmosphere, blendAtmosphere, setActiveScene } from './atmosphere';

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
  { enabled, distance, atmosphere, build, buildEnter, start = 'top top', fadeIn = false, fadeOut = false },
  deps = []
) {
  useLayoutEffect(() => {
    if (!enabled || !scopeRef.current) return undefined;

    const ctx = gsap.context((self) => {
      if (buildEnter) {
        const enterTl = gsap.timeline({
          scrollTrigger: {
            trigger: scopeRef.current,
            start: 'top 95%',
            end: 'top 5%',
            scrub: 0.65,
            invalidateOnRefresh: true,
            onEnter: () => setActiveScene(scopeRef.current?.id),
          },
        });
        buildEnter(enterTl, self);
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: scopeRef.current,
          start,
          end:
            typeof distance === 'function'
              ? () => `+=${distance()}`
              : `+=${distance}`,
          scrub: 0.15,
          pin: true,
          pinSpacing: true, // each scene owns a unique, sequential scroll range
          anticipatePin: 1, // lock pin cleanly without jumping on first scroll
          invalidateOnRefresh: true,
          onEnter: () => setActiveScene(scopeRef.current?.id),
          onEnterBack: () => setActiveScene(scopeRef.current?.id),
          onUpdate: atmosphere
            ? (st) => {
                setActiveScene(scopeRef.current?.id);
                setAtmosphere(
                  blendAtmosphere(atmosphere.from, atmosphere.to, st.progress)
                );
              }
            : undefined,
        },
      });

      build(tl, self);

      // Optional fade envelope (disabled by default so transitions never leave
      // blank 100vh voids between unpinning and the next pin).
      const el = scopeRef.current;
      const dur = tl.totalDuration() || 1;
      if (fadeOut) {
        tl.to(el, { autoAlpha: 0, ease: 'power1.in', duration: dur * 0.05 }, dur * 0.95);
      }
      if (fadeIn) {
        tl.fromTo(
          el,
          { autoAlpha: 0 },
          { autoAlpha: 1, ease: 'power1.out', duration: dur * 0.04 },
          0
        );
      }
    }, scopeRef);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, distance, ...deps]);
}
