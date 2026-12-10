import React, { useEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import ScrollReveal from '../components/ScrollReveal';
import { useSceneDirector } from '../animation/SceneDirector';
import useScene from '../animation/useScene';
import { getAtmosphereStore } from '../animation/atmosphere';
import { useScrambleScope } from '../animation/useTextScramble';

// Act V atmosphere: shifts from warm amber into a violet "mind-network" space.
const SKILLS_ATMOSPHERE = {
  from: { bg: [0.05, 0.03, 0.02], fog: 0.28, dust: 0.45, dustSpeed: 0.07, accent: [1.0, 0.55, 0.2] },
  to: { bg: [0.03, 0.02, 0.05], fog: 0.35, dust: 0.7, dustSpeed: 0.1, accent: [0.62, 0.4, 1.0] },
};

const CATEGORY_META = [
  { key: 'primary', label: 'Languages' },
  { key: 'secondary', label: 'Frontend' },
  { key: 'backend', label: 'Backend & Data' },
  { key: 'strength', label: 'Core Concepts' },
  { key: 'certification', label: 'Certifications' },
];

const TAU = Math.PI * 2;

/**
 * Builds a deterministic constellation: five category hubs ringed around a core,
 * each with its skills orbiting it. Positions are in viewBox %-space so the SVG
 * connector lines and the DOM nodes share one coordinate system.
 */
function useConstellation(skillsByCategory) {
  return useMemo(() => {
    const cx = 50;
    const cy = 55;
    const hubR = 27;
    const yScale = 0.8;
    const nodes = [];
    const hubs = [];
    const links = [];

    CATEGORY_META.forEach((cat, i) => {
      const list = skillsByCategory[cat.key] || [];
      if (!list.length) return;
      const a = -Math.PI / 2 + (i / CATEGORY_META.length) * TAU;
      const hx = cx + hubR * Math.cos(a);
      const hy = cy + hubR * Math.sin(a) * yScale;
      const hubId = `hub-${cat.key}`;
      hubs.push({ id: hubId, label: cat.label, x: hx, y: hy });
      links.push({ id: `l-core-${cat.key}`, x1: cx, y1: cy, x2: hx, y2: hy, core: true });

      const skillR = 10;
      list.forEach((skill, j) => {
        const sa = (j / list.length) * TAU + a;
        const sx = hx + skillR * Math.cos(sa);
        const sy = hy + skillR * Math.sin(sa) * yScale;
        nodes.push({ id: skill.id, name: skill.name, icon: skill.icon_class, x: sx, y: sy });
        links.push({ id: `l-${cat.key}-${skill.id}`, x1: hx, y1: hy, x2: sx, y2: sy });
      });
    });

    return { core: { x: cx, y: cy }, hubs, nodes, links };
  }, [skillsByCategory]);
}

export default function SkillsScene({ skillsByCategory, onCardEnter, onCardLeave }) {
  const { cinematic } = useSceneDirector();
  const scopeRef = useRef(null);
  const stageRef = useRef(null);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mql = window.matchMedia('(max-width: 900px)');
    const onChange = (e) => setIsMobile(e.matches);
    setIsMobile(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const { core, hubs, nodes, links } = useConstellation(skillsByCategory);
  useScrambleScope(scopeRef, cinematic);

  const distance = useMemo(
    () => (typeof window !== 'undefined' ? Math.round(window.innerHeight * 0.65) : 560),
    []
  );

  // Scroll choreography: the network assembles as the scene enters view,
  // stays pinned for interactive 3D pointer tilt, and remains visible on exit.
  useScene(
    scopeRef,
    {
      enabled: cinematic,
      distance,
      atmosphere: SKILLS_ATMOSPHERE,
      buildEnter: (enterTl) => {
        enterTl.fromTo(
          '.constellation__title',
          { autoAlpha: 0, x: -90, y: 50, skewX: -8 },
          { autoAlpha: 1, x: 0, y: 0, skewX: 0, ease: 'power3.out', duration: 0.55 },
          0
        );

        if (isMobile) {
          enterTl.fromTo(
            '.skills-mobile-card',
            { autoAlpha: 0, y: 30, rotationX: 24, scale: 0.88 },
            { autoAlpha: 1, y: 0, rotationX: 0, scale: 1, ease: 'back.out(1.6)', duration: 0.65, stagger: 0.08 },
            0.08
          );
          return;
        }

        enterTl
          .fromTo(
            '.constellation__stage',
            { rotation: -110, rotationX: 45, scale: 0.35 },
            { rotation: 0, rotationX: 0, scale: 1, ease: 'power3.out', duration: 0.92 },
            0
          )
          .fromTo(
            '.constellation__core',
            { scale: 0, rotation: -180 },
            { scale: 1, rotation: 0, ease: 'back.out(2.4)', duration: 0.55 },
            0.05
          )
          .fromTo(
            '.constellation__pulse',
            { autoAlpha: 0, scale: 0.15 },
            { autoAlpha: 0.75, scale: 1.8, ease: 'power2.out', duration: 0.5 },
            0.08
          )
          .to('.constellation__pulse', { autoAlpha: 0, scale: 3.4, ease: 'power1.in', duration: 0.4 }, 0.55)
          .fromTo(
            '.constellation__node, .constellation__hub',
            { autoAlpha: 0, scale: 0, rotation: 45, transformOrigin: '50% 50%' },
            { autoAlpha: 1, scale: 1, rotation: 0, ease: 'back.out(2.1)', duration: 0.6, stagger: { each: 0.018, from: 'center' } },
            0.1
          )
          .fromTo(
            '.constellation__link',
            { strokeDashoffset: 100 },
            { strokeDashoffset: 0, ease: 'power1.out', duration: 0.6, stagger: 0.012 },
            0.14
          );
      },
      build: (tl) => {
        if (isMobile) {
          tl.to('.skills-mobile-grid', { y: -8, scale: 1.02, ease: 'none', duration: 1 }, 0);
        } else {
          tl.to('.constellation__stage', { rotation: 8, scale: 1.06, ease: 'none', duration: 1 }, 0);
        }
      },
    },
    [cinematic, distance, nodes.length, isMobile]
  );

  // Pointer-tilt: the whole constellation leans toward the cursor (desktop, active when visible).
  useEffect(() => {
    if (!cinematic || isMobile) return undefined;
    const el = stageRef.current;
    const scopeEl = scopeRef.current;
    if (!el || !scopeEl) return undefined;
    const rotX = gsap.quickTo(el, 'rotationX', { duration: 1, ease: 'power3.out' });
    const rotY = gsap.quickTo(el, 'rotationY', { duration: 1, ease: 'power3.out' });
    let inView = false;
    let lastPx = 0;
    let lastPy = 0;

    const tick = () => {
      if (!inView) return;
      const { pointer } = getAtmosphereStore();
      if (Math.abs(pointer.x - lastPx) < 0.0005 && Math.abs(pointer.y - lastPy) < 0.0005) return;
      lastPx = pointer.x;
      lastPy = pointer.y;
      rotY(pointer.x * 10);
      rotX(-pointer.y * 8);
    };

    let io;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting;
        },
        { rootMargin: '80px 0px' }
      );
      io.observe(scopeEl);
    } else {
      inView = true;
    }

    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      io?.disconnect();
      gsap.killTweensOf(el);
    };
  }, [cinematic, isMobile]);

  // ── Fallback: original Skills section (mobile / reduced-motion).
  if (!cinematic) {
    return (
      <section id="skills" className="section">
        <ScrollReveal>
          <span className="section-label reveal-hidden">04 / Capabilities</span>
          <h2 className="section-title reveal-hidden">Technical Skills &amp; Matrix</h2>
          <div className="skills-wrapper">
            {CATEGORY_META.map((cat) => {
              const list = skillsByCategory[cat.key] || [];
              if (!list.length) return null;
              return (
                <div className="skills-category" key={cat.key}>
                  <h3 className="skills-cat-title reveal-hidden">{cat.label}</h3>
                  <div className="skills-list">
                    {list.map((skill) => (
                      <div
                        key={skill.id}
                        className="skill-tag reveal-hidden"
                        onMouseEnter={onCardEnter}
                        onMouseLeave={onCardLeave}
                      >
                        <i className={skill.icon_class || 'fas fa-code'} />
                        <span>{skill.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollReveal>
      </section>
    );
  }

  // ── Cinematic: Act V — "The Network".
  return (
    <section id="skills" ref={scopeRef} className="scene scene-skills">
      <div className="constellation__title">
        <span className="section-label">04 / Capabilities</span>
        <h2 className="scene-skills__title">A connected system of skills</h2>
      </div>

      {isMobile ? (
        <div className="skills-mobile-grid">
          {CATEGORY_META.map((cat) => {
            const list = skillsByCategory[cat.key] || [];
            if (!list.length) return null;
            return (
              <div
                className={`skills-mobile-card skills-mobile-card--${cat.key}`}
                key={cat.key}
              >
                <div className="skills-mobile-card__head">{cat.label}</div>
                <div className="skills-mobile-card__chips">
                  {list.map((skill) => (
                    <span className="skills-mobile-chip" key={skill.id}>
                      <i className={skill.icon_class || 'fas fa-code'} aria-hidden="true" />
                      <span>{skill.name}</span>
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="constellation" aria-hidden="true">
          <div className="constellation__stage" ref={stageRef}>
            <svg className="constellation__links" viewBox="0 0 100 100" preserveAspectRatio="none">
              {links.map((l) => (
                <line
                  key={l.id}
                  className={`constellation__link ${l.core ? 'is-core' : ''}`}
                  x1={l.x1}
                  y1={l.y1}
                  x2={l.x2}
                  y2={l.y2}
                  pathLength="100"
                />
              ))}
            </svg>

            <div className="constellation__pulse" aria-hidden="true" />
            <div className="constellation__core" style={{ left: `${core.x}%`, top: `${core.y}%` }} />

            {hubs.map((h) => (
              <div
                key={h.id}
                className="constellation__hub"
                style={{ left: `${h.x}%`, top: `${h.y}%` }}
              >
                <span>{h.label}</span>
              </div>
            ))}

            {nodes.map((n) => (
              <div
                key={n.id}
                className="constellation__node"
                style={{ left: `${n.x}%`, top: `${n.y}%` }}
              >
                <i className={n.icon || 'fas fa-code'} />
                <span className="constellation__node-label">{n.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Real skill names kept in the DOM for SEO even in cinematic mode. */}
      <ul className="sr-only">
        {nodes.map((n) => (
          <li key={n.id}>{n.name}</li>
        ))}
      </ul>
    </section>
  );
}
