import React, { useMemo, useRef, useState } from 'react';
import ScrollReveal from '../components/ScrollReveal';
import AboutTerminal from '../components/AboutTerminal';
import { useSceneDirector } from '../animation/SceneDirector';
import useScene from '../animation/useScene';
import { useScrambleScope } from '../animation/useTextScramble';
import { playClickSfx, playHoverSfx } from '../utils/soundFx';
import { DEFAULT_SITE_CONTENT } from '../data/defaultSiteContent';

const DEFAULT_ABOUT = DEFAULT_SITE_CONTENT.about;

// Act II atmosphere: the blue void cools into a calm teal "studio" — a clear
// palette change from the hero. `from` matches the hero's end for continuity.
const ABOUT_ATMOSPHERE = {
  from: { bg: [0.01, 0.01, 0.02], fog: 0.5, dust: 0.9, dustSpeed: 0.18, accent: [0.36, 0.42, 0.95] },
  to: { bg: [0.02, 0.03, 0.04], fog: 0.3, dust: 0.5, dustSpeed: 0.08, accent: [0.12, 0.78, 0.7] },
};

/** Shared editorial copy (real, SEO-relevant content). */
function AboutCopy({ about }) {
  return (
    <>
      <div className="about-lead">
        <h3>{about.lead}</h3>
        <p style={{ marginTop: '20px', fontSize: '15px', color: 'var(--text-secondary)' }}>
          <i className="fas fa-map-marker-alt" style={{ marginRight: '8px', color: 'var(--accent)' }} />
          {about.location}
        </p>
      </div>
      <div className="about-text">
        <p>{about.paragraph1}</p>
        <p>{about.paragraph2}</p>
      </div>
    </>
  );
}

export default function AboutScene({ projects = [], skills = [], content }) {
  const about = content || DEFAULT_ABOUT;
  const { cinematic } = useSceneDirector();
  const scopeRef = useRef(null);
  const [terminalMode, setTerminalMode] = useState(false);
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
            { clipPath: 'inset(0 100% 0 0)', xPercent: -60, y: -35, rotationY: 22, skewX: -8, autoAlpha: 0 },
            { clipPath: 'inset(0 0% 0 0)', xPercent: 0, y: 0, rotationY: 0, skewX: 0, autoAlpha: 1, ease: 'power3.out', duration: 0.65 },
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
            { xPercent: 75, y: -40, rotationY: -65, transformOrigin: 'right center', autoAlpha: 0 },
            { xPercent: 0, y: 0, rotationY: 0, autoAlpha: 1, ease: 'power3.out', duration: 0.75 },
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

  const toggleMode = (next) => {
    playClickSfx();
    setTerminalMode(next);
  };

  const ModeToggle = (
    <div className="about-mode-toggle" role="group" aria-label="About view mode">
      <button
        type="button"
        className={`about-mode-btn${!terminalMode ? ' is-active' : ''}`}
        onMouseEnter={playHoverSfx}
        onClick={() => toggleMode(false)}
      >
        Editorial
      </button>
      <button
        type="button"
        className={`about-mode-btn${terminalMode ? ' is-active' : ''}`}
        onMouseEnter={playHoverSfx}
        onClick={() => toggleMode(true)}
      >
        <span className="about-mode-prompt" aria-hidden="true">&gt;_</span> Terminal Mode
      </button>
    </div>
  );

  // ── Fallback: original About section (mobile / reduced-motion).
  if (!cinematic) {
    return (
      <section id="about" className="section">
        <ScrollReveal>
          <span className="section-label reveal-hidden">01 / Introduction</span>
          <div className="about-head-row reveal-hidden">
            <h2 className="section-title">About Me</h2>
            {ModeToggle}
          </div>
          {terminalMode ? (
            <AboutTerminal projects={projects} skills={skills} onExit={() => setTerminalMode(false)} />
          ) : (
            <div className="about-grid">
              <div className="reveal-hidden from-left">
                <AboutCopyLead about={about} />
              </div>
              <div className="reveal-hidden from-right">
                <AboutCopyText about={about} />
              </div>
            </div>
          )}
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
          <div>
            <span className="section-label">01 / Introduction</span>
            <h2 className="scene-about__title">About Me</h2>
          </div>
          {ModeToggle}
        </div>
        <div className="scene-about__body">
          <span className="scene-about__rule" aria-hidden="true" />
          {terminalMode ? (
            <AboutTerminal projects={projects} skills={skills} onExit={() => setTerminalMode(false)} />
          ) : (
            <div className="about-grid">
              <AboutCopy about={about} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* Fallback-only split helpers so the original two-column reveal is preserved. */
function AboutCopyLead({ about }) {
  return (
    <div className="about-lead">
      <h3>{about.lead}</h3>
      <p style={{ marginTop: '20px', fontSize: '15px', color: 'var(--text-secondary)' }}>
        <i className="fas fa-map-marker-alt" style={{ marginRight: '8px', color: 'var(--accent)' }} />
        {about.location}
      </p>
    </div>
  );
}

function AboutCopyText({ about }) {
  return (
    <div className="about-text">
      <p>{about.paragraph1}</p>
      <p>{about.paragraph2}</p>
    </div>
  );
}
