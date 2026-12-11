import React, { memo, useEffect, useRef, useState } from 'react';
import { shouldSkipIntro } from '../animation/introGate';

const SECTION_IDS = ['home', 'about', 'journey', 'projects', 'skills', 'contact'];

/**
 * SectionEmblem — an interactive, section-aware showcase figure anchored
 * strictly in the blank space of each section (zero content overlap).
 * Tracks the pointer relative to its own center so:
 *   home     -> 3D gyroscope code portal that tilts & tracks the cursor
 *   about    -> Detailed developer portrait whose eyes & head follow the cursor + blink
 *   journey  -> Detailed workstation & hard-working developer typing live code
 *   projects -> Interactive 3D holographic app blueprint tilting with the cursor
 *   skills   -> Clean simple luminous circle with cursor-reactive inner light
 *   contact  -> Interactive radar dish that aims toward the cursor + paper plane
 */
function SectionEmblem() {
  const [scene, setScene] = useState('home');
  const rootRef = useRef(null);
  const centerRef = useRef({ cx: 0, cy: 0 });

  useEffect(() => {
    let raf = 0;

    const updateCenter = () => {
      const el = rootRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      centerRef.current = {
        cx: rect.left + rect.width * 0.5,
        cy: rect.top + rect.height * 0.45,
      };
    };

    const measure = () => {
      raf = 0;
      const vh = window.innerHeight;
      const line = vh * 0.45;
      let current = SECTION_IDS[0];

      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= line && rect.bottom >= 80) {
          current = id;
        }
      }

      const doc = document.documentElement;
      if (vh + window.scrollY >= doc.scrollHeight - 24) {
        current = 'contact';
      }

      setScene((prev) => (prev === current ? prev : current));
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };

    const onResize = () => {
      updateCenter();
      if (!raf) raf = requestAnimationFrame(measure);
    };

    measure();
    updateCenter();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // Re-cache center coordinates after the CSS size/position transition settles.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    const sync = () => {
      const rect = el.getBoundingClientRect();
      centerRef.current = {
        cx: rect.left + rect.width * 0.5,
        cy: rect.top + rect.height * 0.45,
      };
    };
    const t = setTimeout(sync, 760);
    sync();
    return () => clearTimeout(t);
  }, [scene]);

  // Smooth cursor tracking on desktop; lightweight ambient organic motion on mobile/touch.
  useEffect(() => {
    if (shouldSkipIntro()) {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return undefined;

      let phase = 0;
      const tickAmbient = () => {
        if (document.hidden) return;
        const el = rootRef.current;
        if (!el) return;
        phase += 0.14;
        const px = Math.sin(phase * 0.9) * 3.2;
        const py = Math.cos(phase * 1.3) * 2.2;
        const tx = Math.cos(phase * 0.7) * 9;
        const ty = Math.sin(phase * 0.85) * 11;
        const aim = Math.sin(phase * 0.55) * 28 - 22;

        el.style.setProperty('--pupil-x', `${px.toFixed(2)}px`);
        el.style.setProperty('--pupil-y', `${py.toFixed(2)}px`);
        el.style.setProperty('--head-x', `${(px * 0.7).toFixed(2)}px`);
        el.style.setProperty('--head-y', `${(py * 0.55).toFixed(2)}px`);
        el.style.setProperty('--head-rot', `${(Math.sin(phase * 0.7) * 4).toFixed(2)}deg`);
        el.style.setProperty('--tilt-x', `${tx.toFixed(2)}deg`);
        el.style.setProperty('--tilt-y', `${ty.toFixed(2)}deg`);
        el.style.setProperty('--aim-deg', `${aim.toFixed(1)}deg`);
      };

      const id = window.setInterval(tickAmbient, 75);
      tickAmbient();
      return () => window.clearInterval(id);
    }

    let raf = 0;
    let mx = window.innerWidth * 0.5;
    let my = window.innerHeight * 0.5;

    let curPupilX = 0;
    let curPupilY = 0;
    let curTiltX = 0;
    let curTiltY = 0;

    const tick = () => {
      raf = 0;
      const el = rootRef.current;
      if (!el) return;

      const { cx, cy } = centerRef.current;
      const dx = mx - cx;
      const dy = my - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const normX = Math.max(-1, Math.min(1, dx / 360));
      const normY = Math.max(-1, Math.min(1, dy / 360));

      const targetPX = (dx / Math.max(dist, 90)) * 4.4;
      const targetPY = (dy / Math.max(dist, 90)) * 3.4;
      const targetTX = -normY * 14;
      const targetTY = normX * 14;

      curPupilX += (targetPX - curPupilX) * 0.16;
      curPupilY += (targetPY - curPupilY) * 0.16;
      curTiltX += (targetTX - curTiltX) * 0.1;
      curTiltY += (targetTY - curTiltY) * 0.1;

      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

      el.style.setProperty('--pupil-x', `${curPupilX.toFixed(2)}px`);
      el.style.setProperty('--pupil-y', `${curPupilY.toFixed(2)}px`);
      el.style.setProperty('--head-x', `${(curPupilX * 0.75).toFixed(2)}px`);
      el.style.setProperty('--head-y', `${(curPupilY * 0.6).toFixed(2)}px`);
      el.style.setProperty('--head-rot', `${(normX * 5).toFixed(2)}deg`);
      el.style.setProperty('--tilt-x', `${curTiltX.toFixed(2)}deg`);
      el.style.setProperty('--tilt-y', `${curTiltY.toFixed(2)}deg`);
      el.style.setProperty('--aim-deg', `${angle.toFixed(1)}deg`);

      const stillMoving =
        Math.abs(targetPX - curPupilX) > 0.02 ||
        Math.abs(targetPY - curPupilY) > 0.02 ||
        Math.abs(targetTX - curTiltX) > 0.04 ||
        Math.abs(targetTY - curTiltY) > 0.04;

      if (stillMoving) {
        raf = requestAnimationFrame(tick);
      }
    };

    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div ref={rootRef} className={`section-emblem section-emblem--${scene}`} aria-hidden="true">
      {/* HOME: 3D Gyroscope Developer Portal */}
      <svg
        viewBox="0 0 160 160"
        className={`emblem-svg emblem-svg--tilt ${scene === 'home' ? 'is-active' : ''}`}
      >
        <circle cx="80" cy="80" r="64" className="emblem-ring-dash" />
        <circle cx="80" cy="80" r="50" className="emblem-ring-glow" />
        <ellipse cx="80" cy="80" rx="64" ry="22" className="emblem-orbit emblem-orbit--1" />
        <ellipse cx="80" cy="80" rx="64" ry="22" className="emblem-orbit emblem-orbit--2" />
        <g className="emblem-eye-pupils">
          <path d="M64 68 L50 80 L64 92" className="emblem-stroke-bright" />
          <path d="M96 68 L110 80 L96 92" className="emblem-stroke-bright" />
          <line x1="86" y1="62" x2="74" y2="98" className="emblem-stroke-accent" />
        </g>
      </svg>

      {/* ABOUT: Detailed Interactive Person Portrait whose eyes follow the cursor */}
      <svg
        viewBox="0 0 240 260"
        className={`emblem-svg ${scene === 'about' ? 'is-active' : ''}`}
      >
        {/* Outer holographic aura & rotating identity rings */}
        <circle cx="120" cy="126" r="106" className="emblem-ring-dash" />
        <circle cx="120" cy="126" r="92" className="emblem-ring-soft" />
        <ellipse cx="120" cy="126" rx="78" ry="86" className="emblem-ambient-glow" />

        {/* Hoodie / Shoulders */}
        <path
          d="M46 226 C50 182, 82 168, 120 168 C158 168, 190 182, 194 226"
          className="emblem-portrait-body"
        />
        <path
          d="M88 172 L120 202 L152 172"
          className="emblem-stroke-accent"
        />
        {/* Hoodie drawstrings */}
        <line x1="106" y1="190" x2="106" y2="216" className="emblem-stroke-soft" />
        <line x1="134" y1="190" x2="134" y2="216" className="emblem-stroke-soft" />

        {/* Neck */}
        <path d="M107 152 L107 172 M133 152 L133 172" className="emblem-stroke-bright" />

        {/* Interactive Head Group (leans gently toward cursor) */}
        <g className="portrait-head">
          {/* Headphones */}
          <path d="M68 112 C68 60, 172 60, 172 112" className="emblem-stroke-accent" />
          <rect x="61" y="102" width="12" height="28" rx="6" className="emblem-headphone-cup" />
          <rect x="167" y="102" width="12" height="28" rx="6" className="emblem-headphone-cup" />

          {/* Face contour */}
          <path
            d="M76 106 C76 74, 164 74, 164 106 C164 140, 146 162, 120 162 C94 162, 76 140, 76 106 Z"
            className="emblem-portrait-face"
          />

          {/* Stylized Hair */}
          <path
            d="M75 104 C76 74, 102 64, 126 66 C148 68, 165 82, 164 104 C156 88, 138 82, 118 85 C98 88, 84 94, 75 104 Z"
            className="emblem-portrait-hair"
          />

          {/* Eyebrows */}
          <path d="M90 103 Q101 98 110 102" className="emblem-stroke-soft" />
          <path d="M130 102 Q139 98 150 103" className="emblem-stroke-soft" />

          {/* Eyes (blinking lids + cursor-following irises & pupils) */}
          <g className="portrait-eye-lid portrait-eye-lid--l">
            <ellipse cx="100" cy="115" rx="11" ry="8.5" className="emblem-eye-sclera" />
            <g className="emblem-eye-pupils">
              <circle cx="100" cy="115" r="4.6" className="emblem-eye-iris" />
              <circle cx="100" cy="115" r="2.2" className="emblem-eye-pupil" />
              <circle cx="101.6" cy="113.4" r="1.1" className="emblem-eye-catch" />
            </g>
          </g>

          <g className="portrait-eye-lid portrait-eye-lid--r">
            <ellipse cx="140" cy="115" rx="11" ry="8.5" className="emblem-eye-sclera" />
            <g className="emblem-eye-pupils">
              <circle cx="140" cy="115" r="4.6" className="emblem-eye-iris" />
              <circle cx="140" cy="115" r="2.2" className="emblem-eye-pupil" />
              <circle cx="141.6" cy="113.4" r="1.1" className="emblem-eye-catch" />
            </g>
          </g>

          {/* Subtle Glasses Bridge & Frames */}
          <rect x="86" y="106" width="28" height="18" rx="6" className="emblem-glasses" />
          <rect x="126" y="106" width="28" height="18" rx="6" className="emblem-glasses" />
          <line x1="114" y1="114" x2="126" y2="114" className="emblem-glasses" />

          {/* Nose & Confident Smile */}
          <path d="M120 119 L118 129 L122 130" className="emblem-stroke-soft" />
          <path d="M108 140 Q120 147 132 140" className="emblem-stroke-bright" />
        </g>

        {/* Floating Developer Status Tag */}
        <text x="120" y="246" textAnchor="middle" className="emblem-caption">
          OM.DEV // ONLINE
        </text>
      </svg>

      {/* JOURNEY: Detailed Workstation with Hard-Working Developer Typing Animation */}
      <svg
        viewBox="0 0 320 265"
        className={`emblem-svg emblem-svg--tilt ${scene === 'journey' ? 'is-active' : ''}`}
      >
        <ellipse cx="194" cy="126" rx="88" ry="62" className="emblem-ambient-glow" />

        {/* Desk Lamp */}
        <path d="M266 206 L278 118 L248 106" className="emblem-stroke-soft" />
        <polygon points="242,102 256,112 246,120 234,108" className="emblem-stroke-accent" />
        <polygon points="240,115 190,206 266,206" className="emblem-lamp-cone" />

        {/* Desk */}
        <line x1="28" y1="206" x2="294" y2="206" className="emblem-stroke-bright" />
        <line x1="56" y1="206" x2="56" y2="246" className="emblem-stroke-soft" />
        <line x1="264" y1="206" x2="264" y2="246" className="emblem-stroke-soft" />

        {/* Dual Monitor Setup */}
        <rect x="166" y="88" width="102" height="74" rx="8" className="emblem-screen-frame" />
        <rect x="172" y="94" width="90" height="58" rx="4" className="emblem-screen-inner" />
        <line x1="217" y1="162" x2="217" y2="196" className="emblem-stroke-bright" />
        <line x1="194" y1="196" x2="240" y2="196" className="emblem-stroke-bright" />

        {/* Scrolling live code lines */}
        <g className="emblem-code-lines">
          <line x1="180" y1="106" x2="226" y2="106" className="emblem-stroke-accent" />
          <line x1="186" y1="117" x2="250" y2="117" className="emblem-stroke-soft" />
          <line x1="186" y1="128" x2="236" y2="128" className="emblem-stroke-accent" />
          <line x1="180" y1="139" x2="218" y2="139" className="emblem-stroke-bright" />
        </g>

        {/* Mechanical Keyboard */}
        <rect x="140" y="198" width="44" height="6" rx="2" className="emblem-stroke-accent" />

        {/* Coffee mug + rising steam */}
        <rect x="256" y="186" width="16" height="20" rx="3" className="emblem-stroke-soft" />
        <path d="M272 191 C278 191, 278 201, 272 201" className="emblem-stroke-soft" />
        <path d="M261 178 Q264 170 261 162" className="emblem-steam emblem-steam--1" />
        <path d="M267 178 Q270 169 267 160" className="emblem-steam emblem-steam--2" />

        {/* Ergonomic Chair */}
        <path d="M46 138 C44 166, 44 190, 50 206 L94 206 M72 206 L72 246 M54 246 L90 246" className="emblem-stroke-soft" />

        {/* Hard-working Developer */}
        <g className="worker-body">
          <path d="M62 202 L72 142 L100 148 L92 202" className="emblem-portrait-body" />
          <g className="worker-head">
            <circle cx="94" cy="116" r="17" className="emblem-portrait-face" />
            <path d="M79 112 C81 96, 107 95, 111 110 C102 104, 88 104, 79 112 Z" className="emblem-portrait-hair" />
            {/* Glasses reflecting monitor */}
            <rect x="97" y="111" width="13" height="9" rx="3" className="emblem-glasses" />
            <circle cx="104" cy="115" r="1.8" className="emblem-eye-iris" />
          </g>
          {/* Rapidly typing forearms & hands */}
          <path d="M88 152 L116 176 L142 197" className="emblem-stroke-bright worker-arm-l" />
          <path d="M96 156 L124 178 L156 197" className="emblem-stroke-accent worker-arm-r" />
        </g>

        {/* Rising code sparks */}
        <text x="174" y="72" className="emblem-spark emblem-spark--1">{`{ API }`}</text>
        <text x="234" y="60" className="emblem-spark emblem-spark--2">{`</>`}</text>
      </svg>

      {/* PROJECTS: Interactive 3D Holographic App Mockup */}
      <svg
        viewBox="0 0 210 170"
        className={`emblem-svg emblem-svg--tilt ${scene === 'projects' ? 'is-active' : ''}`}
      >
        <rect x="18" y="20" width="164" height="118" rx="12" className="emblem-screen-frame" />
        <line x1="18" y1="44" x2="182" y2="44" className="emblem-stroke-soft" />
        <circle cx="34" cy="32" r="3" className="emblem-dot" />
        <circle cx="46" cy="32" r="3" className="emblem-dot" />
        <circle cx="58" cy="32" r="3" className="emblem-dot" />

        {/* Telemetry wave + live cards */}
        <rect x="32" y="56" width="66" height="64" rx="6" className="emblem-screen-inner" />
        <polyline
          points="38,104 50,90 62,96 74,74 88,82"
          className="emblem-stroke-accent"
        />
        <line x1="110" y1="64" x2="166" y2="64" className="emblem-stroke-bright" />
        <line x1="110" y1="78" x2="156" y2="78" className="emblem-stroke-soft" />
        <line x1="110" y1="92" x2="162" y2="92" className="emblem-stroke-soft" />
        <rect x="110" y="104" width="46" height="14" rx="7" className="emblem-stroke-accent" />

        {/* Spinning build cog */}
        <g className="emblem-gear">
          <circle cx="176" cy="134" r="18" className="emblem-screen-frame" />
          <circle cx="176" cy="134" r="6" className="emblem-stroke-accent" />
        </g>
      </svg>

      {/* SKILLS: Clean Simple Luminous Circle with cursor-reactive inner orb */}
      <svg
        viewBox="0 0 140 140"
        className={`emblem-svg ${scene === 'skills' ? 'is-active' : ''}`}
      >
        <circle cx="70" cy="70" r="46" className="emblem-simple-circle" />
        <circle cx="70" cy="70" r="56" className="emblem-ring-dash" />
        <circle cx="70" cy="70" r="6" className="emblem-skill-orb" />
      </svg>

      {/* CONTACT: Cursor-aiming Radar Dish + Hovering Signal Plane */}
      <svg
        viewBox="0 0 210 180"
        className={`emblem-svg ${scene === 'contact' ? 'is-active' : ''}`}
      >
        <circle cx="105" cy="90" r="34" className="emblem-radar emblem-radar--1" />
        <circle cx="105" cy="90" r="58" className="emblem-radar emblem-radar--2" />
        <g className="emblem-dish">
          <path d="M84 62 A 34 34 0 0 1 126 118" className="emblem-stroke-accent" />
          <line x1="105" y1="90" x2="128" y2="72" className="emblem-stroke-soft" />
        </g>
        <path
          d="M72 92 L138 62 L116 122 L100 100 Z"
          className="emblem-stroke-bright emblem-plane"
        />
        <line x1="100" y1="100" x2="138" y2="62" className="emblem-stroke-accent" />
      </svg>
    </div>
  );
}

export default memo(SectionEmblem);
