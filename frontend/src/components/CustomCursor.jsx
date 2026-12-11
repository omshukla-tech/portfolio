import React, { useEffect, useRef, useState } from 'react';

const TRAIL_LEN = 26;

function detectPointer() {
  if (typeof window === 'undefined') return false;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer: fine)').matches;
  return fine && !reduced;
}

/**
 * Silky fluid canvas mouse-trail cursor for fine-pointer desktop devices.
 * Renders a tapered, spring-physics Bezier ribbon + luminous tip orb that
 * swells gently on interactive elements and sleeps with 0% CPU when settled.
 */
export default function CustomCursor() {
  const canvasRef = useRef(null);
  const [enabled, setEnabled] = useState(detectPointer);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mqs = [
      window.matchMedia('(prefers-reduced-motion: reduce)'),
      window.matchMedia('(pointer: fine)'),
    ];
    const onChange = () => setEnabled(detectPointer());
    mqs.forEach((mq) => mq.addEventListener('change', onChange));
    return () => mqs.forEach((mq) => mq.removeEventListener('change', onChange));
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    document.documentElement.classList.add('has-custom-cursor');

    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const points = Array.from({ length: TRAIL_LEN }, () => ({ x: w * 0.5, y: h * 0.5 }));
    const target = { x: w * 0.5, y: h * 0.5 };
    let visible = false;
    let isHover = false;
    let isDown = false;
    let tipRadius = 4.2;
    let alphaScale = 0;
    let hueBase = 190;
    let raf = 0;
    let lastNow = null;

    const interactiveSel = 'a, button, input, textarea, select, [data-cursor], [data-cursor-grow]';

    const wake = () => {
      if (!raf) {
        lastNow = null;
        raf = requestAnimationFrame(render);
      }
    };

    const render = (now) => {
      const dt = lastNow === null ? 0.016 : Math.min((now - lastNow) * 0.001, 0.05);
      lastNow = now;

      const targetAlpha = visible ? 1 : 0;
      alphaScale += (targetAlpha - alphaScale) * (1 - Math.exp(-14 * dt));

      const targetRadius = isDown ? 2.8 : isHover ? 7.5 : 4.2;
      tipRadius += (targetRadius - tipRadius) * (1 - Math.exp(-18 * dt));

      const headLerp = 1 - Math.exp(-34 * dt);
      const chainLerp = 1 - Math.exp(-26 * dt);

      points[0].x += (target.x - points[0].x) * headLerp;
      points[0].y += (target.y - points[0].y) * headLerp;

      let totalDist = Math.hypot(target.x - points[0].x, target.y - points[0].y);
      for (let i = 1; i < TRAIL_LEN; i += 1) {
        const prev = points[i - 1];
        const curr = points[i];
        curr.x += (prev.x - curr.x) * chainLerp;
        curr.y += (prev.y - curr.y) * chainLerp;
        totalDist += Math.hypot(prev.x - curr.x, prev.y - curr.y);
      }

      hueBase = (hueBase + dt * 115) % 360;
      ctx.clearRect(0, 0, w, h);

      if (alphaScale > 0.015) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Continuous tapered fluid RGB ribbon polygon (zero overlapping cap joints)
        const leftPts = [];
        const rightPts = [];
        const maxHalfW = isHover ? 7.5 : 5.2;

        for (let i = 0; i < TRAIL_LEN; i += 1) {
          const p = points[i];
          const prev = i === 0 ? p : points[i - 1];
          const next = i === TRAIL_LEN - 1 ? p : points[i + 1];
          let dx = next.x - prev.x;
          let dy = next.y - prev.y;
          const len = Math.hypot(dx, dy) || 1;
          dx /= len;
          dy /= len;
          const nx = -dy;
          const ny = dx;

          const t = 1 - i / (TRAIL_LEN - 1);
          const halfW = Math.max(0.25, t * t * maxHalfW);
          leftPts.push({ x: p.x + nx * halfW, y: p.y + ny * halfW });
          rightPts.push({ x: p.x - nx * halfW, y: p.y - ny * halfW });
        }

        const head = points[0];
        const tail = points[TRAIL_LEN - 1];
        const ribbonGrad = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
        ribbonGrad.addColorStop(0, `hsla(${hueBase}, 100%, 64%, ${(0.95 * alphaScale).toFixed(3)})`);
        ribbonGrad.addColorStop(0.25, `hsla(${(hueBase + 72) % 360}, 100%, 62%, ${(0.84 * alphaScale).toFixed(3)})`);
        ribbonGrad.addColorStop(0.5, `hsla(${(hueBase + 144) % 360}, 100%, 62%, ${(0.64 * alphaScale).toFixed(3)})`);
        ribbonGrad.addColorStop(0.75, `hsla(${(hueBase + 216) % 360}, 100%, 64%, ${(0.36 * alphaScale).toFixed(3)})`);
        ribbonGrad.addColorStop(1, `hsla(${(hueBase + 288) % 360}, 100%, 62%, 0)`);

        ctx.beginPath();
        ctx.moveTo(leftPts[0].x, leftPts[0].y);
        for (let i = 1; i < TRAIL_LEN - 1; i += 1) {
          const mx = (leftPts[i].x + leftPts[i + 1].x) * 0.5;
          const my = (leftPts[i].y + leftPts[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(leftPts[i].x, leftPts[i].y, mx, my);
        }
        ctx.lineTo(tail.x, tail.y);
        for (let i = TRAIL_LEN - 2; i >= 1; i -= 1) {
          const mx = (rightPts[i].x + rightPts[i - 1].x) * 0.5;
          const my = (rightPts[i].y + rightPts[i - 1].y) * 0.5;
          ctx.quadraticCurveTo(rightPts[i].x, rightPts[i].y, mx, my);
        }
        ctx.lineTo(rightPts[0].x, rightPts[0].y);
        ctx.closePath();

        ctx.shadowColor = `hsla(${hueBase}, 100%, 62%, ${(0.55 * alphaScale).toFixed(3)})`;
        ctx.shadowBlur = isHover ? 18 : 12;
        ctx.fillStyle = ribbonGrad;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Luminous RGB pointer tip orb
        const glow = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, tipRadius * 3.6);
        glow.addColorStop(0, `hsla(${hueBase}, 100%, 74%, ${(0.85 * alphaScale).toFixed(3)})`);
        glow.addColorStop(0.45, `hsla(${(hueBase + 120) % 360}, 100%, 62%, ${(0.36 * alphaScale).toFixed(3)})`);
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(head.x, head.y, tipRadius * 3.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 255, 255, ${(0.95 * alphaScale).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(head.x, head.y, tipRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const settled =
        totalDist < 0.2 &&
        Math.abs(alphaScale - targetAlpha) < 0.01 &&
        Math.abs(tipRadius - targetRadius) < 0.03;

      if (!settled) {
        raf = requestAnimationFrame(render);
      } else {
        raf = 0;
      }
    };

    const onMove = (e) => {
      if (!visible) {
        visible = true;
        for (let i = 0; i < TRAIL_LEN; i += 1) {
          points[i].x = e.clientX;
          points[i].y = e.clientY;
        }
      }
      target.x = e.clientX;
      target.y = e.clientY;
      wake();
    };

    const onLeaveWindow = (e) => {
      if (e.relatedTarget || e.toElement) return;
      visible = false;
      isHover = false;
      isDown = false;
      wake();
    };

    const onOver = (e) => {
      const hit = Boolean(e.target?.closest && e.target.closest(interactiveSel));
      if (hit !== isHover) {
        isHover = hit;
        wake();
      }
    };

    const onDown = () => {
      isDown = true;
      wake();
    };

    const onUp = () => {
      isDown = false;
      wake();
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseout', onLeaveWindow, { passive: true });
    document.addEventListener('mouseover', onOver, { passive: true });
    window.addEventListener('mousedown', onDown, { passive: true });
    window.addEventListener('mouseup', onUp, { passive: true });

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseout', onLeaveWindow);
      document.removeEventListener('mouseover', onOver);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      document.documentElement.classList.remove('has-custom-cursor');
    };
  }, [enabled]);

  if (!enabled) return null;

  return <canvas ref={canvasRef} className="silky-cursor-canvas" aria-hidden="true" />;
}
