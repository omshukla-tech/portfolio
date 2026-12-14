import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { isSoundEnabled, setSoundEnabled } from '../utils/soundFx';
import useMagnetic from '../animation/useMagnetic';

export default function Header() {
  const [isDark, setIsDark] = useState(true);
  const [soundOn, setSoundOn] = useState(isSoundEnabled);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [resumeUrl, setResumeUrl] = useState('/api/resume/file');
  const navResumeRef = useMagnetic({ strength: 0.35 });
  const location = useLocation();

  useEffect(() => {
    fetch('/api/resume')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.has_pdf && data?.url) setResumeUrl(data.url);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    // Check local storage or system preference
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'light') {
      document.body.classList.remove('dark-mode');
      document.body.classList.add('light-mode');
      setIsDark(false);
    } else if (savedTheme === 'dark' || prefersDark) {
      document.body.classList.remove('light-mode');
      document.body.classList.add('dark-mode');
      setIsDark(true);
    }
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleTheme = () => {
    if (isDark) {
      document.body.classList.remove('dark-mode');
      document.body.classList.add('light-mode');
      localStorage.setItem('theme', 'light');
      setIsDark(false);
    } else {
      document.body.classList.remove('light-mode');
      document.body.classList.add('dark-mode');
      localStorage.setItem('theme', 'dark');
      setIsDark(true);
    }
  };

  const handleNavClick = (e, targetId) => {
    if (location.pathname !== '/') {
      // If we are on admin page, let the standard link redirect
      return;
    }
    
    e.preventDefault();
    const element = document.getElementById(targetId);
    if (element) {
      const headerOffset = 52;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
      
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
  };

  const toggleSound = () => {
    const next = setSoundEnabled(!soundOn);
    setSoundOn(next);
  };

  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <header className="header">
      <div className="nav-container">
        <Link to="/" className="logo" onClick={() => setIsMenuOpen(false)}>
          <span>O</span>m Shukla
        </Link>

        {!isAdminRoute ? (
          <ul className="nav-menu">
            <li>
              <a href="#home" onClick={(e) => handleNavClick(e, 'home')} className="nav-link">
                Home
              </a>
            </li>
            <li>
              <a href="#about" onClick={(e) => handleNavClick(e, 'about')} className="nav-link">
                About
              </a>
            </li>
            <li>
              <a href="#journey" onClick={(e) => handleNavClick(e, 'journey')} className="nav-link">
                Journey
              </a>
            </li>
            <li>
              <a href="#projects" onClick={(e) => handleNavClick(e, 'projects')} className="nav-link">
                Projects
              </a>
            </li>
            <li>
              <a href="#skills" onClick={(e) => handleNavClick(e, 'skills')} className="nav-link">
                Skills
              </a>
            </li>
            <li>
              <a href="#contact" onClick={(e) => handleNavClick(e, 'contact')} className="nav-link">
                Contact
              </a>
            </li>
          </ul>
        ) : (
          <ul className="nav-menu">
            <li>
              <Link to="/" className="nav-link">
                Back to Site
              </Link>
            </li>
          </ul>
        )}

        <div className="nav-controls">
          {!isAdminRoute && (
            <>
              <a
                ref={navResumeRef}
                href={resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="nav-resume-btn desktop-only-control"
                aria-label="Open Resume PDF"
                title="Open Resume in New Tab"
              >
                <i className="fas fa-file-alt" aria-hidden="true" />
                <span>Resume</span>
              </a>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('portfolio:toggle-gravity'))}
                className="sound-btn desktop-only-control"
                aria-label="Break Gravity Easter Egg"
                title="Break Gravity (Shift + G)"
              >
                <i className="fas fa-bolt" style={{ color: '#67e8f9' }} />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={toggleSound}
            className={`sound-btn desktop-only-control${soundOn ? ' is-on' : ''}`}
            aria-label={soundOn ? 'Mute UI sounds' : 'Enable UI sounds'}
            aria-pressed={soundOn}
            title={soundOn ? 'Sound On' : 'Sound Muted'}
          >
            <i className={soundOn ? 'fas fa-volume-up' : 'fas fa-volume-mute'} />
          </button>

          <button 
            onClick={toggleTheme} 
            className="theme-btn desktop-only-control" 
            aria-label="Toggle theme"
            title="Toggle Theme"
          >
            <i className={isDark ? "fas fa-sun" : "fas fa-moon"}></i>
          </button>
          
          <Link 
            to="/admin" 
            className="admin-btn" 
            aria-label="Admin Dashboard"
            title="Admin Dashboard"
            onClick={() => setIsMenuOpen(false)}
          >
            <i className="fas fa-lock"></i>
          </Link>

          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className={`hamburger ${isMenuOpen ? 'open' : ''}`}
            aria-label="Toggle navigation menu"
            aria-expanded={isMenuOpen}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      <div className={`mobile-menu ${isMenuOpen ? 'open' : ''}`}>
        {!isAdminRoute ? (
          <ul className="mobile-nav-links">
            <li>
              <a 
                href="#home" 
                onClick={(e) => { handleNavClick(e, 'home'); setIsMenuOpen(false); }} 
                className="mobile-nav-link"
              >
                Home
              </a>
            </li>
            <li>
              <a 
                href="#about" 
                onClick={(e) => { handleNavClick(e, 'about'); setIsMenuOpen(false); }} 
                className="mobile-nav-link"
              >
                About
              </a>
            </li>
            <li>
              <a 
                href="#journey" 
                onClick={(e) => { handleNavClick(e, 'journey'); setIsMenuOpen(false); }} 
                className="mobile-nav-link"
              >
                Journey
              </a>
            </li>
            <li>
              <a 
                href="#projects" 
                onClick={(e) => { handleNavClick(e, 'projects'); setIsMenuOpen(false); }} 
                className="mobile-nav-link"
              >
                Projects
              </a>
            </li>
            <li>
              <a 
                href="#skills" 
                onClick={(e) => { handleNavClick(e, 'skills'); setIsMenuOpen(false); }} 
                className="mobile-nav-link"
              >
                Skills
              </a>
            </li>
            <li>
              <a 
                href="#contact" 
                onClick={(e) => { handleNavClick(e, 'contact'); setIsMenuOpen(false); }} 
                className="mobile-nav-link"
              >
                Contact
              </a>
            </li>
          </ul>
        ) : (
          <ul className="mobile-nav-links">
            <li>
              <Link 
                to="/" 
                onClick={() => setIsMenuOpen(false)} 
                className="mobile-nav-link"
              >
                Back to Site
              </Link>
            </li>
          </ul>
        )}

        <div className="mobile-menu-actions">
          {!isAdminRoute && (
            <>
              <a
                href={resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mobile-action-pill is-accent"
                onClick={() => setIsMenuOpen(false)}
              >
                <i className="fas fa-file-alt" aria-hidden="true" /> Resume
              </a>
              <button
                type="button"
                className="mobile-action-pill is-accent"
                onClick={() => {
                  setIsMenuOpen(false);
                  window.dispatchEvent(new CustomEvent('portfolio:toggle-gravity'));
                }}
              >
                <i className="fas fa-bolt" aria-hidden="true" /> Break Gravity
              </button>
            </>
          )}
          <button type="button" className="mobile-action-pill" onClick={toggleSound}>
            <i className={soundOn ? 'fas fa-volume-up' : 'fas fa-volume-mute'} aria-hidden="true" />
            {soundOn ? 'Sound On' : 'Sound Off'}
          </button>
          <button type="button" className="mobile-action-pill" onClick={toggleTheme}>
            <i className={isDark ? 'fas fa-sun' : 'fas fa-moon'} aria-hidden="true" />
            {isDark ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>
      </div>
    </header>
  );
}

