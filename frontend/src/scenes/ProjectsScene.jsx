import React, { useMemo, useRef } from 'react';
import ScrollReveal from '../components/ScrollReveal';
import { useSceneDirector } from '../animation/SceneDirector';
import useScene from '../animation/useScene';

// Act IV atmosphere: a warm amber gallery — distinct from every prior scene.
const PROJECTS_ATMOSPHERE = {
  from: { bg: [0.03, 0.02, 0.05], fog: 0.35, dust: 0.7, dustSpeed: 0.1, accent: [0.62, 0.4, 1.0] },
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

  const distance = useMemo(
    () =>
      typeof window !== 'undefined'
        ? Math.round(window.innerHeight * (0.9 + projects.length * 0.85))
        : 1400,
    [projects.length]
  );

  useScene(
    scopeRef,
    {
      enabled: cinematic,
      distance,
      atmosphere: PROJECTS_ATMOSPHERE,
      build: (tl) => {
        const n = Math.max(projects.length, 1);
        const seg = 1 / n;

        tl.fromTo(
          '.pv-head',
          { autoAlpha: 0, y: 30 },
          { autoAlpha: 1, y: 0, ease: 'power3.out', duration: seg * 0.4 },
          0
        );

        for (let i = 0; i < n; i += 1) {
          const at = i * seg;
          tl.fromTo(
            `.pv-item[data-i="${i}"]`,
            { autoAlpha: 0, yPercent: 12, scale: 0.96 },
            { autoAlpha: 1, yPercent: 0, scale: 1, ease: 'power3.out', duration: seg * 0.45 },
            at
          );
          // Cross-fade out before the next one arrives (keep the last on screen).
          if (i < n - 1) {
            tl.to(
              `.pv-item[data-i="${i}"]`,
              { autoAlpha: 0, yPercent: -12, scale: 1.03, ease: 'power2.in', duration: seg * 0.4 },
              at + seg * 0.62
            );
          }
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
                  <img src={project.img} alt={project.name} className="project-img" loading="lazy" />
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
            onMouseLeave={onCardLeave}
          >
            <div className="pv-item__media">
              <img src={project.img} alt={project.name} loading="lazy" />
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
