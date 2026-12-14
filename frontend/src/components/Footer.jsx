import React, { useEffect, useState } from 'react';
import AntiGravityOverlay from './AntiGravityOverlay';
import { playClickSfx, playHoverSfx } from '../utils/soundFx';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [gravityActive, setGravityActive] = useState(false);

  // Secret keyboard shortcut (Shift + G) or Header trigger toggles Anti-Gravity Easter Egg
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (e.shiftKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        playClickSfx();
        setGravityActive((prev) => !prev);
      }
    };
    const onToggleEvent = () => {
      playClickSfx();
      setGravityActive((prev) => !prev);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('portfolio:toggle-gravity', onToggleEvent);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('portfolio:toggle-gravity', onToggleEvent);
    };
  }, []);

  return (
    <>
      <footer className="footer">
        <div className="footer-inner">
          <p>&copy; {currentYear} Om Shukla. Crafted with passion, code, and precision.</p>
          <button
            type="button"
            className="gravity-trigger-btn"
            onMouseEnter={playHoverSfx}
            onClick={() => {
              playClickSfx();
              setGravityActive(true);
            }}
            title="Easter Egg (Shift + G)"
          >
            <i className="fas fa-bolt" aria-hidden="true" /> Break Gravity
          </button>
        </div>
      </footer>
      <AntiGravityOverlay active={gravityActive} onExit={() => setGravityActive(false)} />
    </>
  );
}
