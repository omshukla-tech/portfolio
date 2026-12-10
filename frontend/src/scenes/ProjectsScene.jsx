import React, { useMemo, useRef } from 'react';
import { gsap } from 'gsap';
import ScrollReveal from '../components/ScrollReveal';
import { useSceneDirector } from '../animation/SceneDirector';
import useScene from '../animation/useScene';
import { useScrambleScope } from '../animation/useTextScramble';

// Act IV atmosphere: a warm amber gallery — `from` matches Experience's `to`.
const PROJECTS_ATMOSPHERE = {
  from: { bg: [0.01, 0.03, 0.05], fog: 0.32, dust: 0.5, dustSpeed: 0.06, accent: [0.2, 0.7, 0.95] },
  to: { bg: [0.05, 0.03, 0.02], fog: 0.28, dust: 0.45, dustSpeed: 0.07, accent: [1.0, 0.55, 0.2] },
};

/**
 * Act IV — "The Gallery". A vertical pinned scene built on the exact same
 * proven pattern as the other working scenes (fixed numeric distance, scrubbed
 * reveal) — NOT a horizontal track. Projects cross-fade through one at a time
 * so the scene is always a single focused composition.
 */
export default function ProjectsScene({ projects, onCardEnter, onCardLeave }) {
  const { cinematic } = useSceneDirector();
  const scopeRef = useRef(null);
  useScrambleScope(scopeRef, cinematic);

  const handleCardMove = (e) => {
    if (!cinematic) return;
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    card.style.setProperty('--glare-x', `${(nx + 0.5) * 100}%`);
    card.style.setProperty('--glare-y', `${(ny + 0.5) * 100}%`);
    gsap.to(card, {
      rotationY: nx * 10,
      rotationX: -ny * 8,
      duration: 0.35,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const handleCardLeaveTilt = (e) => {
    onCardLeave?.(e);
    if (!cinematic) return;
    gsap.to(e.currentTarget, {
      rotationY: 0,
      rotationX: 0,
      duration: 0.6,
      ease: 'elastic.out(1, 0.5)',
      overwrite: 'auto',
    });
  };

  const distance = useMemo(
    () =>
      typeof window !== 'undefined'
        ? Math.round(window.innerHeight * Math.max(0.65, (projects.length - 1) * 0.85))
        : 800,
    [projects.length]
  );

  useScene(
    scopeRef,
    {
      enabled: cinematic,
      distance,
      atmosphere: PROJECTS_ATMOSPHERE,
      buildEnter: (enterTl) => {
        enterTl
          .fromTo(
            '.pv-head',
            { autoAlpha: 0, x: -120, y: -40, skewX: 12, rotation: -3 },
            { autoAlpha: 1, x: 0, y: 0, skewX: 0, rotation: 0, ease: 'power3.out', duration: 0.6 },
            0
          )
          .fromTo(
            '.pv-item[data-i="0"]',
            { autoAlpha: 0, z: -380, rotationX: 35, rotationY: -25, scale: 0.72 },
            { autoAlpha: 1, z: 0, rotationX: 0, rotationY: 0, scale: 1, ease: 'power3.out', duration: 0.85 },
            0.08
          )
          .fromTo(
            '.pv-item[data-i="0"] .pv-item__media',
            { clipPath: 'polygon(50% 0%, 50% 0%, 50% 100%, 50% 100%)', scale: 1.24 },
            { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', scale: 1, ease: 'power3.out', duration: 0.82 },
            0.12
          )
          .fromTo(
            '.pv-item[data-i="0"] .pv-item__info',
            { x: 110, y: -50, rotationY: 22 },
            { x: 0, y: 0, rotationY: 0, ease: 'power3.out', duration: 0.75 },
            0.16
          );
      },
      build: (tl) => {
        const n = Math.max(projects.length, 1);
        if (n <= 1) {
          tl.to('.pv-head', { y: -4, ease: 'none', duration: 1 }, 0);
          return;
        }

        const transitions = n - 1;
        const seg = 1 / transitions;

        for (let i = 0; i < transitions; i += 1) {
          const at = i * seg;
          tl.to(
            `.pv-item[data-i="${i}"]`,
            { autoAlpha: 0, xPercent: -30, yPercent: -14, rotationY: 55, rotationX: 10, z: -260, scale: 0.8, ease: 'power2.in', duration: seg * 0.45 },
            at + seg * 0.14
          ).fromTo(
            `.pv-item[data-i="${i + 1}"]`,
            { autoAlpha: 0, xPercent: 30, yPercent: 14, rotationY: -55, rotationX: -10, z: -260, scale: 0.8 },
            { autoAlpha: 1, xPercent: 0, yPercent: 0, rotationY: 0, rotationX: 0, z: 0, scale: 1, ease: 'power3.out', duration: seg * 0.52 },
            at + seg * 0.42
          );
        }
      },
    },
    [cinematic, projects.length, distance]
  );

  // ── Fallback: original Projects grid (mobile / reduced-motion).
  if (!cinematic) {
    return (
      <section id="projects" className="section">
        <ScrollReveal>
          <span className="section-label reveal-hidden">03 / Works</span>
          <h2 className="section-title reveal-hidden">Selected Projects</h2>
          <div className="projects-grid">
            {projects.map((project) => (
              <div
                key={project.id}
                className="project-card reveal-hidden zoom-in focus-scale"
                onMouseEnter={onCardEnter}
                onMouseLeave={onCardLeave}
              >
                <div className="project-img-wrapper">
                  <img src={project.img} alt={project.name} className="project-img" width="800" height="500" loading="lazy" decoding="async" />
                </div>
                <div className="project-info">
                  <h3 className="project-name">{project.name}</h3>
                  <p className="project-bio">{project.bio}</p>
                  <div className="project-links">
                    {project.previewLink && project.previewLink !== '#' && (
                      <a href={project.previewLink} target="_blank" rel="noopener noreferrer" className="project-link">
                        Preview <i className="fas fa-external-link-alt" />
                      </a>
                    )}
                    {project.codeLink && (
                      <a href={project.codeLink} target="_blank" rel="noopener noreferrer" className="project-link">
                        Code <i className="fab fa-github" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>
    );
  }

  // ── Cinematic: Act IV — "The Gallery".
  return (
    <section id="projects" ref={scopeRef} className="scene scene-projects">
      <div className="pv-head">
        <span className="section-label">03 / Works</span>
        <h2 className="scene-projects__title">Selected Works</h2>
      </div>

      <div className="pv-stack">
        {projects.map((project, i) => (
          <article
            key={project.id}
            className="pv-item"
            data-i={i}
            onMouseEnter={onCardEnter}
            onMouseMove={handleCardMove}
            onMouseLeave={handleCardLeaveTilt}
          >
            <div className="pv-item__media">
              <img src={project.img} alt={project.name} width="800" height="550" loading="eager" decoding="async" fetchPriority="low" />
            </div>
            <div className="pv-item__info">
              <span className="pv-item__index">{String(i + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}</span>
              <h3 className="pv-item__name">{project.name}</h3>
              <p className="pv-item__bio">{project.bio}</p>
              <div className="project-links">
                {project.previewLink && project.previewLink !== '#' && (
                  <a href={project.previewLink} target="_blank" rel="noopener noreferrer" className="project-link" data-cursor="open">
                    Preview <i className="fas fa-external-link-alt" />
                  </a>
                )}
                {project.codeLink && (
                  <a href={project.codeLink} target="_blank" rel="noopener noreferrer" className="project-link" data-cursor="code">
                    Code <i className="fab fa-github" />
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
