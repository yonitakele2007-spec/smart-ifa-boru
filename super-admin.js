/* ==========================================================================
   System Three: Super Admin Dashboard (Vanilla ES6+ JavaScript)
   Ifa Boru Dima Secondary School — Developed by Problem Solvers Team
   ========================================================================== */

(function () {
  'use strict';

  const P = window.IBDPlatform;
  const rootEl = document.getElementById('superadmin-app');

  const STATE = {
    view: 'dashboard',
    sidebarOpen: false,
    activitySearch: '',
    activityCategory: 'ALL',
    activityRole: 'ALL',
  };

  function getAdminSession() {
    try {
      const raw = sessionStorage.getItem(P.KEYS.ADMIN_SESSION);
      if (!raw) return null;
      const cfg = P.getConfig();
      if (!cfg.superAdminUsername || !cfg.superAdminPasscode) {
        sessionStorage.removeItem(P.KEYS.ADMIN_SESSION);
        return null;
      }
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function setAdminSession(session) {
    if (session) {
      sessionStorage.setItem(P.KEYS.ADMIN_SESSION, JSON.stringify(session));
    } else {
      sessionStorage.removeItem(P.KEYS.ADMIN_SESSION);
    }
  }

  // ========================================================================
  // Secure Super Admin Login Gate
  // ========================================================================

  function renderAdminLogin() {
    const config = P.getConfig();
    const needsSetup = !config.superAdminUsername || !config.superAdminPasscode;

    if (needsSetup) {
      rootEl.innerHTML = `
        <div class="gate-screen">
          <div class="gate-card">
            <div class="gate-header">
              <div style="display:flex; align-items:center; gap:12px;">
                ${P.renderCrestSVG(36)}
                <div>
                  <h1 style="font-size:1.25rem;">Ifa Boru Dima Secondary School</h1>
                  <p class="form-hint">Super Admin Console — Set Credentials</p>
                </div>
              </div>
              <p style="font-size:0.875rem; color:var(--text-secondary);">
                No Super Admin username or password is set. Create new Super Admin login credentials to access the governance console.
              </p>
            </div>

            <form id="sa-reinit-form" class="form-grid" style="grid-template-columns:1fr;">
              <div class="form-field">
                <label class="form-label" for="sa-new-user">New Super Admin Username</label>
                <input class="input" id="sa-new-user" required placeholder="e.g. superadmin" />
              </div>
              <div class="form-field">
                <label class="form-label" for="sa-new-pass">New Super Admin Password</label>
                <input class="input" type="password" id="sa-new-pass" required minlength="4" placeholder="Create password" />
              </div>
              <button type="submit" class="btn btn-primary" style="width:100%;">Save Credentials &amp; Sign In</button>
            </form>

            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:20px; padding-top:16px; border-top:1px solid var(--border-hairline); font-size:0.8125rem;">
              <a href="school%20management%20system.html">School Management System</a>
              <a href="student%20study%20system.html">Student Study System</a>
            </div>
            <p class="form-hint" style="margin-top:12px;">Developed by Problem Solvers Team</p>
          </div>
        </div>
      `;

      document.getElementById('sa-reinit-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const username = document.getElementById('sa-new-user').value.trim();
        const passcode = document.getElementById('sa-new-pass').value;
        const cfg = P.getConfig();
        cfg.superAdminUsername = username;
        cfg.superAdminPasscode = passcode;
        cfg.superAdminConfigured = true;
        P.saveConfig(cfg, 'super_admin_reinitialized');
        setAdminSession({ username, role: 'Super Admin', signedInAt: new Date().toISOString() });
        P.logActivity({
          description: 'Configured new Super Admin login credentials',
          userName: username,
          userRole: 'Super Admin',
          category: 'Security Policy',
          portal: 'Super Admin Dashboard',
        });
        P.showToast('Super Admin credentials configured.', 'success');
        renderApp();
      });
      return;
    }

    rootEl.innerHTML = `
      <div class="gate-screen">
        <div class="gate-card">
          <div class="gate-header">
            <div style="display:flex; align-items:center; gap:12px;">
              ${P.renderCrestSVG(36)}
              <div>
                <h1 style="font-size:1.25rem;">Ifa Boru Dima Secondary School</h1>
                <p class="form-hint">Super Admin Governance Console</p>
              </div>
            </div>
            <p style="font-size:0.875rem; color:var(--text-secondary);">
              Highest-authority administrative login for system service controls, security policies, user governance, and centralized activity auditing.
            </p>
          </div>

          ${
            !config.superAdminConfigured
              ? `
            <div class="notice-box" style="margin-bottom:16px;">
              <div>
                <strong>Initial Super Admin Access</strong>
                <p class="form-hint" style="margin-top:4px;">
                  Initial Username: <span class="font-mono">${P.escapeHTML(config.superAdminUsername)}</span> · Initial Passcode: <span class="font-mono">${P.escapeHTML(config.superAdminPasscode)}</span>
                  <br />Update these credentials in User Account Management after signing in.
                </p>
              </div>
            </div>
          `
              : ''
          }

          <form id="sa-login-form" class="form-grid" style="grid-template-columns:1fr;">
            <div class="form-field">
              <label class="form-label" for="sa-user">Super Admin Username</label>
              <input class="input" id="sa-user" required autocomplete="username" placeholder="Enter Super Admin username" />
            </div>
            <div class="form-field">
              <label class="form-label" for="sa-pass">Super Admin Password</label>
              <input class="input" type="password" id="sa-pass" required autocomplete="current-password" placeholder="Enter Super Admin password" />
            </div>
            <div id="sa-login-err" class="form-hint status-danger hidden"></div>
            <button type="submit" class="btn btn-primary" style="width:100%;">Authenticate as Super Admin</button>
          </form>

          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:20px; padding-top:16px; border-top:1px solid var(--border-hairline); font-size:0.8125rem;">
            <a href="school%20management%20system.html">School Management System</a>
            <a href="student%20study%20system.html">Student Study System</a>
          </div>
          <p class="form-hint" style="margin-top:12px;">Developed by Problem Solvers Team</p>
        </div>
      </div>
    `;

    document.getElementById('sa-login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const username = document.getElementById('sa-user').value.trim();
      const passcode = document.getElementById('sa-pass').value;
      const err = document.getElementById('sa-login-err');
      const cfg = P.getConfig();

      if (cfg.superAdminUsername && cfg.superAdminPasscode && username === cfg.superAdminUsername && passcode === cfg.superAdminPasscode) {
        setAdminSession({ username, role: 'Super Admin', signedInAt: new Date().toISOString() });
        P.logActivity({
          description: 'Super Admin signed into governance console',
          userName: username,
          userRole: 'Super Admin',
          category: 'Authentication',
          portal: 'Super Admin Dashboard',
        });
        renderApp();
      } else {
        err.textContent = 'Invalid Super Admin credentials.';
        err.classList.remove('hidden');
      }
    });
  }

  // ========================================================================
  // Navigation & Shell
  // ========================================================================

  const NAV_GROUPS = [
    {
      title: 'Executive Overview',
      items: [
        { id: 'dashboard', label: 'Main Dashboard' },
        { id: 'activities', label: 'Centralized Activity Log' },
      ],
    },
    {
      title: 'Platform Monitoring',
      items: [
        { id: 'exam-monitor', label: 'Official & Practice Exams' },
        { id: 'video-monitor', label: 'Video Tutorials Monitor' },
        { id: 'people-monitor', label: 'Student & Teacher Monitor' },
      ],
    },
    {
      title: 'Governance & Security',
      items: [
        { id: 'service-controls', label: 'System Service Controls' },
        { id: 'security', label: 'Security & Restrictions' },
        { id: 'accounts', label: 'User Account Management' },
        { id: 'config', label: 'Platform Configuration' },
      ],
    },
  ];

  function getNavIcon(id) {
    const map = {
      dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',
      activities: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
      'exam-monitor': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
      'video-monitor': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>',
      'people-monitor': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/></svg>',
      'service-controls': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>',
      security: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
      accounts: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
      config: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    };
    return map[id] || map.dashboard;
  }

  function getViewLabel(viewId) {
    for (const g of NAV_GROUPS) {
      const found = g.items.find((i) => i.id === viewId);
      if (found) return found.label;
    }
    return 'Main Dashboard';
  }

  function renderApp() {
    const session = getAdminSession();
    if (!session) {
      renderAdminLogin();
      return;
    }

    const data = P.getData();
    const config = P.getConfig();
    const activities = P.getActivities();
    const officialExams = P.getOfficialExams('super_admin');
    const theme = document.documentElement.getAttribute('data-theme') || 'light';

    const counts = {
      activities: activities.length,
      'exam-monitor': officialExams.length + data.practiceExams.length,
      'video-monitor': data.videoTutorials.length,
    };

    const navHTML = NAV_GROUPS.map(
      (g) => `
      <div>
        <div class="nav-group-title">${P.escapeHTML(g.title)}</div>
        <div class="nav-list">
          ${g.items
            .map(
              (item) => `
            <button type="button" class="nav-item ${STATE.view === item.id ? 'active' : ''}" data-sa-nav="${item.id}">
              ${getNavIcon(item.id)}
              <span>${P.escapeHTML(item.label)}</span>
              ${counts[item.id] !== undefined ? `<span class="nav-count">${counts[item.id]}</span>` : ''}
            </button>
          `
            )
            .join('')}
        </div>
      </div>
    `
    ).join('');

    rootEl.innerHTML = `
      <div class="app-shell">
        <div class="sidebar-scrim ${STATE.sidebarOpen ? 'open' : ''}" id="sa-sidebar-scrim"></div>
        <aside class="sidebar ${STATE.sidebarOpen ? 'open' : ''}" aria-label="Super Admin Navigation">
          <div class="sidebar-brand">
            <div class="sidebar-crest">${P.renderCrestSVG(24)}</div>
            <div class="sidebar-brand-text">
              <div class="sidebar-school-name">${P.escapeHTML(config.schoolName)}</div>
              <div class="sidebar-portal-label">Super Admin Console</div>
            </div>
          </div>

          <nav class="sidebar-nav">${navHTML}</nav>

          <div class="sidebar-footer">
            <div class="portal-links">
              <a class="portal-link" href="school%20management%20system.html">
                <span>School Management System</span>
                <span>&rarr;</span>
              </a>
              <a class="portal-link" href="student%20study%20system.html">
                <span>Student Study System</span>
                <span>&rarr;</span>
              </a>
            </div>
            <div class="credit-line">
              <strong>Developed by Problem Solvers Team</strong>
            </div>
          </div>
        </aside>

        <div class="main-wrap">
          <header class="topbar">
            <div class="topbar-left">
              <button type="button" class="mobile-menu-btn" id="sa-menu-btn" aria-label="Open menu">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
              </button>
              <div class="topbar-title-group">
                <div class="topbar-breadcrumb">${P.escapeHTML(getViewLabel(STATE.view))}</div>
              </div>
            </div>

            <div class="topbar-actions">
              <span class="meta-line" style="margin-right:6px;">
                <span>${P.escapeHTML(session.username)}</span>
                <span aria-hidden="true">·</span>
                <span>Super Admin</span>
              </span>
              <button type="button" class="icon-btn" id="sa-theme-btn" title="Toggle theme" aria-label="Toggle theme">
                ${theme === 'dark' ? '☀' : '☾'}
              </button>
              <button type="button" class="btn btn-sm" id="sa-logout-btn">Sign Out</button>
            </div>
          </header>

          <main class="main-content" id="sa-main-view"></main>
        </div>
      </div>
    `;

    bindShellEvents();
    renderView(data, config, activities, officialExams, session);
  }

  function bindShellEvents() {
    document.querySelectorAll('[data-sa-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.view = btn.getAttribute('data-sa-nav');
        STATE.sidebarOpen = false;
        renderApp();
      });
    });

    const menuBtn = document.getElementById('sa-menu-btn');
    const scrim = document.getElementById('sa-sidebar-scrim');
    if (menuBtn) {
      menuBtn.addEventListener('click', () => {
        STATE.sidebarOpen = !STATE.sidebarOpen;
        renderApp();
      });
    }
    if (scrim) {
      scrim.addEventListener('click', () => {
        STATE.sidebarOpen = false;
        renderApp();
      });
    }

    document.getElementById('sa-theme-btn').addEventListener('click', () => {
      P.toggleTheme();
      renderApp();
    });

    document.getElementById('sa-logout-btn').addEventListener('click', () => {
      setAdminSession(null);
      renderApp();
    });
  }

  function renderView(data, config, activities, officialExams, session) {
    const main = document.getElementById('sa-main-view');
    switch (STATE.view) {
      case 'dashboard':
        renderDashboard(main, data, config, activities, officialExams);
        break;
      case 'activities':
        renderActivitiesView(main, activities);
        break;
      case 'exam-monitor':
        renderExamMonitorView(main, data, officialExams);
        break;
      case 'video-monitor':
        renderVideoMonitorView(main, data);
        break;
      case 'people-monitor':
        renderPeopleMonitorView(main, data, activities);
        break;
      case 'service-controls':
        renderServiceControlsView(main, config, session);
        break;
      case 'security':
        renderSecurityView(main, config, session);
        break;
      case 'accounts':
        renderAccountsView(main, data, config, session);
        break;
      case 'config':
        renderConfigView(main, data, config, session);
        break;
      default:
        renderDashboard(main, data, config, activities, officialExams);
    }
  }

  // ========================================================================
  // 1. Main Super Admin Dashboard
  // ========================================================================

  function renderDashboard(main, data, config, activities, officialExams) {
    // Activity category breakdown
    const catMap = {};
    for (const a of activities) {
      catMap[a.category] = (catMap[a.category] || 0) + 1;
    }
    const maxCat = Math.max(1, ...Object.values(catMap));

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Super Admin Executive Dashboard</h1>
          <p class="page-subtitle">Unified telemetry, examination oversight, service controls, and security governance across ${P.escapeHTML(config.schoolName)}.</p>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button type="button" class="btn" data-sa-jump="service-controls">System Service Controls</button>
          <button type="button" class="btn btn-primary" data-sa-jump="activities">Full Activity Log</button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Total Students</div>
          <div class="kpi-value">${data.students.length}</div>
          <div class="kpi-note">${data.classes.length} class grade(s)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Teachers</div>
          <div class="kpi-value">${data.teachers.length}</div>
          <div class="kpi-note">${data.staffUsers.length} admin/registrar account(s)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Confidential Official Exams</div>
          <div class="kpi-value">${officialExams.length}</div>
          <div class="kpi-note">Restricted repository</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Practice Exams &amp; Videos</div>
          <div class="kpi-value">${data.practiceExams.length} / ${data.videoTutorials.length}</div>
          <div class="kpi-note">${data.practiceResults.length} student attempt(s)</div>
        </div>
      </div>

      <div class="grid-2 section-block">
        <div class="surface-panel">
          <div class="section-heading-row">
            <h2>Live System Service Status</h2>
            <button type="button" class="btn btn-sm" data-sa-jump="service-controls">Manage</button>
          </div>
          <div class="switch-row">
            <div>
              <div class="switch-title">School Management System</div>
              <div class="switch-desc">Staff, registrars, teachers, grading, and exam preparation</div>
            </div>
            <span class="status-text ${config.services.smsEnabled ? 'status-success' : 'status-danger'}">
              ${config.services.smsEnabled ? 'Operational (ON)' : 'Out of Service (OFF)'}
            </span>
          </div>
          <div class="switch-row">
            <div>
              <div class="switch-title">Student Study System</div>
              <div class="switch-desc">Student learning portal, practice quizzes, and video lessons</div>
            </div>
            <span class="status-text ${config.services.studentEnabled ? 'status-success' : 'status-danger'}">
              ${config.services.studentEnabled ? 'Operational (ON)' : 'Out of Service (OFF)'}
            </span>
          </div>
        </div>

        <div class="chart-panel">
          <div class="chart-title">Platform Activity Breakdown</div>
          <div class="chart-subtitle">Events recorded from School Management &amp; Student Study Systems</div>
          ${
            Object.keys(catMap).length === 0
              ? '<div class="empty-state"><p>No platform activity events recorded yet.</p></div>'
              : `<div class="bar-chart-list">
                  ${Object.entries(catMap)
                    .slice(0, 6)
                    .map(
                      ([cat, count]) => `
                    <div class="bar-row">
                      <div class="bar-label" title="${P.escapeHTML(cat)}">${P.escapeHTML(cat)}</div>
                      <div class="bar-track"><div class="bar-fill" style="width:${Math.round((count / maxCat) * 100)}%"></div></div>
                      <div class="bar-value">${count}</div>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
          }
        </div>
      </div>

      <div class="surface-panel">
        <div class="section-heading-row">
          <h2>Latest Centralized Activity Feed (${activities.length})</h2>
          <button type="button" class="btn btn-sm" data-sa-jump="activities">View All</button>
        </div>
        ${renderActivityTableHTML(activities.slice(0, 8))}
      </div>
    `;

    main.querySelectorAll('[data-sa-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.view = btn.getAttribute('data-sa-jump');
        renderApp();
      });
    });
  }

  function renderActivityTableHTML(list) {
    if (list.length === 0) {
      return '<div class="empty-state"><p>No activities logged yet. Actions performed across any portal appear here automatically.</p></div>';
    }
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date &amp; Time</th>
              <th>Activity Description</th>
              <th>User Name</th>
              <th>Role</th>
              <th>Class / Subject</th>
              <th>Category</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map(
                (a) => `
              <tr>
                <td class="font-mono" style="font-size:0.8125rem; white-space:nowrap;">${P.formatDateTime(a.timestamp)}</td>
                <td>${P.escapeHTML(a.description)}</td>
                <td style="font-weight:600;">${P.escapeHTML(a.userName)}</td>
                <td>${P.escapeHTML(a.userRole)}</td>
                <td>${P.escapeHTML(a.relatedClassSubject || 'General')}</td>
                <td>${P.escapeHTML(a.category)}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // ========================================================================
  // 2. Centralized Activity Monitoring
  // ========================================================================

  function renderActivitiesView(main, activities) {
    const categories = [...new Set(activities.map((a) => a.category))];
    const roles = [...new Set(activities.map((a) => a.userRole))];

    const filtered = activities.filter((a) => {
      const catOk = STATE.activityCategory === 'ALL' || a.category === STATE.activityCategory;
      const roleOk = STATE.activityRole === 'ALL' || a.userRole === STATE.activityRole;
      const q = STATE.activitySearch.toLowerCase();
      const qOk =
        !q ||
        a.description.toLowerCase().includes(q) ||
        a.userName.toLowerCase().includes(q) ||
        (a.relatedClassSubject || '').toLowerCase().includes(q);
      return catOk && roleOk && qOk;
    });

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Centralized Platform Activity History</h1>
          <p class="page-subtitle">Audit every event across the School Management System and Student Study System.</p>
        </div>
        <button type="button" class="btn btn-primary" id="sa-export-act-btn">Export Activity CSV</button>
      </div>

      <div class="toolbar-row">
        <div class="search-input-wrap">
          <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input class="input" id="sa-act-search" value="${P.escapeHTML(STATE.activitySearch)}" placeholder="Search activity, user, or class/subject..." />
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <select class="select" id="sa-act-cat" style="width:auto;">
            <option value="ALL">All Categories</option>
            ${categories.map((c) => `<option value="${P.escapeHTML(c)}" ${STATE.activityCategory === c ? 'selected' : ''}>${P.escapeHTML(c)}</option>`).join('')}
          </select>
          <select class="select" id="sa-act-role" style="width:auto;">
            <option value="ALL">All Roles</option>
            ${roles.map((r) => `<option value="${P.escapeHTML(r)}" ${STATE.activityRole === r ? 'selected' : ''}>${P.escapeHTML(r)}</option>`).join('')}
          </select>
        </div>
      </div>

      ${renderActivityTableHTML(filtered)}
    `;

    document.getElementById('sa-act-search').addEventListener('input', (e) => {
      STATE.activitySearch = e.target.value;
      renderApp();
      const inp = document.getElementById('sa-act-search');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });

    document.getElementById('sa-act-cat').addEventListener('change', (e) => {
      STATE.activityCategory = e.target.value;
      renderApp();
    });

    document.getElementById('sa-act-role').addEventListener('change', (e) => {
      STATE.activityRole = e.target.value;
      renderApp();
    });

    document.getElementById('sa-export-act-btn').addEventListener('click', () => {
      P.exportCSV(
        'ifa-boru-dima-activity-log.csv',
        ['Timestamp', 'Description', 'User Name', 'Role', 'Class/Subject', 'Category', 'Portal'],
        filtered.map((a) => [a.timestamp, a.description, a.userName, a.userRole, a.relatedClassSubject, a.category, a.portal])
      );
    });
  }

  // ========================================================================
  // 3. Official & Practice Examination Monitoring
  // ========================================================================

  function renderExamMonitorView(main, data, officialExams) {
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Examination Governance &amp; Monitoring</h1>
          <p class="page-subtitle">Monitor confidential official examination submissions alongside published student practice exams and scores.</p>
        </div>
      </div>

      <div class="surface-panel section-block">
        <div class="section-heading-row">
          <h2>Confidential Official Examinations (${officialExams.length})</h2>
          <span class="status-text status-danger">Restricted Vault — Hidden from Student Portal</span>
        </div>
        ${
          officialExams.length === 0
            ? '<p class="form-hint">No official examinations have been submitted yet.</p>'
            : `<div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Exam Type</th>
                      <th>Title</th>
                      <th>Subject &amp; Grade</th>
                      <th>Teacher</th>
                      <th class="num-col">Questions / Marks</th>
                      <th>Submitted At</th>
                      <th>Inspect</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${officialExams
                      .map(
                        (ex) => `
                      <tr>
                        <td><strong>${P.escapeHTML(ex.examType)}</strong></td>
                        <td>${P.escapeHTML(ex.title)}</td>
                        <td>${P.escapeHTML(ex.subject)} · ${P.escapeHTML(ex.grade)} (${P.escapeHTML(ex.section)})</td>
                        <td>${P.escapeHTML(ex.teacherName)}</td>
                        <td class="num-col">${ex.questions.length} / ${ex.totalMarks}</td>
                        <td class="font-mono" style="font-size:0.8125rem;">${P.formatDateTime(ex.submittedAt)}</td>
                        <td><button type="button" class="btn btn-sm" data-sa-inspect-oe="${ex.id}">View Paper</button></td>
                      </tr>
                    `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>

      <div class="grid-2">
        <div class="surface-panel">
          <h2 style="margin-bottom:12px;">Published Practice Examinations (${data.practiceExams.length})</h2>
          ${
            data.practiceExams.length === 0
              ? '<p class="form-hint">No practice examinations published yet.</p>'
              : data.practiceExams
                  .map(
                    (ex) => `
                <div style="padding:12px 0; border-bottom:1px solid var(--border-hairline); display:flex; align-items:center; gap:10px;">
                  ${P.renderAvatarHTML(ex.teacherPhoto, ex.teacherName)}
                  <div>
                    <div style="font-weight:600;">${P.escapeHTML(ex.title)}</div>
                    <div class="meta-line">
                      <span>${P.escapeHTML(ex.teacherName)}</span> · <span>${P.escapeHTML(ex.subject)}</span> · <span>${P.escapeHTML(ex.grade)}</span> · <span>${ex.questions.length} Qs</span>
                    </div>
                  </div>
                </div>
              `
                  )
                  .join('')
          }
        </div>

        <div class="surface-panel">
          <h2 style="margin-bottom:12px;">Student Practice Results (${data.practiceResults.length})</h2>
          ${
            data.practiceResults.length === 0
              ? '<p class="form-hint">No student practice results recorded yet.</p>'
              : `<div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Exam</th>
                        <th class="num-col">Score</th>
                        <th class="num-col">%</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${data.practiceResults
                        .slice(0, 20)
                        .map(
                          (r) => `
                        <tr>
                          <td><strong>${P.escapeHTML(r.studentName)}</strong></td>
                          <td>${P.escapeHTML(r.examTitle)}</td>
                          <td class="num-col">${r.score}/${r.totalPoints}</td>
                          <td class="num-col">${r.percentage}%</td>
                        </tr>
                      `
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>`
          }
        </div>
      </div>
    `;

    document.querySelectorAll('[data-sa-inspect-oe]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ex = officialExams.find((x) => x.id === btn.getAttribute('data-sa-inspect-oe'));
        if (!ex) return;
        P.openModal({
          title: `${ex.examType} — ${ex.title}`,
          large: true,
          bodyHTML: `
            <div class="meta-line" style="margin-bottom:12px;">
              <span>Prepared by ${P.escapeHTML(ex.teacherName)}</span> · <span>${P.escapeHTML(ex.subject)}</span> · <span>${P.escapeHTML(ex.grade)} (${P.escapeHTML(ex.section)})</span>
            </div>
            ${ex.questions
              .map(
                (q, idx) => `
              <div class="question-box">
                <strong>Question ${idx + 1} (${P.escapeHTML(q.format)} · ${q.marks} marks)</strong>
                <p style="margin-top:6px;">${P.escapeHTML(q.prompt)}</p>
                ${q.answerKey ? `<p class="form-hint" style="margin-top:4px;">Answer Key: ${P.escapeHTML(q.answerKey)}</p>` : ''}
              </div>
            `
              )
              .join('')}
          `,
          footerHTML: '<button type="button" class="btn btn-primary" onclick="window.IBDPlatform.closeModal()">Close</button>',
        });
      });
    });
  }

  // ========================================================================
  // 4. Video Tutorials Monitoring & 5. Student/Teacher Monitoring
  // ========================================================================

  function renderVideoMonitorView(main, data) {
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Teacher Video Tutorials Monitor</h1>
          <p class="page-subtitle">Oversee all video tutorials published by faculty and student view counts.</p>
        </div>
      </div>

      ${
        data.videoTutorials.length === 0
          ? '<div class="empty-state"><h3>No Video Tutorials Published</h3><p>Video tutorials uploaded by teachers will appear here with attribution and view tracking.</p></div>'
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Teacher</th>
                    <th>Tutorial Title &amp; Topic</th>
                    <th>Subject &amp; Grade</th>
                    <th class="num-col">Views</th>
                    <th>Published</th>
                  </tr>
                </thead>
                <tbody>
                  ${data.videoTutorials
                    .map(
                      (v) => `
                    <tr>
                      <td>
                        <div style="display:flex; align-items:center; gap:8px;">
                          ${P.renderAvatarHTML(v.teacherPhoto, v.teacherName)}
                          <strong>${P.escapeHTML(v.teacherName)}</strong>
                        </div>
                      </td>
                      <td>
                        <div style="font-weight:600;">${P.escapeHTML(v.title)}</div>
                        <div class="form-hint">${P.escapeHTML(v.topic)}</div>
                      </td>
                      <td>${P.escapeHTML(v.subject)} · ${P.escapeHTML(v.grade)}</td>
                      <td class="num-col">${v.watchCount || 0}</td>
                      <td class="font-mono" style="font-size:0.8125rem;">${P.formatDateTime(v.createdAt)}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
      }
    `;
  }

  function renderPeopleMonitorView(main, data, activities) {
    const studentEvents = activities.filter((a) => a.userRole === 'Student');
    const teacherEvents = activities.filter((a) => a.userRole === 'Teacher');

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Student &amp; Teacher Activity Monitoring</h1>
          <p class="page-subtitle">Dedicated activity streams segmented by students and teachers.</p>
        </div>
      </div>

      <div class="grid-2">
        <div class="surface-panel">
          <h2 style="margin-bottom:12px;">Teacher Activity (${teacherEvents.length})</h2>
          ${renderActivityTableHTML(teacherEvents.slice(0, 20))}
        </div>
        <div class="surface-panel">
          <h2 style="margin-bottom:12px;">Student Activity (${studentEvents.length})</h2>
          ${renderActivityTableHTML(studentEvents.slice(0, 20))}
        </div>
      </div>
    `;
  }

  // ========================================================================
  // 6. MAIN SYSTEM SERVICE CONTROLS (Independent ON/OFF Switches)
  // ========================================================================

  function renderServiceControlsView(main, config, session) {
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Main System Service Controls</h1>
          <p class="page-subtitle">Independently enable or disable the School Management System and Student Study System in real time.</p>
        </div>
      </div>

      <div class="grid-2">
        <div class="surface-panel">
          <div class="switch-row" style="padding-top:0;">
            <div>
              <div class="switch-title">System One: School Management System</div>
              <div class="switch-desc">Controls access to <code>school management system.html</code> for staff, registrars, and teachers.</div>
            </div>
            <label class="toggle-switch" aria-label="Toggle School Management System">
              <input type="checkbox" id="ctrl-sms-enabled" ${config.services.smsEnabled ? 'checked' : ''} />
              <span class="toggle-track"></span>
            </label>
          </div>
          <div style="margin-top:14px;">
            <div class="meta-line" style="margin-bottom:10px;">
              <span>Current State:</span>
              <span class="status-text ${config.services.smsEnabled ? 'status-success' : 'status-danger'}">
                ${config.services.smsEnabled ? 'Active & Accessible' : 'Disabled (Out-of-Service Screen Active)'}
              </span>
            </div>
            <div class="form-field">
              <label class="form-label" for="ctrl-sms-msg">Out-of-Service Screen Message</label>
              <textarea class="textarea" id="ctrl-sms-msg">${P.escapeHTML(config.services.smsShutdownMessage)}</textarea>
            </div>
            <button type="button" class="btn btn-sm" id="save-sms-msg-btn" style="margin-top:10px;">Update Message</button>
          </div>
        </div>

        <div class="surface-panel">
          <div class="switch-row" style="padding-top:0;">
            <div>
              <div class="switch-title">System Two: Student Study System</div>
              <div class="switch-desc">Controls access to <code>student study system.html</code> for students.</div>
            </div>
            <label class="toggle-switch" aria-label="Toggle Student Study System">
              <input type="checkbox" id="ctrl-stu-enabled" ${config.services.studentEnabled ? 'checked' : ''} />
              <span class="toggle-track"></span>
            </label>
          </div>
          <div style="margin-top:14px;">
            <div class="meta-line" style="margin-bottom:10px;">
              <span>Current State:</span>
              <span class="status-text ${config.services.studentEnabled ? 'status-success' : 'status-danger'}">
                ${config.services.studentEnabled ? 'Active & Accessible' : 'Disabled (Out-of-Service Screen Active)'}
              </span>
            </div>
            <div class="form-field">
              <label class="form-label" for="ctrl-stu-msg">Out-of-Service Screen Message</label>
              <textarea class="textarea" id="ctrl-stu-msg">${P.escapeHTML(config.services.studentShutdownMessage)}</textarea>
            </div>
            <button type="button" class="btn btn-sm" id="save-stu-msg-btn" style="margin-top:10px;">Update Message</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('ctrl-sms-enabled').addEventListener('change', (e) => {
      const cfg = P.getConfig();
      cfg.services.smsEnabled = e.target.checked;
      P.saveConfig(cfg, 'service_control_sms');
      P.logActivity({
        description: `${e.target.checked ? 'Enabled' : 'Disabled'} School Management System service`,
        userName: session.username,
        userRole: 'Super Admin',
        category: 'System Control',
        portal: 'Super Admin Dashboard',
      });
      P.showToast(`School Management System ${e.target.checked ? 'enabled' : 'disabled'}.`, 'success');
      renderApp();
    });

    document.getElementById('ctrl-stu-enabled').addEventListener('change', (e) => {
      const cfg = P.getConfig();
      cfg.services.studentEnabled = e.target.checked;
      P.saveConfig(cfg, 'service_control_student');
      P.logActivity({
        description: `${e.target.checked ? 'Enabled' : 'Disabled'} Student Study System service`,
        userName: session.username,
        userRole: 'Super Admin',
        category: 'System Control',
        portal: 'Super Admin Dashboard',
      });
      P.showToast(`Student Study System ${e.target.checked ? 'enabled' : 'disabled'}.`, 'success');
      renderApp();
    });

    document.getElementById('save-sms-msg-btn').addEventListener('click', () => {
      const cfg = P.getConfig();
      cfg.services.smsShutdownMessage = document.getElementById('ctrl-sms-msg').value.trim();
      P.saveConfig(cfg, 'service_msg_updated');
      P.showToast('Maintenance message updated.', 'success');
    });

    document.getElementById('save-stu-msg-btn').addEventListener('click', () => {
      const cfg = P.getConfig();
      cfg.services.studentShutdownMessage = document.getElementById('ctrl-stu-msg').value.trim();
      P.saveConfig(cfg, 'service_msg_updated');
      P.showToast('Maintenance message updated.', 'success');
    });
  }

  // ========================================================================
  // 7. RIGHT-CLICK & KEYBOARD SHORTCUT SECURITY SETTINGS
  // ========================================================================

  function renderSecurityView(main, config, session) {
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Browser Restriction &amp; Security Settings</h1>
          <p class="page-subtitle">Configure independent deterrent restrictions applied across both the School Management System and Student Study System.</p>
        </div>
      </div>

      <div class="notice-box notice-warning section-block">
        <div>
          <strong>Important Security Architecture Notice</strong>
          <p class="form-hint" style="margin-top:4px; color:var(--text-primary);">
            Browser-side right-click and keyboard shortcut restrictions are deterrent measures only. They cannot guarantee source-code protection or prevent users from inspecting content via browser developer menus or network tools. True data confidentiality (such as isolating Official Examinations from the Student Study System) is enforced at the data-access layer.
          </p>
        </div>
      </div>

      <div class="surface-panel">
        <div class="switch-row">
          <div>
            <div class="switch-title">Disable Right-Click Context Menu</div>
            <div class="switch-desc">Blocks right-click context menus across both main school portals.</div>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" data-sec-key="disableRightClick" ${config.security.disableRightClick ? 'checked' : ''} />
            <span class="toggle-track"></span>
          </label>
        </div>

        <div class="switch-row">
          <div>
            <div class="switch-title">Disable CTRL + U (View Source)</div>
            <div class="switch-desc">Prevents keyboard shortcut Ctrl+U / Cmd+Option+U in both main portals.</div>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" data-sec-key="disableViewSource" ${config.security.disableViewSource ? 'checked' : ''} />
            <span class="toggle-track"></span>
          </label>
        </div>

        <div class="switch-row">
          <div>
            <div class="switch-title">Disable CTRL + F (Find in Page)</div>
            <div class="switch-desc">Prevents Ctrl+F / Cmd+F / F3 page search shortcut during assessments.</div>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" data-sec-key="disableFind" ${config.security.disableFind ? 'checked' : ''} />
            <span class="toggle-track"></span>
          </label>
        </div>

        <div class="switch-row">
          <div>
            <div class="switch-title">Disable Developer Inspection Shortcuts</div>
            <div class="switch-desc">Blocks F12, Ctrl+Shift+I, Ctrl+Shift+J, and Ctrl+Shift+C shortcuts where supported.</div>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" data-sec-key="disableDevTools" ${config.security.disableDevTools ? 'checked' : ''} />
            <span class="toggle-track"></span>
          </label>
        </div>
      </div>
    `;

    main.querySelectorAll('[data-sec-key]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const key = inp.getAttribute('data-sec-key');
        const cfg = P.getConfig();
        cfg.security[key] = inp.checked;
        P.saveConfig(cfg, 'security_policy_updated');
        P.logActivity({
          description: `${inp.checked ? 'Enabled' : 'Disabled'} browser security setting: ${key}`,
          userName: session.username,
          userRole: 'Super Admin',
          category: 'Security Policy',
          portal: 'Super Admin Dashboard',
        });
        P.showToast('Security policy updated across both main systems.', 'success');
      });
    });
  }

  // ========================================================================
  // 8. User Account Management
  // ========================================================================

  function renderAccountsView(main, data, config, session) {
    const activeStaffCreds = data.staffUsers.filter((u) => u.username || u.passcode).length;
    const activeTeacherCreds = data.teachers.filter((t) => t.username || t.passcode).length;
    const activeStudentCreds = data.students.filter((s) => s.studentCode).length;

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>User Account &amp; Passcode Management</h1>
          <p class="page-subtitle">Manage Administrator, Registrar, Teacher, and Student login usernames and passwords across the entire platform.</p>
        </div>
      </div>

      <div class="notice-box notice-restricted section-block">
        <div style="flex:1; min-width:260px;">
          <strong class="status-danger">Global Login &amp; Password Deletion (Whole Project)</strong>
          <p class="form-hint" style="margin-top:4px; color:var(--text-primary);">
            Delete all stored login usernames and passwords across the School Management System, Student Study System, and Super Admin Console. Currently active: ${activeStaffCreds} staff, ${activeTeacherCreds} teacher(s), and ${activeStudentCreds} student login ID(s).
          </p>
        </div>
        <button type="button" class="btn btn-danger" id="sa-delete-all-creds-btn">Delete All Usernames &amp; Passwords</button>
      </div>

      <div class="grid-2 section-block">
        <div class="surface-panel">
          <h2 style="margin-bottom:14px;">Create Staff / Registrar Account</h2>
          <form id="sa-add-staff-form" class="form-grid">
            <div class="form-field full-span">
              <label class="form-label" for="sa-stf-name">Full Name</label>
              <input class="input" id="sa-stf-name" required placeholder="Staff full name" />
            </div>
            <div class="form-field">
              <label class="form-label" for="sa-stf-role">Role</label>
              <select class="select" id="sa-stf-role">
                <option value="Administrator">Administrator</option>
                <option value="Registrar">Registrar</option>
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="sa-stf-user">Username</label>
              <input class="input" id="sa-stf-user" required />
            </div>
            <div class="form-field full-span">
              <label class="form-label" for="sa-stf-pass">Password</label>
              <input class="input" type="password" id="sa-stf-pass" required minlength="4" />
            </div>
            <div class="form-field full-span">
              <button type="submit" class="btn btn-primary">Create Staff Account</button>
            </div>
          </form>
        </div>

        <div class="surface-panel">
          <h2 style="margin-bottom:14px;">Private Security Passwords</h2>
          <form id="sa-passcodes-form" class="form-grid" style="grid-template-columns:1fr;">
            <div class="form-field">
              <label class="form-label" for="sa-reg-pass">Private Student Registration Password (Registrar Lock)</label>
              <input class="input font-mono" id="sa-reg-pass" value="${P.escapeHTML(config.registrarPasscode)}" placeholder="Enter registrar password" />
            </div>
            <div class="form-field">
              <label class="form-label" for="sa-admin-user">Super Admin Username</label>
              <input class="input" id="sa-admin-user" value="${P.escapeHTML(config.superAdminUsername)}" required />
            </div>
            <div class="form-field">
              <label class="form-label" for="sa-admin-pass">Super Admin Password</label>
              <input class="input font-mono" type="password" id="sa-admin-pass" value="${P.escapeHTML(config.superAdminPasscode)}" required minlength="4" />
            </div>
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
              <button type="submit" class="btn btn-primary">Save Security Credentials</button>
              <button type="button" class="btn" id="sa-clear-reg-pass-btn">Delete Registrar Password</button>
            </div>
          </form>
        </div>
      </div>

      <div class="surface-panel section-block">
        <h2 style="margin-bottom:12px;">Staff &amp; Registrar Accounts (${data.staffUsers.length})</h2>
        ${
          data.staffUsers.length === 0
            ? '<p class="form-hint">No staff accounts created yet.</p>'
            : `<div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Full Name</th>
                      <th>Role</th>
                      <th>Username</th>
                      <th>Password</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${data.staffUsers
                      .map(
                        (u) => `
                      <tr>
                        <td><strong>${P.escapeHTML(u.fullName)}</strong></td>
                        <td>${P.escapeHTML(u.role)}</td>
                        <td class="font-mono">${u.username ? P.escapeHTML(u.username) : '<span class="form-hint">Deleted</span>'}</td>
                        <td class="font-mono">${u.passcode ? '••••••' : '<span class="form-hint">Deleted</span>'}</td>
                        <td><span class="status-text ${u.status === 'Suspended' ? 'status-danger' : 'status-success'}">${P.escapeHTML(u.status || 'Active')}</span></td>
                        <td>
                          <div style="display:flex; gap:6px; flex-wrap:wrap;">
                            <button type="button" class="btn btn-sm" data-toggle-staff="${u.id}">${u.status === 'Suspended' ? 'Activate' : 'Suspend'}</button>
                            <button type="button" class="btn btn-sm" data-del-staff="${u.id}">Delete Login &amp; Account</button>
                          </div>
                        </td>
                      </tr>
                    `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>

      <div class="surface-panel section-block">
        <h2 style="margin-bottom:12px;">Teacher Portal Accounts (${data.teachers.length})</h2>
        ${
          data.teachers.length === 0
            ? '<p class="form-hint">No teacher accounts registered yet.</p>'
            : `<div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Teacher</th>
                      <th>Username</th>
                      <th>Password</th>
                      <th>Subjects</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${data.teachers
                      .map(
                        (t) => `
                      <tr>
                        <td><strong>${P.escapeHTML(t.fullName)}</strong></td>
                        <td class="font-mono">${t.username ? P.escapeHTML(t.username) : '<span class="form-hint">Deleted</span>'}</td>
                        <td class="font-mono">${t.passcode ? '••••••' : '<span class="form-hint">Deleted</span>'}</td>
                        <td>${P.escapeHTML(t.subjects || '—')}</td>
                        <td><span class="status-text ${t.status === 'Suspended' ? 'status-danger' : 'status-success'}">${P.escapeHTML(t.status || 'Active')}</span></td>
                        <td>
                          <div style="display:flex; gap:6px; flex-wrap:wrap;">
                            <button type="button" class="btn btn-sm" data-toggle-tch="${t.id}">${t.status === 'Suspended' ? 'Activate' : 'Suspend'}</button>
                            ${
                              t.username || t.passcode
                                ? `<button type="button" class="btn btn-sm" data-clear-tch-login="${t.id}">Delete Login</button>`
                                : ''
                            }
                          </div>
                        </td>
                      </tr>
                    `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>

      <div class="surface-panel">
        <h2 style="margin-bottom:12px;">Student Portal Login IDs (${data.students.length})</h2>
        ${
          data.students.length === 0
            ? '<p class="form-hint">No student records registered yet.</p>'
            : `<div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Student Name</th>
                      <th>Login Student ID</th>
                      <th>Grade &amp; Section</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${data.students
                      .map(
                        (s) => `
                      <tr>
                        <td><strong>${P.escapeHTML(s.fullName)}</strong></td>
                        <td class="font-mono">${s.studentCode ? P.escapeHTML(s.studentCode) : '<span class="form-hint">Deleted</span>'}</td>
                        <td>${P.escapeHTML(s.grade)} · Sec ${P.escapeHTML(s.section || '—')}</td>
                        <td>
                          ${
                            s.studentCode
                              ? `<button type="button" class="btn btn-sm" data-clear-stu-login="${s.id}">Delete Student Login ID</button>`
                              : '<span class="form-hint">No active login</span>'
                          }
                        </td>
                      </tr>
                    `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>
    `;

    // Whole-project Delete All Usernames & Passwords modal
    document.getElementById('sa-delete-all-creds-btn').addEventListener('click', () => {
      P.openModal({
        title: 'Delete All Login Usernames & Passwords',
        bodyHTML: `
          <form id="sa-wipe-all-creds-form">
            <p style="font-size:0.9375rem; color:var(--text-secondary); margin-bottom:14px;">
              Select which login usernames and passwords to delete across the entire platform. Academic records, classes, exams, and tutorials remain intact unless specified.
            </p>
            <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:18px;">
              <label style="display:flex; align-items:center; gap:10px; cursor:pointer;">
                <input type="checkbox" id="wipe-staff" checked />
                <span>Delete all Staff &amp; Registrar usernames and passwords (${activeStaffCreds})</span>
              </label>
              <label style="display:flex; align-items:center; gap:10px; cursor:pointer;">
                <input type="checkbox" id="wipe-teachers" checked />
                <span>Delete all Teacher portal usernames and passwords (${activeTeacherCreds})</span>
              </label>
              <label style="display:flex; align-items:center; gap:10px; cursor:pointer;">
                <input type="checkbox" id="wipe-students" checked />
                <span>Delete all Student login IDs (${activeStudentCreds})</span>
              </label>
              <label style="display:flex; align-items:center; gap:10px; cursor:pointer;">
                <input type="checkbox" id="wipe-registrar-pass" checked />
                <span>Delete Private Student Registration Password</span>
              </label>
              <label style="display:flex; align-items:center; gap:10px; cursor:pointer;">
                <input type="checkbox" id="wipe-superadmin" checked />
                <span>Delete Super Admin username &amp; password (signs out &amp; allows setting new credentials)</span>
              </label>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn" onclick="window.IBDPlatform.closeModal()">Cancel</button>
              <button type="submit" class="btn btn-danger">Confirm &amp; Delete Selected Credentials</button>
            </div>
          </form>
        `,
        onMount: () => {
          document.getElementById('sa-wipe-all-creds-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const wipeStaff = document.getElementById('wipe-staff').checked;
            const wipeTeachers = document.getElementById('wipe-teachers').checked;
            const wipeStudents = document.getElementById('wipe-students').checked;
            const wipeRegPass = document.getElementById('wipe-registrar-pass').checked;
            const wipeSuperAdmin = document.getElementById('wipe-superadmin').checked;

            const d = P.getData();
            const cfg = P.getConfig();
            const clearedScopes = [];

            if (wipeStaff) {
              d.staffUsers = [];
              sessionStorage.removeItem(P.KEYS.SMS_SESSION);
              clearedScopes.push('Staff/Registrar');
            }
            if (wipeTeachers) {
              d.teachers.forEach((t) => {
                t.username = '';
                t.passcode = '';
              });
              sessionStorage.removeItem(P.KEYS.SMS_SESSION);
              clearedScopes.push('Teachers');
            }
            if (wipeStudents) {
              d.students.forEach((s) => {
                s.studentCode = '';
              });
              sessionStorage.removeItem(P.KEYS.STUDENT_SESSION);
              clearedScopes.push('Students');
            }
            if (wipeRegPass) {
              cfg.registrarPasscode = '';
              sessionStorage.removeItem(P.KEYS.REGISTRAR_UNLOCK);
              clearedScopes.push('Registrar Password');
            }
            if (wipeSuperAdmin) {
              cfg.superAdminUsername = '';
              cfg.superAdminPasscode = '';
              cfg.superAdminConfigured = false;
              clearedScopes.push('Super Admin');
            }

            P.saveData(d, 'all_credentials_deleted');
            P.saveConfig(cfg, 'all_credentials_deleted');
            P.logActivity({
              description: `Deleted login usernames & passwords across project (${clearedScopes.join(', ') || 'None'})`,
              userName: session.username,
              userRole: 'Super Admin',
              category: 'Security Policy',
              portal: 'Super Admin Dashboard',
            });

            P.closeModal();
            if (wipeSuperAdmin) {
              setAdminSession(null);
            }
            P.showToast('Selected login usernames and passwords deleted across the project.', 'success');
            renderApp();
          });
        },
      });
    });

    document.getElementById('sa-add-staff-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const d = P.getData();
      const fullName = document.getElementById('sa-stf-name').value.trim();
      const role = document.getElementById('sa-stf-role').value;
      const username = document.getElementById('sa-stf-user').value.trim();
      const passcode = document.getElementById('sa-stf-pass').value;
      if (d.staffUsers.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
        P.showToast('Username already exists.', 'error');
        return;
      }
      d.staffUsers.push({
        id: P.generateId('staff'),
        fullName,
        role,
        username,
        passcode,
        status: 'Active',
        createdAt: new Date().toISOString(),
      });
      P.saveData(d, 'staff_added_by_admin');
      P.logActivity({
        description: `Created ${role} account for ${fullName}`,
        userName: session.username,
        userRole: 'Super Admin',
        category: 'Account Management',
        portal: 'Super Admin Dashboard',
      });
      P.showToast('Staff account created.', 'success');
      renderApp();
    });

    document.getElementById('sa-passcodes-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const cfg = P.getConfig();
      cfg.registrarPasscode = document.getElementById('sa-reg-pass').value.trim();
      cfg.superAdminUsername = document.getElementById('sa-admin-user').value.trim();
      cfg.superAdminPasscode = document.getElementById('sa-admin-pass').value;
      cfg.superAdminConfigured = true;
      P.saveConfig(cfg, 'credentials_updated');
      setAdminSession({ ...session, username: cfg.superAdminUsername });
      P.logActivity({
        description: 'Updated Super Admin and Registrar security passwords',
        userName: cfg.superAdminUsername,
        userRole: 'Super Admin',
        category: 'Security Policy',
        portal: 'Super Admin Dashboard',
      });
      P.showToast('Security credentials updated.', 'success');
      renderApp();
    });

    document.getElementById('sa-clear-reg-pass-btn').addEventListener('click', () => {
      const cfg = P.getConfig();
      cfg.registrarPasscode = '';
      sessionStorage.removeItem(P.KEYS.REGISTRAR_UNLOCK);
      P.saveConfig(cfg, 'registrar_pass_deleted');
      P.logActivity({
        description: 'Deleted Private Student Registration Password',
        userName: session.username,
        userRole: 'Super Admin',
        category: 'Security Policy',
        portal: 'Super Admin Dashboard',
      });
      P.showToast('Private registrar password deleted.', 'info');
      renderApp();
    });

    document.querySelectorAll('[data-toggle-staff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = P.getData();
        const u = d.staffUsers.find((x) => x.id === btn.getAttribute('data-toggle-staff'));
        if (!u) return;
        u.status = u.status === 'Suspended' ? 'Active' : 'Suspended';
        P.saveData(d, 'staff_status_changed');
        renderApp();
      });
    });

    document.querySelectorAll('[data-del-staff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = P.getData();
        const target = d.staffUsers.find((x) => x.id === btn.getAttribute('data-del-staff'));
        d.staffUsers = d.staffUsers.filter((x) => x.id !== btn.getAttribute('data-del-staff'));
        P.saveData(d, 'staff_deleted');
        if (target) {
          P.logActivity({
            description: `Deleted login credentials & staff account for ${target.fullName}`,
            userName: session.username,
            userRole: 'Super Admin',
            category: 'Account Management',
            portal: 'Super Admin Dashboard',
          });
        }
        renderApp();
      });
    });

    document.querySelectorAll('[data-toggle-tch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = P.getData();
        const t = d.teachers.find((x) => x.id === btn.getAttribute('data-toggle-tch'));
        if (!t) return;
        t.status = t.status === 'Suspended' ? 'Active' : 'Suspended';
        P.saveData(d, 'teacher_status_changed');
        renderApp();
      });
    });

    document.querySelectorAll('[data-clear-tch-login]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = P.getData();
        const t = d.teachers.find((x) => x.id === btn.getAttribute('data-clear-tch-login'));
        if (!t) return;
        t.username = '';
        t.passcode = '';
        P.saveData(d, 'teacher_login_deleted');
        P.logActivity({
          description: `Deleted login username & password for teacher ${t.fullName}`,
          userName: session.username,
          userRole: 'Super Admin',
          category: 'Account Management',
          portal: 'Super Admin Dashboard',
        });
        P.showToast(`Deleted login credentials for ${t.fullName}.`, 'info');
        renderApp();
      });
    });

    document.querySelectorAll('[data-clear-stu-login]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = P.getData();
        const s = d.students.find((x) => x.id === btn.getAttribute('data-clear-stu-login'));
        if (!s) return;
        s.studentCode = '';
        P.saveData(d, 'student_login_deleted');
        P.logActivity({
          description: `Deleted Student Login ID for ${s.fullName}`,
          userName: session.username,
          userRole: 'Super Admin',
          category: 'Account Management',
          portal: 'Super Admin Dashboard',
        });
        P.showToast(`Deleted login ID for ${s.fullName}.`, 'info');
        renderApp();
      });
    });
  }

  // ========================================================================
  // 9. Platform Configuration & Supabase Readiness
  // ========================================================================

  function renderConfigView(main, data, config, session) {
    const currentBanner = config.campusBannerUrl || '/src/assets/images/campus_banner_1796369490056.jpg';
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Platform Configuration &amp; Cloud Migration</h1>
          <p class="page-subtitle">Configure institutional settings, dashboard banner background image, download JSON backups, or inspect the Supabase SQL blueprint.</p>
        </div>
      </div>

      <div class="grid-2 section-block">
        <div class="surface-panel">
          <h2 style="margin-bottom:14px;">School Profile &amp; Dashboard Banner Image</h2>
          <form id="sa-school-cfg-form" class="form-grid" style="grid-template-columns:1fr;">
            <div class="form-field">
              <label class="form-label" for="cfg-school-name">School Name</label>
              <input class="input" id="cfg-school-name" value="${P.escapeHTML(config.schoolName)}" required />
            </div>
            <div class="form-field">
              <label class="form-label" for="cfg-motto">Institutional Motto</label>
              <input class="input" id="cfg-motto" value="${P.escapeHTML(config.motto || '')}" />
            </div>
            <div class="form-field">
              <label class="form-label" for="cfg-banner-file">Upload Dashboard Banner Background Image</label>
              <input class="input" type="file" id="cfg-banner-file" accept="image/*" />
              <span class="form-hint">Updates the hero background behind the School Name and Create Exam buttons.</span>
            </div>
            <div class="form-field">
              <label class="form-label" for="cfg-banner-url">Or Paste Banner Image URL / Path</label>
              <input class="input" id="cfg-banner-url" value="${P.escapeHTML(currentBanner.startsWith('data:image/') ? '' : currentBanner)}" placeholder="/src/assets/images/campus_banner_1796369490056.jpg or https://..." />
            </div>
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
              <button type="submit" class="btn btn-primary">Save Configuration</button>
              <button type="button" class="btn" id="cfg-reset-banner-btn">Reset Default Banner</button>
            </div>
          </form>
        </div>

        <div class="surface-panel">
          <h2 style="margin-bottom:14px;">Backup &amp; Supabase Architecture</h2>
          <p style="font-size:0.875rem; color:var(--text-secondary); margin-bottom:16px;">
            Currently operating on browser-local storage (<code>localStorage</code> / <code>sessionStorage</code>). Export a complete backup or inspect the PostgreSQL schema prepared for future Supabase integration.
          </p>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="sa-backup-json-btn">Download JSON Backup</button>
            <button type="button" class="btn" id="sa-view-sql-btn">View Supabase SQL Schema</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('sa-school-cfg-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const cfg = P.getConfig();
      cfg.schoolName = document.getElementById('cfg-school-name').value.trim();
      cfg.motto = document.getElementById('cfg-motto').value.trim();

      const fileInput = document.getElementById('cfg-banner-file');
      const urlInput = document.getElementById('cfg-banner-url').value.trim();
      if (fileInput && fileInput.files && fileInput.files[0]) {
        try {
          cfg.campusBannerUrl = await P.readImageAsDataUrl(fileInput.files[0], 1200);
        } catch (err) {
          P.showToast(err.message, 'error');
          return;
        }
      } else if (urlInput) {
        cfg.campusBannerUrl = urlInput;
      }

      P.saveConfig(cfg, 'school_config_updated');
      P.logActivity({
        description: 'Updated school profile and dashboard banner background image',
        userName: session.username,
        userRole: 'Super Admin',
        category: 'Configuration',
        portal: 'Super Admin Dashboard',
      });
      P.showToast('Platform configuration saved.', 'success');
      renderApp();
    });

    document.getElementById('cfg-reset-banner-btn').addEventListener('click', () => {
      const cfg = P.getConfig();
      cfg.campusBannerUrl = '/src/assets/images/campus_banner_1796369490056.jpg';
      P.saveConfig(cfg, 'banner_reset');
      P.showToast('Dashboard banner reset to default campus photograph.', 'info');
      renderApp();
    });

    document.getElementById('sa-backup-json-btn').addEventListener('click', () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        config: P.getConfig(),
        data: P.getData(),
        activities: P.getActivities(),
        officialExams: P.getOfficialExams('super_admin'),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ifa-boru-dima-platform-backup.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });

    document.getElementById('sa-view-sql-btn').addEventListener('click', () => {
      P.openModal({
        title: 'Supabase PostgreSQL Migration Schema',
        large: true,
        bodyHTML: `<pre class="font-mono" style="white-space:pre-wrap; font-size:0.8125rem; background:var(--bg-surface-alt); padding:16px; border-radius:8px; border:1px solid var(--border-hairline); overflow-x:auto;">${P.escapeHTML(P.getSupabaseSchemaSQL())}</pre>`,
        footerHTML: '<button type="button" class="btn btn-primary" onclick="window.IBDPlatform.closeModal()">Close</button>',
      });
    });
  }

  // ========================================================================
  // Boot System Three
  // ========================================================================

  P.initTheme();
  renderApp();
  P.syncFromSupabase('super_admin');

  window.addEventListener('storage', () => renderApp());
  if (P.broadcast) {
    P.broadcast.addEventListener('message', (evt) => {
      if (evt.data && evt.data.reason === 'theme_changed') P.initTheme();
      if (!document.getElementById('ibd-modal-backdrop')) {
        renderApp();
      }
    });
  }
})();
