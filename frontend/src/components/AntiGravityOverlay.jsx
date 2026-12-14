import React, { useEffect, useRef, useState } from 'react';
import { playClickSfx, playHoverSfx } from '../utils/soundFx';

const DEFAULT_BODIES = [
  { label: 'Python', accent: '#38bdf8' },
  { label: 'Flask & Jinja2', accent: '#34d399' },
  { label: 'PostgreSQL', accent: '#60a5fa' },
  { label: 'React', accent: '#67e8f9' },
  { label: 'REST APIs', accent: '#a78bfa' },
  { label: 'SQLite & MongoDB', accent: '#4ade80' },
  { label: 'JavaScript', accent: '#fbbf24' },
  { label: 'JWT & Auth', accent: '#f472b6' },
  { label: 'Database Design', accent: '#2dd4bf' },
  { label: 'HTML5 & CSS3', accent: '#fb923c' },
  { label: 'Bootstrap', accent: '#c084fc' },
  { label: 'Deloitte Cyber', accent: '#818cf8' },
  { label: 'Google Startups', accent: '#f87171' },
  { label: 'Om Shukla </>', accent: '#67e8f9' },
  { label: 'CRUD Ops', accent: '#34d399' },
];

export default function AntiGravityOverlay({ active, onExit }) {
  const [zeroG, setZeroG] = useState(false);
  const zeroGRef = useRef(false);
  const containerRef = useRef(null);
  const itemRefs = useRef([]);
  const bodiesRef = useRef([]);
  const dragRef = useRef({ idx: -1, offsetX: 0, offsetY: 0, lastX: 0, lastY: 0, vx: 0, vy: 0 });
  const rafRef = useRef(0);

  useEffect(() => {
    zeroGRef.current = zeroG;
  }, [zeroG]);

  useEffect(() => {
    if (!active) return undefined;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw < 640;

    bodiesRef.current = DEFAULT_BODIES.map((item, i) => {
      const w = isMobile ? Math.min(138, item.label.length * 8.5 + 32) : item.label.length * 9.5 + 42;
      const h = isMobile ? 36 : 42;
      const cols = Math.max(2, Math.floor((vw - 80) / (isMobile ? 140 : 180)));
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = Math.max(24, Math.min(vw - w - 24, 48 + col * ((vw - 96) / cols) + (Math.random() - 0.5) * 30));
      const y = -60 - row * 68 - Math.random() * 60;
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * 320,
        vy: 80 + Math.random() * 140,
        angle: (Math.random() - 0.5) * 0.5,
        va: (Math.random() - 0.5) * 2.5,
        w,
        h,
        r: Math.max(w, h) * 0.44,
        label: item.label,
        accent: item.accent,
      };
    });

    bodiesRef.current.forEach((b, idx) => {
      const el = itemRefs.current[idx];
      if (el) {
        el.style.width = `${b.w}px`;
        el.style.height = `${b.h}px`;
      }
    });

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        playClickSfx();
        onExit?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - last) * 0.001, 0.033);
      last = now;

      const W = window.innerWidth;
      const H = window.innerHeight;
      const bodies = bodiesRef.current;
      const drag = dragRef.current;
      const gravity = zeroGRef.current ? 0 : 1480;
      const restitution = 0.72;

      for (let i = 0; i < bodies.length; i += 1) {
        const b = bodies[i];
        if (drag.idx === i) continue;

        b.vy += gravity * dt;
        b.vx *= zeroGRef.current ? 0.996 : 0.992;
        b.vy *= zeroGRef.current ? 0.996 : 0.995;
        b.va *= 0.985;

        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.va * dt;

        // Floor
        if (b.y + b.h > H - 12) {
          b.y = H - 12 - b.h;
          b.vy = -Math.abs(b.vy) * restitution;
          b.vx *= 0.92;
          b.va += b.vx * 0.002;
          if (Math.abs(b.vy) < 18 && !zeroGRef.current) b.vy = 0;
        }
        // Ceiling (only once inside viewport)
        if (b.y < 68 && b.vy < 0 && b.y > -20) {
          b.y = 68;
          b.vy = Math.abs(b.vy) * restitution;
        }
        // Walls
        if (b.x < 12) {
          b.x = 12;
          b.vx = Math.abs(b.vx) * restitution;
          b.va = -b.va * 0.7;
        } else if (b.x + b.w > W - 12) {
          b.x = W - 12 - b.w;
          b.vx = -Math.abs(b.vx) * restitution;
          b.va = -b.va * 0.7;
        }
      }

      // Pairwise soft rigid-body separation + impulse
      for (let i = 0; i < bodies.length; i += 1) {
        for (let j = i + 1; j < bodies.length; j += 1) {
          const a = bodies[i];
          const b = bodies[j];
          const ax = a.x + a.w * 0.5;
          const ay = a.y + a.h * 0.5;
          const bx = b.x + b.w * 0.5;
          const by = b.y + b.h * 0.5;
          const dx = bx - ax;
          const dy = by - ay;
          const minDist = (a.r + b.r) * 0.85;
          const distSq = dx * dx + dy * dy;

          if (distSq > 0.001 && distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minDist - dist) * 0.5;

            if (drag.idx !== i) {
              a.x -= nx * overlap;
              a.y -= ny * overlap;
            }
            if (drag.idx !== j) {
              b.x += nx * overlap;
              b.y += ny * overlap;
            }

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              const impulse = -(1 + 0.65) * velAlongNormal * 0.5;
              if (drag.idx !== i) {
                a.vx -= impulse * nx;
                a.vy -= impulse * ny;
                a.va += (Math.random() - 0.5) * 0.6;
              }
              if (drag.idx !== j) {
                b.vx += impulse * nx;
                b.vy += impulse * ny;
                b.va += (Math.random() - 0.5) * 0.6;
              }
            }
          }
        }
      }

      // Apply transforms
      for (let i = 0; i < bodies.length; i += 1) {
        const el = itemRefs.current[i];
        if (!el) continue;
        const b = bodies[i];
        el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) rotate(${b.angle.toFixed(3)}rad)`;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    const onPointerMove = (e) => {
      const drag = dragRef.current;
      if (drag.idx < 0) return;
      const b = bodiesRef.current[drag.idx];
      if (!b) return;
      const nx = e.clientX - drag.offsetX;
      const ny = e.clientY - drag.offsetY;
      drag.vx = (e.clientX - drag.lastX) * 32;
      drag.vy = (e.clientY - drag.lastY) * 32;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      b.x = nx;
      b.y = ny;
      b.vx = 0;
      b.vy = 0;
    };

    const onPointerUp = () => {
      const drag = dragRef.current;
      if (drag.idx >= 0) {
        const b = bodiesRef.current[drag.idx];
        if (b) {
          b.vx = Math.max(-1400, Math.min(1400, drag.vx));
          b.vy = Math.max(-1400, Math.min(1400, drag.vy));
          b.va = (Math.random() - 0.5) * 4;
        }
        drag.idx = -1;
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [active, onExit]);

  if (!active) return null;

  const handleShake = () => {
    playClickSfx();
    bodiesRef.current.forEach((b) => {
      b.vx += (Math.random() - 0.5) * 950;
      b.vy -= 550 + Math.random() * 650;
      b.va += (Math.random() - 0.5) * 6;
    });
  };

  const handleToggleZeroG = () => {
    playClickSfx();
    setZeroG((prev) => {
      const next = !prev;
      if (next) {
        bodiesRef.current.forEach((b) => {
          b.vy -= 120 + Math.random() * 200;
          b.vx += (Math.random() - 0.5) * 240;
        });
      }
      return next;
    });
  };

  return (
    <div className="antigravity-overlay" ref={containerRef} role="dialog" aria-label="Anti-Gravity Physics Playground">
      <div className="antigravity-hud glass-panel">
        <span className="antigravity-hud__label">
          <i className="fas fa-bolt" aria-hidden="true" /> Grab &amp; Throw Pills!
        </span>
        <div className="antigravity-hud__actions">
          <button
            type="button"
            className={`antigravity-btn${zeroG ? ' is-active' : ''}`}
            onMouseEnter={playHoverSfx}
            onClick={handleToggleZeroG}
          >
            {zeroG ? 'Normal Gravity' : 'Zero-G'}
          </button>
          <button type="button" className="antigravity-btn" onMouseEnter={playHoverSfx} onClick={handleShake}>
            Shake!
          </button>
          <button
            type="button"
            className="antigravity-btn is-exit"
            onMouseEnter={playHoverSfx}
            onClick={() => {
              playClickSfx();
              onExit?.();
            }}
          >
            Restore Site (Esc)
          </button>
        </div>
      </div>

      {DEFAULT_BODIES.map((item, idx) => (
        <div
          key={item.label}
          ref={(el) => {
            itemRefs.current[idx] = el;
          }}
          className="antigravity-pill"
          style={{
            '--pill-accent': item.accent,
            width: `${bodiesRef.current[idx]?.w || item.label.length * 9.5 + 42}px`,
            height: `${bodiesRef.current[idx]?.h || 42}px`,
          }}
          onPointerDown={(e) => {
            e.preventDefault();
            playClickSfx();
            const b = bodiesRef.current[idx];
            if (!b) return;
            dragRef.current = {
              idx,
              offsetX: e.clientX - b.x,
              offsetY: e.clientY - b.y,
              lastX: e.clientX,
              lastY: e.clientY,
              vx: 0,
              vy: 0,
            };
          }}
        >
          <span className="antigravity-pill__dot" aria-hidden="true" />
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
}
