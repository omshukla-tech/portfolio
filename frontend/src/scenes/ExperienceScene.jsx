import React, { useMemo, useRef } from 'react';
import ScrollReveal from '../components/ScrollReveal';
import { useSceneDirector } from '../animation/SceneDirector';
import useScene from '../animation/useScene';
import { useScrambleScope } from '../animation/useTextScramble';
import { DEFAULT_SITE_CONTENT } from '../data/defaultSiteContent';

const DEFAULT_ENTRIES = DEFAULT_SITE_CONTENT.journey;

// Act III atmosphere: a cool cyan "blueprint" — the record of the work.
// `from` matches About's `to` for seamless color continuity.
const EXPERIENCE_ATMOSPHERE = {
  from: { bg: [0.02, 0.03, 0.04], fog: 0.3, dust: 0.5, dustSpeed: 0.08, accent: [0.12, 0.78, 0.7] },
  to: { bg: [0.01, 0.03, 0.05], fog: 0.32, dust: 0.5, dustSpeed: 0.06, accent: [0.2, 0.7, 0.95] },
};

export default function ExperienceScene({ entries }) {
  const ENTRIES = Array.isArray(entries) && entries.length ? entries : DEFAULT_ENTRIES;
  const { cinematic } = useSceneDirector();
  const scopeRef = useRef(null);
  useScrambleScope(scopeRef, cinematic);

  const distance = useMemo(
    () => (typeof window !== 'undefined' ? Math.round(window.innerHeight * 0.65) : 560),
    []
  );

  useScene(
    scopeRef,
    {
      enabled: cinematic,
      distance,
      atmosphere: EXPERIENCE_ATMOSPHERE,
      buildEnter: (enterTl) => {
        enterTl
          .fromTo(
            '.record__title',
            { autoAlpha: 0, x: 90, y: -60, z: -120, rotationX: -55 },
            { autoAlpha: 1, x: 0, y: 0, z: 0, rotationX: 0, ease: 'power3.out', duration: 0.6 },
            0
          )
          .fromTo(
            '.record__spine-fill',
            { scaleY: 0 },
            { scaleY: 0.45, ease: 'none', transformOrigin: 'top center', duration: 1 },
            0.08
          );

        if (ENTRIES.length > 0) {
          enterTl
            .fromTo(
              '.record__entry[data-i="0"]',
              { autoAlpha: 0, x: 160, z: -180, rotationY: -75, rotationZ: 3, scale: 0.85 },
              { autoAlpha: 1, x: 0, z: 0, rotationY: 0, rotationZ: 0, scale: 1, ease: 'power3.out', duration: 0.72 },
              0.18
            )
            .fromTo(
              '.record__year[data-i="0"]',
              { autoAlpha: 0, scale: 2.4, x: 90, rotation: 12 },
              { autoAlpha: 0.16, scale: 1, x: 0, rotation: 0, ease: 'power2.out', duration: 0.72 },
              0.18
            );
        }
      },
      build: (tl) => {
        tl.to(
          '.record__spine-fill',
          { scaleY: 1, ease: 'none', transformOrigin: 'top center', duration: 1 },
          0
        );

        const remaining = ENTRIES.slice(1);
        remaining.forEach((_, idx) => {
          const i = idx + 1;
          const dir = i % 2 === 1 ? -1 : 1;
          const at = (idx / Math.max(remaining.length, 1)) * 0.52;
          tl.fromTo(
            `.record__entry[data-i="${i}"]`,
            { autoAlpha: 0, x: dir * 160, z: -180, rotationY: -dir * 75, rotationZ: dir * 3, scale: 0.85 },
            { autoAlpha: 1, x: 0, z: 0, rotationY: 0, rotationZ: 0, scale: 1, ease: 'power3.out', duration: 0.65 },
            at
          ).fromTo(
            `.record__year[data-i="${i}"]`,
            { autoAlpha: 0, scale: 2.4, x: -dir * 70, rotation: -dir * 12 },
            { autoAlpha: 0.16, scale: 1, x: 0, rotation: 0, ease: 'power2.out', duration: 0.65 },
            at
          );
        });
      },
    },
    [cinematic, distance, ENTRIES.length]
  );

  // ── Fallback: original timeline (mobile / reduced-motion).
  if (!cinematic) {
    return (
      <section id="journey" className="section">
        <ScrollReveal>
          <span className="section-label reveal-hidden">02 / Experience</span>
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
        <span className="section-label">02 / Experience</span>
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
