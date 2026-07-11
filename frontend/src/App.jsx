import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import BackgroundGrid from './components/BackgroundGrid';
import CustomCursor from './components/CustomCursor';
import SmoothScrollProvider from './animation/SmoothScrollProvider';
import IntroVideo from './components/IntroVideo';
import AmbientAudio from './components/AmbientAudio';
import Home from './pages/Home';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  // Sync detection with SceneDirector's cinematic detection
  const detectCinematic = () => {
    if (typeof window === 'undefined') return false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const small = window.matchMedia('(max-width: 900px)').matches;
    return !reduced && !coarse && !small;
  };

  const isMobileOrSeen = () => {
    if (typeof window === 'undefined') return false;
    const seen = sessionStorage.getItem('introSeen') === 'true';
    const isMobile = !detectCinematic();
    return seen || isMobile;
  };

  // `introComplete` reveals the portfolio (opacity 1); `introDismissed`
  // unmounts the video after it has finished cross-fading out. Keeping them
  // separate lets the video stay mounted, on top, through the fade so the
  // reveal is seamless.
  const [introComplete, setIntroComplete] = useState(isMobileOrSeen);
  const [introDismissed, setIntroDismissed] = useState(isMobileOrSeen);

  useEffect(() => {
    const isMobile = !detectCinematic();
    const seen = sessionStorage.getItem('introSeen') === 'true';
    if (seen || isMobile) {
      setIntroComplete(true);
      setIntroDismissed(true);
    }

    // Re-evaluate on resize/orientation changes (like SceneDirector)
    const mqs = [
      window.matchMedia('(prefers-reduced-motion: reduce)'),
      window.matchMedia('(pointer: coarse)'),
      window.matchMedia('(max-width: 900px)'),
    ];
    const onChange = () => {
      if (!detectCinematic()) {
        setIntroComplete(true);
        setIntroDismissed(true);
      }
    };
    mqs.forEach((mq) => mq.addEventListener('change', onChange));

    return () => mqs.forEach((mq) => mq.removeEventListener('change', onChange));
  }, []);

  return (
    <Router>
      <SmoothScrollProvider paused={!introComplete}>
        <CustomCursor />

        {/* Gentle synthesized background pad, starts once the site is revealed */}
        <AmbientAudio active={introComplete} />

        {!introDismissed && (
          <IntroVideo
            onReveal={() => setIntroComplete(true)}
            onComplete={() => {
              sessionStorage.setItem('introSeen', 'true');
              setIntroDismissed(true);
            }}
          />
        )}

        <div className={`app-container ${introComplete ? 'intro-complete' : 'intro-locked'}`}>
          <BackgroundGrid />
          <Header />
          <main style={{ minHeight: 'calc(100vh - 120px)' }}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/admin" element={<AdminDashboard />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </SmoothScrollProvider>
    </Router>
  );
}

export default App;
