import React, { useEffect, useRef, useState } from 'react';

/**
 * AmbientAudio — a soft, self-generated background pad for the site.
 *
 * There is no audio file: the sound is synthesized with the Web Audio API
 * (a warm, low chord with a slow swell), so it loops forever, stays gentle,
 * and ships nothing extra. A floating button lets the visitor mute it, and
 * the choice is remembered in localStorage.
 *
 * Browsers suspend audio until the user interacts, so playback begins on the
 * first gesture (or immediately if the page is already "unlocked").
 *
 * `active` — start the ambience (passed true once the intro has revealed the
 * portfolio, so the sound belongs to the site, not the intro video).
 */

const VOLUME = 0.16; // peak loudness of the pad — gentle but actually audible
const FADE_IN_S = 4; // slow "dheere dheere" swell up to volume

export default function AmbientAudio({ active }) {
  const [muted, setMuted] = useState(
    () => localStorage.getItem('ambientMuted') === 'true'
  );

  const ctxRef = useRef(null);
  const masterRef = useRef(null);
  const voicesRef = useRef([]); // oscillators to stop on cleanup
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  // Build + start the audio graph. Idempotent: safe to call more than once.
  useEffect(() => {
    if (!active) return undefined;

    const gestureEvents = [
      'pointerdown',
      'mousedown',
      'click',
      'touchstart',
      'keydown',
    ];
    let disposed = false;

    const rampMaster = () => {
      const ctx = ctxRef.current;
      const master = masterRef.current;
      if (!ctx || !master) return;
      const target = mutedRef.current ? 0 : VOLUME;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(target, now + FADE_IN_S);
    };

    const build = () => {
      if (ctxRef.current || disposed) return;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      ctxRef.current = ctx;

      const master = ctx.createGain();
      master.gain.value = 0; // fade in from silence
      master.connect(ctx.destination);
      masterRef.current = master;

      // Slow tremolo node (baseline 1) so the pad breathes; master stays
      // reserved purely for volume + mute so nothing ever clips.
      const trem = ctx.createGain();
      trem.gain.value = 1;
      trem.connect(master);

      // Soften the top end but keep it open enough to be heard on laptop and
      // phone speakers (which roll off badly below ~150 Hz).
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1600;
      filter.Q.value = 0.4;
      filter.connect(trem);

      // A warm, open chord in an audible octave (A minor add9): A3, C4, E4, A4.
      const freqs = [220, 261.63, 329.63, 440];
      const voices = freqs.map((f, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'triangle'; // a little richer than sine → carries on speakers
        osc.frequency.value = f;
        osc.detune.value = i % 2 === 0 ? -5 : 5; // gentle chorus/warmth
        const g = ctx.createGain();
        g.gain.value = 0.32 / (i + 1); // lower notes carry more weight
        osc.connect(g);
        g.connect(filter);
        osc.start();
        return osc;
      });

      // Very slow tremolo so the pad breathes instead of droning flatly:
      // trem.gain oscillates ~0.82..1.18 around its baseline of 1.
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.05; // ~20s cycle
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.18;
      lfo.connect(lfoDepth);
      lfoDepth.connect(trem.gain);
      lfo.start();

      voicesRef.current = [...voices, lfo];
    };

    const start = () => {
      build();
      const ctx = ctxRef.current;
      if (!ctx) return;
      ctx.resume().then(rampMaster).catch(() => {});
    };

    const onGesture = () => {
      start();
      gestureEvents.forEach((e) => window.removeEventListener(e, onGesture));
    };

    // Try immediately (the user may already have interacted for the intro);
    // if the context can't run yet, wait for the first gesture.
    build();
    if (ctxRef.current && ctxRef.current.state === 'running') {
      rampMaster();
    } else {
      gestureEvents.forEach((e) =>
        window.addEventListener(e, onGesture, { passive: true })
      );
    }

    return () => {
      disposed = true;
      gestureEvents.forEach((e) => window.removeEventListener(e, onGesture));
      voicesRef.current.forEach((n) => {
        try {
          n.stop();
        } catch {
          /* already stopped */
        }
      });
      voicesRef.current = [];
      const ctx = ctxRef.current;
      if (ctx) {
        ctx.close().catch(() => {});
        ctxRef.current = null;
        masterRef.current = null;
      }
    };
  }, [active]);

  // React to mute toggles + remember the preference.
  useEffect(() => {
    localStorage.setItem('ambientMuted', muted ? 'true' : 'false');
    const ctx = ctxRef.current;
    const master = masterRef.current;
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(muted ? 0 : VOLUME, now + 0.4);
  }, [muted]);

  if (!active) return null;

  return (
    <button
      type="button"
      className={`ambient-toggle ${muted ? 'is-muted' : 'is-playing'}`}
      onClick={() => setMuted((m) => !m)}
      aria-label={muted ? 'Unmute background sound' : 'Mute background sound'}
      aria-pressed={muted}
      title={muted ? 'Sound off' : 'Sound on'}
    >
      {muted ? (
        <i className="fas fa-volume-xmark" aria-hidden="true" />
      ) : (
        <div className="sound-bars">
          <span className="bar" />
          <span className="bar" />
          <span className="bar" />
          <span className="bar" />
        </div>
      )}
    </button>
  );
}
