import React, { useEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import ScrollReveal from '../components/ScrollReveal';
import { useSceneDirector } from '../animation/SceneDirector';
import useScene from '../animation/useScene';
import { getAtmosphereStore } from '../animation/atmosphere';
import { useScrambleScope } from '../animation/useTextScramble';

// Act V atmosphere: shifts from warm amber into a violet "mind-network" space.
const SKILLS_ATMOSPHERE = {
  from: { bg: [0.05, 0.03, 0.02], fog: 0.28, dust: 0.45, dustSpeed: 0.07, accent: [1.0, 0.55, 0.2] },
  to: { bg: [0.03, 0.02, 0.05], fog: 0.35, dust: 0.7, dustSpeed: 0.1, accent: [0.62, 0.4, 1.0] },
};

const CATEGORY_META = [
  { key: 'primary', label: 'Languages' },
  { key: 'secondary', label: 'Frontend' },
  { key: 'backend', label: 'Backend & Data' },
  { key: 'strength', label: 'Core Concepts' },
  { key: 'certification', label: 'Certifications' },
];

// Each video act has a distinct visual geometry + RGB color signature.
const VIDEO_ACTS = [
  { id: 'orbital', speed: 52, hueMin: 0, hueMax: 360, fullCycle: true },
  { id: 'circuit', speed: 82, hueMin: 185, hueMax: 320, fullCycle: false },
  { id: 'wave', speed: 44, hueMin: 140, hueMax: 290, fullCycle: false },
  { id: 'prism', speed: 64, hueMin: -10, hueMax: 58, fullCycle: false },
];

const ACT_HOLD_SEC = 3.2;
const ACT_MORPH_SEC = 1.4;
const ACT_TOTAL_SEC = ACT_HOLD_SEC + ACT_MORPH_SEC;
const TAU = Math.PI * 2;

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function actHue(act, t, offset) {
  const phase = t * act.speed + offset * 48;
  if (act.fullCycle) return ((phase % 360) + 360) % 360;
  const wave = 0.5 + 0.5 * Math.sin((phase * Math.PI) / 180);
  const h = act.hueMin + (act.hueMax - act.hueMin) * wave;
  return ((h % 360) + 360) % 360;
}

/**
 * Computes 4 distinct clean layouts for every skill node and category hub so
 * the diagram continuously morphs between completely different formations
 * without overlapping the top-left section title.
 */
function useFormations(skillsByCategory) {
  return useMemo(() => {
    const flatNodes = [];
    const hubsMeta = [];

    CATEGORY_META.forEach((cat, i) => {
      const list = skillsByCategory[cat.key] || [];
      if (!list.length) return;
      hubsMeta.push({ id: `hub-${cat.key}`, catKey: cat.key, label: cat.label, index: i, list });
      list.forEach((skill, j) => {
        flatNodes.push({
          id: skill.id,
          name: skill.name,
          icon: skill.icon_class,
          catKey: cat.key,
          hubIdx: hubsMeta.length - 1,
          localIdx: j,
          groupLen: list.length,
        });
      });
    });

    const total = Math.max(flatNodes.length, 1);

    // 1. Orbital Galaxy
    const orbCore = { x: 58, y: 56 };
    const orbHubs = hubsMeta.map((h, i) => {
      const a = -Math.PI / 2 + 0.22 + (i / hubsMeta.length) * TAU;
      return { x: orbCore.x + 22 * Math.cos(a), y: orbCore.y + 22 * Math.sin(a) * 0.84, a };
    });
    const orbNodes = flatNodes.map((n) => {
      const h = orbHubs[n.hubIdx];
      const fanSpan = n.groupLen >= 4 ? 1.6 : n.groupLen === 3 ? 1.5 : 1.0;
      const t = n.groupLen === 1 ? 0 : n.localIdx / (n.groupLen - 1) - 0.5;
      const sa = h.a + t * fanSpan;
      const r = n.localIdx % 2 === 0 ? 12 : 16.2;
      const rawX = clamp(h.x + r * Math.cos(sa), 11, 93);
      const rawY = clamp(h.y + r * Math.sin(sa) * 0.84, 18, 86);
      return {
        x: rawX < 36 && rawY < 41 ? rawX + n.localIdx * 8 : rawX,
        y: rawX < 36 && rawY < 41 ? 43 + n.localIdx * 10 : rawY,
      };
    });

    // 2. Motherboard PCB Bus (clean symmetrical left-right lanes wired to center IC)
    const cirCore = { x: 56, y: 54 };
    const cirHubs = hubsMeta.map((_, i) => ({
      x: cirCore.x + 12 * Math.cos((i / hubsMeta.length) * TAU),
      y: cirCore.y + 12 * Math.sin((i / hubsMeta.length) * TAU),
    }));
    const leftCount = Math.ceil(total / 2);
    const cirNodes = flatNodes.map((_, idx) => {
      if (idx < leftCount) {
        const t = leftCount === 1 ? 0.5 : idx / (leftCount - 1);
        const y = lerp(42, 84, t);
        const x = idx % 2 === 0 ? 16 : 30;
        return { x, y };
      }
      const rIdx = idx - leftCount;
      const rightCount = Math.max(total - leftCount, 1);
      const t = rightCount === 1 ? 0.5 : rIdx / (rightCount - 1);
      const y = lerp(21, 84, t);
      const x = rIdx % 2 === 0 ? 90 : 77;
      return { x, y };
    });

    // 3. Harmonic DNA Twin Wave (upper/lower separated helix strands across the stage)
    const waveCore = { x: 58, y: 55 };
    const waveHubs = hubsMeta.map((_, i) => {
      const p = i / Math.max(hubsMeta.length - 1, 1);
      return { x: lerp(26, 88, p), y: 55 };
    });
    const waveNodes = flatNodes.map((_, idx) => {
      const p = total === 1 ? 0.5 : idx / (total - 1);
      const x = lerp(18, 92, p);
      const strand = idx % 2 === 0 ? -1 : 1;
      const rawY = 55 + strand * (12 + 13 * Math.abs(Math.sin(p * Math.PI * 2 + 0.35)));
      return {
        x,
        y: clamp(x < 35 && rawY < 42 ? 43 + (idx % 2) * 5 : rawY, 20, 85),
      };
    });

    // 4. Sacred Crystal Prism (wide symmetrical mandala ring + center crystal core)
    const priCore = { x: 58, y: 54 };
    const priHubs = hubsMeta.map((_, i) => {
      const a = -Math.PI / 2 + 0.35 + (i / hubsMeta.length) * TAU;
      return { x: priCore.x + 14 * Math.cos(a), y: priCore.y + 14 * Math.sin(a) };
    });
    const priNodes = flatNodes.map((_, idx) => {
      const a = -Math.PI / 2 + 0.25 + (idx / total) * TAU;
      const r = idx % 2 === 0 ? 34 : 28;
      let x = priCore.x + r * Math.cos(a) * 1.06;
      let y = priCore.y + r * Math.sin(a) * 0.88;
      if (x < 35 && y < 42) {
        x = 35;
        y = 44 + (idx % 2) * 6;
      }
      return { x: clamp(x, 11, 93), y: clamp(y, 18, 85) };
    });

    return {
      hubsMeta,
      nodesMeta: flatNodes,
      acts: [
        { id: 'orbital', hubAlpha: 1, core: orbCore, hubs: orbHubs, nodes: orbNodes },
        { id: 'circuit', hubAlpha: 0, core: cirCore, hubs: cirHubs, nodes: cirNodes },
        { id: 'wave', hubAlpha: 0, core: waveCore, hubs: waveHubs, nodes: waveNodes },
        { id: 'prism', hubAlpha: 0, core: priCore, hubs: priHubs, nodes: priNodes },
      ],
    };
  }, [skillsByCategory]);
}

function drawActBackground(ctx, actIdx, alpha, w, h, t, actStyle, corePct, hubs, nodes, isMobile) {
  if (alpha <= 0.01) return;
  const px = (pct) => pct * 0.01 * w;
  const py = (pct) => pct * 0.01 * h;
  const cx = px(isMobile ? 50 : corePct.x);
  const cy = py(isMobile ? 56 : corePct.y);
  const unit = Math.min(w, h) * 0.01;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (actIdx === 0) {
    // ── ACT 0: Quantum Orbital Gyroscope (concentric rings + reticle dial + tilted gyro ellipses + Bezier comets)
    const rings = [10.5, 18.5, 27, 35.5, 42.5];
    rings.forEach((rPct, idx) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * (idx % 2 === 0 ? 0.16 : -0.11));
      ctx.setLineDash(idx % 2 === 0 ? [9, 7] : [20, 10, 4, 10]);
      ctx.lineWidth = idx === 4 ? 1.0 : 1.25;
      ctx.strokeStyle = `hsla(${actHue(actStyle, t, idx * 1.3)}, 95%, 65%, ${0.34 - idx * 0.03})`;
      ctx.beginPath();
      ctx.arc(0, 0, rPct * unit, 0, TAU);
      ctx.stroke();
      ctx.restore();
    });

    // Outer calibrated reticle ticks + precessing inner gyro ellipses
    ctx.save();
    ctx.translate(cx, cy);
    ctx.setLineDash([]);
    const tickR = 44.5 * unit;
    for (let k = 0; k < 60; k += 1) {
      const a = (k / 60) * TAU + t * 0.05;
      const major = k % 5 === 0;
      const r1 = tickR;
      const r2 = tickR + (major ? 7 : 3);
      ctx.strokeStyle = `hsla(${actHue(actStyle, t, k * 0.15)}, 95%, 68%, ${major ? 0.5 : 0.22})`;
      ctx.lineWidth = major ? 1.3 : 0.85;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }
    [-0.55, 0.55].forEach((tilt, eIdx) => {
      ctx.save();
      ctx.rotate(tilt + t * (eIdx === 0 ? 0.18 : -0.15));
      ctx.strokeStyle = `hsla(${actHue(actStyle, t, 2.5 + eIdx * 2)}, 100%, 70%, 0.28)`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, 0, 23 * unit, 9.5 * unit, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();

    if (!isMobile) {
      ctx.setLineDash([]);
      nodes.forEach((n, idx) => {
        const hx = px(hubs[n.hubIdx].x);
        const hy = py(hubs[n.hubIdx].y);
        const nx = px(n.x);
        const ny = py(n.y);
        const mx = (hx + nx) * 0.5 - (ny - hy) * 0.16;
        const my = (hy + ny) * 0.5 + (nx - hx) * 0.16;
        const h1 = actHue(actStyle, t, idx * 0.5);
        const h2 = actHue(actStyle, t, idx * 0.5 + 1.8);
        const grad = ctx.createLinearGradient(hx, hy, nx, ny);
        grad.addColorStop(0, `hsla(${h1}, 95%, 65%, 0.72)`);
        grad.addColorStop(1, `hsla(${h2}, 95%, 65%, 0.72)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.quadraticCurveTo(mx, my, nx, ny);
        ctx.stroke();

        // Gliding comet particle along hub->node curve
        const cp = ((t * 0.42 + idx * 0.19) % 1 + 1) % 1;
        const inv = 1 - cp;
        const qx = inv * inv * hx + 2 * inv * cp * mx + cp * cp * nx;
        const qy = inv * inv * hy + 2 * inv * cp * my + cp * cp * ny;
        ctx.fillStyle = `hsla(${h2}, 100%, 78%, 0.92)`;
        ctx.beginPath();
        ctx.arc(qx, qy, 2.0, 0, TAU);
        ctx.fill();
      });

      hubs.forEach((hub, i) => {
        const hx = px(hub.x);
        const hy = py(hub.y);
        const mx = (cx + hx) * 0.5 + (i % 2 ? 26 : -26);
        const my = (cy + hy) * 0.5;
        const hue = actHue(actStyle, t, i * 1.1);
        ctx.strokeStyle = `hsla(${hue}, 95%, 68%, 0.85)`;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo(mx, my, hx, hy);
        ctx.stroke();

        // Hub orbiting halo ring
        ctx.strokeStyle = `hsla(${hue}, 100%, 74%, 0.35)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(hx, hy, 22 + Math.sin(t * 2.2 + i) * 3, 0, TAU);
        ctx.stroke();
      });
    } else {
      // Mobile Orbital Star-Web: 10 vivid curved RGB tendrils + comets framing mobile cards
      ctx.setLineDash([]);
      for (let m = 0; m < 10; m += 1) {
        const a = (m / 10) * TAU + t * 0.08;
        const nx = cx + Math.cos(a) * 44 * unit;
        const ny = cy + Math.sin(a) * 52 * unit;
        const mx = (cx + nx) * 0.5 - (ny - cy) * 0.22;
        const my = (cy + ny) * 0.5 + (nx - cx) * 0.22;
        const h1 = actHue(actStyle, t, m * 0.6);
        const h2 = actHue(actStyle, t, m * 0.6 + 2.0);
        const grad = ctx.createLinearGradient(cx, cy, nx, ny);
        grad.addColorStop(0, `hsla(${h1}, 100%, 72%, 0.8)`);
        grad.addColorStop(1, `hsla(${h2}, 95%, 64%, 0.45)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo(mx, my, nx, ny);
        ctx.stroke();

        const cp = ((t * 0.45 + m * 0.13) % 1 + 1) % 1;
        const inv = 1 - cp;
        const qx = inv * inv * cx + 2 * inv * cp * mx + cp * cp * nx;
        const qy = inv * inv * cy + 2 * inv * cp * my + cp * cp * ny;
        ctx.fillStyle = `hsla(${h2}, 100%, 82%, 0.95)`;
        ctx.beginPath();
        ctx.arc(qx, qy, 2.3, 0, TAU);
        ctx.fill();
      }
    }
  } else if (actIdx === 1) {
    // ── ACT 1: Multi-Layer SoC PCB Architecture (chamfered 45° bus traces + guard rails + micro-vias + IC die lattice)
    const size = (isMobile ? 22 : 12.5) * unit;
    const outer = size * 1.52;
    const inner = size * 0.62;
    ctx.strokeStyle = `hsla(${actHue(actStyle, t, 0)}, 100%, 66%, 0.6)`;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(cx - size * 0.5, cy - size * 0.5, size, size);
    ctx.strokeStyle = `hsla(${actHue(actStyle, t, 2.1)}, 100%, 64%, 0.45)`;
    ctx.strokeRect(cx - outer * 0.5, cy - outer * 0.5, outer, outer);

    // Inner silicon diamond + corner solder pads
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4 + t * 0.12);
    ctx.strokeStyle = `hsla(${actHue(actStyle, t, 3.6)}, 100%, 72%, 0.55)`;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-inner * 0.5, -inner * 0.5, inner, inner);
    ctx.restore();

    const cornerOffset = outer * 0.5;
    [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].forEach(([sx, sy], cIdx) => {
      ctx.fillStyle = `hsla(${actHue(actStyle, t, cIdx * 0.9)}, 100%, 76%, 0.8)`;
      ctx.fillRect(cx + sx * cornerOffset - 3, cy + sy * cornerOffset - 3, 6, 6);
    });

    // Dense RGB IC chip pins along all 4 sides
    const pins = 7;
    const pinLen = size * 0.25;
    for (let p = 0; p < pins; p += 1) {
      const offset = ((p / (pins - 1)) - 0.5) * outer * 0.78;
      ctx.strokeStyle = `hsla(${actHue(actStyle, t, p * 0.55)}, 100%, 72%, 0.68)`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(cx + offset, cy - outer * 0.5);
      ctx.lineTo(cx + offset, cy - outer * 0.5 - pinLen);
      ctx.moveTo(cx + offset, cy + outer * 0.5);
      ctx.lineTo(cx + offset, cy + outer * 0.5 + pinLen);
      ctx.moveTo(cx - outer * 0.5, cy + offset);
      ctx.lineTo(cx - outer * 0.5 - pinLen, cy + offset);
      ctx.moveTo(cx + outer * 0.5, cy + offset);
      ctx.lineTo(cx + outer * 0.5 + pinLen, cy + offset);
      ctx.stroke();
    }

    const targets = isMobile
      ? [
          { x: 12, y: 24 },
          { x: 88, y: 28 },
          { x: 14, y: 78 },
          { x: 86, y: 82 },
          { x: 50, y: 18 },
          { x: 50, y: 88 },
        ]
      : nodes;

    targets.forEach((n, idx) => {
      const tx = px(n.x);
      const ty = py(n.y);
      const dir = tx < cx ? -1 : 1;
      const startY = cy + ((idx % 5) - 2) * 8;
      const chamfer = 18;
      const elbowX = cx + dir * outer * (0.68 + (idx % 4) * 0.16);
      const dySign = ty >= startY ? 1 : -1;
      const p1x = cx + dir * outer * 0.5;
      const p2x = elbowX - dir * chamfer;
      const p3y = startY + dySign * chamfer;
      const p4y = ty - dySign * chamfer;
      const p5x = elbowX + dir * chamfer;
      const hue = actHue(actStyle, t, idx * 0.45);

      // Parallel faint guard trace
      ctx.strokeStyle = `hsla(${hue}, 95%, 60%, 0.22)`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(p1x, startY + 4);
      ctx.lineTo(elbowX + 4 * dir, startY + 4);
      ctx.lineTo(elbowX + 4 * dir, ty + 4);
      ctx.lineTo(tx, ty + 4);
      ctx.stroke();

      // Primary 45°-chamfered PCB bus lane
      ctx.strokeStyle = `hsla(${hue}, 95%, 66%, 0.72)`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p1x, startY);
      if (Math.abs(ty - startY) > chamfer * 2.4 && Math.abs(elbowX - p1x) > chamfer * 1.5) {
        ctx.lineTo(p2x, startY);
        ctx.lineTo(elbowX, p3y);
        ctx.lineTo(elbowX, p4y);
        ctx.lineTo(p5x, ty);
      } else {
        ctx.lineTo(elbowX, startY);
        ctx.lineTo(elbowX, ty);
      }
      ctx.lineTo(tx, ty);
      ctx.stroke();

      // Micro-via copper solder rings at elbows
      ctx.strokeStyle = `hsla(${hue}, 100%, 78%, 0.8)`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(elbowX, ty, 2.8, 0, TAU);
      ctx.stroke();

      // Dual-speed gliding RGB bus packets
      const p = ((t * 0.52 + idx * 0.17) % 1 + 1) % 1;
      let bx;
      let by;
      if (p < 0.25) {
        bx = lerp(p1x, elbowX, p / 0.25);
        by = startY;
      } else if (p < 0.65) {
        bx = elbowX;
        by = lerp(startY, ty, (p - 0.25) / 0.4);
      } else {
        bx = lerp(elbowX, tx, (p - 0.65) / 0.35);
        by = ty;
      }
      ctx.fillStyle = `hsla(${hue}, 100%, 80%, 0.96)`;
      ctx.fillRect(bx - 2.6, by - 2.6, 5.2, 5.2);
    });
  } else if (actIdx === 2) {
    // ── ACT 2: Multi-Harmonic Quantum Wavefield (twin primary DNA helix + harmonic echoes + solitons + nucleotide nodes)
    const startX = px(isMobile ? 8 : 17);
    const endX = px(isMobile ? 92 : 93);
    const baseY = py(57);
    const amp = (isMobile ? 16 : 21) * (h * 0.01);
    const steps = 72;

    // Harmonic secondary interference echo waves
    [-1, 1].forEach((dir, hIdx) => {
      ctx.beginPath();
      for (let s = 0; s <= steps; s += 1) {
        const u = s / steps;
        const x = lerp(startX, endX, u);
        const y =
          baseY +
          dir * amp * 0.62 * Math.sin(u * Math.PI * 3.8 - t * 1.9 + hIdx) +
          Math.cos(u * Math.PI * 6 + t * 2.4) * (amp * 0.14);
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `hsla(${actHue(actStyle, t, 1.5 + hIdx * 2)}, 95%, 64%, 0.26)`;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    });

    // Twin primary DNA helix ribbons + glowing gradient
    for (let strand = -1; strand <= 1; strand += 2) {
      ctx.beginPath();
      for (let s = 0; s <= steps; s += 1) {
        const u = s / steps;
        const x = lerp(startX, endX, u);
        const y = baseY + strand * amp * Math.sin(u * Math.PI * 2.2 + t * 1.4);
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const grad = ctx.createLinearGradient(startX, baseY, endX, baseY);
      grad.addColorStop(0, `hsla(${actHue(actStyle, t, 0)}, 95%, 64%, 0.9)`);
      grad.addColorStop(0.5, `hsla(${actHue(actStyle, t, 2)}, 95%, 68%, 0.9)`);
      grad.addColorStop(1, `hsla(${actHue(actStyle, t, 4)}, 95%, 64%, 0.9)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Traveling soliton energy pulses along each strand
      for (let k = 0; k < 3; k += 1) {
        const u = ((t * 0.28 + k / 3 + (strand > 0 ? 0.16 : 0)) % 1 + 1) % 1;
        const sx = lerp(startX, endX, u);
        const sy = baseY + strand * amp * Math.sin(u * Math.PI * 2.2 + t * 1.4);
        const sHue = actHue(actStyle, t, u * 5 + strand);
        ctx.fillStyle = `hsla(${sHue}, 100%, 82%, 0.95)`;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, TAU);
        ctx.fill();
      }
    }

    // Fine centerline wave axis + dense vertical nucleotide rungs
    ctx.strokeStyle = `hsla(${actHue(actStyle, t, 2.5)}, 80%, 70%, 0.16)`;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(startX, baseY);
    ctx.lineTo(endX, baseY);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let r = 0; r <= 24; r += 1) {
      const u = r / 24;
      const x = lerp(startX, endX, u);
      const offset = amp * Math.sin(u * Math.PI * 2.2 + t * 1.4);
      const hue = actHue(actStyle, t, r * 0.28);
      ctx.strokeStyle = `hsla(${hue}, 95%, 68%, 0.42)`;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(x, baseY - offset);
      ctx.lineTo(x, baseY + offset);
      ctx.stroke();
      ctx.fillStyle = `hsla(${hue}, 100%, 80%, 0.9)`;
      ctx.beginPath();
      ctx.arc(x, baseY + offset, 2.1, 0, TAU);
      ctx.arc(x, baseY - offset, 1.7, 0, TAU);
      ctx.fill();
      ctx.fillRect(x - 1.5, baseY - 1.5, 3, 3);
    }
  } else {
    // ── ACT 3: Sacred Crystal Astrolabe (nested polygons + internal star chords + reticle ring + refracted beams)
    [13, 21, 30, 38].forEach((rPct, layer) => {
      const sides = layer === 0 ? 5 : layer === 1 ? 8 : layer === 2 ? 12 : 48;
      const radius = rPct * unit * (isMobile ? 1.08 : 1.0);
      const rot = t * (layer % 2 === 0 ? 0.22 : -0.15);
      const hue = actHue(actStyle, t, layer * 1.4);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);

      if (sides === 48) {
        // Outer astrolabe degree ring
        for (let k = 0; k < sides; k += 1) {
          const a = (k / sides) * TAU;
          const major = k % 4 === 0;
          ctx.strokeStyle = `hsla(${actHue(actStyle, t, k * 0.2)}, 95%, 68%, ${major ? 0.55 : 0.24})`;
          ctx.lineWidth = major ? 1.4 : 0.85;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * radius, Math.sin(a) * radius);
          ctx.lineTo(Math.cos(a) * (radius + (major ? 8 : 3.5)), Math.sin(a) * (radius + (major ? 8 : 3.5)));
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = `hsla(${hue}, 95%, 66%, ${0.46 - layer * 0.06})`;
        ctx.lineWidth = 1.35;
        const pts = [];
        ctx.beginPath();
        for (let v = 0; v <= sides; v += 1) {
          const a = (v / sides) * TAU;
          const vx = Math.cos(a) * radius;
          const vy = Math.sin(a) * radius;
          if (v < sides) pts.push([vx, vy]);
          if (v === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.stroke();

        // Internal sacred star chords connecting vertices across polygon
        const step = layer === 0 ? 2 : 3;
        ctx.strokeStyle = `hsla(${actHue(actStyle, t, layer * 1.4 + 2)}, 95%, 70%, 0.22)`;
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        for (let v = 0; v < sides; v += 1) {
          const [x1, y1] = pts[v];
          const [x2, y2] = pts[(v + step) % sides];
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
        }
        ctx.stroke();

        // Glowing vertex crystals on inner pentagon & octagon
        if (layer <= 1) {
          ctx.fillStyle = `hsla(${hue}, 100%, 82%, 0.9)`;
          pts.forEach(([vx, vy]) => {
            ctx.fillRect(vx - 2, vy - 2, 4, 4);
          });
        }
      }
      ctx.restore();
    });

    if (!isMobile) {
      nodes.forEach((n, idx) => {
        const nx = px(n.x);
        const ny = py(n.y);
        const hue = actHue(actStyle, t, idx * 0.4);
        const grad = ctx.createLinearGradient(cx, cy, nx, ny);
        grad.addColorStop(0, `hsla(${hue}, 100%, 74%, 0.78)`);
        grad.addColorStop(1, `hsla(${actHue(actStyle, t, idx * 0.4 + 2)}, 95%, 60%, 0.42)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        // Outward traveling refracted photon spark along each beam
        const sp = ((t * 0.48 + idx * 0.13) % 1 + 1) % 1;
        ctx.fillStyle = `hsla(${hue}, 100%, 82%, 0.92)`;
        ctx.beginPath();
        ctx.arc(lerp(cx, nx, sp), lerp(cy, ny, sp), 2.1, 0, TAU);
        ctx.fill();
      });
    } else {
      // Mobile Crystal Prism: 12 refracted RGB laser spokes + photon sparks
      for (let m = 0; m < 12; m += 1) {
        const a = (m / 12) * TAU - t * 0.1;
        const nx = cx + Math.cos(a) * 48 * unit;
        const ny = cy + Math.sin(a) * 56 * unit;
        const hue = actHue(actStyle, t, m * 0.55);
        const grad = ctx.createLinearGradient(cx, cy, nx, ny);
        grad.addColorStop(0, `hsla(${hue}, 100%, 76%, 0.82)`);
        grad.addColorStop(1, `hsla(${actHue(actStyle, t, m * 0.55 + 2)}, 95%, 62%, 0.4)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        const sp = ((t * 0.5 + m * 0.17) % 1 + 1) % 1;
        ctx.fillStyle = `hsla(${hue}, 100%, 84%, 0.95)`;
        ctx.beginPath();
        ctx.arc(lerp(cx, nx, sp), lerp(cy, ny, sp), 2.2, 0, TAU);
        ctx.fill();
      }
    }
  }

  ctx.restore();
}

function ConstellationVideoCanvas({
  formations,
  scopeRef,
  coreRef,
  hubRefs,
  nodeRefs,
  hoveredSkillRef,
  isPausedRef,
  isMobile,
}) {
  const canvasRef = useRef(null);
  const formRef = useRef(formations);
  formRef.current = formations;

  useEffect(() => {
    const canvas = canvasRef.current;
    const scopeEl = scopeRef.current;
    if (!canvas || !scopeEl) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    let w = 1;
    let h = 1;
    let raf = 0;
    let inView = false;
    let lastNow = null;
    let animTime = 0;
    let cycleTime = 0;
    let reticleTime = 0;
    let lastPaused = null;
    const nodeScales = [];
    const nodeOpacities = [];
    let prevCoreTr = '';
    const prevHubTr = [];
    const prevHubOp = [];
    const prevHubPe = [];
    const prevNodeTr = [];
    const prevNodeOp = [];
    const prevNodeZ = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = Math.max(1, canvas.clientWidth || window.innerWidth);
      h = Math.max(1, canvas.clientHeight || window.innerHeight);
      const tw = Math.round(w * dpr);
      const th = Math.round(h * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(resize);
      ro.observe(canvas);
    }

    const draw = (now) => {
      if (!inView) {
        lastNow = null;
        raf = 0;
        return;
      }
      const dt = lastNow === null ? 0.016 : clamp((now - lastNow) * 0.001, 0.001, 0.08);
      lastNow = now;
      reticleTime += dt;

      const isPaused = Boolean(!isMobile && isPausedRef?.current);
      // Stop motion and act morphing only when the desktop Stop button is toggled on.
      if (!isPaused) {
        animTime += dt;
        cycleTime += dt;
      }

      if (lastPaused !== isPaused) {
        lastPaused = isPaused;
        canvas.dataset.paused = isPaused ? 'true' : 'false';
      }

      const t = animTime;
      const { acts, nodesMeta } = formRef.current;
      const totalCycle = ACT_TOTAL_SEC * acts.length;
      const cyclePos = cycleTime % totalCycle;
      const actA = Math.floor(cyclePos / ACT_TOTAL_SEC) % acts.length;
      const actB = (actA + 1) % acts.length;
      const inActTime = cyclePos - actA * ACT_TOTAL_SEC;
      const morphRaw = inActTime > ACT_HOLD_SEC ? (inActTime - ACT_HOLD_SEC) / ACT_MORPH_SEC : 0;
      const morphEase = easeInOutCubic(clamp(morphRaw, 0, 1));
      const curHubAlpha = lerp(acts[actA].hubAlpha, acts[actB].hubAlpha, morphEase);

      canvas.dataset.act = VIDEO_ACTS[actA].id;
      ctx.clearRect(0, 0, w, h);

      const curCore = {
        x: lerp(acts[actA].core.x, acts[actB].core.x, morphEase),
        y: lerp(acts[actA].core.y, acts[actB].core.y, morphEase),
      };

      const curHubs = acts[actA].hubs.map((ha, i) => {
        const hb = acts[actB].hubs[i];
        return {
          x: lerp(ha.x, hb.x, morphEase),
          y: lerp(ha.y, hb.y, morphEase),
        };
      });

      const curNodes = acts[actA].nodes.map((na, i) => {
        const nb = acts[actB].nodes[i];
        return {
          x: lerp(na.x, nb.x, morphEase),
          y: lerp(na.y, nb.y, morphEase),
          hubIdx: nodesMeta[i]?.hubIdx || 0,
        };
      });

      // Cross-fade the two acts' geometries smoothly like video scene transitions.
      drawActBackground(ctx, actA, 1 - morphEase, w, h, t, VIDEO_ACTS[actA], curCore, curHubs, curNodes, isMobile);
      if (morphEase > 0.01) {
        drawActBackground(ctx, actB, morphEase, w, h, t, VIDEO_ACTS[actB], curCore, curHubs, curNodes, isMobile);
      }

      if (!isMobile) {
        const hovIdx = hoveredSkillRef.current;
        const zoomK = 1 - Math.exp(-(hovIdx != null ? 18 : 13) * dt);
        const opK = 1 - Math.exp(-14 * dt);

        // Position DOM nodes smoothly on GPU transform only when values actually changed.
        if (coreRef.current) {
          const coreTr = `translate3d(${(curCore.x * 0.01 * w).toFixed(2)}px, ${(curCore.y * 0.01 * h).toFixed(2)}px, 0) translate(-50%, -50%)`;
          if (coreTr !== prevCoreTr) {
            prevCoreTr = coreTr;
            coreRef.current.style.transform = coreTr;
          }
        }
        curHubs.forEach((hb, i) => {
          const el = hubRefs.current[i];
          if (el) {
            const hubDim = hovIdx == null ? 1 : 0.45;
            const tr = `translate3d(${(hb.x * 0.01 * w).toFixed(2)}px, ${(hb.y * 0.01 * h).toFixed(2)}px, 0) translate(-50%, -50%)`;
            const op = (curHubAlpha * hubDim).toFixed(3);
            const pe = curHubAlpha > 0.25 ? 'auto' : 'none';
            if (tr !== prevHubTr[i]) {
              prevHubTr[i] = tr;
              el.style.transform = tr;
            }
            if (op !== prevHubOp[i]) {
              prevHubOp[i] = op;
              el.style.opacity = op;
            }
            if (pe !== prevHubPe[i]) {
              prevHubPe[i] = pe;
              el.style.pointerEvents = pe;
            }
          }
        });
        curNodes.forEach((nd, i) => {
          const el = nodeRefs.current[i];
          if (el) {
            const isHovered = hovIdx === i;
            const targetSc = isHovered ? 1.62 : 1;
            const targetOp = hovIdx == null ? 1 : isHovered ? 1 : 0.44;
            nodeScales[i] = lerp(nodeScales[i] ?? 1, targetSc, zoomK);
            nodeOpacities[i] = lerp(nodeOpacities[i] ?? 1, targetOp, opK);

            const nxPx = nd.x * 0.01 * w;
            const nyPx = nd.y * 0.01 * h;
            const tr = `translate3d(${nxPx.toFixed(2)}px, ${nyPx.toFixed(2)}px, 0) translate(-50%, -50%) scale(${nodeScales[i].toFixed(3)})`;
            const op = nodeOpacities[i].toFixed(3);
            const zi = isHovered ? '18' : '2';
            if (tr !== prevNodeTr[i]) {
              prevNodeTr[i] = tr;
              el.style.transform = tr;
            }
            if (op !== prevNodeOp[i]) {
              prevNodeOp[i] = op;
              el.style.opacity = op;
            }
            if (zi !== prevNodeZ[i]) {
              prevNodeZ[i] = zi;
              el.style.zIndex = zi;
            }
          }
        });

        // Spotlight RGB targeting reticle & core beam around the zoomed skill node
        if (hovIdx != null && curNodes[hovIdx]) {
          const hn = curNodes[hovIdx];
          const hx = hn.x * 0.01 * w;
          const hy = hn.y * 0.01 * h;
          const cxPx = curCore.x * 0.01 * w;
          const cyPx = curCore.y * 0.01 * h;
          const hue = actHue(VIDEO_ACTS[actA], t, hovIdx);
          const scFactor = (nodeScales[hovIdx] ?? 1) / 1.62;

          // Bright beam from center core to zoomed skill
          const beamGrad = ctx.createLinearGradient(cxPx, cyPx, hx, hy);
          beamGrad.addColorStop(0, `hsla(${hue}, 100%, 76%, ${0.4 * scFactor})`);
          beamGrad.addColorStop(1, `hsla(${(hue + 65) % 360}, 100%, 76%, ${0.85 * scFactor})`);
          ctx.strokeStyle = beamGrad;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(cxPx, cyPx);
          ctx.lineTo(hx, hy);
          ctx.stroke();

          // Dual counter-rotating targeting reticle rings at zoomed skill's exact point
          ctx.save();
          ctx.translate(hx, hy);
          const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 56);
          glow.addColorStop(0, `hsla(${hue}, 100%, 68%, ${0.26 * scFactor})`);
          glow.addColorStop(1, 'transparent');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, 56, 0, TAU);
          ctx.fill();

          ctx.rotate(reticleTime * 1.4);
          ctx.strokeStyle = `hsla(${hue}, 100%, 74%, 0.9)`;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([12, 8]);
          ctx.beginPath();
          ctx.arc(0, 0, 40, 0, TAU);
          ctx.stroke();

          ctx.rotate(-reticleTime * 2.5);
          ctx.strokeStyle = `hsla(${(hue + 110) % 360}, 100%, 76%, 0.72)`;
          ctx.lineWidth = 1.25;
          ctx.setLineDash([6, 10]);
          ctx.beginPath();
          ctx.arc(0, 0, 49, 0, TAU);
          ctx.stroke();
          ctx.restore();
        }
      }

      raf = requestAnimationFrame(draw);
    };

    let io;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting;
          if (inView && !raf) raf = requestAnimationFrame(draw);
        },
        { rootMargin: '120px 0px' }
      );
      io.observe(scopeEl);
    } else {
      inView = true;
      raf = requestAnimationFrame(draw);
    }

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io?.disconnect();
      ro?.disconnect();
    };
  }, [scopeRef, coreRef, hubRefs, nodeRefs, hoveredSkillRef, isPausedRef, isMobile]);

  return <canvas ref={canvasRef} className="constellation__canvas" aria-hidden="true" />;
}

export default function SkillsScene({ skillsByCategory, onCardEnter, onCardLeave }) {
  const { cinematic } = useSceneDirector();
  const scopeRef = useRef(null);
  const stageRef = useRef(null);
  const coreRef = useRef(null);
  const hubRefs = useRef([]);
  const nodeRefs = useRef([]);
  const hoveredSkillRef = useRef(null);
  const [isPaused, setIsPaused] = useState(false);
  const [activeMobileSkill, setActiveMobileSkill] = useState(null);
  const isPausedRef = useRef(false);
  isPausedRef.current = isPaused;

  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mql = window.matchMedia('(max-width: 900px)');
    const onChange = (e) => setIsMobile(e.matches);
    setIsMobile(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const formations = useFormations(skillsByCategory);
  useScrambleScope(scopeRef, cinematic);

  const distance = useMemo(
    () => (typeof window !== 'undefined' ? Math.round(window.innerHeight * 0.65) : 560),
    []
  );

  // Scroll choreography: enters cleanly and keeps pinned focus while the video formations loop.
  useScene(
    scopeRef,
    {
      enabled: cinematic,
      distance,
      atmosphere: SKILLS_ATMOSPHERE,
      buildEnter: (enterTl) => {
        enterTl.fromTo(
          '.constellation__title',
          { autoAlpha: 0, x: -90, y: 50, skewX: -8 },
          { autoAlpha: 1, x: 0, y: 0, skewX: 0, ease: 'power3.out', duration: 0.55 },
          0
        );

        if (isMobile) {
          enterTl.fromTo(
            '.skills-mobile-card',
            {
              autoAlpha: 0,
              x: (idx) => (idx % 2 === 0 ? -48 : 48),
              y: 26,
              rotationY: (idx) => (idx % 2 === 0 ? 18 : -18),
              rotationX: 16,
              scale: 0.84,
            },
            {
              autoAlpha: 1,
              x: 0,
              y: 0,
              rotationY: 0,
              rotationX: 0,
              scale: 1,
              ease: 'back.out(1.6)',
              duration: 0.7,
              stagger: 0.08,
            },
            0.08
          );
          return;
        }

        enterTl
          .fromTo(
            '.constellation__stage',
            { rotation: -45, rotationX: 25, scale: 0.55 },
            { rotation: 0, rotationX: 0, scale: 1, ease: 'power3.out', duration: 0.85 },
            0
          )
          .fromTo(
            '.constellation__canvas, .constellation__core, .constellation__hub, .constellation__node',
            { autoAlpha: 0 },
            { autoAlpha: 1, ease: 'power2.out', duration: 0.65, stagger: { each: 0.015, from: 'center' } },
            0.08
          );
      },
      build: (tl) => {
        if (isMobile) {
          tl.to('.skills-mobile-grid', { y: -8, scale: 1.02, ease: 'none', duration: 1 }, 0);
        } else {
          tl.to('.constellation__stage', { rotation: 4, scale: 1.03, ease: 'none', duration: 1 }, 0);
        }
      },
    },
    [cinematic, distance, formations.nodesMeta.length, isMobile]
  );

  // Smooth subtle pointer-tilt on desktop while visible.
  useEffect(() => {
    if (!cinematic || isMobile) return undefined;
    const el = stageRef.current;
    const scopeEl = scopeRef.current;
    if (!el || !scopeEl) return undefined;
    const rotX = gsap.quickTo(el, 'rotationX', { duration: 0.55, ease: 'power2.out' });
    const rotY = gsap.quickTo(el, 'rotationY', { duration: 0.55, ease: 'power2.out' });
    let inView = false;
    let lastPx = 0;
    let lastPy = 0;

    const tick = () => {
      if (!inView) return;
      const { pointer } = getAtmosphereStore();
      if (Math.abs(pointer.x - lastPx) < 0.0008 && Math.abs(pointer.y - lastPy) < 0.0008) return;
      lastPx = pointer.x;
      lastPy = pointer.y;
      rotY(pointer.x * 5);
      rotX(-pointer.y * 4);
    };

    let io;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting;
        },
        { rootMargin: '80px 0px' }
      );
      io.observe(scopeEl);
    } else {
      inView = true;
    }

    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      io?.disconnect();
      gsap.killTweensOf(el);
    };
  }, [cinematic, isMobile]);

  // ── Fallback: original Skills section (reduced-motion / legacy).
  if (!cinematic) {
    return (
      <section id="skills" className="section">
        <ScrollReveal>
          <span className="section-label reveal-hidden">04 / Capabilities</span>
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

  return (
    <section id="skills" ref={scopeRef} className="scene scene-skills">
      <div className="constellation__title">
        <span className="section-label">04 / Capabilities</span>
        <h2 className="scene-skills__title">A connected system of skills</h2>
      </div>

      {!isMobile && (
        <button
          type="button"
          className={`constellation__stop-btn${isPaused ? ' constellation__stop-btn--active' : ''}`}
          aria-pressed={isPaused}
          onClick={() => {
            const next = !isPausedRef.current;
            isPausedRef.current = next;
            setIsPaused(next);
          }}
          onMouseEnter={onCardEnter}
          onMouseLeave={onCardLeave}
        >
          <i className={`fas ${isPaused ? 'fa-play' : 'fa-pause'}`} aria-hidden="true" />
          <span>{isPaused ? 'Resume' : 'Stop'}</span>
        </button>
      )}

      {isMobile ? (
        <>
          <ConstellationVideoCanvas
            formations={formations}
            scopeRef={scopeRef}
            coreRef={coreRef}
            hubRefs={hubRefs}
            nodeRefs={nodeRefs}
            hoveredSkillRef={hoveredSkillRef}
            isPausedRef={isPausedRef}
            isMobile
          />
          <div
            className="skills-mobile-grid"
            onClick={() => setActiveMobileSkill(null)}
          >
            {CATEGORY_META.map((cat) => {
              const list = skillsByCategory[cat.key] || [];
              if (!list.length) return null;
              return (
                <div
                  className={`skills-mobile-card skills-mobile-card--${cat.key}`}
                  key={cat.key}
                >
                  <div className="skills-mobile-card__head">{cat.label}</div>
                  <div className="skills-mobile-card__chips">
                    {list.map((skill) => {
                      const isZoomed = activeMobileSkill === skill.id;
                      return (
                        <button
                          type="button"
                          className={`skills-mobile-chip${isZoomed ? ' skills-mobile-chip--zoom' : ''}`}
                          key={skill.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveMobileSkill((prev) => (prev === skill.id ? null : skill.id));
                          }}
                        >
                          <i className={skill.icon_class || 'fas fa-code'} aria-hidden="true" />
                          <span>{skill.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="constellation" aria-hidden="true">
          <div className="constellation__stage" ref={stageRef}>
            <ConstellationVideoCanvas
              formations={formations}
              scopeRef={scopeRef}
              coreRef={coreRef}
              hubRefs={hubRefs}
              nodeRefs={nodeRefs}
              hoveredSkillRef={hoveredSkillRef}
              isPausedRef={isPausedRef}
              isMobile={false}
            />

            <div ref={coreRef} className="constellation__core" />

            {formations.hubsMeta.map((h, i) => (
              <div
                key={h.id}
                ref={(el) => {
                  hubRefs.current[i] = el;
                }}
                className="constellation__hub"
              >
                <span>{h.label}</span>
              </div>
            ))}

            {formations.nodesMeta.map((n, i) => (
              <div
                key={n.id}
                ref={(el) => {
                  nodeRefs.current[i] = el;
                }}
                className="constellation__node"
                onMouseEnter={(e) => {
                  hoveredSkillRef.current = i;
                  onCardEnter?.(e);
                }}
                onMouseLeave={(e) => {
                  if (hoveredSkillRef.current === i) {
                    hoveredSkillRef.current = null;
                  }
                  onCardLeave?.(e);
                }}
              >
                <i className={n.icon || 'fas fa-code'} />
                <span className="constellation__node-label">{n.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Real skill names kept in the DOM for SEO even in cinematic mode. */}
      <ul className="sr-only">
        {formations.nodesMeta.map((n) => (
          <li key={n.id}>{n.name}</li>
        ))}
      </ul>
    </section>
  );
}
