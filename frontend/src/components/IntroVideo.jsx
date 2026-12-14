import React, { useEffect, useRef, useState } from 'react';
import { shouldSkipIntro } from '../animation/introGate';

/**
 * IntroVideo — a self-contained cinematic loading layer.
 *
 * The portfolio renders at full opacity *behind* this opaque, full-screen
 * video, so the visitor never sees a blank screen or partially loaded UI.
 * The portfolio is only revealed when BOTH conditions are satisfied:
 *
 *   A) the video has completely finished playing (`ended`), and
 *   B) the website has fully loaded (`window` load / readyState complete).
 *
 * If the video ends first, the browser naturally holds its last frame (there
 * is no `loop`), so we freeze on that frame until the site is ready — no
 * restart, no spinner. If the site is ready first, the visitor keeps watching
 * the full video. Once both are true we reveal the app behind the still-opaque
 * video and cross-fade the video out, so it feels like the video transforms
 * into the website.
 *
 * `onReveal`   — make the portfolio visible (opacity 1) *behind* the video.
 * `onComplete` — the fade has finished; the video can be unmounted/disposed.
 */

// The app-container fades in over 0.5s (see `.app-container` in index.css).
// Hold before fading the video so the app is fully painted behind it first.
const REVEAL_HOLD_MS = 520;
// Visible cross-fade of the video out (matches `.intro-video` CSS transition).
const FADE_OUT_MS = 200;
// Safety net: force "site ready" if the load event never fires, so we can
// never freeze on the last frame forever.
const SITE_READY_FALLBACK_MS = 12000;

export default function IntroVideo({ onReveal, onComplete }) {
  const videoRef = useRef(null);
  const unmuteRef = useRef(null);
  const [fadeOut, setFadeOut] = useState(false);
  const [isMuted, setIsMuted] = useState(() => shouldSkipIntro());

  // Keep the callbacks in refs so the setup effect can run exactly once
  // (empty deps) regardless of parent re-renders — the video never restarts.
  const onRevealRef = useRef(onReveal);
  const onCompleteRef = useRef(onComplete);
  onRevealRef.current = onReveal;
  onCompleteRef.current = onComplete;

  const isMobileIntroRef = useRef(shouldSkipIntro());
  const isMobileIntro = isMobileIntroRef.current;
  const detectReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (detectReducedMotion()) {
      onRevealRef.current?.();
      onCompleteRef.current?.();
      return;
    }

    const videoEl = videoRef.current;
    let cancelled = false;
    const timeouts = [];
    const state = { videoEnded: false, siteReady: false, finished: false };

    const maybeFinish = () => {
      if (state.finished || !state.videoEnded || !state.siteReady) return;
      state.finished = true;

      // Step 1: reveal the fully-rendered portfolio behind the opaque video.
      onRevealRef.current?.();

      // Step 2: once the app has painted at full opacity, cross-fade out.
      timeouts.push(
        setTimeout(() => {
          if (cancelled) return;
          setFadeOut(true);

          // Step 3: after the fade, tell the parent to dispose the video.
          timeouts.push(
            setTimeout(() => {
              if (!cancelled) onCompleteRef.current?.();
            }, FADE_OUT_MS)
          );
        }, REVEAL_HOLD_MS)
      );
    };

    // Condition A — the video finished playing.
    const handleEnded = () => {
      state.videoEnded = true;
      maybeFinish();
    };
    // Never hang on a video that can't load/decode: treat it as "done".
    const handleVideoError = () => {
      state.videoEnded = true;
      maybeFinish();
    };
    // Condition B — the website is fully loaded.
    const handleSiteReady = () => {
      state.siteReady = true;
      maybeFinish();
    };

    // Browsers block autoplay *with sound* until the user has interacted with
    // the page. So we try to play unmuted; if that's rejected we fall back to
    // muted playback (always allowed) and unmute on the first user gesture.
    const gestureEvents = ['click', 'keydown'];
    const unmuteOnGesture = () => {
      if (videoEl) {
        videoEl.muted = false;
        const p = videoEl.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            videoEl.muted = true;
            setIsMuted(true);
            videoEl.play().catch(() => {});
          });
        }
      }
      setIsMuted(false);
      gestureEvents.forEach((e) => window.removeEventListener(e, unmuteOnGesture));
    };

    unmuteRef.current = unmuteOnGesture;

    if (videoEl) {
      videoEl.addEventListener('ended', handleEnded);
      videoEl.addEventListener('error', handleVideoError);

      // Mobile browsers (iOS Safari / Android Chrome) require the DOM muted/playsinline
      // attributes set explicitly before play() — React only sets .muted as a property.
      const tryMobilePlay = () => {
        if (!videoEl || cancelled || state.finished) return;
        videoEl.defaultMuted = true;
        videoEl.muted = true;
        videoEl.setAttribute('muted', '');
        videoEl.setAttribute('playsinline', '');
        videoEl.setAttribute('webkit-playsinline', '');
        setIsMuted(true);
        const p = videoEl.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            // Do NOT skip the video immediately; wait for canplay or user tap.
          });
        }
      };

      const onCanPlay = () => {
        if (videoEl.paused && !state.finished) {
          if (isMobileIntroRef.current) {
            tryMobilePlay();
          } else {
            videoEl.play().catch(() => {});
          }
        }
      };
      videoEl.addEventListener('canplay', onCanPlay);

      if (isMobileIntroRef.current) {
        tryMobilePlay();
        gestureEvents.forEach((e) =>
          window.addEventListener(e, unmuteOnGesture, { passive: true })
        );
      } else {
        videoEl.muted = false;
        const playWithSound = videoEl.play();
        if (playWithSound && typeof playWithSound.then === 'function') {
          playWithSound.catch(() => {
            videoEl.muted = true;
            setIsMuted(true);
            const mutedPlay = videoEl.play();
            if (mutedPlay && typeof mutedPlay.catch === 'function') {
              mutedPlay.catch(() => {});
            }
            gestureEvents.forEach((e) =>
              window.addEventListener(e, unmuteOnGesture, { passive: true })
            );
          });
        }
      }

      // Only release the lock if the video truly failed to start AND is not actively downloading
      timeouts.push(
        setTimeout(() => {
          if (cancelled || state.finished) return;
          if (
            videoEl.paused &&
            videoEl.currentTime === 0 &&
            videoEl.readyState < 2 &&
            videoEl.networkState !== 2
          ) {
            handleVideoError();
          }
        }, isMobileIntroRef.current ? 8500 : 2500)
      );

      // Clean up canplay listener inside cleanup below
      timeouts.push(() => videoEl.removeEventListener('canplay', onCanPlay));
    } else {
      state.videoEnded = true;
    }

    if (document.readyState === 'complete') {
      state.siteReady = true;
      // Defer so listeners are attached before we possibly finish.
      timeouts.push(setTimeout(maybeFinish, 0));
    } else {
      window.addEventListener('load', handleSiteReady);
    }
    timeouts.push(
      setTimeout(() => {
        state.videoEnded = true;
        handleSiteReady();
      }, SITE_READY_FALLBACK_MS)
    );

    // Clean up every listener and timer; disposal of the media element itself
    // happens when the parent unmounts this component.
    return () => {
      cancelled = true;
      if (videoEl) {
        videoEl.removeEventListener('ended', handleEnded);
        videoEl.removeEventListener('error', handleVideoError);
        videoEl.pause();
      }
      window.removeEventListener('load', handleSiteReady);
      gestureEvents.forEach((e) => window.removeEventListener(e, unmuteOnGesture));
      timeouts.forEach((t) => {
        if (typeof t === 'function') t();
        else clearTimeout(t);
      });
    };
  }, []);

  if (detectReducedMotion()) {
    return null;
  }

  return (
    <div
      className={`intro-video ${fadeOut ? 'intro-video--fade-out' : ''}`}
      aria-hidden={fadeOut}
    >
      <video
        ref={videoRef}
        className="intro-video__media"
        src={isMobileIntro ? '/video-mobile.mp4' : '/video.mp4'}
        muted={isMobileIntro || isMuted}
        autoPlay
        playsInline
        preload="auto"
      />
      {isMuted && (
        <button
          type="button"
          className="intro-video__unmute-btn"
          onClick={(e) => {
            e.stopPropagation();
            unmuteRef.current?.();
          }}
          aria-label="Unmute video"
        >
          <span className="unmute-icon">🔊</span>
          <span className="unmute-text">Tap to Unmute</span>
        </button>
      )}
    </div>
  );
}
