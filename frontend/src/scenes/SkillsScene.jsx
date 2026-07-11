import React, { useEffect, useMemo, useRef } from 'react';
import { gsap } from 'gsap';
import ScrollReveal from '../components/ScrollReveal';
import { useSceneDirector } from '../animation/SceneDirector';
import useScene from '../animation/useScene';
import { getAtmosphereStore } from '../animation/atmosphere';

// Act III atmosphere: cools/shifts into a violet "mind-network" space.
const SKILLS_ATMOSPHERE = {
  from: { bg: [0.02, 0.03, 0.04], fog: 0.3, dust: 0.5, dustSpeed: 0.08, accent: [0.12, 0.78, 0.7] },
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
    const cy = 50;
    const hubR = 30;
    const nodes = [];
    const hubs = [];
    const links = [];

    CATEGORY_META.forEach((cat, i) => {
      const list = skillsByCategory[cat.key] || [];
      if (!list.length) return;
      const a = -Math.PI / 2 + (i / CATEGORY_META.length) * TAU;
      const hx = cx + hubR * Math.cos(a);
      const hy = cy + hubR * Math.sin(a) * 0.82; // slightly squashed for screen ratio
      const hubId = `hub-${cat.key}`;
      hubs.push({ id: hubId, label: cat.label, x: hx, y: hy });
      links.push({ id: `l-core-${cat.key}`, x1: cx, y1: cy, x2: hx, y2: hy, core: true });

      const skillR = 11;
      list.forEach((skill, j) => {
        const sa = (j / list.length) * TAU + a;
        const sx = hx + skillR * Math.cos(sa);
        const sy = hy + skillR * Math.sin(sa) * 0.82;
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
  const { core, hubs, nodes, links } = useConstellation(skillsByCategory);

  const distance = useMemo(
    () => (typeof window !== 'undefined' ? Math.round(window.innerHeight * 1.6) : 1200),
    []
  );

  // Scroll choreography: the network assembles from the core, lines draw,
  // it rests, then drifts back to hand off to Act IV.
  useScene(
    scopeRef,
    {
      enabled: cinematic,
      distance,
      atmosphere: SKILLS_ATMOSPHERE,
      build: (tl) => {
        tl.fromTo(
          '.constellation__title',
          { autoAlpha: 0, y: 40 },
          { autoAlpha: 1, y: 0, ease: 'power3.out', duration: 0.25 },
          0
        )
          .fromTo(
            '.constellation__node, .constellation__hub',
            { autoAlpha: 0, scale: 0, transformOrigin: '50% 50%' },
            { autoAlpha: 1, scale: 1, ease: 'back.out(1.7)', duration: 0.4, stagger: 0.012 },
            0.08
          )
          .fromTo(
            '.constellation__link',
            { strokeDashoffset: 100 },
            { strokeDashoffset: 0, ease: 'power1.out', duration: 0.4, stagger: 0.01 },
            0.1
          )
          .to('.constellation', { autoAlpha: 0, scale: 1.1, ease: 'power2.in', duration: 0.2 }, 0.85);
      },
    },
    [cinematic, distance, nodes.length]
  );

  // Pointer-tilt: the whole constellation leans toward the cursor (lines stay in
  // sync because they live in the same transformed stage).
  useEffect(() => {
    if (!cinematic) return undefined;
    const el = stageRef.current;
    if (!el) return undefined;
    const rotX = gsap.quickTo(el, 'rotationX', { duration: 1, ease: 'power3.out' });
    const rotY = gsap.quickTo(el, 'rotationY', { duration: 1, ease: 'power3.out' });
    const tick = () => {
      const { pointer } = getAtmosphereStore();
      rotY(pointer.x * 10);
      rotX(-pointer.y * 8);
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      gsap.killTweensOf(el);
    };
  }, [cinematic]);

  // ── Fallback: original Skills section (mobile / reduced-motion).
  if (!cinematic) {
    return (
      <section id="skills" className="section">
        <ScrollReveal>
          <span className="section-label reveal-hidden">02 / Capabilities</span>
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

  // ── Cinematic: Act III — "The Network".
  return (
    <section id="skills" ref={scopeRef} className="scene scene-skills">
      <div className="constellation__title">
        <span className="section-label">02 / Capabilities</span>
        <h2 className="scene-skills__title">A connected system of skills</h2>
      </div>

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

      {/* Real skill names kept in the DOM for SEO even in cinematic mode. */}
      <ul className="sr-only">
        {nodes.map((n) => (
          <li key={n.id}>{n.name}</li>
        ))}
      </ul>
    </section>
  );
}
