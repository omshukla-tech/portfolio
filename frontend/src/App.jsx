import React, { Suspense, lazy, useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import BackgroundGrid from './components/BackgroundGrid';
import CustomCursor from './components/CustomCursor';
import SmoothScrollProvider from './animation/SmoothScrollProvider';
import IntroVideo from './components/IntroVideo';
import SiteUpdateOverlay from './components/SiteUpdateOverlay';
import Home from './pages/Home';

const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

function App() {
  const shouldBypassIntro = () => {
    if (typeof window === 'undefined') return false;
    if (window.location.pathname.startsWith('/admin')) return true;
    return sessionStorage.getItem('introSeen') === 'true';
  };

  // `introComplete` reveals the portfolio (opacity 1); `introDismissed`
  // unmounts the video after it has finished cross-fading out. Keeping them
  // separate lets the video stay mounted, on top, through the fade so the
  // reveal is seamless.
  const [introComplete, setIntroComplete] = useState(shouldBypassIntro);
  const [introDismissed, setIntroDismissed] = useState(shouldBypassIntro);
  const [siteBlocked, setSiteBlocked] = useState(false);

  useEffect(() => {
    if (shouldBypassIntro()) {
      setIntroComplete(true);
      setIntroDismissed(true);
    }
  }, []);

  return (
    <Router>
      <SmoothScrollProvider paused={!introComplete || siteBlocked}>
        <CustomCursor />
        <SiteUpdateOverlay onBlockingChange={setSiteBlocked} />

        {!introDismissed && !siteBlocked && (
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
                <Route path="*" element={<Navigate to="/" replace />} />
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
