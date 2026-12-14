import React, { useState, useEffect } from 'react';
import { DEFAULT_SITE_CONTENT, mergeSiteContent } from '../data/defaultSiteContent';

const TOKEN_KEY = 'admin_session_token';

export default function AdminDashboard() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isVerifying, setIsVerifying] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [token, setToken] = useState('');
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState('projects'); // 'projects', 'skills', 'messages'

  // Data lists
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
  const [messages, setMessages] = useState([]);
  const [activeUpdate, setActiveUpdate] = useState(null);
  const [updateResponses, setUpdateResponses] = useState([]);
  const [updateForm, setUpdateForm] = useState({ message: '', update_type: 'blocking' });
  const [updateFeedback, setUpdateFeedback] = useState({ type: '', text: '' });
  const [siteContent, setSiteContent] = useState(DEFAULT_SITE_CONTENT);
  const [contentFeedback, setContentFeedback] = useState({ type: '', text: '' });
  const [savingContent, setSavingContent] = useState(false);
  const [resumeConfig, setResumeConfig] = useState({ has_pdf: false, url: '', filename: 'Om_Shukla_Resume.pdf', is_uploaded: false });
  const [resumeUrlInput, setResumeUrlInput] = useState('');
  const [resumeNameInput, setResumeNameInput] = useState('Om_Shukla_Resume.pdf');
  const [resumeFeedback, setResumeFeedback] = useState({ type: '', text: '' });
  const [uploadingResume, setUploadingResume] = useState(false);

  // Modals / Form States
  const [projectModal, setProjectModal] = useState({ open: false, isEdit: false, data: { id: null, name: '', bio: '', img: '', previewLink: '', codeLink: '', display_order: 0 } });
  const [skillModal, setSkillModal] = useState({ open: false, isEdit: false, data: { id: null, name: '', category: 'primary', icon_class: '', display_order: 0 } });
  
  useEffect(() => {
    // Clear any legacy persistent localStorage token and verify session token with backend.
    localStorage.removeItem('admin_token');
    const savedToken = sessionStorage.getItem(TOKEN_KEY);
    if (!savedToken) {
      setIsVerifying(false);
      return;
    }

    let cancelled = false;
    fetch('/api/auth/verify', {
      headers: { 'Authorization': `Bearer ${savedToken}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Invalid session');
        return res.json();
      })
      .then(() => {
        if (cancelled) return;
        setToken(savedToken);
        setIsLoggedIn(true);
      })
      .catch(() => {
        sessionStorage.removeItem(TOKEN_KEY);
        if (!cancelled) {
          setToken('');
          setIsLoggedIn(false);
        }
      })
      .finally(() => {
        if (!cancelled) setIsVerifying(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch admin-protected content when logged in
  useEffect(() => {
    if (isLoggedIn && token) {
      fetchData();
    }
  }, [isLoggedIn, token]);

  const fetchData = async () => {
    const headers = { 'Authorization': `Bearer ${token}` };
    
    // Load projects
    fetch('/api/projects')
      .then(res => res.json())
      .then(data => setProjects(data))
      .catch(err => console.error("Error loading projects:", err));

    // Load skills
    fetch('/api/skills')
      .then(res => res.json())
      .then(data => setSkills(data))
      .catch(err => console.error("Error loading skills:", err));

    // Load messages
    fetch('/api/contact', { headers })
      .then(res => {
        if (res.status === 401) {
          handleLogout();
          return [];
        }
        return res.json();
      })
      .then(data => setMessages(data))
      .catch(err => console.error("Error loading contact messages:", err));

    // Load active site update and visitor answers
    fetch('/api/admin/site-update', { headers })
      .then(res => {
        if (res.status === 401) {
          handleLogout();
          return null;
        }
        return res.json();
      })
      .then(data => {
        if (!data) return;
        setActiveUpdate(data.active_update || null);
        setUpdateResponses(Array.isArray(data.responses) ? data.responses : []);
      })
      .catch(err => console.error("Error loading site update:", err));

    // Load editable site content (Hero, About, Journey)
    fetch('/api/site-content')
      .then(res => res.json())
      .then(data => {
        if (data && typeof data === 'object') {
          setSiteContent(mergeSiteContent(data));
        }
      })
      .catch(err => console.error("Error loading site content:", err));

    // Load resume config
    fetch('/api/resume')
      .then(res => res.json())
      .then(data => {
        if (data && typeof data === 'object') {
          setResumeConfig(data);
          setResumeUrlInput(data.is_uploaded ? '' : (data.url || ''));
          setResumeNameInput(data.filename || 'Om_Shukla_Resume.pdf');
        }
      })
      .catch(err => console.error("Error loading resume config:", err));
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (isLoggingIn) return;
    setLoginError('');
    const username = loginForm.username.trim().toLowerCase();
    const password = loginForm.password;
    if (!username || !password) {
      setLoginError('Please enter username and password.');
      return;
    }

    setIsLoggingIn(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const rawText = await response.text();
      let data = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }
      if (response.ok && data.token) {
        sessionStorage.setItem(TOKEN_KEY, data.token);
        setToken(data.token);
        setIsLoggedIn(true);
        setLoginForm({ username: '', password: '' });
      } else {
        setLoginError(
          data.message ||
            (response.status >= 500
              ? `Auth server error (${response.status}). Please try again.`
              : 'Invalid admin credentials.')
        );
      }
    } catch {
      setLoginError('Unable to connect to auth server.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    sessionStorage.removeItem(TOKEN_KEY);
    setToken('');
    setIsLoggedIn(false);
    setMessages([]);
    setActiveUpdate(null);
    setUpdateResponses([]);
  };

  const handlePublishUpdate = async (e) => {
    e.preventDefault();
    const message = updateForm.message.trim();
    if (!message) {
      setUpdateFeedback({ type: 'error', text: 'Please enter an update message or question.' });
      return;
    }
    setUpdateFeedback({ type: '', text: '' });
    try {
      const res = await fetch('/api/admin/site-update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          message,
          update_type: updateForm.update_type,
        }),
      });
      if (guardUnauthorized(res)) return;
      const data = await res.json();
      if (res.ok) {
        setActiveUpdate(data.active_update || null);
        setUpdateForm({ message: '', update_type: updateForm.update_type });
        setUpdateFeedback({ type: 'success', text: 'Site update published! Visitors will see it now.' });
      } else {
        setUpdateFeedback({ type: 'error', text: data.message || 'Failed to publish update.' });
      }
    } catch {
      setUpdateFeedback({ type: 'error', text: 'Unable to reach server.' });
    }
  };

  const handleClearUpdate = async () => {
    setUpdateFeedback({ type: '', text: '' });
    try {
      const res = await fetch('/api/admin/site-update', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (guardUnauthorized(res)) return;
      if (res.ok) {
        setActiveUpdate(null);
        setUpdateFeedback({ type: 'success', text: 'Update removed! Your website is back to normal.' });
      }
    } catch {
      setUpdateFeedback({ type: 'error', text: 'Failed to remove update.' });
    }
  };

  const handleDeleteUpdateResponse = async (respId) => {
    try {
      const res = await fetch(`/api/admin/site-update/responses/${respId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (guardUnauthorized(res)) return;
      if (res.ok) {
        setUpdateResponses(prev => prev.filter(r => r.id !== respId));
      }
    } catch {
      console.error('Error deleting response');
    }
  };

  const guardUnauthorized = (res) => {
    if (res.status === 401) {
      handleLogout();
      return true;
    }
    return false;
  };

  // --- PROJECT ACTIONS ---
  const handleSaveProject = async (e) => {
    e.preventDefault();
    const url = projectModal.isEdit ? `/api/projects/${projectModal.data.id}` : '/api/projects';
    const method = projectModal.isEdit ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(projectModal.data)
      });
      if (guardUnauthorized(res)) return;
      if (res.ok) {
        setProjectModal({ open: false, isEdit: false, data: { id: null, name: '', bio: '', img: '', previewLink: '', codeLink: '', display_order: 0 } });
        fetchData();
      } else {
        alert("Failed to save project.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteProject = async (id) => {
    if (!window.confirm("Are you sure you want to delete this project?")) return;
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (guardUnauthorized(res)) return;
      if (res.ok) fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  // --- SKILL ACTIONS ---
  const handleSaveSkill = async (e) => {
    e.preventDefault();
    const url = skillModal.isEdit ? `/api/skills/${skillModal.data.id}` : '/api/skills';
    const method = skillModal.isEdit ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(skillModal.data)
      });
      if (guardUnauthorized(res)) return;
      if (res.ok) {
        setSkillModal({ open: false, isEdit: false, data: { id: null, name: '', category: 'primary', icon_class: '', display_order: 0 } });
        fetchData();
      } else {
        alert("Failed to save skill.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteSkill = async (id) => {
    if (!window.confirm("Are you sure you want to delete this skill?")) return;
    try {
      const res = await fetch(`/api/skills/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (guardUnauthorized(res)) return;
      if (res.ok) fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  // --- MESSAGE ACTIONS ---
  const handleMarkMessageRead = async (id, currentRead) => {
    try {
      const res = await fetch(`/api/contact/${id}/read`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ read: !currentRead })
      });
      if (guardUnauthorized(res)) return;
      if (res.ok) fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteMessage = async (id) => {
    if (!window.confirm("Delete this message?")) return;
    try {
      const res = await fetch(`/api/contact/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (guardUnauthorized(res)) return;
      if (res.ok) fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  if (isVerifying) {
    return (
      <div className="admin-login-container">
        <div className="glass-panel admin-login-card">
          <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>Verifying admin session...</p>
        </div>
      </div>
    );
  }

  // LOGIN SCREEN
  if (!isLoggedIn) {
    return (
      <div className="admin-login-container">
        <div className="glass-panel admin-login-card">
          <h2 style={{ textAlign: 'center', marginBottom: '24px' }}>Admin Portal</h2>
          <form onSubmit={handleLoginSubmit}>
            <div className="form-group">
              <label htmlFor="username">Username</label>
              <input
                type="email"
                id="username"
                autoComplete="username"
                className="form-control"
                placeholder="Username"
                value={loginForm.username}
                onChange={(e) => setLoginForm(prev => ({ ...prev, username: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                autoComplete="current-password"
                className="form-control"
                placeholder="Password"
                value={loginForm.password}
                onChange={(e) => setLoginForm(prev => ({ ...prev, password: e.target.value }))}
              />
            </div>
            <button type="submit" disabled={isLoggingIn} className="btn-primary" style={{ width: '100%', marginTop: '12px', justifyContent: 'center' }}>
              {isLoggingIn ? 'Signing In...' : 'Log In'}
            </button>
            {loginError && <div className="form-status error" style={{ marginTop: '12px' }}>{loginError}</div>}
          </form>
        </div>
      </div>
    );
  }

  // LOGGED-IN WORKSPACE
  return (
    <div className="section admin-dashboard">
      <div className="admin-header-row">
        <h2>Admin Management Dashboard</h2>
        <button onClick={handleLogout} className="btn-secondary" style={{ padding: '8px 16px' }}>
          <i className="fas fa-sign-out-alt" /> Log Out
        </button>
      </div>

      <div className="admin-nav">
        <button 
          className={`admin-nav-tab ${activeTab === 'projects' ? 'active' : ''}`}
          onClick={() => setActiveTab('projects')}
        >
          Projects ({projects.length})
        </button>
        <button 
          className={`admin-nav-tab ${activeTab === 'skills' ? 'active' : ''}`}
          onClick={() => setActiveTab('skills')}
        >
          Skills ({skills.length})
        </button>
        <button 
          className={`admin-nav-tab ${activeTab === 'messages' ? 'active' : ''}`}
          onClick={() => setActiveTab('messages')}
        >
          Messages ({messages.length})
        </button>
        <button 
          className={`admin-nav-tab ${activeTab === 'updates' ? 'active' : ''}`}
          onClick={() => setActiveTab('updates')}
        >
          Add a Update {activeUpdate ? '● Live' : ''} ({updateResponses.length})
        </button>
        <button 
          className={`admin-nav-tab ${activeTab === 'content' ? 'active' : ''}`}
          onClick={() => setActiveTab('content')}
        >
          Site Content
        </button>
        <button 
          className={`admin-nav-tab ${activeTab === 'resume' ? 'active' : ''}`}
          onClick={() => setActiveTab('resume')}
        >
          Resume {resumeConfig.has_pdf ? '● PDF' : ''}
        </button>
      </div>

      {/* PROJECTS MANAGEMENT */}
      {activeTab === 'projects' && (
        <div>
          <div className="admin-header-row">
            <h3>Projects Showcase</h3>
            <button 
              className="btn-primary"
              onClick={() => setProjectModal({ 
                open: true, 
                isEdit: false, 
                data: { id: null, name: '', bio: '', img: '', previewLink: '', codeLink: '', display_order: projects.length + 1 } 
              })}
            >
              <i className="fas fa-plus" /> Add Project
            </button>
          </div>

          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Image</th>
                  <th>Project Name</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map(p => (
                  <tr key={p.id}>
                    <td>{p.display_order}</td>
                    <td>
                      <img src={p.img} alt={p.name} style={{ width: '48px', height: '32px', objectFit: 'cover', borderRadius: '4px' }} />
                    </td>
                    <td style={{ fontWeight: '500' }}>{p.name}</td>
                    <td style={{ color: 'var(--text-secondary)', maxMask: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.bio}</td>
                    <td>
                      <div className="admin-actions">
                        <button 
                          className="btn-action edit"
                          onClick={() => setProjectModal({ open: true, isEdit: true, data: p })}
                        >
                          <i className="fas fa-pencil-alt" />
                        </button>
                        <button 
                          className="btn-action delete"
                          onClick={() => handleDeleteProject(p.id)}
                        >
                          <i className="fas fa-trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {projects.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>No projects in database.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SKILLS MANAGEMENT */}
      {activeTab === 'skills' && (
        <div>
          <div className="admin-header-row">
            <h3>Technical Capabilities</h3>
            <button 
              className="btn-primary"
              onClick={() => setSkillModal({ 
                open: true, 
                isEdit: false, 
                data: { id: null, name: '', category: 'primary', icon_class: 'fas fa-code', display_order: skills.length + 1 } 
              })}
            >
              <i className="fas fa-plus" /> Add Skill
            </button>
          </div>

          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Icon</th>
                  <th>Skill Name</th>
                  <th>Category</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {skills.map(s => (
                  <tr key={s.id}>
                    <td>{s.display_order}</td>
                    <td><i className={s.icon_class} style={{ fontSize: '18px', color: 'var(--accent)' }} /></td>
                    <td style={{ fontWeight: '500' }}>{s.name}</td>
                    <td style={{ textTransform: 'capitalize' }}>{s.category}</td>
                    <td>
                      <div className="admin-actions">
                        <button 
                          className="btn-action edit"
                          onClick={() => setSkillModal({ open: true, isEdit: true, data: s })}
                        >
                          <i className="fas fa-pencil-alt" />
                        </button>
                        <button 
                          className="btn-action delete"
                          onClick={() => handleDeleteSkill(s.id)}
                        >
                          <i className="fas fa-trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {skills.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>No skills in database.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* INBOX MESSAGES */}
      {activeTab === 'messages' && (
        <div>
          <h3 style={{ marginBottom: '20px' }}>Contact Queries</h3>
          
          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>From</th>
                  <th>Email</th>
                  <th>Message</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {messages.map(m => (
                  <tr key={m.id} style={{ opacity: m.read ? 0.7 : 1 }}>
                    <td>
                      <span 
                        style={{ 
                          display: 'inline-block', 
                          padding: '4px 8px', 
                          fontSize: '11px', 
                          fontWeight: '600', 
                          borderRadius: '4px',
                          backgroundColor: m.read ? 'var(--border-color)' : 'var(--accent-light)',
                          color: m.read ? 'var(--text-secondary)' : 'var(--accent)'
                        }}
                      >
                        {m.read ? 'READ' : 'NEW'}
                      </span>
                    </td>
                    <td style={{ fontWeight: '500' }}>{m.name}</td>
                    <td><a href={`mailto:${m.email}`} style={{ color: 'var(--accent)' }}>{m.email}</a></td>
                    <td style={{ maxWidth: '400px', whiteSpace: 'normal', wordBreak: 'break-word' }}>{m.message}</td>
                    <td>
                      <div className="admin-actions">
                        <button 
                          className="btn-action edit"
                          title="Toggle Read"
                          onClick={() => handleMarkMessageRead(m.id, m.read)}
                        >
                          <i className={m.read ? "fas fa-envelope-open" : "fas fa-envelope"} />
                        </button>
                        <button 
                          className="btn-action delete"
                          onClick={() => handleDeleteMessage(m.id)}
                        >
                          <i className="fas fa-trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {messages.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>No queries received yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SITE UPDATE & VISITOR ANSWERS MANAGEMENT */}
      {activeTab === 'updates' && (
        <div className="admin-updates-tab">
          <div className="admin-header-row">
            <h3>Site Update / Notice / Question</h3>
            {activeUpdate && (
              <button
                type="button"
                className="admin-remove-update-btn"
                onClick={handleClearUpdate}
              >
                <i className="fas fa-times-circle" /> Remove Update (Restore Site)
              </button>
            )}
          </div>

          {activeUpdate ? (
            <div className="glass-panel admin-active-update-card">
              <div className="admin-active-update-card__meta">
                <span className="admin-update-live-pill">LIVE ON SITE</span>
                <span className="admin-update-type-pill">
                  {activeUpdate.update_type === 'blocking'
                    ? '1. Blocking Screen (Wait Only)'
                    : activeUpdate.update_type === 'dismissible'
                    ? '2. Closable Notice Popup'
                    : '3. Question + Answer Input'}
                </span>
              </div>
              <p className="admin-active-update-card__msg">{activeUpdate.message}</p>
            </div>
          ) : (
            <div className="glass-panel admin-active-update-card admin-active-update-card--idle">
              <span>No active update right now. Your website is displaying normally.</span>
            </div>
          )}

          <form className="glass-panel admin-update-form" onSubmit={handlePublishUpdate}>
            <div className="form-group">
              <label>Update Message / Question</label>
              <textarea
                className="form-control"
                rows={3}
                required
                placeholder="e.g. Updating website please wait"
                value={updateForm.message}
                onChange={(e) => setUpdateForm((prev) => ({ ...prev, message: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label>Message Type</label>
              <div className="admin-update-types">
                {[
                  {
                    value: 'blocking',
                    icon: 'fa-lock',
                    title: '1. Wait-Only Blocking Screen',
                    desc: 'Shows only this message in full screen. Visitors cannot close it and can only wait.',
                  },
                  {
                    value: 'dismissible',
                    icon: 'fa-window-close',
                    title: '2. Closable Notice Popup',
                    desc: 'Opens a clean notice popup that visitors can close to continue browsing.',
                  },
                  {
                    value: 'question',
                    icon: 'fa-comment-dots',
                    title: '3. Question + Answer Box',
                    desc: 'Shows a mandatory question with an input field; visitor answers appear right below.',
                  },
                ].map((opt) => (
                  <label
                    key={opt.value}
                    className={`admin-update-type-card${updateForm.update_type === opt.value ? ' is-selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="update_type"
                      value={opt.value}
                      checked={updateForm.update_type === opt.value}
                      onChange={(e) => setUpdateForm((prev) => ({ ...prev, update_type: e.target.value }))}
                    />
                    <div className="admin-update-type-card__title">
                      <i className={`fas ${opt.icon}`} aria-hidden="true" />
                      <span>{opt.title}</span>
                    </div>
                    <p className="admin-update-type-card__desc">{opt.desc}</p>
                  </label>
                ))}
              </div>
            </div>

            {updateFeedback.text && (
              <div className={`admin-update-feedback ${updateFeedback.type === 'error' ? 'is-error' : 'is-success'}`}>
                {updateFeedback.text}
              </div>
            )}

            <button type="submit" className="btn-primary">
              <i className="fas fa-paper-plane" /> Publish Update
            </button>
          </form>

          <div className="admin-header-row" style={{ marginTop: '36px' }}>
            <h3>Visitor Answers ({updateResponses.length})</h3>
            <button type="button" className="btn-secondary" style={{ padding: '8px 14px' }} onClick={fetchData}>
              <i className="fas fa-sync-alt" /> Refresh
            </button>
          </div>

          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Visitor</th>
                  <th>Question</th>
                  <th>Answer</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {updateResponses.map((r) => (
                  <tr key={r.id}>
                    <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)', fontSize: '12px' }}>
                      {r.created_at ? new Date(r.created_at).toLocaleString() : '—'}
                    </td>
                    <td style={{ fontWeight: 500 }}>{r.responder_name || 'Anonymous'}</td>
                    <td style={{ color: 'var(--text-secondary)', maxWidth: '240px' }}>{r.question_text || '—'}</td>
                    <td style={{ maxWidth: '380px', whiteSpace: 'normal', wordBreak: 'break-word' }}>{r.answer}</td>
                    <td>
                      <button
                        type="button"
                        className="btn-action delete"
                        onClick={() => handleDeleteUpdateResponse(r.id)}
                      >
                        <i className="fas fa-trash" />
                      </button>
                    </td>
                  </tr>
                ))}
                {updateResponses.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>
                      No answers submitted yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SITE CONTENT EDITOR (HERO, ABOUT, JOURNEY) */}
      {activeTab === 'content' && (
        <div className="admin-content-editor">
          <div className="admin-header-row">
            <div>
              <h2>Site Content Editor</h2>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Edit Hero, About Me, and Professional Journey text shown on your portfolio.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={async () => {
                  if (!window.confirm('Reset Hero, About, and Journey text back to defaults?')) return;
                  setContentFeedback({ type: '', text: '' });
                  try {
                    const res = await fetch('/api/admin/site-content/reset', {
                      method: 'POST',
                      headers: { Authorization: `Bearer ${token}` },
                    });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.message || 'Reset failed');
                    setSiteContent(mergeSiteContent(data.content));
                    setContentFeedback({ type: 'success', text: 'Site content reset to defaults!' });
                  } catch (err) {
                    setContentFeedback({ type: 'error', text: err.message });
                  }
                }}
              >
                Reset Defaults
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={savingContent}
                onClick={async () => {
                  setSavingContent(true);
                  setContentFeedback({ type: '', text: '' });
                  try {
                    const res = await fetch('/api/admin/site-content', {
                      method: 'PUT',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                      },
                      body: JSON.stringify(siteContent),
                    });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.message || 'Save failed');
                    setSiteContent(mergeSiteContent(data.content));
                    setContentFeedback({ type: 'success', text: 'Site content saved! Reload your portfolio to see updates.' });
                  } catch (err) {
                    setContentFeedback({ type: 'error', text: err.message });
                  } finally {
                    setSavingContent(false);
                  }
                }}
              >
                <i className="fas fa-save" /> {savingContent ? 'Saving...' : 'Save Site Content'}
              </button>
            </div>
          </div>

          {contentFeedback.text && (
            <div className={`admin-update-feedback ${contentFeedback.type === 'error' ? 'is-error' : 'is-success'}`} style={{ marginBottom: '20px' }}>
              {contentFeedback.text}
            </div>
          )}

          {/* HERO SECTION */}
          <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px' }}>
            <h3 style={{ marginBottom: '16px', fontSize: '18px' }}>1. Hero Section</h3>
            <div className="form-group">
              <label>Big Background Wordmark</label>
              <input
                type="text"
                className="form-control"
                value={siteContent.hero.wordmark}
                onChange={(e) => setSiteContent((prev) => ({ ...prev, hero: { ...prev.hero, wordmark: e.target.value } }))}
              />
            </div>
            <div className="form-group">
              <label>Kicker (Small Blue Name)</label>
              <input
                type="text"
                className="form-control"
                value={siteContent.hero.kicker}
                onChange={(e) => setSiteContent((prev) => ({ ...prev, hero: { ...prev.hero, kicker: e.target.value } }))}
              />
            </div>
            <div className="form-group">
              <label>Main Headline</label>
              <input
                type="text"
                className="form-control"
                value={siteContent.hero.title}
                onChange={(e) => setSiteContent((prev) => ({ ...prev, hero: { ...prev.hero, title: e.target.value } }))}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Hero Description</label>
              <textarea
                className="form-control"
                rows="3"
                value={siteContent.hero.desc}
                onChange={(e) => setSiteContent((prev) => ({ ...prev, hero: { ...prev.hero, desc: e.target.value } }))}
              />
            </div>
          </div>

          {/* ABOUT SECTION */}
          <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px' }}>
            <h3 style={{ marginBottom: '16px', fontSize: '18px' }}>2. About Me Section</h3>
            <div className="form-group">
              <label>Lead Statement (Left Column)</label>
              <textarea
                className="form-control"
                rows="2"
                value={siteContent.about.lead}
                onChange={(e) => setSiteContent((prev) => ({ ...prev, about: { ...prev.about, lead: e.target.value } }))}
              />
            </div>
            <div className="form-group">
              <label>Location</label>
              <input
                type="text"
                className="form-control"
                value={siteContent.about.location}
                onChange={(e) => setSiteContent((prev) => ({ ...prev, about: { ...prev.about, location: e.target.value } }))}
              />
            </div>
            <div className="form-group">
              <label>Paragraph 1 (Right Column)</label>
              <textarea
                className="form-control"
                rows="3"
                value={siteContent.about.paragraph1}
                onChange={(e) => setSiteContent((prev) => ({ ...prev, about: { ...prev.about, paragraph1: e.target.value } }))}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Paragraph 2 (Right Column)</label>
              <textarea
                className="form-control"
                rows="3"
                value={siteContent.about.paragraph2}
                onChange={(e) => setSiteContent((prev) => ({ ...prev, about: { ...prev.about, paragraph2: e.target.value } }))}
              />
            </div>
          </div>

          {/* PROFESSIONAL JOURNEY SECTION */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div className="admin-header-row" style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', margin: 0 }}>3. Professional Journey ({siteContent.journey.length})</h3>
              <button
                type="button"
                className="btn-secondary"
                onClick={() =>
                  setSiteContent((prev) => ({
                    ...prev,
                    journey: [
                      ...prev.journey,
                      {
                        id: `entry-${Date.now()}`,
                        date: '2026 — Present',
                        year: '26',
                        title: 'New Role Title',
                        org: 'Company / Organization',
                        desc: 'Describe your role and key achievements.',
                      },
                    ],
                  }))
                }
              >
                <i className="fas fa-plus" /> Add Journey Entry
              </button>
            </div>

            {siteContent.journey.map((entry, idx) => (
              <div
                key={entry.id || idx}
                style={{
                  padding: '16px',
                  marginBottom: '16px',
                  borderRadius: '12px',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  background: 'rgba(255, 255, 255, 0.02)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <strong style={{ fontSize: '14px', color: 'var(--accent)' }}>Entry #{idx + 1}</strong>
                  {siteContent.journey.length > 1 && (
                    <button
                      type="button"
                      className="btn-danger"
                      style={{ padding: '5px 10px', fontSize: '12px' }}
                      onClick={() =>
                        setSiteContent((prev) => ({
                          ...prev,
                          journey: prev.journey.filter((_, jIdx) => jIdx !== idx),
                        }))
                      }
                    >
                      <i className="fas fa-trash" /> Remove
                    </button>
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Date Range</label>
                    <input
                      type="text"
                      className="form-control"
                      value={entry.date}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSiteContent((prev) => ({
                          ...prev,
                          journey: prev.journey.map((item, jIdx) => (jIdx === idx ? { ...item, date: val } : item)),
                        }));
                      }}
                    />
                  </div>
                  <div className="form-group">
                    <label>Year Watermark</label>
                    <input
                      type="text"
                      className="form-control"
                      maxLength={6}
                      value={entry.year}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSiteContent((prev) => ({
                          ...prev,
                          journey: prev.journey.map((item, jIdx) => (jIdx === idx ? { ...item, year: val } : item)),
                        }));
                      }}
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Role / Title</label>
                    <input
                      type="text"
                      className="form-control"
                      value={entry.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSiteContent((prev) => ({
                          ...prev,
                          journey: prev.journey.map((item, jIdx) => (jIdx === idx ? { ...item, title: val } : item)),
                        }));
                      }}
                    />
                  </div>
                  <div className="form-group">
                    <label>Company / Organization</label>
                    <input
                      type="text"
                      className="form-control"
                      value={entry.org}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSiteContent((prev) => ({
                          ...prev,
                          journey: prev.journey.map((item, jIdx) => (jIdx === idx ? { ...item, org: val } : item)),
                        }));
                      }}
                    />
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Description</label>
                  <textarea
                    className="form-control"
                    rows="2"
                    value={entry.desc}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSiteContent((prev) => ({
                        ...prev,
                        journey: prev.journey.map((item, jIdx) => (jIdx === idx ? { ...item, desc: val } : item)),
                      }));
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* RESUME MANAGEMENT */}
      {activeTab === 'resume' && (
        <div className="admin-resume-manager">
          <div className="admin-header-row">
            <div>
              <h2>Resume Manager</h2>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Upload a PDF resume or paste a Google Drive / direct PDF URL. When none is set, a live ATS resume is generated from your portfolio.
              </p>
            </div>
            {resumeConfig.has_pdf && (
              <button
                type="button"
                className="btn-danger"
                onClick={async () => {
                  if (!window.confirm('Remove custom PDF and switch back to Live ATS Resume?')) return;
                  setResumeFeedback({ type: '', text: '' });
                  try {
                    const res = await fetch('/api/admin/resume', {
                      method: 'DELETE',
                      headers: { Authorization: `Bearer ${token}` },
                    });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.message || 'Failed to remove resume');
                    setResumeConfig({ has_pdf: false, url: '', filename: 'Om_Shukla_Resume.pdf', is_uploaded: false });
                    setResumeUrlInput('');
                    setResumeFeedback({ type: 'success', text: data.message });
                  } catch (err) {
                    setResumeFeedback({ type: 'error', text: err.message });
                  }
                }}
              >
                <i className="fas fa-trash" /> Remove Custom PDF
              </button>
            )}
          </div>

          {resumeFeedback.text && (
            <div className={`admin-update-feedback ${resumeFeedback.type === 'error' ? 'is-error' : 'is-success'}`} style={{ marginBottom: '20px' }}>
              {resumeFeedback.text}
            </div>
          )}

          <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px' }}>
            <h3 style={{ marginBottom: '12px', fontSize: '18px' }}>Current Status</h3>
            {resumeConfig.has_pdf ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <span style={{ color: '#10b981', fontWeight: 600 }}>● Active PDF: </span>
                  <span>{resumeConfig.filename}</span>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)', marginLeft: '8px' }}>
                    ({resumeConfig.is_uploaded ? 'Uploaded File' : 'External Link'})
                  </span>
                </div>
                <a href={resumeConfig.url} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                  <i className="fas fa-external-link-alt" /> Preview PDF
                </a>
              </div>
            ) : (
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                No custom PDF uploaded yet. Visitors currently see the auto-generated Live ATS Resume View (with Print / Save PDF).
              </p>
            )}
          </div>

          <div className="glass-panel" style={{ padding: '24px', marginBottom: '24px' }}>
            <h3 style={{ marginBottom: '12px', fontSize: '18px' }}>Option A: Upload PDF File (max 8 MB)</h3>
            <input
              type="file"
              accept=".pdf,application/pdf"
              disabled={uploadingResume}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setUploadingResume(true);
                setResumeFeedback({ type: '', text: '' });
                try {
                  const fd = new FormData();
                  fd.append('file', file);
                  const res = await fetch('/api/admin/resume/upload', {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${token}` },
                    body: fd,
                  });
                  const data = await res.json();
                  if (!res.ok) throw new Error(data.message || 'Upload failed');
                  setResumeConfig(data.resume);
                  setResumeNameInput(data.resume.filename);
                  setResumeUrlInput('');
                  setResumeFeedback({ type: 'success', text: data.message });
                } catch (err) {
                  setResumeFeedback({ type: 'error', text: err.message });
                } finally {
                  setUploadingResume(false);
                  e.target.value = '';
                }
              }}
            />
          </div>

          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ marginBottom: '12px', fontSize: '18px' }}>Option B: External PDF / Google Drive Link</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setResumeFeedback({ type: '', text: '' });
                try {
                  const res = await fetch('/api/admin/resume', {
                    method: 'PUT',
                    headers: {
                      'Content-Type': 'application/json',
                      Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ url: resumeUrlInput, filename: resumeNameInput }),
                  });
                  const data = await res.json();
                  if (!res.ok) throw new Error(data.message || 'Save failed');
                  setResumeConfig(data.resume);
                  setResumeFeedback({ type: 'success', text: data.message });
                } catch (err) {
                  setResumeFeedback({ type: 'error', text: err.message });
                }
              }}
            >
              <div className="form-group">
                <label>Resume URL</label>
                <input
                  type="url"
                  className="form-control"
                  placeholder="https://drive.google.com/file/d/.../view"
                  value={resumeUrlInput}
                  onChange={(e) => setResumeUrlInput(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Display Filename</label>
                <input
                  type="text"
                  className="form-control"
                  value={resumeNameInput}
                  onChange={(e) => setResumeNameInput(e.target.value)}
                />
              </div>
              <button type="submit" className="btn-primary">
                <i className="fas fa-link" /> Save Resume Link
              </button>
            </form>
          </div>
        </div>
      )}

      {/* PROJECT MODAL */}
      {projectModal.open && (
        <div className="admin-modal-overlay">
          <div className="glass-panel admin-modal">
            <h3 className="admin-modal-title">{projectModal.isEdit ? 'Modify Project' : 'Create Project'}</h3>
            <form onSubmit={handleSaveProject}>
              <div className="form-group">
                <label>Project Name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required
                  value={projectModal.data.name}
                  onChange={(e) => setProjectModal(prev => ({ ...prev, data: { ...prev.data, name: e.target.value } }))}
                />
              </div>
              <div className="form-group">
                <label>Short Description (Bio)</label>
                <textarea 
                  className="form-control" 
                  required
                  value={projectModal.data.bio}
                  onChange={(e) => setProjectModal(prev => ({ ...prev, data: { ...prev.data, bio: e.target.value } }))}
                />
              </div>
              <div className="form-group">
                <label>Image URL</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required
                  placeholder="https://unsplash.com/..."
                  value={projectModal.data.img}
                  onChange={(e) => setProjectModal(prev => ({ ...prev, data: { ...prev.data, img: e.target.value } }))}
                />
              </div>
              <div className="form-group">
                <label>Live Preview Link</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="#"
                  value={projectModal.data.previewLink || ''}
                  onChange={(e) => setProjectModal(prev => ({ ...prev, data: { ...prev.data, previewLink: e.target.value } }))}
                />
              </div>
              <div className="form-group">
                <label>Source Code Link</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="https://github.com/..."
                  value={projectModal.data.codeLink || ''}
                  onChange={(e) => setProjectModal(prev => ({ ...prev, data: { ...prev.data, codeLink: e.target.value } }))}
                />
              </div>
              <div className="form-group">
                <label>Display Order</label>
                <input 
                  type="number" 
                  className="form-control" 
                  required
                  value={projectModal.data.display_order}
                  onChange={(e) => setProjectModal(prev => ({ ...prev, data: { ...prev.data, display_order: parseInt(e.target.value) || 0 } }))}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setProjectModal(prev => ({ ...prev, open: false }))}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SKILL MODAL */}
      {skillModal.open && (
        <div className="admin-modal-overlay">
          <div className="glass-panel admin-modal">
            <h3 className="admin-modal-title">{skillModal.isEdit ? 'Modify Skill' : 'Create Skill'}</h3>
            <form onSubmit={handleSaveSkill}>
              <div className="form-group">
                <label>Skill Name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required
                  placeholder="React"
                  value={skillModal.data.name}
                  onChange={(e) => setSkillModal(prev => ({ ...prev, data: { ...prev.data, name: e.target.value } }))}
                />
              </div>
              <div className="form-group">
                <label>Category</label>
                <select 
                  className="form-control"
                  value={skillModal.data.category}
                  onChange={(e) => setSkillModal(prev => ({ ...prev, data: { ...prev.data, category: e.target.value } }))}
                >
                  <option value="primary">Primary Skills</option>
                  <option value="secondary">Secondary Skills</option>
                  <option value="strength">Strengths</option>
                </select>
              </div>
              <div className="form-group">
                <label>Icon CSS Class (FontAwesome)</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="fab fa-react"
                  value={skillModal.data.icon_class}
                  onChange={(e) => setSkillModal(prev => ({ ...prev, data: { ...prev.data, icon_class: e.target.value } }))}
                />
              </div>
              <div className="form-group">
                <label>Display Order</label>
                <input 
                  type="number" 
                  className="form-control" 
                  required
                  value={skillModal.data.display_order}
                  onChange={(e) => setSkillModal(prev => ({ ...prev, data: { ...prev.data, display_order: parseInt(e.target.value) || 0 } }))}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setSkillModal(prev => ({ ...prev, open: false }))}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Skill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
