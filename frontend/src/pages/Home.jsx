import React, { useState, useEffect } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import SceneDirector, { useSceneDirector } from '../animation/SceneDirector';
import AtmosphereLayer from '../animation/AtmosphereLayer';
import HeroMonolith from '../scenes/HeroMonolith';
import AboutScene from '../scenes/AboutScene';
import SkillsScene from '../scenes/SkillsScene';
import ProjectsScene from '../scenes/ProjectsScene';
import ExperienceScene from '../scenes/ExperienceScene';
import ContactScene from '../scenes/ContactScene';
import { DEFAULT_SITE_CONTENT, mergeSiteContent } from '../data/defaultSiteContent';

// Default fallback data if API is not accessible
const fallbackProjects = [
  {
    id: 1,
    name: "Vlog Verse - Real-Time Blog Website",
    bio: "A full-stack blogging platform built with Flask, SQLAlchemy, and PostgreSQL. Features secure user authentication, email OTP verification, password recovery, trending posts, a role-based admin panel, and an elegant glassmorphism UI.",
    img: "https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=800&q=80&auto=format",
    previewLink: "#",
    codeLink: "https://github.com/omshukla-tech/vlog-verse"
  },
  {
    id: 2,
    name: "Online Job Portal System",
    bio: "A dual-interface platform for employers and job seekers built with Flask, SQLAlchemy, and PostgreSQL (Neon). Features secure Role-Based Access Control (RBAC), password hashing, resume uploads, advanced job filtering, and Vercel serverless deployment.",
    img: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=80&auto=format",
    previewLink: "#",
    codeLink: "https://github.com/omshukla-tech/job-portal"
  }
];

const fallbackSkills = [
  // Languages
  { id: 1, name: "Python", category: "primary", icon_class: "fab fa-python" },
  { id: 2, name: "JavaScript", category: "primary", icon_class: "fab fa-js" },
  { id: 3, name: "SQL", category: "primary", icon_class: "fas fa-database" },
  { id: 4, name: "C Language", category: "primary", icon_class: "fas fa-code" },
  
  // Frontend
  { id: 5, name: "HTML5 & CSS3", category: "secondary", icon_class: "fab fa-html5" },
  { id: 6, name: "Bootstrap", category: "secondary", icon_class: "fab fa-bootstrap" },
  { id: 7, name: "React.js", category: "secondary", icon_class: "fab fa-react" },
  
  // Backend & Databases
  { id: 8, name: "Flask & Jinja2", category: "backend", icon_class: "fas fa-server" },
  { id: 9, name: "PostgreSQL", category: "backend", icon_class: "fas fa-database" },
  { id: 10, name: "SQLite & MongoDB", category: "backend", icon_class: "fas fa-leaf" },
  
  // Core Concepts
  { id: 11, name: "REST API Development", category: "strength", icon_class: "fas fa-project-diagram" },
  { id: 12, name: "Authentication & Sessions", category: "strength", icon_class: "fas fa-user-lock" },
  { id: 13, name: "CRUD Operations", category: "strength", icon_class: "fas fa-tasks" },
  { id: 14, name: "Database Design & Security", category: "strength", icon_class: "fas fa-shield-alt" },
  
  // Certifications
  { id: 15, name: "Google for Startups (Prompt to Prototype)", category: "certification", icon_class: "fab fa-google" },
  { id: 16, name: "Deloitte Cyber Job Simulation", category: "certification", icon_class: "fas fa-user-shield" },
  { id: 17, name: "Simplilearn Python for Beginners", category: "certification", icon_class: "fas fa-certificate" }
];

function FallbackRevealCoordinator({ projects, skills }) {
  const { cinematic } = useSceneDirector();

  useEffect(() => {
    if (cinematic) return undefined;

    const vh = window.innerHeight || document.documentElement.clientHeight;

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('active');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '60px 0px 60px 0px', threshold: 0 }
    );

    const focusObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('focused');
          } else {
            entry.target.classList.remove('focused');
          }
        });
      },
      {
        rootMargin: '-20% 0px -20% 0px',
        threshold: 0.1,
      }
    );

    const revealElements = document.querySelectorAll('.reveal-hidden');
    revealElements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh + 60 && rect.bottom > -60) {
        el.classList.add('active');
      } else {
        revealObserver.observe(el);
      }
    });

    const focusElements = document.querySelectorAll('.focus-scale');
    focusElements.forEach((el) => focusObserver.observe(el));

    return () => {
      revealObserver.disconnect();
      focusObserver.disconnect();
    };
  }, [cinematic, projects, skills]);

  return null;
}

export default function Home() {
  // Seed with the fallback data so every scene builds ONCE with stable content.
  // Starting empty made the Skills/Projects scenes rebuild their pinned
  // ScrollTriggers when data arrived, corrupting the pin-spacing of later
  // scenes (overlap) and leaving Skills unpinned. The fetch still upgrades this
  // if the API returns real data.
  const [projects, setProjects] = useState(fallbackProjects);
  const [skills, setSkills] = useState(fallbackSkills);
  const [siteContent, setSiteContent] = useState(DEFAULT_SITE_CONTENT);
  const [resumeUrl, setResumeUrl] = useState('/api/resume/file');
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [formStatus, setFormStatus] = useState({ type: '', text: '' }); // 'success', 'error', 'loading'

  const hasApiUpdateRef = React.useRef(false);

  // Fetch Projects, Skills, and Site Content from Flask API in parallel, with fallbacks
  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      const [projectsRes, skillsRes, contentRes, resumeRes] = await Promise.allSettled([
        fetch('/api/projects', { signal: controller.signal }),
        fetch('/api/skills', { signal: controller.signal }),
        fetch('/api/site-content', { signal: controller.signal }),
        fetch('/api/resume', { signal: controller.signal }),
      ]);

      if (projectsRes.status === 'fulfilled' && projectsRes.value.ok) {
        try {
          const data = await projectsRes.value.json();
          if (Array.isArray(data) && data.length > 0) {
            hasApiUpdateRef.current = true;
            setProjects(data);
          }
        } catch {
          // Keep fallbackProjects
        }
      }

      if (skillsRes.status === 'fulfilled' && skillsRes.value.ok) {
        try {
          const data = await skillsRes.value.json();
          if (Array.isArray(data) && data.length > 0) {
            hasApiUpdateRef.current = true;
            setSkills(data);
          }
        } catch {
          // Keep fallbackSkills
        }
      }

      if (contentRes.status === 'fulfilled' && contentRes.value.ok) {
        try {
          const data = await contentRes.value.json();
          if (data && typeof data === 'object') {
            setSiteContent(mergeSiteContent(data));
          }
        } catch {
          // Keep DEFAULT_SITE_CONTENT
        }
      }

      if (resumeRes.status === 'fulfilled' && resumeRes.value.ok) {
        try {
          const data = await resumeRes.value.json();
          if (data?.has_pdf && data?.url) {
            setResumeUrl(data.url);
          }
        } catch {
          // Keep default /api/resume/file
        }
      }
    };

    load();
    return () => controller.abort();
  }, []);

  // Only refresh ScrollTrigger if live API data actually replaced the seeded fallbacks.
  useEffect(() => {
    if (!hasApiUpdateRef.current) return undefined;
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [projects, skills]);

  const handleInputChange = (e) => {
    const { id, value } = e.target;
    setFormData(prev => ({ ...prev, [id]: value }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) {
      setFormStatus({ type: 'error', text: 'All fields are required.' });
      return;
    }

    setFormStatus({ type: 'loading', text: 'Sending your message...' });

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        setFormStatus({ type: 'success', text: 'Message sent! Thank you for reaching out.' });
        setFormData({ name: '', email: '', message: '' });
      } else {
        setFormStatus({ type: 'error', text: data.message || 'Something went wrong. Please try again.' });
      }
    } catch (error) {
      setFormStatus({ type: 'error', text: 'Unable to connect to the server. Please try again later.' });
    }
  };

  const handleCardMouseEnter = (e) => {
    const neonColors = [
      'rgb(255, 0, 0)',
      'rgb(0, 255, 0)',
      'rgb(0, 0, 255)',
      'rgb(0, 255, 255)',
      'rgb(255, 0, 128)',
      'rgb(128, 0, 255)',
      'rgb(255, 68, 0)',
      'rgb(255, 200, 0)'
    ];
    const randomColor = neonColors[Math.floor(Math.random() * neonColors.length)];
    e.currentTarget.style.setProperty('--hover-glow-color', randomColor);
  };

  const handleCardMouseLeave = (e) => {
    e.currentTarget.style.removeProperty('--hover-glow-color');
  };

  // Group skills by category
  const skillsByCategory = {
    primary: skills.filter(s => s.category === 'primary'),
    secondary: skills.filter(s => s.category === 'secondary'),
    backend: skills.filter(s => s.category === 'backend'),
    strength: skills.filter(s => s.category === 'strength'),
    certification: skills.filter(s => s.category === 'certification'),
  };

  return (
    <SceneDirector>
      <FallbackRevealCoordinator projects={projects} skills={skills} />
      <AtmosphereLayer />
      <div className="film-reel">
        {/* Act I — Hero "Monolith": the gates part to reveal the developer. */}
        <HeroMonolith content={siteContent.hero} resumeUrl={resumeUrl} />

      {/* Act II — About "The Approach": editorial pans in from the left. */}
      <AboutScene projects={projects} skills={skills} content={siteContent.about} />

      {/* Act III — Experience "The Record": pinned blueprint timeline. */}
      <ExperienceScene entries={siteContent.journey} />

      {/* Act IV — Projects "The Gallery": pinned cross-fade gallery. */}
      <ProjectsScene
        projects={projects}
        onCardEnter={handleCardMouseEnter}
        onCardLeave={handleCardMouseLeave}
      />

      {/* Act V — Skills "The Network": a connected constellation assembles. */}
      <SkillsScene
        skillsByCategory={skillsByCategory}
        onCardEnter={handleCardMouseEnter}
        onCardLeave={handleCardMouseLeave}
      />

      {/* Act VI — Contact "Signal": emerges from darkness. */}
      <ContactScene
        formData={formData}
        formStatus={formStatus}
        onInputChange={handleInputChange}
        onSubmit={handleFormSubmit}
      />
      </div>
    </SceneDirector>
  );
}
