export const DEFAULT_SITE_CONTENT = {
  hero: {
    wordmark: 'OM SHUKLA',
    kicker: 'Om Shukla',
    title: 'Full Stack Backend Developer & Python Engineer',
    desc: 'Developing clean, secure server architectures. Crafting dynamic RESTful APIs and modern frontend interfaces.',
  },
  about: {
    lead: 'Dedicated software engineer focused on building robust backends, secure APIs, and responsive layouts.',
    location: 'Akbarpur, Kanpur Dehat, Uttar Pradesh',
    paragraph1:
      'I am a Full Stack Backend Developer specializing in Python, Flask, SQL, and database design. I focus heavily on building scalable server structures, implementing secure session handling loops, and writing structured RESTful APIs that connect seamlessly to modern frontend layouts.',
    paragraph2:
      'My educational and professional internships have equipped me with hands-on experience in dynamic routing, database modeling (SQLAlchemy, PostgreSQL, SQLite), and web security simulations (including cyber simulations from Deloitte). I hold a passion for clean, modular code bases and 100% optimized rendering performance.',
  },
  journey: [
    {
      id: 'cognevance',
      date: 'Jun 2026 — Present',
      year: '26',
      title: 'Full Stack Backend Developer Intern',
      org: 'Cognevance Technology',
      desc: 'Developing full-stack web applications utilizing Python, Flask, and SQL. Focusing on building secure authentication filters, session handling validation loops, and crafting robust RESTful APIs.',
    },
    {
      id: 'codec',
      date: 'Jun 2026 — Jul 2026',
      year: '26',
      title: 'Python Developer Intern',
      org: 'Codec Technologies',
      desc: 'Engineered Flask web applications utilizing dynamic routing structures and Jinja2 templates. Designed relational database schemas with SQLite, and managed backend CRUD operations cleanly.',
    },
  ],
};

export function mergeSiteContent(incoming) {
  const base = DEFAULT_SITE_CONTENT;
  if (!incoming || typeof incoming !== 'object') return base;
  return {
    hero: { ...base.hero, ...(incoming.hero || {}) },
    about: { ...base.about, ...(incoming.about || {}) },
    journey:
      Array.isArray(incoming.journey) && incoming.journey.length > 0
        ? incoming.journey
        : base.journey,
  };
}
