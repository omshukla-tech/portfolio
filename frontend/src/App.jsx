import React, { Suspense, lazy, useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import BackgroundGrid from './components/BackgroundGrid';
import CustomCursor from './components/CustomCursor';
import SmoothScrollProvider from './animation/SmoothScrollProvider';
import IntroVideo from './components/IntroVideo';
import Home from './pages/Home';

const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

function App() {
  // Skip the blocking intro video on mobile/touch or reduced-motion so phone
  // visitors land directly on the website.
  const shouldSkipIntro = () => {
    if (typeof window === 'undefined') return true;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const small = window.matchMedia('(max-width: 900px)').matches;
    return reduced || coarse || small;
  };

  const isMobileOrSeen = () => {
    if (typeof window === 'undefined') return false;
    const seen = sessionStorage.getItem('introSeen') === 'true';
    return seen || shouldSkipIntro();
  };

  // `introComplete` reveals the portfolio (opacity 1); `introDismissed`
  // unmounts the video after it has finished cross-fading out. Keeping them
  // separate lets the video stay mounted, on top, through the fade so the
  // reveal is seamless.
  const [introComplete, setIntroComplete] = useState(isMobileOrSeen);
  const [introDismissed, setIntroDismissed] = useState(isMobileOrSeen);

  useEffect(() => {
    const seen = sessionStorage.getItem('introSeen') === 'true';
    if (seen || shouldSkipIntro()) {
      setIntroComplete(true);
      setIntroDismissed(true);
    }

    const mqs = [
      window.matchMedia('(prefers-reduced-motion: reduce)'),
      window.matchMedia('(pointer: coarse)'),
      window.matchMedia('(max-width: 900px)'),
    ];
    const onChange = () => {
      if (shouldSkipIntro()) {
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
            <Suspense fallback={null}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/admin" element={<AdminDashboard />} />
              </Routes>
            </Suspense>
          </main>
          <Footer />
        </div>
      </SmoothScrollProvider>
    </Router>
  );
}

export default App;
