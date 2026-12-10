import React, { useMemo, useRef } from 'react';
import ScrollReveal from '../components/ScrollReveal';
import { useSceneDirector } from '../animation/SceneDirector';
import useScene from '../animation/useScene';
import { useScrambleScope } from '../animation/useTextScramble';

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
  useScrambleScope(scopeRef, cinematic);

  const distance = useMemo(
    () => (typeof window !== 'undefined' ? Math.round(window.innerHeight * 0.6) : 520),
    []
  );

  useScene(
    scopeRef,
    {
      enabled: cinematic,
      distance,
      atmosphere: ABOUT_ATMOSPHERE,
      buildEnter: (enterTl) => {
        enterTl
          .fromTo(
            '.about-ghost',
            { xPercent: 30, yPercent: 18, scale: 1.24, rotation: 6, autoAlpha: 0 },
            { xPercent: 0, yPercent: 0, scale: 1, rotation: 0, autoAlpha: 1, ease: 'none', duration: 1 },
            0
          )
          .fromTo(
            '.scene-about__head',
            { clipPath: 'inset(0 100% 0 0)', xPercent: -60, y: -35, rotationY: 22, skewX: -8, autoAlpha: 0, filter: 'blur(10px)' },
            { clipPath: 'inset(0 0% 0 0)', xPercent: 0, y: 0, rotationY: 0, skewX: 0, autoAlpha: 1, filter: 'blur(0px)', ease: 'power3.out', duration: 0.65 },
            0
          )
          .fromTo(
            '.about-lead',
            { xPercent: -75, y: 50, rotationY: 65, transformOrigin: 'left center', autoAlpha: 0 },
            { xPercent: 0, y: 0, rotationY: 0, autoAlpha: 1, ease: 'power3.out', duration: 0.72 },
            0.1
          )
          .fromTo(
            '.about-text',
            { xPercent: 75, y: -40, rotationY: -65, transformOrigin: 'right center', autoAlpha: 0, filter: 'blur(10px)' },
            { xPercent: 0, y: 0, rotationY: 0, autoAlpha: 1, filter: 'blur(0px)', ease: 'power3.out', duration: 0.75 },
            0.14
          )
          .fromTo(
            '.scene-about__rule',
            { scaleY: 0 },
            { scaleY: 1, ease: 'power2.out', duration: 0.65, transformOrigin: 'center center' },
            0.2
          );
      },
      build: (tl) => {
        tl.to(
          '.about-ghost',
          { xPercent: -14, scale: 0.96, ease: 'none', duration: 1 },
          0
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
