import React, { useEffect, useMemo, useRef } from 'react';
import { gsap } from 'gsap';
import ScrollReveal from '../components/ScrollReveal';
import { useSmoothScroll } from '../animation/SmoothScrollProvider';
import { useSceneDirector } from '../animation/SceneDirector';
import useScene from '../animation/useScene';
import useMagnetic from '../animation/useMagnetic';
import { getAtmosphereStore } from '../animation/atmosphere';

const WORDMARK = 'OM SHUKLA';

// Atmosphere arc for Act I: a calm blue void that thickens and accelerates into
// darkness as the gates part — the next scene then bleeds in from here.
const HERO_ATMOSPHERE = {
  from: { bg: [0.02, 0.02, 0.03], fog: 0.2, dust: 0.55, dustSpeed: 0.05, accent: [0.16, 0.59, 1.0] },
  to: { bg: [0.01, 0.01, 0.02], fog: 0.5, dust: 0.95, dustSpeed: 0.18, accent: [0.36, 0.42, 0.95] },
};

/**
 * The hero content (name, role, intro, CTAs) — the real, semantic, SEO-relevant
 * markup. Shared by both the cinematic and the fallback layouts so the content
 * exists exactly once in meaning.
 */
function HeroContent({ scrollTo }) {
  const viewProjectsRef = useMagnetic({ strength: 0.4 });
  const getInTouchRef = useMagnetic({ strength: 0.4 });

  const go = (e, id) => {
    e.preventDefault();
    scrollTo(`#${id}`, { offset: -52 });
  };

  return (
    <>
      <span className="hero-subtitle">Om Shukla</span>
      <h1 className="hero-title">Full Stack Backend Developer &amp; Python Engineer</h1>
      <p className="hero-desc">
        Developing clean, secure server architectures. Crafting dynamic RESTful APIs and modern frontend interfaces.
      </p>
      <div className="hero-cta">
        <a ref={viewProjectsRef} href="#projects" onClick={(e) => go(e, 'projects')} className="btn-primary" data-cursor-grow>
          View Projects
        </a>
        <a ref={getInTouchRef} href="#contact" onClick={(e) => go(e, 'contact')} className="btn-secondary" data-cursor-grow>
          Get in Touch
        </a>
      </div>
    </>
  );
}

export default function HeroMonolith() {
  const { cinematic } = useSceneDirector();
  const { scrollTo } = useSmoothScroll();
  const scopeRef = useRef(null);
  const monolithRef = useRef(null);

  const distance = useMemo(
    () => (typeof window !== 'undefined' ? Math.round(window.innerHeight * 1.6) : 1200),
    []
  );

  // The gate choreography — scrubbed 1:1 by scroll via useScene.
  useScene(
    scopeRef,
    {
      enabled: cinematic,
      distance,
      atmosphere: HERO_ATMOSPHERE,
      fadeIn: false, // first scene must be visible at load (scroll progress 0)
      build: (tl) => {
        tl
          // The scroll cue retreats immediately.
          .to('.scene-hero__cue', { autoAlpha: 0, duration: 0.08 }, 0)
          // Gates split down the seam and swing apart into depth.
          .to('.monolith__half--left', { xPercent: -125, z: 240, rotationY: 24, ease: 'power2.in' }, 0)
          .to('.monolith__half--right', { xPercent: 125, z: 240, rotationY: -24, ease: 'power2.in' }, 0)
          .to('.monolith__half', { autoAlpha: 0.15, ease: 'power1.in' }, 0.45)
          // Camera dollies forward between the parting halves.
          .to('.hero-stage', { scale: 1.45, ease: 'power1.in' }, 0)
          // The real intro emerges from the dark depth behind the gates…
          .fromTo(
            '.scene-hero__reveal',
            { autoAlpha: 0, z: -280, filter: 'blur(16px)' },
            { autoAlpha: 1, z: 0, filter: 'blur(0px)', ease: 'power2.out', duration: 0.5 },
            0.18
          )
          // …then recedes back into darkness as we push through.
          .to('.scene-hero__reveal', { autoAlpha: 0, z: 160, filter: 'blur(10px)', ease: 'power2.in', duration: 0.3 }, 0.74)
          // Void closes over everything, handing off to the next scene.
          .fromTo('.scene-hero__void', { autoAlpha: 0 }, { autoAlpha: 1, ease: 'power2.in', duration: 0.4 }, 0.6);
      },
    },
    [cinematic, distance]
  );

  // Ambient life: idle float + pointer parallax on the monolith (cinematic only).
  useEffect(() => {
    if (!cinematic) return undefined;
    const el = monolithRef.current;
    if (!el) return undefined;

    const float = gsap.to(el, {
      y: '+=14',
      duration: 4,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
    });

    const xTo = gsap.quickTo(el, 'x', { duration: 0.8, ease: 'power3.out' });
    const rTo = gsap.quickTo(el, 'rotationY', { duration: 0.9, ease: 'power3.out' });
    const parallax = () => {
      const { pointer } = getAtmosphereStore();
      xTo(pointer.x * 26);
      rTo(pointer.x * 5);
    };
    gsap.ticker.add(parallax);

    return () => {
      float.kill();
      gsap.ticker.remove(parallax);
      gsap.killTweensOf(el);
    };
  }, [cinematic]);

  // ── Fallback: your existing clean hero (mobile / reduced-motion / no-pointer).
  if (!cinematic) {
    return (
      <section id="home" className="hero">
        <ScrollReveal>
          <div className="reveal-hidden">
            <HeroContent scrollTo={scrollTo} />
          </div>
        </ScrollReveal>
        <div className="scroll-indicator">
          <span>Scroll</span>
          <div className="scroll-indicator-dot" />
        </div>
      </section>
    );
  }

  // ── Cinematic: Act I — "Monolith".
  return (
    <section id="home" ref={scopeRef} className="scene scene-hero">
      <div className="hero-stage">
        <div className="monolith" ref={monolithRef} aria-hidden="true">
          <span className="monolith__half monolith__half--left">{WORDMARK}</span>
          <span className="monolith__half monolith__half--right">{WORDMARK}</span>
        </div>

        <div className="scene-hero__reveal">
          <HeroContent scrollTo={scrollTo} />
        </div>
      </div>

      <div className="scene-hero__void" aria-hidden="true" />

      <div className="scroll-indicator scene-hero__cue">
        <span>Scroll to enter</span>
        <div className="scroll-indicator-dot" />
      </div>
    </section>
  );
}
