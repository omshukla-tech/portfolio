import React, { useEffect, useMemo, useRef, useState } from 'react';
import { playClickSfx, playHoverSfx } from '../utils/soundFx';

const QUICK_COMMANDS = [
  'neofetch',
  'whoami',
  'skills --backend',
  'experience',
  'projects',
  'contact',
  'hire om',
  'help',
];

const ALL_COMMANDS = [
  'help',
  'neofetch',
  'whoami',
  'experience',
  'journey',
  'skills',
  'skills --backend',
  'skills --frontend',
  'skills --all',
  'projects',
  'contact',
  'social',
  'hire om',
  'sudo hire om',
  'ping',
  'theme cyan',
  'theme violet',
  'theme emerald',
  'theme amber',
  'goto about',
  'goto journey',
  'goto projects',
  'goto skills',
  'goto contact',
  'clear',
  'exit',
];

const THEMES = {
  cyan: { accent: '#67e8f9', border: 'rgba(103, 232, 249, 0.28)', glow: 'rgba(34, 211, 238, 0.16)' },
  violet: { accent: '#c4b5fd', border: 'rgba(196, 181, 253, 0.3)', glow: 'rgba(139, 92, 246, 0.18)' },
  emerald: { accent: '#6ee7b7', border: 'rgba(110, 231, 183, 0.28)', glow: 'rgba(16, 185, 129, 0.16)' },
  amber: { accent: '#fcd34d', border: 'rgba(252, 211, 77, 0.28)', glow: 'rgba(245, 158, 11, 0.16)' },
};

function isCompactViewport() {
  return typeof window !== 'undefined' && window.innerWidth <= 640;
}

function makeBar(pct) {
  const slots = isCompactViewport() ? 6 : 10;
  const filled = Math.round((pct / 100) * slots);
  return `[${'█'.repeat(filled)}${'░'.repeat(slots - filled)}] ${pct}%`;
}

function formatCommandOutput(rawCmd, { projects, skills }) {
  const cmd = rawCmd.trim().toLowerCase();
  if (!cmd) return { lines: [] };

  if (cmd === 'help') {
    return {
      lines: [
        { kind: 'accent', text: '┌─ Command Reference ─────────────────────────────────────' },
        { kind: 'line', text: '│ neofetch           Developer system & stack overview' },
        { kind: 'line', text: '│ whoami             Bio, role, security & location' },
        { kind: 'line', text: '│ experience         Internship & engineering timeline' },
        { kind: 'line', text: '│ skills [--backend|--frontend|--all]  Visual skill bars' },
        { kind: 'line', text: '│ projects           Featured builds with live links' },
        { kind: 'line', text: '│ contact | social   Email (copyable), GitHub & LinkedIn' },
        { kind: 'line', text: '│ hire om | ping     Availability check & latency test' },
        { kind: 'line', text: '│ theme <color>      cyan | violet | emerald | amber' },
        { kind: 'line', text: '│ goto <section>     about | journey | projects | skills | contact' },
        { kind: 'line', text: '└─ clear | exit ───── Clear history or return to Editorial' },
      ],
    };
  }

  if (cmd === 'neofetch') {
    if (isCompactViewport()) {
      return {
        lines: [
          { kind: 'accent', text: 'om@shukla-dev — System Specs' },
          { kind: 'line', text: 'Role   : Full Stack Backend Dev' },
          { kind: 'line', text: 'Core   : Python · Flask · SQL · React' },
          { kind: 'line', text: 'DBs    : PostgreSQL · SQLite · MongoDB' },
          { kind: 'success', text: 'Status : Open to Work (IST)' },
        ],
      };
    }
    return {
      lines: [
        { kind: 'accent', text: '  ██████╗ ███╗   ███╗   om@shukla-dev' },
        { kind: 'accent', text: ' ██╔═══██╗████╗ ████║   ─────────────────────────────' },
        { kind: 'line', text: ' ██║   ██║██╔████╔██║   Role     : Full Stack Backend Dev' },
        { kind: 'line', text: ' ██║   ██║██║╚██╔╝██║   Core     : Python · Flask · SQL · React' },
        { kind: 'line', text: ' ╚██████╔╝██║ ╚═╝ ██║   DBs      : PostgreSQL · SQLite · MongoDB' },
        { kind: 'success', text: '  ╚═════╝ ╚═╝     ╚═╝   Status   : Open to Work (IST)' },
      ],
    };
  }

  if (cmd === 'whoami') {
    return {
      lines: [
        { kind: 'accent', text: 'Om Shukla — Full Stack Backend Developer & Python Engineer' },
        { kind: 'line', text: 'Location : Akbarpur, Kanpur Dehat, Uttar Pradesh, India' },
        { kind: 'line', text: 'Focus    : Scalable Flask backends, RESTful APIs, DB architecture' },
        { kind: 'line', text: 'Security : Auth/session flows, Deloitte Cyber Job Simulation' },
        { kind: 'success', text: 'Motto    : Clean modular code & 60fps web experiences.' },
      ],
    };
  }

  if (cmd === 'experience' || cmd === 'journey') {
    return {
      lines: [
        { kind: 'accent', text: 'Professional Journey:' },
        { kind: 'success', text: '  ● 2026  Full Stack Backend & Python Engineering' },
        { kind: 'line', text: '          Flask APIs, SQLAlchemy, PostgreSQL, React UI systems' },
        { kind: 'success', text: '  ● 2025  Web Security & Cloud Simulations (Deloitte / Google)' },
        { kind: 'line', text: '          Auth hardening, threat modeling, prompt-to-prototype' },
        { kind: 'muted', text: '  Tip: run "goto journey" to view the full timeline.' },
      ],
    };
  }

  if (cmd === 'skills' || cmd === 'skills --backend' || cmd === 'skills --frontend' || cmd === 'skills --all') {
    const mode = cmd.includes('--frontend') ? 'frontend' : cmd.includes('--backend') ? 'backend' : 'all';
    const filtered =
      mode === 'backend'
        ? skills.filter((s) => ['backend', 'core', 'language'].includes((s.category || '').toLowerCase()))
        : mode === 'frontend'
          ? skills.filter((s) => ['frontend', 'language'].includes((s.category || '').toLowerCase()))
          : skills;

    const list = filtered.length ? filtered : skills;
    const lines = [
      {
        kind: 'accent',
        text: `Capabilities (${mode.toUpperCase()} — ${list.length} modules):`,
      },
    ];
    const compact = isCompactViewport();
    list.slice(0, 10).forEach((s, idx) => {
      const cat = (s.category || 'core').toUpperCase();
      const pct = Math.max(78, 96 - idx * 2);
      const label = compact ? s.name : `[${cat.padEnd(8, ' ')}] ${s.name.padEnd(22, ' ')}`;
      lines.push({
        kind: 'line',
        text: compact ? `• ${label} ${makeBar(pct)}` : `  ${label} ${makeBar(pct)}`,
      });
    });
    if (list.length > 10) {
      lines.push({ kind: 'muted', text: `  ...and ${list.length - 10} more in the 3D Skills Constellation.` });
    }
    return { lines };
  }

  if (cmd === 'projects') {
    if (!projects.length) {
      return { lines: [{ kind: 'line', text: 'No projects loaded yet.' }] };
    }
    const lines = [{ kind: 'accent', text: `Featured Builds (${projects.length}):` }];
    projects.forEach((p, idx) => {
      const hasLive = Boolean(p.previewLink && p.previewLink !== '#');
      lines.push({
        kind: 'success',
        text: `  0${idx + 1}. ${p.name}`,
        links: [
          hasLive ? { label: 'Live', href: p.previewLink } : null,
          p.codeLink ? { label: 'GitHub', href: p.codeLink } : null,
        ].filter(Boolean),
      });
      if (p.bio) {
        const shortBio = p.bio.length > 88 ? `${p.bio.slice(0, 85)}...` : p.bio;
        lines.push({ kind: 'line', text: `      ${shortBio}` });
      }
    });
    return { lines };
  }

  if (cmd === 'contact' || cmd === 'social') {
    return {
      lines: [
        { kind: 'accent', text: 'Contact & Social Endpoints:' },
        {
          kind: 'line',
          text: '  Email    : omshukla2609@gmail.com',
          copyText: 'omshukla2609@gmail.com',
        },
        {
          kind: 'line',
          text: '  GitHub   : github.com/omshukla-tech',
          links: [{ label: 'Open', href: 'https://github.com/omshukla-tech' }],
        },
        {
          kind: 'line',
          text: '  LinkedIn : linkedin.com/in/om-shukla-dev',
          links: [{ label: 'Open', href: 'https://linkedin.com/in/om-shukla-dev' }],
        },
        { kind: 'muted', text: '  Tip: run "goto contact" to send a signal packet.' },
      ],
    };
  }

  if (cmd === 'ping' || cmd.startsWith('ping ')) {
    return {
      lines: [
        { kind: 'accent', text: 'PING omshukla-api (127.0.0.1): 56 data bytes' },
        { kind: 'line', text: '64 bytes from omshukla.dev: icmp_seq=0 ttl=64 time=0.41 ms' },
        { kind: 'line', text: '64 bytes from omshukla.dev: icmp_seq=1 ttl=64 time=0.38 ms' },
        { kind: 'success', text: '--- 0% packet loss · Ready to collaborate! ---' },
      ],
    };
  }

  if (cmd === 'hire om' || cmd === 'hire' || cmd === 'sudo hire om') {
    const isSudo = cmd.startsWith('sudo');
    return {
      lines: [
        {
          kind: 'success',
          text: isSudo
            ? '[ROOT ACCESS GRANTED] Priority hiring signal initialized!'
            : '[200 OK] Om Shukla is OPEN for Backend / Full-Stack roles & freelance!',
        },
        { kind: 'line', text: 'Stack: Python, Flask, PostgreSQL, REST APIs, React.' },
        { kind: 'accent', text: 'Routing you to #contact...' },
      ],
      navigateTo: '#contact',
      navDelay: 900,
    };
  }

  if (cmd.startsWith('theme ')) {
    const name = cmd.replace('theme ', '').trim();
    if (!THEMES[name]) {
      return {
        lines: [{ kind: 'error', text: `Unknown theme "${name}". Available: cyan, violet, emerald, amber.` }],
      };
    }
    return {
      theme: name,
      lines: [{ kind: 'success', text: `Terminal accent switched to "${name}".` }],
    };
  }

  if (cmd.startsWith('goto ')) {
    const target = cmd.replace('goto ', '').trim();
    const valid = ['home', 'about', 'experience', 'journey', 'projects', 'skills', 'contact'];
    const resolved = target === 'journey' ? 'experience' : target;
    if (!valid.includes(target)) {
      return {
        lines: [{ kind: 'error', text: `Unknown section "${target}". Try: about, journey, projects, skills, contact.` }],
      };
    }
    return {
      lines: [{ kind: 'success', text: `Navigating to #${resolved}...` }],
      navigateTo: `#${resolved}`,
      navDelay: 280,
    };
  }

  return {
    lines: [
      { kind: 'error', text: `zsh: command not found: ${rawCmd.trim()}` },
      { kind: 'muted', text: 'Type "help" or click a quick command chip above.' },
    ],
  };
}

export default function AboutTerminal({ projects = [], skills = [], onExit }) {
  const [entries, setEntries] = useState(() => [
    {
      id: 0,
      cmd: 'neofetch',
      lines: formatCommandOutput('neofetch', { projects, skills }).lines,
      typedCount: 6,
    },
  ]);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState(['neofetch']);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [themeName, setThemeName] = useState('cyan');
  const [copiedLabel, setCopiedLabel] = useState('');

  const outputRef = useRef(null);
  const inputRef = useRef(null);
  const idCounter = useRef(1);

  const suggestion = useMemo(() => {
    const q = input.trim().toLowerCase();
    if (!q) return '';
    const match = ALL_COMMANDS.find((c) => c.startsWith(q) && c !== q);
    return match ? match.slice(q.length) : '';
  }, [input]);

  // Typewriter reveal for newly added entries
  useEffect(() => {
    const active = entries.find((e) => e.typedCount < e.lines.length);
    if (!active) return undefined;

    const timer = setTimeout(() => {
      setEntries((prev) =>
        prev.map((e) => (e.id === active.id ? { ...e, typedCount: e.typedCount + 1 } : e))
      );
    }, 55);
    return () => clearTimeout(timer);
  }, [entries]);

  // Auto-scroll terminal body to bottom on new output
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [entries]);

  const handleCopy = (text) => {
    playClickSfx();
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedLabel(text);
    setTimeout(() => setCopiedLabel(''), 1600);
  };

  const runCommand = (raw) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    playClickSfx();

    const lower = trimmed.toLowerCase();
    if (lower === 'clear' || lower === 'cls') {
      setEntries([]);
      setInput('');
      return;
    }
    if (lower === 'exit' || lower === 'quit') {
      onExit?.();
      return;
    }

    const result = formatCommandOutput(trimmed, { projects, skills });
    if (result.theme) {
      setThemeName(result.theme);
    }
    if (result.navigateTo) {
      const targetEl = document.querySelector(result.navigateTo);
      if (targetEl) {
        setTimeout(() => targetEl.scrollIntoView({ behavior: 'smooth' }), result.navDelay || 300);
      }
    }

    const nextId = idCounter.current++;
    setEntries((prev) => [
      ...prev.map((e) => ({ ...e, typedCount: e.lines.length })),
      { id: nextId, cmd: trimmed, lines: result.lines, typedCount: 0 },
    ]);
    setHistory((prev) => [trimmed, ...prev.slice(0, 19)]);
    setHistoryIdx(-1);
    setInput('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runCommand(input);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!history.length) return;
      const next = Math.min(history.length - 1, historyIdx + 1);
      setHistoryIdx(next);
      setInput(history[next]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInput('');
      } else {
        const next = historyIdx - 1;
        setHistoryIdx(next);
        setInput(history[next]);
      }
    } else if ((e.key === 'Tab' || e.key === 'ArrowRight') && suggestion) {
      e.preventDefault();
      setInput(input.trimEnd() + suggestion);
    }
  };

  const theme = THEMES[themeName] || THEMES.cyan;

  return (
    <div
      className="about-terminal glass-panel"
      style={{
        '--term-accent': theme.accent,
        '--term-border': theme.border,
        '--term-glow': theme.glow,
      }}
      onClick={() => inputRef.current?.focus()}
      role="region"
      aria-label="Interactive Developer Terminal"
    >
      <div className="about-terminal__bar">
        <div className="about-terminal__dots">
          <button
            type="button"
            className="term-dot term-dot--red"
            aria-label="Close Terminal Mode"
            title="Exit Terminal Mode"
            onClick={(e) => {
              e.stopPropagation();
              playClickSfx();
              onExit?.();
            }}
          />
          <span className="term-dot term-dot--yellow" aria-hidden="true" />
          <span className="term-dot term-dot--green" aria-hidden="true" />
        </div>
        <span className="about-terminal__title">
          <span className="term-status-dot" aria-hidden="true" />
          om@shukla: ~/portfolio
        </span>
        <button
          type="button"
          className="about-terminal__clear-btn"
          onClick={(e) => {
            e.stopPropagation();
            playClickSfx();
            setEntries([]);
          }}
        >
          Clear
        </button>
      </div>

      <div className="about-terminal__chips" onClick={(e) => e.stopPropagation()}>
        {QUICK_COMMANDS.map((cmd) => (
          <button
            key={cmd}
            type="button"
            className="about-terminal__chip"
            onMouseEnter={playHoverSfx}
            onClick={() => runCommand(cmd)}
          >
            {cmd}
          </button>
        ))}
      </div>

      <div className="about-terminal__body" ref={outputRef} data-lenis-prevent>
        {entries.map((entry) => (
          <div key={entry.id} className="about-terminal__entry">
            <div className="about-terminal__prompt-line">
              <span className="about-terminal__prompt">om@shukla</span>
              <span className="about-terminal__branch">~/portfolio</span>
              <span className="about-terminal__arrow">$</span>
              <span className="about-terminal__cmd">{entry.cmd}</span>
            </div>
            {entry.lines.slice(0, entry.typedCount).map((line, i) => (
              <div key={i} className={`about-terminal__line is-${line.kind || 'line'}`}>
                <span>{line.text}</span>
                {line.copyText && (
                  <button
                    type="button"
                    className="about-terminal__inline-action"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopy(line.copyText);
                    }}
                  >
                    {copiedLabel === line.copyText ? 'Copied!' : 'Copy'}
                  </button>
                )}
                {line.links?.map((lnk) => (
                  <a
                    key={lnk.href}
                    href={lnk.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="about-terminal__inline-action"
                    onClick={(e) => e.stopPropagation()}
                  >
                    [{lnk.label} ↗]
                  </a>
                ))}
              </div>
            ))}
          </div>
        ))}

        <form className="about-terminal__input-row" onSubmit={handleSubmit}>
          <span className="about-terminal__prompt">om@shukla</span>
          <span className="about-terminal__branch">~/portfolio</span>
          <span className="about-terminal__arrow">$</span>
          <div className="about-terminal__input-wrap">
            <input
              ref={inputRef}
              type="text"
              className="about-terminal__input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="type a command (Tab to autocomplete)..."
              aria-label="Terminal command input"
              autoComplete="off"
              spellCheck="false"
            />
            {suggestion && (
              <span className="about-terminal__ghost" aria-hidden="true">
                <span style={{ opacity: 0 }}>{input}</span>
                {suggestion}
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
