import React, { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

const DISMISS_KEY = 'dismissed_site_update_id';

export default function SiteUpdateOverlay({ onBlockingChange }) {
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith('/admin');

  const [update, setUpdate] = useState(null);
  const [dismissedId, setDismissedId] = useState(() => sessionStorage.getItem(DISMISS_KEY) || '');
  const [responderName, setResponderName] = useState('');
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitState, setSubmitState] = useState({ type: '', text: '' });

  const fetchUpdate = useCallback(async () => {
    try {
      const res = await fetch('/api/site-update', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.active && data.update) {
        setUpdate((prev) => {
          if (!prev || prev.id !== data.update.id || prev.update_type !== data.update.update_type) {
            setSubmitState({ type: '', text: '' });
            setAnswer('');
          }
          return data.update;
        });
      } else {
        setUpdate(null);
      }
    } catch {
      // Keep current state silently on transient network error
    }
  }, []);

  useEffect(() => {
    fetchUpdate();

    const onFocus = () => fetchUpdate();
    const onVis = () => {
      if (!document.hidden) fetchUpdate();
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    const timer = window.setInterval(() => {
      if (!document.hidden) fetchUpdate();
    }, 15000);

    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
      window.clearInterval(timer);
    };
  }, [fetchUpdate]);

  const isBlocking = Boolean(!isAdminRoute && update && update.update_type === 'blocking');
  const isDismissed = Boolean(
    update && update.update_type !== 'blocking' && String(update.id) === String(dismissedId)
  );
  const isOverlayVisible = Boolean(!isAdminRoute && update && !isDismissed);

  useEffect(() => {
    document.documentElement.classList.toggle('site-update-open', isOverlayVisible);
    return () => {
      document.documentElement.classList.remove('site-update-open');
    };
  }, [isOverlayVisible]);

  useEffect(() => {
    onBlockingChange?.(isBlocking);
    if (isBlocking) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isBlocking, onBlockingChange]);

  if (!isOverlayVisible) return null;

  const handleDismiss = () => {
    const idStr = String(update.id);
    sessionStorage.setItem(DISMISS_KEY, idStr);
    setDismissedId(idStr);
  };

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    const trimmed = answer.trim();
    if (!trimmed) {
      setSubmitState({ type: 'error', text: 'Please type your answer first.' });
      return;
    }

    setSubmitting(true);
    setSubmitState({ type: '', text: '' });
    try {
      const res = await fetch('/api/site-update/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          update_id: update.id,
          responder_name: responderName.trim(),
          answer: trimmed,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSubmitState({ type: 'success', text: 'Thank you! Your answer has been sent.' });
        setAnswer('');
        setResponderName('');
        window.setTimeout(() => {
          handleDismiss();
        }, 1200);
      } else {
        setSubmitState({ type: 'error', text: data.message || 'Could not send answer.' });
      }
    } catch {
      setSubmitState({ type: 'error', text: 'Connection error. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (update.update_type === 'blocking') {
    return (
      <div className="site-update-screen" role="status" aria-live="polite">
        <div className="site-update-screen__aura" aria-hidden="true" />
        <div className="site-update-screen__card">
          <div className="site-update-orb" aria-hidden="true">
            <span className="site-update-orb__ring" />
            <i className="fas fa-sync-alt fa-spin" />
          </div>
          <span className="site-update-badge">Site Update in Progress</span>
          <h1 className="site-update-screen__title">{update.message}</h1>
          <div className="site-update-progress" aria-hidden="true">
            <span className="site-update-progress__bar" />
          </div>
          <p className="site-update-screen__sub">
            Please wait a moment — everything will be right back online shortly.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="site-update-backdrop" role="dialog" aria-modal="true">
      <div className="site-update-modal">
        {update.update_type === 'dismissible' && (
          <button
            type="button"
            className="site-update-modal__close"
            onClick={handleDismiss}
            aria-label="Close notice"
          >
            <i className="fas fa-times" />
          </button>
        )}

        {update.update_type === 'dismissible' ? (
          <>
            <span className="site-update-badge site-update-badge--notice">
              <i className="fas fa-bullhorn" aria-hidden="true" /> Notice
            </span>
            <h2 className="site-update-modal__title">{update.message}</h2>
            <button type="button" className="site-update-modal__btn" onClick={handleDismiss}>
              Continue to Portfolio
            </button>
          </>
        ) : (
          <>
            <span className="site-update-badge site-update-badge--question">
              <i className="fas fa-comment-dots" aria-hidden="true" /> Quick Question
            </span>
            <h2 className="site-update-modal__title">{update.message}</h2>

            {submitState.type === 'success' ? (
              <div className="site-update-feedback site-update-feedback--ok">
                <i className="fas fa-check-circle" aria-hidden="true" />
                <span>{submitState.text}</span>
              </div>
            ) : (
              <form className="site-update-form" onSubmit={handleSubmitAnswer}>
                <input
                  type="text"
                  className="site-update-input"
                  placeholder="Your name (optional)"
                  maxLength={100}
                  value={responderName}
                  onChange={(e) => setResponderName(e.target.value)}
                />
                <textarea
                  className="site-update-textarea"
                  rows={3}
                  placeholder="Type your answer here..."
                  maxLength={2000}
                  required
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                />
                {submitState.type === 'error' && (
                  <div className="site-update-feedback site-update-feedback--err">
                    {submitState.text}
                  </div>
                )}
                <div className="site-update-form__actions">
                  <button
                    type="submit"
                    className="site-update-modal__btn"
                    disabled={submitting}
                  >
                    {submitting ? 'Sending...' : 'Send Answer'}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
