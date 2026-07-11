import React, { useMemo, useRef } from 'react';
import ScrollReveal from '../components/ScrollReveal';
import { useSceneDirector } from '../animation/SceneDirector';
import useScene from '../animation/useScene';

// Act V atmosphere: a cool cyan "blueprint" — the record of the work.
const EXPERIENCE_ATMOSPHERE = {
  from: { bg: [0.05, 0.03, 0.02], fog: 0.28, dust: 0.45, dustSpeed: 0.07, accent: [1.0, 0.55, 0.2] },
  to: { bg: [0.01, 0.03, 0.05], fog: 0.32, dust: 0.5, dustSpeed: 0.06, accent: [0.2, 0.7, 0.95] },
};

const ENTRIES = [
  {
    id: 'cognevance',
    date: 'Jun 2026 — Present',
    year: '26',
    title: 'Full Stack Backend Developer Intern',
    org: 'Cognevance Technology',
    desc: 'Developing full-stack web applications utilizing Python, Flask, and SQL. Focusing on building secure authentication filters, session handling validation loops, and crafting robust RESTful APIs.',
  },
  {
    id: 'codec',
    date: 'Jun 2026 — Jul 2026',
    year: '26',
    title: 'Python Developer Intern',
    org: 'Codec Technologies',
    desc: 'Engineered Flask web applications utilizing dynamic routing structures and Jinja2 templates. Designed relational database schemas with SQLite, and managed backend CRUD operations cleanly.',
  },
];

/**
 * Act V — "The Record". A pinned blueprint: a luminous spine fills downward as
 * a fixed camera advances, and each experience entry locks into place in
 * sequence with an oversized year marker.
 */
export default function ExperienceScene() {
  const { cinematic } = useSceneDirector();
  const scopeRef = useRef(null);

  const distance = useMemo(
    () => (typeof window !== 'undefined' ? Math.round(window.innerHeight * 1.4) : 1000),
    []
  );

  useScene(
    scopeRef,
    {
      enabled: cinematic,
      distance,
      atmosphere: EXPERIENCE_ATMOSPHERE,
      build: (tl) => {
        tl.fromTo(
          '.record__title',
          { autoAlpha: 0, y: 40 },
          { autoAlpha: 1, y: 0, ease: 'power3.out', duration: 0.2 },
          0
        );
        tl.fromTo(
          '.record__spine-fill',
          { scaleY: 0 },
          { scaleY: 1, ease: 'none', transformOrigin: 'top center', duration: 1 },
          0.05
        );
        ENTRIES.forEach((_, i) => {
          const at = 0.18 + i * 0.4;
          tl.fromTo(
            `.record__entry[data-i="${i}"]`,
            { autoAlpha: 0, x: 70, filter: 'blur(10px)' },
            { autoAlpha: 1, x: 0, filter: 'blur(0px)', ease: 'power3.out', duration: 0.32 },
            at
          ).fromTo(
            `.record__year[data-i="${i}"]`,
            { autoAlpha: 0, scale: 1.4 },
            { autoAlpha: 0.16, scale: 1, ease: 'power2.out', duration: 0.32 },
            at
          );
        });
      },
    },
    [cinematic, distance]
  );

  // ── Fallback: original timeline (mobile / reduced-motion).
  if (!cinematic) {
    return (
      <section id="journey" className="section">
        <ScrollReveal>
          <span className="section-label reveal-hidden">04 / Experience</span>
          <h2 className="section-title reveal-hidden">Professional Journey</h2>
          <div className="timeline">
            {ENTRIES.map((e) => (
              <div className="timeline-item reveal-hidden from-left" key={e.id}>
                <div className="timeline-dot" />
                <div className="timeline-date">{e.date}</div>
                <h3 className="timeline-title">{e.title}</h3>
                <h4 className="timeline-subtitle">{e.org}</h4>
                <p className="timeline-desc">{e.desc}</p>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>
    );
  }

  // ── Cinematic: Act V — "The Record".
  return (
    <section id="journey" ref={scopeRef} className="scene scene-record">
      <div className="record__title">
        <span className="section-label">04 / Experience</span>
        <h2 className="scene-record__title">Professional Journey</h2>
      </div>

      <div className="record__rail">
        <div className="record__spine">
          <span className="record__spine-fill" />
        </div>
        <div className="record__entries">
          {ENTRIES.map((e, i) => (
            <div className="record__entry" data-i={i} key={e.id}>
              <span className="record__year" data-i={i} aria-hidden="true">
                {e.year}
              </span>
              <div className="record__entry-body">
                <div className="record__date">{e.date}</div>
                <h3 className="record__role">{e.title}</h3>
                <h4 className="record__org">{e.org}</h4>
                <p className="record__desc">{e.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
