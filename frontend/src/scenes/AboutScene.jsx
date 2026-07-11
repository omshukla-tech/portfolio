import React, { useMemo, useRef } from 'react';
import ScrollReveal from '../components/ScrollReveal';
import { useSceneDirector } from '../animation/SceneDirector';
import useScene from '../animation/useScene';

// Act II atmosphere: the blue void cools into a calm teal "studio" — a clear
// palette change from the hero. `from` matches the hero's end for continuity.
const ABOUT_ATMOSPHERE = {
  from: { bg: [0.01, 0.01, 0.02], fog: 0.5, dust: 0.9, dustSpeed: 0.18, accent: [0.36, 0.42, 0.95] },
  to: { bg: [0.02, 0.03, 0.04], fog: 0.3, dust: 0.5, dustSpeed: 0.08, accent: [0.12, 0.78, 0.7] },
};

/** Shared editorial copy (real, SEO-relevant content). */
function AboutCopy() {
  return (
    <>
      <div className="about-lead">
        <h3>
          Dedicated software engineer focused on building robust backends, secure APIs, and responsive layouts.
        </h3>
        <p style={{ marginTop: '20px', fontSize: '15px', color: 'var(--text-secondary)' }}>
          <i className="fas fa-map-marker-alt" style={{ marginRight: '8px', color: 'var(--accent)' }} />
          Akbarpur, Kanpur Dehat, Uttar Pradesh
        </p>
      </div>
      <div className="about-text">
        <p>
          I am a Full Stack Backend Developer specializing in **Python, Flask, SQL, and database design**.
          I focus heavily on building scalable server structures, implementing secure session handling loops,
          and writing structured RESTful APIs that connect seamlessly to modern frontend layouts.
        </p>
        <p>
          My educational and professional internships have equipped me with hands-on experience in dynamic routing,
          database modeling (SQLAlchemy, PostgreSQL, SQLite), and web security simulations (including cyber simulation simulates
          from Deloitte). I hold a passion for clean, modular code bases and 100% optimized rendering performance.
        </p>
      </div>
    </>
  );
}

export default function AboutScene() {
  const { cinematic } = useSceneDirector();
  const scopeRef = useRef(null);

  const distance = useMemo(
    () => (typeof window !== 'undefined' ? Math.round(window.innerHeight * 1.5) : 1200),
    []
  );

  useScene(
    scopeRef,
    {
      enabled: cinematic,
      distance,
      atmosphere: ABOUT_ATMOSPHERE,
      build: (tl) => {
        // The giant ghost word parallaxes slowly across the whole scene.
        tl.fromTo(
          '.about-ghost',
          { xPercent: 8, autoAlpha: 0 },
          { xPercent: -10, autoAlpha: 1, ease: 'none', duration: 1 },
          0
        );

        // The editorial block pans in from the left like a tracking shot…
        tl.fromTo(
          '.scene-about__head',
          { xPercent: -130, autoAlpha: 0, filter: 'blur(12px)' },
          { xPercent: 0, autoAlpha: 1, filter: 'blur(0px)', ease: 'power3.out', duration: 0.4 },
          0.05
        )
          .fromTo(
            '.about-lead',
            { xPercent: -90, autoAlpha: 0 },
            { xPercent: 0, autoAlpha: 1, ease: 'power3.out', duration: 0.4 },
            0.16
          )
          .fromTo(
            '.about-text',
            { xPercent: -60, autoAlpha: 0, filter: 'blur(10px)' },
            { xPercent: 0, autoAlpha: 1, filter: 'blur(0px)', ease: 'power3.out', duration: 0.45 },
            0.26
          )
          .fromTo(
            '.scene-about__rule',
            { scaleY: 0 },
            { scaleY: 1, ease: 'power2.out', duration: 0.4, transformOrigin: 'top center' },
            0.18
          )
          // …rests so it is readable, then drifts away to hand off to Act III.
          .to(
            '.scene-about__editorial',
            { xPercent: 14, autoAlpha: 0, filter: 'blur(8px)', ease: 'power2.in', duration: 0.22 },
            0.82
          );
      },
    },
    [cinematic, distance]
  );

  // ── Fallback: original About section (mobile / reduced-motion).
  if (!cinematic) {
    return (
      <section id="about" className="section">
        <ScrollReveal>
          <span className="section-label reveal-hidden">01 / Introduction</span>
          <h2 className="section-title reveal-hidden">About Me</h2>
          <div className="about-grid">
            <div className="reveal-hidden from-left">
              <AboutCopyLead />
            </div>
            <div className="reveal-hidden from-right">
              <AboutCopyText />
            </div>
          </div>
        </ScrollReveal>
      </section>
    );
  }

  // ── Cinematic: Act II — "The Approach".
  return (
    <section id="about" ref={scopeRef} className="scene scene-about">
      <div className="about-ghost" aria-hidden="true">ABOUT</div>
      <div className="scene-about__editorial">
        <div className="scene-about__head">
          <span className="section-label">01 / Introduction</span>
          <h2 className="scene-about__title">About Me</h2>
        </div>
        <div className="scene-about__body">
          <span className="scene-about__rule" aria-hidden="true" />
          <div className="about-grid">
            <AboutCopy />
          </div>
        </div>
      </div>
    </section>
  );
}

/* Fallback-only split helpers so the original two-column reveal is preserved. */
function AboutCopyLead() {
  return (
    <div className="about-lead">
      <h3>
        Dedicated software engineer focused on building robust backends, secure APIs, and responsive layouts.
      </h3>
      <p style={{ marginTop: '20px', fontSize: '15px', color: 'var(--text-secondary)' }}>
        <i className="fas fa-map-marker-alt" style={{ marginRight: '8px', color: 'var(--accent)' }} />
        Akbarpur, Kanpur Dehat, Uttar Pradesh
      </p>
    </div>
  );
}

function AboutCopyText() {
  return (
    <div className="about-text">
      <p>
        I am a Full Stack Backend Developer specializing in **Python, Flask, SQL, and database design**.
        I focus heavily on building scalable server structures, implementing secure session handling loops,
        and writing structured RESTful APIs that connect seamlessly to modern frontend layouts.
      </p>
      <p>
        My educational and professional internships have equipped me with hands-on experience in dynamic routing,
        database modeling (SQLAlchemy, PostgreSQL, SQLite), and web security simulations (including cyber simulation simulates
        from Deloitte). I hold a passion for clean, modular code bases and 100% optimized rendering performance.
      </p>
    </div>
  );
}
