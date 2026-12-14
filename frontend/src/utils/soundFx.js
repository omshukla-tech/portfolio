import { subscribeActiveScene } from '../animation/atmosphere';

let ctx = null;
let enabled = false;
let lastHoverTime = 0;
let lastHoverTarget = null;
let unsubScene = null;
let listenersAttached = false;

const INTERACTIVE_SEL =
  'a, button, input[type="submit"], .constellation__node, .skills-mobile-chip, .project-link';

function getContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) ctx = new AudioCtx();
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function tone(freqStart, freqEnd, durationSec, peakGain, type = 'sine') {
  if (!enabled) return;
  const ac = getContext();
  if (!ac) return;

  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.01);
}

export function playHoverSfx() {
  tone(640, 880, 0.045, 0.022, 'sine');
}

export function playClickSfx() {
  tone(420, 190, 0.055, 0.042, 'triangle');
}

export function playSceneSwitchSfx() {
  tone(260, 520, 0.14, 0.03, 'sine');
}

function attachGlobalListeners() {
  if (listenersAttached || typeof document === 'undefined') return;
  listenersAttached = true;

  const onOver = (e) => {
    if (!enabled) return;
    const hit = e.target?.closest?.(INTERACTIVE_SEL);
    if (!hit || hit === lastHoverTarget) return;
    lastHoverTarget = hit;
    const now = performance.now();
    if (now - lastHoverTime < 65) return;
    lastHoverTime = now;
    playHoverSfx();
  };

  const onOut = (e) => {
    if (!lastHoverTarget) return;
    const hit = e.target?.closest?.(INTERACTIVE_SEL);
    if (hit === lastHoverTarget) lastHoverTarget = null;
  };

  const onDown = (e) => {
    if (!enabled) return;
    if (e.target?.closest?.(INTERACTIVE_SEL)) {
      playClickSfx();
    }
  };

  document.addEventListener('mouseover', onOver, { passive: true });
  document.addEventListener('mouseout', onOut, { passive: true });
  document.addEventListener('pointerdown', onDown, { passive: true });
  unsubScene = subscribeActiveScene(() => {
    if (enabled) playSceneSwitchSfx();
  });
}

function detachGlobalListeners() {
  if (unsubScene) {
    unsubScene();
    unsubScene = null;
  }
}

export function isSoundEnabled() {
  return enabled;
}

export function setSoundEnabled(next) {
  enabled = Boolean(next);
  if (enabled) {
    getContext();
    attachGlobalListeners();
    tone(480, 760, 0.09, 0.038, 'sine');
  } else {
    detachGlobalListeners();
  }
  return enabled;
}
