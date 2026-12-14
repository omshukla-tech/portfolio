import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import ScrollReveal from '../components/ScrollReveal';
import { useSceneDirector } from '../animation/SceneDirector';
import { setAtmosphere, setActiveScene } from '../animation/atmosphere';
import useMagnetic from '../animation/useMagnetic';
import { useScrambleScope } from '../animation/useTextScramble';

gsap.registerPlugin(ScrollTrigger);

// Act VI atmosphere: everything condenses into a calm green "signal" glow.
const CONTACT_ATMOSPHERE = {
  bg: [0.01, 0.035, 0.03],
  fog: 0.24,
  dust: 0.4,
  dustSpeed: 0.05,
  accent: [0.2, 0.85, 0.55],
};

/**
 * Act VI — "Signal". The closing scene emerges from darkness: a black veil
 * lifts and the headline, contact channels and form rise out of the void. The
 * entrance plays ONCE (not scrubbed/pinned) so the form stays fully usable.
 */
export default function ContactScene({ formData, formStatus, onInputChange, onSubmit }) {
  const { cinematic } = useSceneDirector();
  const scopeRef = useRef(null);
  const sendBtnRef = useMagnetic({ strength: 0.35, scale: 1.04 });
  useScrambleScope(scopeRef, cinematic);

  useEffect(() => {
    if (!cinematic || !scopeRef.current) return undefined;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'power4.out' } });
      tl.to('.contact-void', { autoAlpha: 0, duration: 0.85 }, 0)
        .from(
          '.contact-emerge--head',
          { autoAlpha: 0, y: -90, rotationX: 65, scale: 0.85, duration: 0.85 },
          0.06
        )
        .from(
          '.contact-emerge--left',
          { autoAlpha: 0, x: -140, y: 50, skewX: 10, rotationY: 28, duration: 0.95 },
          0.14
        )
        .from(
          '.contact-emerge--right',
          { autoAlpha: 0, x: 140, y: 50, z: -220, rotationY: -45, rotationZ: 3, ease: 'elastic.out(1, 0.75)', duration: 1.15 },
          0.18
        );

      ScrollTrigger.create({
        trigger: scopeRef.current,
        start: 'top 96%',
        once: true,
        onEnter: () => {
          tl.play();
          setActiveScene('contact');
          setAtmosphere(CONTACT_ATMOSPHERE);
        },
      });

      ScrollTrigger.create({
        trigger: scopeRef.current,
        start: 'top 65%',
        onEnter: () => {
          setActiveScene('contact');
          setAtmosphere(CONTACT_ATMOSPHERE);
        },
        onEnterBack: () => {
          setActiveScene('contact');
          setAtmosphere(CONTACT_ATMOSPHERE);
        },
      });
    }, scopeRef);

    return () => ctx.revert();
  }, [cinematic]);

  const Inner = (
    <>
      <div className="contact-emerge contact-emerge--head">
        <span className="section-label">05 / Connection</span>
        <h2 className="section-title">Get In Touch</h2>
      </div>

      <div className="contact-container">
        <div className="contact-emerge contact-emerge--left">
          <h3 className="contact-info-title">Let&apos;s build something exceptional.</h3>
          <p className="contact-info-desc">
            I&apos;m always open to discussing new projects, API design setups, web security simulations, or full-stack backend roles. Feel free to shoot a message.
          </p>

          <div className="contact-methods">
            <div className="contact-method-item">
              <i className="fas fa-envelope" />
              <a href="mailto:omshukla2609@gmail.com" data-cursor="mail">omshukla2609@gmail.com</a>
            </div>
            <div className="contact-method-item">
              <i className="fab fa-github" />
              <a href="https://github.com/omshukla-tech" target="_blank" rel="noopener noreferrer">
                github.com/omshukla-tech
              </a>
            </div>
            <div className="contact-method-item">
              <i className="fab fa-linkedin" />
              <a href="https://linkedin.com/in/om-shukla-dev" target="_blank" rel="noopener noreferrer">
                linkedin.com/in/om-shukla-dev
              </a>
            </div>
          </div>
        </div>

        <div className="glass-panel contact-form contact-emerge contact-emerge--right">
          <form onSubmit={onSubmit}>
            <div className="form-group">
              <label htmlFor="name">Name</label>
              <input
                type="text"
                id="name"
                className="form-control"
                placeholder="Your Name"
                value={formData.name}
                onChange={onInputChange}
                disabled={formStatus.type === 'loading'}
              />
            </div>

            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                className="form-control"
                placeholder="name@example.com"
                value={formData.email}
                onChange={onInputChange}
                disabled={formStatus.type === 'loading'}
              />
            </div>

            <div className="form-group">
              <label htmlFor="message">Message</label>
              <textarea
                id="message"
                className="form-control"
                placeholder="Tell me about your project..."
                value={formData.message}
                onChange={onInputChange}
                disabled={formStatus.type === 'loading'}
              />
            </div>

            <button
              ref={sendBtnRef}
              type="submit"
              className="btn-primary submit-btn"
              disabled={formStatus.type === 'loading'}
            >
              {formStatus.type === 'loading' ? (
                <>
                  <i className="fas fa-satellite-dish fa-pulse" aria-hidden="true" />
                  <span>Transmitting...</span>
                </>
              ) : (
                <>
                  <i className="fas fa-paper-plane" aria-hidden="true" />
                  <span>Send Message</span>
                </>
              )}
            </button>

            {formStatus.type === 'loading' && (
              <div className="signal-transmission signal-transmission--launching" role="status">
                <div className="signal-track" aria-hidden="true">
                  <span className="signal-beam" />
                  <span className="signal-rocket">
                    <i className="fas fa-rocket" />
                  </span>
                </div>
                <span className="signal-label">Launching Signal Packet...</span>
              </div>
            )}

            {formStatus.type === 'success' && (
              <div className="signal-transmission signal-transmission--sent" role="status">
                <div className="signal-badge" aria-hidden="true">
                  <span className="signal-badge__ring" />
                  <i className="fas fa-check" />
                </div>
                <div className="signal-sent-copy">
                  <strong>Signal Sent</strong>
                  <span>{formStatus.text}</span>
                </div>
              </div>
            )}

            {formStatus.type === 'error' && formStatus.text && (
              <div className="form-status error">{formStatus.text}</div>
            )}
          </form>
        </div>
      </div>
    </>
  );

  // ── Fallback: original Contact section (mobile / reduced-motion).
  if (!cinematic) {
    return (
      <section id="contact" className="section">
        <ScrollReveal>{Inner}</ScrollReveal>
      </section>
    );
  }

  // ── Cinematic: Act VI — "Signal".
  return (
    <section id="contact" ref={scopeRef} className="scene scene-contact">
      <div className="contact-void" aria-hidden="true" />
      <div className="scene-contact__inner">{Inner}</div>
    </section>
  );
}
