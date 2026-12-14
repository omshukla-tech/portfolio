import React, { useEffect, useMemo, useRef } from 'react';
import { gsap } from 'gsap';
import ScrollReveal from '../components/ScrollReveal';
import { useSmoothScroll } from '../animation/SmoothScrollProvider';
import { useSceneDirector } from '../animation/SceneDirector';
import useScene from '../animation/useScene';
import useMagnetic from '../animation/useMagnetic';
import { getAtmosphereStore } from '../animation/atmosphere';
import { shouldSkipIntro } from '../animation/introGate';
import { DEFAULT_SITE_CONTENT } from '../data/defaultSiteContent';

const DEFAULT_HERO = DEFAULT_SITE_CONTENT.hero;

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
function HeroContent({ scrollTo, hero, resumeUrl }) {
  const viewProjectsRef = useMagnetic({ strength: 0.4 });
  const getInTouchRef = useMagnetic({ strength: 0.4 });
  const resumeBtnRef = useMagnetic({ strength: 0.4 });

  const go = (e, id) => {
    e.preventDefault();
    scrollTo(`#${id}`, { offset: -52 });
  };

  return (
    <>
      <span className="hero-subtitle">{hero.kicker}</span>
      <h1 className="hero-title">{hero.title}</h1>
      <p className="hero-desc">{hero.desc}</p>
      <div className="hero-cta">
        <a ref={viewProjectsRef} href="#projects" onClick={(e) => go(e, 'projects')} className="btn-primary" data-cursor-grow>
          View Projects
        </a>
        <a ref={getInTouchRef} href="#contact" onClick={(e) => go(e, 'contact')} className="btn-secondary" data-cursor-grow>
          Get in Touch
        </a>
        <a
          ref={resumeBtnRef}
          href={resumeUrl || '/api/resume/file'}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary hero-resume-btn"
          data-cursor-grow
        >
          <i className="fas fa-file-alt" aria-hidden="true" /> Resume
        </a>
      </div>
    </>
  );
}

export default function HeroMonolith({ content, resumeUrl }) {
  const hero = content || DEFAULT_HERO;
  const wordmark = (hero.wordmark || DEFAULT_HERO.wordmark).toUpperCase();
  const { cinematic, reducedMotion } = useSceneDirector();
  const { scrollTo } = useSmoothScroll();
  const scopeRef = useRef(null);
  const monolithRef = useRef(null);

  const distance = useMemo(
    () => (typeof window !== 'undefined' ? Math.round(window.innerHeight * 0.9) : 760),
    []
  );

  // The gate choreography — scrubbed 1:1 by scroll via useScene.
  useScene(
    scopeRef,
    {
      enabled: cinematic,
      distance,
      start: 'top top',
      atmosphere: HERO_ATMOSPHERE,
      fadeIn: false,
      fadeOut: false,
      build: (tl) => {
        tl
          // The scroll cue retreats immediately on first scroll.
          .to('.scene-hero__cue', { autoAlpha: 0, y: 18, duration: 0.08 }, 0)
          // Portal shockwave ring bursts outward right as gates tear open.
          .fromTo(
            '.hero-portal-ring',
            { autoAlpha: 0, scale: 0.2 },
            { autoAlpha: 0.85, scale: 1.8, ease: 'power2.out', duration: 0.42 },
            0.02
          )
          .to('.hero-portal-ring', { autoAlpha: 0, scale: 3.6, ease: 'power1.in', duration: 0.36 }, 0.44)
          // Gates split immediately (power2.out reacts on the 1st pixel of scroll).
          .to('.monolith__half--left', { xPercent: -155, z: 520, rotationY: 62, rotationX: 12, rotationZ: -10, scale: 1.35, ease: 'power2.out' }, 0)
          .to('.monolith__half--right', { xPercent: 155, z: 520, rotationY: -62, rotationX: -12, rotationZ: 10, scale: 1.35, ease: 'power2.out' }, 0)
          .to('.monolith__half', { autoAlpha: 0.1, ease: 'power1.in' }, 0.38)
          // Scale the monolith forward without scaling the reveal text past viewport edges.
          .to('.monolith', { scale: 1.45, ease: 'power2.out' }, 0)
          // The real intro rockets out of deep 3D space right from the start of scroll.
          .fromTo(
            '.scene-hero__reveal',
            { autoAlpha: 0, z: -240, rotationX: 18, scale: 0.78 },
            { autoAlpha: 1, z: 0, rotationX: 0, scale: 1, ease: 'power3.out', duration: 0.56 },
            0.03
          )
          // Subtle atmospheric edge vignette at the handoff without blacking out content.
          .fromTo('.scene-hero__void', { autoAlpha: 0 }, { autoAlpha: 0.35, ease: 'power2.in', duration: 0.3 }, 0.7);
      },
    },
    [cinematic, distance]
  );

  // Ambient life: idle float + pointer parallax on the monolith (paused offscreen and skipped on touch).
  useEffect(() => {
    if (!cinematic || reducedMotion) return undefined;
    const el = monolithRef.current;
    const scopeEl = scopeRef.current;
    if (!el || !scopeEl) return undefined;

    const float = gsap.to(el, {
      y: '+=14',
      duration: 4,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
    });

    const isTouch = shouldSkipIntro();
    let xTo = null;
    let rTo = null;
    let inView = true;

    const parallax = () => {
      if (!inView) return;
      const { pointer } = getAtmosphereStore();
      xTo(pointer.x * 26);
      rTo(pointer.x * 5);
    };

    if (!isTouch) {
      xTo = gsap.quickTo(el, 'x', { duration: 0.8, ease: 'power3.out' });
      rTo = gsap.quickTo(el, 'rotationY', { duration: 0.9, ease: 'power3.out' });
      gsap.ticker.add(parallax);
    }

    let io;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting;
          if (inView) {
            float.resume();
          } else {
            float.pause();
          }
        },
        { rootMargin: '80px 0px' }
      );
      io.observe(scopeEl);
    }

    // Interactive 3D letter repulsion + RGB chromatic glow on fine-pointer desktop devices.
    const leftChars = !isTouch ? Array.from(el.querySelectorAll('.monolith__half--left .monolith__char')) : [];
    const rightChars = !isTouch ? Array.from(el.querySelectorAll('.monolith__half--right .monolith__char')) : [];
    const count = Math.min(leftChars.length, rightChars.length);

    let mouseX = -9999;
    let mouseY = -9999;
    let pointerActive = false;
    let charRaf = 0;
    let lastNow = null;
    let hueShift = 190;
    let centers = [];

    const charState = Array.from({ length: count }, () => ({
      x: 0,
      y: 0,
      z: 0,
      rx: 0,
      ry: 0,
      sc: 1,
      glow: 0,
      prevTr: '',
      prevFilter: '',
    }));

    const measureCenters = () => {
      centers = leftChars.map((ch) => {
        const r = ch.getBoundingClientRect();
        return { cx: r.left + r.width * 0.5, cy: r.top + r.height * 0.5 };
      });
    };

    const wakeChars = () => {
      if (!isTouch && inView && !charRaf && count > 0) {
        lastNow = null;
        charRaf = requestAnimationFrame(tickChars);
      }
    };

    const tickChars = (now) => {
      const dt = lastNow === null ? 0.016 : Math.min((now - lastNow) * 0.001, 0.05);
      lastNow = now;
      hueShift = (hueShift + dt * 95) % 360;

      if (!centers.length) measureCenters();

      const k = 1 - Math.exp(-15 * dt);
      const radius = Math.min(window.innerWidth * 0.22, 240);
      let moving = false;

      for (let i = 0; i < count; i += 1) {
        const c = centers[i];
        let tx = 0;
        let ty = 0;
        let tz = 0;
        let trx = 0;
        let tryy = 0;
        let tsc = 1;
        let tglow = 0;

        if (pointerActive && c) {
          const dx = c.cx - mouseX;
          const dy = c.cy - mouseY;
          const dist = Math.hypot(dx, dy);
          if (dist < radius) {
            const p = 1 - dist / radius;
            const ease = p * p;
            const nx = dist > 0.5 ? dx / dist : 0;
            const ny = dist > 0.5 ? dy / dist : -1;
            tx = nx * ease * 32;
            ty = ny * ease * 26;
            tz = ease * 58;
            trx = -ny * ease * 24;
            tryy = nx * ease * 28;
            tsc = 1 + ease * 0.14;
            tglow = ease;
          }
        }

        const st = charState[i];
        st.x += (tx - st.x) * k;
        st.y += (ty - st.y) * k;
        st.z += (tz - st.z) * k;
        st.rx += (trx - st.rx) * k;
        st.ry += (tryy - st.ry) * k;
        st.sc += (tsc - st.sc) * k;
        st.glow += (tglow - st.glow) * k;

        if (
          Math.abs(tx - st.x) > 0.08 ||
          Math.abs(ty - st.y) > 0.08 ||
          Math.abs(st.glow - tglow) > 0.008
        ) {
          moving = true;
        }

        const isNearZero =
          Math.abs(st.x) < 0.08 &&
          Math.abs(st.y) < 0.08 &&
          Math.abs(st.z) < 0.1 &&
          st.glow < 0.01;

        const nextTr = isNearZero
          ? ''
          : `translate3d(${st.x.toFixed(2)}px, ${st.y.toFixed(2)}px, ${st.z.toFixed(1)}px) rotateX(${st.rx.toFixed(2)}deg) rotateY(${st.ry.toFixed(2)}deg) scale(${st.sc.toFixed(3)})`;

        let nextFilter = '';
        if (!isNearZero && st.glow > 0.02) {
          const h1 = (hueShift + i * 28) % 360;
          const h2 = (h1 + 150) % 360;
          const ox = (st.glow * 5.5).toFixed(1);
          const a = Math.min(0.95, st.glow * 1.15).toFixed(2);
          nextFilter = `drop-shadow(-${ox}px -2px 14px hsla(${h1}, 100%, 62%, ${a})) drop-shadow(${ox}px 2px 18px hsla(${h2}, 100%, 60%, ${a}))`;
        }

        if (nextTr !== st.prevTr) {
          st.prevTr = nextTr;
          leftChars[i].style.transform = nextTr;
          rightChars[i].style.transform = nextTr;
        }
        if (nextFilter !== st.prevFilter) {
          st.prevFilter = nextFilter;
          leftChars[i].style.filter = nextFilter;
          rightChars[i].style.filter = nextFilter;
        }
      }

      if (moving || pointerActive) {
        charRaf = requestAnimationFrame(tickChars);
      } else {
        charRaf = 0;
      }
    };

    const onMove = (e) => {
      if (!inView || window.scrollY > window.innerHeight * 0.45) {
        if (pointerActive) {
          pointerActive = false;
          wakeChars();
        }
        return;
      }
      pointerActive = true;
      mouseX = e.clientX;
      mouseY = e.clientY;
      measureCenters();
      wakeChars();
    };

    const onLeave = () => {
      pointerActive = false;
      wakeChars();
    };

    if (!isTouch && count > 0) {
      window.addEventListener('mousemove', onMove, { passive: true });
      window.addEventListener('resize', measureCenters, { passive: true });
      scopeEl.addEventListener('mouseleave', onLeave, { passive: true });
    }

    return () => {
      float.kill();
      if (!isTouch) gsap.ticker.remove(parallax);
      if (charRaf) cancelAnimationFrame(charRaf);
      if (!isTouch && count > 0) {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('resize', measureCenters);
        scopeEl.removeEventListener('mouseleave', onLeave);
      }
      io?.disconnect();
      gsap.killTweensOf(el);
    };
  }, [cinematic, reducedMotion]);

  // ── Fallback: your existing clean hero (mobile / reduced-motion / no-pointer).
  if (!cinematic) {
    return (
      <section id="home" className="hero">
        <ScrollReveal>
          <div className="reveal-hidden">
            <HeroContent scrollTo={scrollTo} hero={hero} resumeUrl={resumeUrl} />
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
        <div className="hero-portal-ring" aria-hidden="true" />
        <div className="monolith" ref={monolithRef} aria-hidden="true">
          <span className="monolith__spacer">{wordmark}</span>
          <span className="monolith__half monolith__half--left">
            {wordmark.split('').map((ch, idx) => (
              <span key={`l-${idx}`} className="monolith__char">
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            ))}
          </span>
          <span className="monolith__half monolith__half--right">
            {wordmark.split('').map((ch, idx) => (
              <span key={`r-${idx}`} className="monolith__char">
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            ))}
          </span>
        </div>

        <div className="scene-hero__reveal">
          <HeroContent scrollTo={scrollTo} hero={hero} />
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
