/* ==========================================================================
   System One: School Management System (Vanilla ES6+ JavaScript)
   Ifa Boru Dima Secondary School — Developed by Problem Solvers Team
   ========================================================================== */

(function () {
  'use strict';

  const P = window.IBDPlatform;
  const rootEl = document.getElementById('sms-app');

  const STATE = {
    view: 'dashboard',
    sidebarOpen: false,
    studentSearch: '',
    studentGradeFilter: 'ALL',
    sectionAssignGrade: '',
    sectionAssignStrategy: 'balanced',
    sectionAssignPreview: null,
    teacherSearch: '',
    practiceQuestionsDraft: [],
    officialQuestionsDraft: [],
    officialExamConfirmMsg: '',
    editingTutorialId: null,
    selectedRecordGrade: '',
    selectedRecordSection: '',
    selectedRecordSubject: '',
    selectedRecordSemester: 'First Semester',
    attendanceDate: new Date().toISOString().slice(0, 10),
    attendanceGrade: '',
    attendanceSection: '',
    teacherAttendanceDate: new Date().toISOString().slice(0, 10),
    reportFilterGrade: 'ALL',
    reportFilterStudentId: '',
  };

  // ========================================================================
  // Staff Authentication & Registrar Unlock Session
  // ========================================================================

  function getStaffSession() {
    try {
      const raw = sessionStorage.getItem(P.KEYS.SMS_SESSION);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const data = P.getData();
      const staffOk = data.staffUsers.some(
        (u) => u.id === parsed.id && u.username && u.passcode && u.status !== 'Suspended'
      );
      const teacherOk = data.teachers.some(
        (t) => t.id === parsed.id && t.username && t.passcode && t.status !== 'Suspended'
      );
      if (!staffOk && !teacherOk) {
        sessionStorage.removeItem(P.KEYS.SMS_SESSION);
        sessionStorage.removeItem(P.KEYS.REGISTRAR_UNLOCK);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  function setStaffSession(sessionObj) {
    if (sessionObj) {
      sessionStorage.setItem(P.KEYS.SMS_SESSION, JSON.stringify(sessionObj));
    } else {
      sessionStorage.removeItem(P.KEYS.SMS_SESSION);
    }
  }

  function isRegistrarUnlocked() {
    return sessionStorage.getItem(P.KEYS.REGISTRAR_UNLOCK) === 'UNLOCKED';
  }

  function setRegistrarUnlocked(unlocked) {
    if (unlocked) {
      sessionStorage.setItem(P.KEYS.REGISTRAR_UNLOCK, 'UNLOCKED');
    } else {
      sessionStorage.removeItem(P.KEYS.REGISTRAR_UNLOCK);
    }
  }

  // ========================================================================
  // Initial Setup / Staff Login Gate
  // ========================================================================

  function renderAuthGate() {
    const data = P.getData();
    const hasAccounts =
      data.staffUsers.some((u) => u.username && u.passcode) ||
      data.teachers.some((t) => t.username && t.passcode);

    if (!hasAccounts) {
      rootEl.innerHTML = `
        <div class="gate-screen">
          <div class="gate-card" style="max-width:540px;">
            <div class="gate-header">
              <div style="display:flex; align-items:center; gap:12px;">
                ${P.renderCrestSVG(36)}
                <div>
                  <h1 style="font-size:1.25rem;">Ifa Boru Dima Secondary School Smart Sytem</h1>
                  <p class="form-hint">School Management System — Initial Institutional Setup</p>
                </div>
              </div>
              <p style="font-size:0.875rem; color:var(--text-secondary);">
                No staff or teacher accounts have been created yet. Create the first authorized administrator or registrar account to begin setting up academic years, classes, teachers, and students.
              </p>
            </div>
            <form id="sms-first-setup-form" class="form-grid">
              <div class="form-field full-span">
                <label class="form-label" for="setup-fullname">Full Name</label>
                <input class="input" id="setup-fullname" required placeholder="Enter full name" />
              </div>
              <div class="form-field">
                <label class="form-label" for="setup-role">Role</label>
                <select class="select" id="setup-role">
                  <option value="Administrator">Administrator</option>
                  <option value="Registrar">Registrar</option>
                </select>
              </div>
              <div class="form-field">
                <label class="form-label" for="setup-username">Username</label>
                <input class="input" id="setup-username" required placeholder="e.g. director" />
              </div>
              <div class="form-field full-span">
                <label class="form-label" for="setup-passcode">Account Password / PIN</label>
                <input class="input" type="password" id="setup-passcode" required minlength="4" placeholder="Create staff password" />
              </div>
              <div class="form-field full-span" style="margin-top:6px;">
                <button type="submit" class="btn btn-primary" style="width:100%;">Create Account &amp; Enter Management System</button>
              </div>
            </form>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:20px; padding-top:16px; border-top:1px solid var(--border-hairline); font-size:0.8125rem;">
              <a href="student%20study%20system.html">Student Study System</a>
              
            </div>
            <p class="form-hint" style="margin-top:12px;">Developed by Problem Solvers Team</p>
          </div>
        </div>
      `;

      document.getElementById('sms-first-setup-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fullName = document.getElementById('setup-fullname').value.trim();
        const role = document.getElementById('setup-role').value;
        const username = document.getElementById('setup-username').value.trim();
        const passcode = document.getElementById('setup-passcode').value;
        if (!fullName || !username || !passcode) return;

        const currentData = P.getData();
        const newUser = {
          id: P.generateId('staff'),
          fullName,
          role,
          username,
          passcode,
          status: 'Active',
          createdAt: new Date().toISOString(),
        };
        currentData.staffUsers.push(newUser);
        P.saveData(currentData, 'staff_created');
        setStaffSession({ id: newUser.id, fullName: newUser.fullName, role: newUser.role, username: newUser.username });
        P.logActivity({
          description: `Initialized first ${role} account (${fullName})`,
          userName: fullName,
          userRole: role,
          category: 'Account Management',
          portal: 'School Management System',
        });
        P.showToast(`Welcome, ${fullName}.`, 'success');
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
                <p class="form-hint">School Management System — Authorized Staff Sign In</p>
              </div>
            </div>
            <p style="font-size:0.875rem; color:var(--text-secondary);">
              Sign in with your Administrator, Registrar, or Teacher credentials.
            </p>
          </div>
          <form id="sms-login-form" class="form-grid" style="grid-template-columns:1fr;">
            <div class="form-field">
              <label class="form-label" for="login-username">Username</label>
              <input class="input" id="login-username" required autocomplete="username" placeholder="Enter staff or teacher username" />
            </div>
            <div class="form-field">
              <label class="form-label" for="login-password">Password</label>
              <input class="input" type="password" id="login-password" required autocomplete="current-password" placeholder="Enter password" />
            </div>
            <div id="sms-login-error" class="form-hint status-danger hidden"></div>
            <button type="submit" class="btn btn-primary" style="width:100%;">Sign In to Management Portal</button>
          </form>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:20px; padding-top:16px; border-top:1px solid var(--border-hairline); font-size:0.8125rem;">
            <a href="student%20study%20system.html">Student Study System</a>
            <a href="Super%20admin.html">Super Admin Console</a>
          </div>
          <p class="form-hint" style="margin-top:12px;">Developed by Problem Solvers Team</p>
        </div>
      </div>
    `;

    document.getElementById('sms-login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const username = document.getElementById('login-username').value.trim();
      const passcode = document.getElementById('login-password').value;
      const errEl = document.getElementById('sms-login-error');
      const d = P.getData();

      const staffMatch = d.staffUsers.find(
        (u) => u.username.toLowerCase() === username.toLowerCase() && u.passcode === passcode && u.status !== 'Suspended'
      );
      if (staffMatch) {
        setStaffSession({
          id: staffMatch.id,
          fullName: staffMatch.fullName,
          role: staffMatch.role,
          username: staffMatch.username,
        });
        P.logActivity({
          description: `Staff member ${staffMatch.fullName} signed into School Management System`,
          userName: staffMatch.fullName,
          userRole: staffMatch.role,
          category: 'Authentication',
          portal: 'School Management System',
        });
        renderApp();
        return;
      }

      const teacherMatch = d.teachers.find(
        (t) => t.username && t.username.toLowerCase() === username.toLowerCase() && t.passcode === passcode && t.status !== 'Suspended'
      );
      if (teacherMatch) {
        setStaffSession({
          id: teacherMatch.id,
          fullName: teacherMatch.fullName,
          role: 'Teacher',
          username: teacherMatch.username,
          photoDataUrl: teacherMatch.photoDataUrl || '',
        });
        P.logActivity({
          description: `Teacher ${teacherMatch.fullName} signed into School Management System`,
          userName: teacherMatch.fullName,
          userRole: 'Teacher',
          category: 'Authentication',
          portal: 'School Management System',
        });
        renderApp();
        return;
      }

      errEl.textContent = 'Invalid username or password, or account suspended.';
      errEl.classList.remove('hidden');
    });
  }

  // ========================================================================
  // Navigation & Shell
  // ========================================================================

  const NAV_GROUPS = [
    {
      title: 'Overview',
      items: [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'announcements', label: 'Announcements & Notices' },
      ],
    },
    {
      title: 'Students & Academics',
      items: [
        { id: 'students', label: 'Students & Registration' },
        { id: 'section-assignment', label: 'Section Assignment' },
        { id: 'academic-setup', label: 'Years, Classes & Subjects' },
        { id: 'promotion', label: 'Student Promotion' },
        { id: 'records', label: 'Academic Records & Grades' },
        { id: 'reports', label: 'Performance Reports' },
      ],
    },
    {
      title: 'Faculty & Attendance',
      items: [
        { id: 'teachers', label: 'Teachers & Staff' },
        { id: 'attendance', label: 'Attendance Tracking' },
      ],
    },
    {
      title: 'Learning & Examinations',
      items: [
        { id: 'assignments', label: 'Assignments & Materials' },
        { id: 'practice-exams', label: 'Practice Examinations' },
        { id: 'video-tutorials', label: 'Video Tutorials' },
        { id: 'official-exams', label: 'Confidential Official Exams' },
      ],
    },
  ];

  function getNavIcon(id) {
    const icons = {
      dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',
      announcements: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
      students: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
      'section-assignment': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M3 12h18"/><path d="M3 18h18"/></svg>',
      'academic-setup': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
      promotion: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m18 15-6-6-6 6"/></svg>',
      records: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
      reports: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
      teachers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
      attendance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
      assignments: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
      'practice-exams': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
      'video-tutorials': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>',
      'official-exams': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    };
    return icons[id] || icons.dashboard;
  }

  function getViewLabel(viewId) {
    for (const g of NAV_GROUPS) {
      const found = g.items.find((i) => i.id === viewId);
      if (found) return found.label;
    }
    return 'Dashboard';
  }

  function renderApp() {
    const session = getStaffSession();
    if (!session) {
      renderAuthGate();
      return;
    }

    const data = P.getData();
    const config = P.getConfig();
    const officialExams = P.getOfficialExams('sms_authorized');
    const theme = document.documentElement.getAttribute('data-theme') || 'light';

    const counts = {
      students: data.students.length,
      teachers: data.teachers.length,
      'practice-exams': data.practiceExams.length,
      'video-tutorials': data.videoTutorials.length,
      'official-exams': officialExams.length,
    };

    const navHTML = NAV_GROUPS.map(
      (group) => `
      <div>
        <div class="nav-group-title">${P.escapeHTML(group.title)}</div>
        <div class="nav-list">
          ${group.items
            .map(
              (item) => `
            <button type="button" class="nav-item ${STATE.view === item.id ? 'active' : ''}" data-nav="${item.id}">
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
        <div class="sidebar-scrim ${STATE.sidebarOpen ? 'open' : ''}" id="sms-sidebar-scrim"></div>
        <aside class="sidebar ${STATE.sidebarOpen ? 'open' : ''}" aria-label="School Management Navigation">
          <div class="sidebar-brand">
            <div class="sidebar-crest">${P.renderCrestSVG(24)}</div>
            <div class="sidebar-brand-text">
              <div class="sidebar-school-name">${P.escapeHTML(config.schoolName)}</div>
              <div class="sidebar-portal-label">School Management System</div>
            </div>
          </div>

          <nav class="sidebar-nav">${navHTML}</nav>

          <div class="sidebar-footer">
            <div class="portal-links">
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
              <button type="button" class="mobile-menu-btn" id="sms-menu-btn" aria-label="Open navigation menu">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
              </button>
              <div class="topbar-title-group">
                <div class="topbar-breadcrumb">${P.escapeHTML(getViewLabel(STATE.view))}</div>
              </div>
            </div>

            <div class="topbar-actions">
              <span class="meta-line" style="margin-right:6px;">
                <span>${P.escapeHTML(session.fullName)}</span>
                <span aria-hidden="true">·</span>
                <span>${P.escapeHTML(session.role)}</span>
              </span>
              <button type="button" class="icon-btn" id="sms-notif-btn" title="Notifications" aria-label="Notifications">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                ${data.notifications.length > 0 ? `<span class="icon-btn-count">${data.notifications.length}</span>` : ''}
              </button>
              <button type="button" class="icon-btn" id="sms-theme-btn" title="Toggle light or dark theme" aria-label="Toggle theme">
                ${theme === 'dark' ? '☀' : '☾'}
              </button>
              <button type="button" class="btn btn-sm" id="sms-logout-btn">Sign Out</button>
            </div>
          </header>

          <main class="main-content" id="sms-main-view"></main>
        </div>
      </div>
    `;

    bindShellEvents();
    renderCurrentView(data, config, officialExams, session);
  }

  function bindShellEvents() {
    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.view = btn.getAttribute('data-nav');
        STATE.sidebarOpen = false;
        renderApp();
      });
    });

    const menuBtn = document.getElementById('sms-menu-btn');
    const scrim = document.getElementById('sms-sidebar-scrim');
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

    document.getElementById('sms-theme-btn').addEventListener('click', () => {
      P.toggleTheme();
      renderApp();
    });

    document.getElementById('sms-logout-btn').addEventListener('click', () => {
      setStaffSession(null);
      setRegistrarUnlocked(false);
      renderApp();
    });

    document.getElementById('sms-notif-btn').addEventListener('click', () => {
      const data = P.getData();
      const items = data.notifications.slice(0, 20);
      P.openModal({
        title: 'Platform Notifications',
        bodyHTML:
          items.length === 0
            ? '<div class="empty-state"><p>No notifications recorded yet.</p></div>'
            : items
                .map(
                  (n) => `
              <div style="padding:12px 0; border-bottom:1px solid var(--border-hairline);">
                <div style="font-weight:600;">${P.escapeHTML(n.title)}</div>
                <div style="font-size:0.875rem; color:var(--text-secondary); margin-top:2px;">${P.escapeHTML(n.message)}</div>
                <div class="meta-line" style="margin-top:4px;">${P.formatDateTime(n.createdAt)} · ${P.escapeHTML(n.targetPortal)}</div>
              </div>
            `
                )
                .join(''),
      });
    });
  }

  // ========================================================================
  // View Router
  // ========================================================================

  function renderCurrentView(data, config, officialExams, session) {
    const main = document.getElementById('sms-main-view');
    switch (STATE.view) {
      case 'dashboard':
        renderDashboard(main, data, config, officialExams, session);
        break;
      case 'students':
        renderStudentsView(main, data, session);
        break;
      case 'section-assignment':
        renderSectionAssignmentView(main, data, session);
        break;
      case 'teachers':
        renderTeachersView(main, data, session);
        break;
      case 'academic-setup':
        renderAcademicSetupView(main, data, config, session);
        break;
      case 'promotion':
        renderPromotionView(main, data, session);
        break;
      case 'attendance':
        renderAttendanceView(main, data, session);
        break;
      case 'records':
        renderAcademicRecordsView(main, data, session);
        break;
      case 'reports':
        renderReportsView(main, data);
        break;
      case 'assignments':
        renderAssignmentsView(main, data, session);
        break;
      case 'practice-exams':
        renderPracticeExamsView(main, data, session);
        break;
      case 'video-tutorials':
        renderVideoTutorialsView(main, data, session);
        break;
      case 'official-exams':
        renderOfficialExamsView(main, data, officialExams, session);
        break;
      case 'announcements':
        renderAnnouncementsView(main, data, session);
        break;
      default:
        renderDashboard(main, data, config, officialExams, session);
    }
  }

  // ========================================================================
  // 1. Dashboard View
  // ========================================================================

  function renderDashboard(main, data, config, officialExams, session) {
    const activeYear = data.academicYears.find((y) => y.id === config.activeAcademicYearId);
    const totalResults = data.practiceResults.length;
    const avgPracticeScore =
      totalResults > 0
        ? Math.round(
            data.practiceResults.reduce((acc, r) => acc + Number(r.percentage || 0), 0) / totalResults
          )
        : 0;

    // Class distribution chart data
    const gradeCounts = {};
    for (const cls of data.classes) {
      gradeCounts[cls.grade] = 0;
    }
    for (const st of data.students) {
      gradeCounts[st.grade] = (gradeCounts[st.grade] || 0) + 1;
    }
    const maxGradeCount = Math.max(1, ...Object.values(gradeCounts));

    // Recent attendance summary
    const presentCount = data.studentAttendance.filter((a) => a.status === 'Present').length;
    const attendanceRate =
      data.studentAttendance.length > 0
        ? Math.round((presentCount / data.studentAttendance.length) * 100)
        : 0;

    const defaultBanner = '/src/assets/images/campus_banner_1796369490056.jpg';
    const customBannerStyle =
      config.campusBannerUrl && config.campusBannerUrl !== defaultBanner
        ? `style="background-image: url('${P.escapeHTML(config.campusBannerUrl)}');"`
        : '';

    main.innerHTML = `
      <div class="campus-hero" ${customBannerStyle}>
        <div class="campus-hero-scrim"></div>
        <div class="campus-hero-body">
          <div>
            <h2>${P.escapeHTML(config.schoolName)}</h2>
            <p>
               · Signed in as ${P.escapeHTML(session.fullName)} (${P.escapeHTML(session.role)})
            </p>
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" data-jump="practice-exams">Create Practice Exam</button>
            <button type="button" class="btn" data-jump="official-exams" style="background:rgba(255,255,255,0.14); color:#fff; border-color:rgba(255,255,255,0.28);">Prepare Official Exam</button>
          </div>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Registered Students</div>
          <div class="kpi-value">${data.students.length}</div>
          <div class="kpi-note">${data.classes.length} active class grade(s)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Faculty &amp; Teachers</div>
          <div class="kpi-value">${data.teachers.length}</div>
          <div class="kpi-note">${data.subjects.length} curriculum subject(s)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Published Practice Exams</div>
          <div class="kpi-value">${data.practiceExams.length}</div>
          <div class="kpi-note">${totalResults} student attempt(s) · ${avgPracticeScore}% avg</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Confidential Official Exams</div>
          <div class="kpi-value">${officialExams.length}</div>
          <div class="kpi-note">Restricted repository · ${attendanceRate}% attendance</div>
        </div>
      </div>

      <div class="grid-2 section-block">
        <div class="chart-panel">
          <div class="chart-title">Enrollment by Grade Level</div>
          <div class="chart-subtitle">Live distribution of registered students across school grades</div>
          ${
            Object.keys(gradeCounts).length === 0
              ? '<div class="empty-state"><p>Create classes and register students to view grade distribution.</p></div>'
              : `<div class="bar-chart-list">
                  ${Object.entries(gradeCounts)
                    .map(
                      ([grade, count]) => `
                    <div class="bar-row">
                      <div class="bar-label">${P.escapeHTML(grade)}</div>
                      <div class="bar-track"><div class="bar-fill" style="width:${Math.round((count / maxGradeCount) * 100)}%"></div></div>
                      <div class="bar-value">${count}</div>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
          }
        </div>

        <div class="chart-panel">
          <div class="chart-title">Recent Practice Exam Results</div>
          <div class="chart-subtitle">Latest student completions synced from the Student Study System</div>
          ${
            data.practiceResults.length === 0
              ? '<div class="empty-state"><p>No student practice exam attempts recorded yet.</p></div>'
              : `<div class="bar-chart-list">
                  ${data.practiceResults
                    .slice(0, 5)
                    .map(
                      (r) => `
                    <div class="bar-row">
                      <div class="bar-label" title="${P.escapeHTML(r.studentName)}">${P.escapeHTML(r.studentName)} · ${P.escapeHTML(r.subject)}</div>
                      <div class="bar-track"><div class="bar-fill" style="width:${Number(r.percentage || 0)}%"></div></div>
                      <div class="bar-value">${Number(r.percentage || 0)}%</div>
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
          <h2>Recent School Announcements</h2>
          <button type="button" class="btn btn-sm" data-jump="announcements">Manage Announcements</button>
        </div>
        ${
          data.announcements.length === 0
            ? '<p class="form-hint">No announcements published yet.</p>'
            : data.announcements
                .slice(0, 4)
                .map(
                  (a) => `
              <div style="padding:12px 0; border-bottom:1px solid var(--border-hairline);">
                <div style="font-weight:600;">${P.escapeHTML(a.title)}</div>
                <p style="font-size:0.875rem; color:var(--text-secondary); margin-top:4px;">${P.escapeHTML(a.message)}</p>
                <div class="meta-line" style="margin-top:6px;">
                  <span>Audience: ${P.escapeHTML(a.audience)}</span>
                  <span aria-hidden="true">·</span>
                  <span>By ${P.escapeHTML(a.authorName)}</span>
                  <span aria-hidden="true">·</span>
                  <span>${P.formatDateTime(a.createdAt)}</span>
                </div>
              </div>
            `
                )
                .join('')
        }
      </div>
    `;

    main.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.view = btn.getAttribute('data-jump');
        renderApp();
      });
    });
  }

  // ========================================================================
  // 2. Students & HIDDEN Registrar-Protected Registration
  // ========================================================================

  function renderStudentsView(main, data, session) {
    const unlocked = isRegistrarUnlocked();
    const grades = [...new Set(data.classes.map((c) => c.grade))];

    const filtered = data.students.filter((st) => {
      const q = STATE.studentSearch.toLowerCase();
      const matchesSearch =
        !q ||
        st.fullName.toLowerCase().includes(q) ||
        st.studentCode.toLowerCase().includes(q) ||
        st.grade.toLowerCase().includes(q) ||
        (st.section || '').toLowerCase().includes(q);
      const matchesGrade = STATE.studentGradeFilter === 'ALL' || st.grade === STATE.studentGradeFilter;
      return matchesSearch && matchesGrade;
    });

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Student Directory &amp; Registrar Control</h1>
          <p class="page-subtitle">Student registration is hidden by default and accessible only to authorized registrars.</p>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          ${
            unlocked
              ? `<button type="button" class="btn btn-danger" id="sms-lock-reg-btn">Lock Registration</button>`
              : `<button type="button" class="btn btn-primary" id="sms-unlock-reg-btn">Unlock Student Registration</button>`
          }
          <button type="button" class="btn" id="sms-export-students-btn">Export CSV</button>
        </div>
      </div>

      ${
        unlocked
          ? `
        <div class="surface-panel section-block" id="registrar-registration-panel">
          <div class="section-heading-row">
            <div>
              <h2>New Student Registration (Registrar Authorized)</h2>
              <p class="form-hint">Register an enrolled student. Ensure classes and sections exist in Academic Setup first.</p>
            </div>
            <span class="status-text status-success">Registrar Unlocked</span>
          </div>
          <form id="sms-register-student-form" class="form-grid-3">
            <div class="form-field">
              <label class="form-label" for="st-fullname">Student Full Name</label>
              <input class="input" id="st-fullname" required placeholder="Full legal name" />
            </div>
            <div class="form-field">
              <label class="form-label" for="st-code">Student ID / Username</label>
              <input class="input font-mono" id="st-code" required placeholder="e.g. IBD-2026-001" />
            </div>
            <div class="form-field">
              <label class="form-label" for="st-gender">Gender</label>
              <select class="select" id="st-gender">
                <option value="Female">Female</option>
                <option value="Male">Male</option>
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="st-grade">Grade Level</label>
              <select class="select" id="st-grade" required>
                <option value="">Select Grade</option>
                ${grades.map((g) => `<option value="${P.escapeHTML(g)}">${P.escapeHTML(g)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="st-section">Initial Section</label>
              <select class="select" id="st-section">
                <option value="Unassigned">Unassigned (Use Auto-Assign)</option>
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="st-prev-avg">Previous Year Average (%)</label>
              <input class="input font-mono" type="number" id="st-prev-avg" min="0" max="100" step="0.1" value="0" required />
            </div>
            <div class="form-field">
              <label class="form-label" for="st-dob">Date of Birth</label>
              <input class="input" type="date" id="st-dob" />
            </div>
            <div class="form-field">
              <label class="form-label" for="st-guardian">Guardian Full Name</label>
              <input class="input" id="st-guardian" placeholder="Parent or guardian name" />
            </div>
            <div class="form-field">
              <label class="form-label" for="st-guardian-phone">Guardian Phone</label>
              <input class="input font-mono" id="st-guardian-phone" placeholder="+251..." />
            </div>
            <div class="form-field full-span">
              <label class="form-label" for="st-photo">Student Photograph (Optional)</label>
              <input class="input" type="file" id="st-photo" accept="image/*" />
            </div>
            <div class="form-field full-span">
              <button type="submit" class="btn btn-primary">Register Student Record</button>
            </div>
          </form>
        </div>
      `
          : `
        <div class="notice-box section-block">
          <div>
            <strong>Student Registration Protected</strong>
            <p class="form-hint" style="margin-top:4px;">
              The student registration interface is concealed by default. An authorized registrar must unlock it using the private registration password.
            </p>
          </div>
        </div>
      `
      }

      <div class="toolbar-row">
        <div class="search-input-wrap">
          <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input class="input" id="sms-student-search" value="${P.escapeHTML(STATE.studentSearch)}" placeholder="Search by name, student ID, grade, or section..." />
        </div>
        <div class="segmented-bar">
          <button type="button" class="segmented-btn ${STATE.studentGradeFilter === 'ALL' ? 'active' : ''}" data-grade-filter="ALL">All Grades</button>
          ${grades
            .map(
              (g) => `<button type="button" class="segmented-btn ${STATE.studentGradeFilter === g ? 'active' : ''}" data-grade-filter="${P.escapeHTML(g)}">${P.escapeHTML(g)}</button>`
            )
            .join('')}
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="empty-state">
              <h3>No Students Found</h3>
              <p>${data.students.length === 0 ? 'No students have been registered yet. Unlock student registration as an authorized registrar to enroll students.' : 'No students match your current search criteria.'}</p>
            </div>`
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Student ID</th>
                    <th>Grade</th>
                    <th>Section</th>
                    <th class="num-col">Prev Avg %</th>
                    <th>Guardian</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered
                    .map(
                      (st) => `
                    <tr>
                      <td>
                        <div style="display:flex; align-items:center; gap:10px;">
                          ${P.renderAvatarHTML(st.photoDataUrl, st.fullName)}
                          <div>
                            <div style="font-weight:600;">${P.escapeHTML(st.fullName)}</div>
                            <div class="form-hint">${P.escapeHTML(st.gender || '—')}</div>
                          </div>
                        </div>
                      </td>
                      <td class="font-mono">${P.escapeHTML(st.studentCode)}</td>
                      <td>${P.escapeHTML(st.grade)}</td>
                      <td>${P.escapeHTML(st.section || 'Unassigned')}</td>
                      <td class="num-col">${Number(st.previousAverage || 0).toFixed(1)}%</td>
                      <td>
                        <div>${P.escapeHTML(st.guardianName || '—')}</div>
                        <div class="form-hint font-mono">${P.escapeHTML(st.guardianPhone || '')}</div>
                      </td>
                      <td>
                        <div style="display:flex; gap:6px;">
                          <button type="button" class="btn btn-sm" data-edit-student="${st.id}">Edit</button>
                          <button type="button" class="btn btn-sm" data-delete-student="${st.id}">Remove</button>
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
    `;

    // Unlock Registrar Modal
    const unlockBtn = document.getElementById('sms-unlock-reg-btn');
    if (unlockBtn) {
      unlockBtn.addEventListener('click', () => {
        P.openModal({
          title: 'Registrar Security Verification',
          bodyHTML: `
            <form id="registrar-unlock-form">
              <p style="font-size:0.875rem; color:var(--text-secondary); margin-bottom:14px;">
                Enter the private registrar registration password configured by the Super Admin to reveal student enrollment controls.
              </p>
              <div class="form-field">
                <label class="form-label" for="reg-passcode-input">Private Registration Password</label>
                <input class="input" type="password" id="reg-passcode-input" required placeholder="Enter private registrar password" />
              </div>
              <div id="reg-unlock-error" class="form-hint status-danger hidden" style="margin-top:8px;"></div>
              <div class="modal-footer">
                <button type="button" class="btn" onclick="window.IBDPlatform.closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Verify &amp; Unlock</button>
              </div>
            </form>
          `,
          onMount: () => {
            document.getElementById('registrar-unlock-form').addEventListener('submit', (e) => {
              e.preventDefault();
              const entered = document.getElementById('reg-passcode-input').value;
              const cfg = P.getConfig();
              if (cfg.registrarPasscode && entered === cfg.registrarPasscode) {
                setRegistrarUnlocked(true);
                P.logActivity({
                  description: `${session.fullName} unlocked the restricted Student Registration module`,
                  userName: session.fullName,
                  userRole: session.role,
                  category: 'Security',
                  portal: 'School Management System',
                });
                P.closeModal();
                P.showToast('Student registration unlocked for this registrar session.', 'success');
                renderApp();
              } else {
                const err = document.getElementById('reg-unlock-error');
                err.textContent = 'Incorrect registrar registration password.';
                err.classList.remove('hidden');
              }
            });
          },
        });
      });
    }

    const lockBtn = document.getElementById('sms-lock-reg-btn');
    if (lockBtn) {
      lockBtn.addEventListener('click', () => {
        setRegistrarUnlocked(false);
        P.showToast('Student registration locked.', 'info');
        renderApp();
      });
    }

    // Dynamic section options when grade changes inside registration form
    const gradeSelect = document.getElementById('st-grade');
    const secSelect = document.getElementById('st-section');
    if (gradeSelect && secSelect) {
      gradeSelect.addEventListener('change', () => {
        const cls = data.classes.find((c) => c.grade === gradeSelect.value);
        const sections = cls ? cls.sections : [];
        secSelect.innerHTML =
          '<option value="Unassigned">Unassigned (Use Auto-Assign)</option>' +
          sections.map((s) => `<option value="${P.escapeHTML(s)}">Section ${P.escapeHTML(s)}</option>`).join('');
      });
    }

    // Submit new student
    const regForm = document.getElementById('sms-register-student-form');
    if (regForm) {
      regForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!isRegistrarUnlocked()) {
          P.showToast('Registrar authorization required.', 'error');
          return;
        }
        const fullName = document.getElementById('st-fullname').value.trim();
        const studentCode = document.getElementById('st-code').value.trim();
        const gender = document.getElementById('st-gender').value;
        const grade = document.getElementById('st-grade').value;
        const section = document.getElementById('st-section').value;
        const previousAverage = Number(document.getElementById('st-prev-avg').value || 0);
        const dob = document.getElementById('st-dob').value;
        const guardianName = document.getElementById('st-guardian').value.trim();
        const guardianPhone = document.getElementById('st-guardian-phone').value.trim();
        const photoFile = document.getElementById('st-photo').files[0];

        const d = P.getData();
        if (d.students.some((s) => s.studentCode.toLowerCase() === studentCode.toLowerCase())) {
          P.showToast('A student with that Student ID already exists.', 'error');
          return;
        }

        let photoDataUrl = '';
        if (photoFile) {
          try {
            photoDataUrl = await P.readImageAsDataUrl(photoFile);
          } catch (err) {
            P.showToast(err.message, 'error');
            return;
          }
        }

        const cfg = P.getConfig();
        d.students.push({
          id: P.generateId('stu'),
          studentCode,
          fullName,
          gender,
          dob,
          guardianName,
          guardianPhone,
          grade,
          section,
          previousAverage,
          academicYearId: cfg.activeAcademicYearId,
          photoDataUrl,
          status: 'Active',
          createdAt: new Date().toISOString(),
        });
        P.saveData(d, 'student_registered');
        P.logActivity({
          description: `Registered student ${fullName} (${studentCode})`,
          userName: session.fullName,
          userRole: 'Registrar',
          category: 'Student Registration',
          relatedClassSubject: `${grade} ${section !== 'Unassigned' ? 'Section ' + section : ''}`.trim(),
          portal: 'School Management System',
        });
        P.showToast(`Student ${fullName} registered successfully.`, 'success');
        renderApp();
      });
    }

    // Search & filter
    document.getElementById('sms-student-search').addEventListener('input', (e) => {
      STATE.studentSearch = e.target.value;
      renderApp();
      const input = document.getElementById('sms-student-search');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    });

    document.querySelectorAll('[data-grade-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.studentGradeFilter = btn.getAttribute('data-grade-filter');
        renderApp();
      });
    });

    // Export CSV
    document.getElementById('sms-export-students-btn').addEventListener('click', () => {
      P.exportCSV(
        'ifa-boru-dima-students.csv',
        ['Student ID', 'Full Name', 'Gender', 'Grade', 'Section', 'Previous Average (%)', 'Guardian', 'Phone'],
        filtered.map((s) => [s.studentCode, s.fullName, s.gender, s.grade, s.section, s.previousAverage, s.guardianName, s.guardianPhone])
      );
    });

    // Edit Student Modal
    document.querySelectorAll('[data-edit-student]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-edit-student');
        const d = P.getData();
        const st = d.students.find((s) => s.id === id);
        if (!st) return;
        const cls = d.classes.find((c) => c.grade === st.grade);
        const sections = cls ? cls.sections : [];

        P.openModal({
          title: `Edit Student — ${st.fullName}`,
          bodyHTML: `
            <form id="edit-student-form" class="form-grid">
              <div class="form-field">
                <label class="form-label">Full Name</label>
                <input class="input" id="edit-st-name" value="${P.escapeHTML(st.fullName)}" required />
              </div>
              <div class="form-field">
                <label class="form-label">Grade</label>
                <select class="select" id="edit-st-grade">
                  ${grades.map((g) => `<option value="${P.escapeHTML(g)}" ${g === st.grade ? 'selected' : ''}>${P.escapeHTML(g)}</option>`).join('')}
                </select>
              </div>
              <div class="form-field">
                <label class="form-label">Section</label>
                <select class="select" id="edit-st-section">
                  <option value="Unassigned" ${st.section === 'Unassigned' ? 'selected' : ''}>Unassigned</option>
                  ${sections.map((s) => `<option value="${P.escapeHTML(s)}" ${s === st.section ? 'selected' : ''}>Section ${P.escapeHTML(s)}</option>`).join('')}
                </select>
              </div>
              <div class="form-field">
                <label class="form-label">Previous Average (%)</label>
                <input class="input font-mono" type="number" id="edit-st-avg" min="0" max="100" step="0.1" value="${Number(st.previousAverage || 0)}" />
              </div>
              <div class="form-field">
                <label class="form-label">Guardian Name</label>
                <input class="input" id="edit-st-guardian" value="${P.escapeHTML(st.guardianName || '')}" />
              </div>
              <div class="form-field">
                <label class="form-label">Guardian Phone</label>
                <input class="input font-mono" id="edit-st-phone" value="${P.escapeHTML(st.guardianPhone || '')}" />
              </div>
              <div class="modal-footer full-span">
                <button type="button" class="btn" onclick="window.IBDPlatform.closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Save Changes</button>
              </div>
            </form>
          `,
          onMount: () => {
            const editGradeSel = document.getElementById('edit-st-grade');
            const editSecSel = document.getElementById('edit-st-section');
            if (editGradeSel && editSecSel) {
              editGradeSel.addEventListener('change', () => {
                const selectedCls = P.getData().classes.find((c) => c.grade === editGradeSel.value);
                const newSections = selectedCls ? selectedCls.sections : [];
                editSecSel.innerHTML =
                  '<option value="Unassigned">Unassigned</option>' +
                  newSections.map((s) => `<option value="${P.escapeHTML(s)}">Section ${P.escapeHTML(s)}</option>`).join('');
              });
            }
            document.getElementById('edit-student-form').addEventListener('submit', (e) => {
              e.preventDefault();
              const fresh = P.getData();
              const target = fresh.students.find((s) => s.id === id);
              if (!target) return;
              target.fullName = document.getElementById('edit-st-name').value.trim();
              target.grade = document.getElementById('edit-st-grade').value;
              target.section = document.getElementById('edit-st-section').value;
              target.previousAverage = Number(document.getElementById('edit-st-avg').value || 0);
              target.guardianName = document.getElementById('edit-st-guardian').value.trim();
              target.guardianPhone = document.getElementById('edit-st-phone').value.trim();
              P.saveData(fresh, 'student_updated');
              P.logActivity({
                description: `Updated student information for ${target.fullName} (${target.studentCode})`,
                userName: session.fullName,
                userRole: session.role,
                category: 'Student Records',
                relatedClassSubject: `${target.grade} Section ${target.section}`,
                portal: 'School Management System',
              });
              P.closeModal();
              P.showToast('Student information updated.', 'success');
              renderApp();
            });
          },
        });
      });
    });

    // Delete Student
    document.querySelectorAll('[data-delete-student]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-delete-student');
        const d = P.getData();
        const st = d.students.find((s) => s.id === id);
        if (!st) return;
        d.students = d.students.filter((s) => s.id !== id);
        P.saveData(d, 'student_removed');
        P.logActivity({
          description: `Removed student record ${st.fullName} (${st.studentCode})`,
          userName: session.fullName,
          userRole: session.role,
          category: 'Student Records',
          relatedClassSubject: st.grade,
          portal: 'School Management System',
        });
        P.showToast('Student record removed.', 'info');
        renderApp();
      });
    });
  }

  // ========================================================================
  // 3. Intelligent Automatic Student Section Assignment
  // ========================================================================

  function renderSectionAssignmentView(main, data, session) {
    const grades = data.classes.map((c) => c.grade);
    if (!STATE.sectionAssignGrade && grades.length > 0) {
      STATE.sectionAssignGrade = grades[0];
    }

    const selectedClass = data.classes.find((c) => c.grade === STATE.sectionAssignGrade);
    const availableSections = selectedClass ? selectedClass.sections : [];
    const studentsInGrade = data.students.filter((s) => s.grade === STATE.sectionAssignGrade);

    // Current rank list
    const rankedCurrent = [...studentsInGrade].sort(
      (a, b) => Number(b.previousAverage || 0) - Number(a.previousAverage || 0)
    );

    // Section distribution stats
    const sectionStats = availableSections.map((sec) => {
      const members = studentsInGrade.filter((s) => s.section === sec);
      const avg =
        members.length > 0
          ? members.reduce((acc, s) => acc + Number(s.previousAverage || 0), 0) / members.length
          : 0;
      return { section: sec, count: members.length, avg };
    });

    const canModifySections = isRegistrarUnlocked() || session.role === 'Registrar' || session.role === 'Administrator';

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Intelligent Student Section Assignment</h1>
          <p class="page-subtitle">Ranks students by previous academic year averages, balances sections automatically, and supports authorized manual overrides.</p>
        </div>
      </div>

      ${
        grades.length === 0
          ? `<div class="empty-state">
              <h3>No Classes &amp; Sections Configured</h3>
              <p>Create grades and sections in Academic Setup before running intelligent section assignment.</p>
              <button type="button" class="btn btn-primary" data-jump-setup>Go to Academic Setup</button>
            </div>`
          : `
        <div class="surface-panel section-block">
          <div class="form-grid-3">
            <div class="form-field">
              <label class="form-label" for="sa-grade">Target Grade Level</label>
              <select class="select" id="sa-grade">
                ${grades.map((g) => `<option value="${P.escapeHTML(g)}" ${g === STATE.sectionAssignGrade ? 'selected' : ''}>${P.escapeHTML(g)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="sa-strategy">Distribution Algorithm</label>
              <select class="select" id="sa-strategy">
                <option value="balanced" ${STATE.sectionAssignStrategy === 'balanced' ? 'selected' : ''}>Academic Merit Balanced (Serpentine)</option>
                <option value="tiered" ${STATE.sectionAssignStrategy === 'tiered' ? 'selected' : ''}>Performance Tiered (Top Rank First)</option>
              </select>
            </div>
            <div class="form-field" style="justify-content:flex-end;">
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="btn btn-primary" id="sa-analyze-btn" ${studentsInGrade.length === 0 || availableSections.length === 0 ? 'disabled' : ''}>
                  Analyze &amp; Preview Assignment
                </button>
                ${
                  STATE.sectionAssignPreview
                    ? `<button type="button" class="btn btn-primary" id="sa-apply-btn">Apply Assignment</button>`
                    : ''
                }
              </div>
            </div>
          </div>
          <div class="meta-line" style="margin-top:12px;">
            <span>Available Sections: ${availableSections.length ? availableSections.map((s) => 'Section ' + P.escapeHTML(s)).join(', ') : 'None configured'}</span>
            <span aria-hidden="true">·</span>
            <span>Enrolled in ${P.escapeHTML(STATE.sectionAssignGrade)}: ${studentsInGrade.length} student(s)</span>
          </div>
        </div>

        <div class="grid-2 section-block">
          <div class="chart-panel">
            <div class="chart-title">Section Headcount Distribution</div>
            <div class="chart-subtitle">Current student count per section in ${P.escapeHTML(STATE.sectionAssignGrade)}</div>
            ${
              sectionStats.length === 0
                ? '<p class="form-hint">No sections configured for this grade.</p>'
                : `<div class="bar-chart-list">
                    ${sectionStats
                      .map((st) => {
                        const maxC = Math.max(1, ...sectionStats.map((x) => x.count));
                        return `
                          <div class="bar-row">
                            <div class="bar-label">Section ${P.escapeHTML(st.section)}</div>
                            <div class="bar-track"><div class="bar-fill" style="width:${Math.round((st.count / maxC) * 100)}%"></div></div>
                            <div class="bar-value">${st.count}</div>
                          </div>
                        `;
                      })
                      .join('')}
                  </div>`
            }
          </div>

          <div class="chart-panel">
            <div class="chart-title">Section Academic Mean (%)</div>
            <div class="chart-subtitle">Average previous-year score per section to verify balance</div>
            ${
              sectionStats.length === 0
                ? '<p class="form-hint">No sections configured for this grade.</p>'
                : `<div class="bar-chart-list">
                    ${sectionStats
                      .map(
                        (st) => `
                        <div class="bar-row">
                          <div class="bar-label">Section ${P.escapeHTML(st.section)}</div>
                          <div class="bar-track"><div class="bar-fill" style="width:${Math.round(st.avg)}%"></div></div>
                          <div class="bar-value">${st.avg.toFixed(1)}%</div>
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
            <h2>${STATE.sectionAssignPreview ? 'Proposed Ranking & Section Distribution Preview' : 'Student Academic Ranking & Manual Section Override'}</h2>
            ${
              STATE.sectionAssignPreview
                ? '<button type="button" class="btn btn-sm" id="sa-clear-preview-btn">Clear Preview</button>'
                : ''
            }
          </div>
          ${
            rankedCurrent.length === 0
              ? '<div class="empty-state"><p>No students enrolled in this grade yet.</p></div>'
              : `<div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th class="num-col">Rank</th>
                        <th>Student</th>
                        <th>Student ID</th>
                        <th class="num-col">Prev Avg %</th>
                        <th>Current Section</th>
                        ${STATE.sectionAssignPreview ? '<th>Recommended</th>' : ''}
                        <th>Manual Override (Registrar)</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${(STATE.sectionAssignPreview || rankedCurrent.map((s, idx) => ({
                        studentId: s.id,
                        fullName: s.fullName,
                        studentCode: s.studentCode,
                        previousAverage: Number(s.previousAverage || 0),
                        rank: idx + 1,
                        currentSection: s.section || 'Unassigned',
                        recommendedSection: null,
                      })))
                        .map(
                          (row) => `
                        <tr>
                          <td class="num-col">#${row.rank}</td>
                          <td style="font-weight:600;">${P.escapeHTML(row.fullName)}</td>
                          <td class="font-mono">${P.escapeHTML(row.studentCode)}</td>
                          <td class="num-col">${row.previousAverage.toFixed(1)}%</td>
                          <td>${P.escapeHTML(row.currentSection)}</td>
                          ${STATE.sectionAssignPreview ? `<td style="font-weight:600; color:var(--accent-primary);">Section ${P.escapeHTML(row.recommendedSection)}</td>` : ''}
                          <td>
                            <select class="select" style="min-height:34px; width:auto;" data-manual-section="${row.studentId}" ${!canModifySections ? 'disabled' : ''}>
                              <option value="Unassigned" ${row.currentSection === 'Unassigned' ? 'selected' : ''}>Unassigned</option>
                              ${availableSections
                                .map(
                                  (sec) => `<option value="${P.escapeHTML(sec)}" ${row.currentSection === sec ? 'selected' : ''}>Section ${P.escapeHTML(sec)}</option>`
                                )
                                .join('')}
                            </select>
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
      `
      }
    `;

    const jumpBtn = main.querySelector('[data-jump-setup]');
    if (jumpBtn) {
      jumpBtn.addEventListener('click', () => {
        STATE.view = 'academic-setup';
        renderApp();
      });
    }

    const gradeSel = document.getElementById('sa-grade');
    const stratSel = document.getElementById('sa-strategy');
    if (gradeSel) {
      gradeSel.addEventListener('change', () => {
        STATE.sectionAssignGrade = gradeSel.value;
        STATE.sectionAssignPreview = null;
        renderApp();
      });
    }
    if (stratSel) {
      stratSel.addEventListener('change', () => {
        STATE.sectionAssignStrategy = stratSel.value;
        STATE.sectionAssignPreview = null;
        renderApp();
      });
    }

    const analyzeBtn = document.getElementById('sa-analyze-btn');
    if (analyzeBtn) {
      analyzeBtn.addEventListener('click', () => {
        STATE.sectionAssignPreview = P.computeIntelligentSectionAssignment(
          studentsInGrade,
          availableSections,
          STATE.sectionAssignStrategy
        );
        renderApp();
      });
    }

    const clearBtn = document.getElementById('sa-clear-preview-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        STATE.sectionAssignPreview = null;
        renderApp();
      });
    }

    const applyBtn = document.getElementById('sa-apply-btn');
    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        if (!canModifySections) {
          P.showToast('Only an authorized Registrar or Administrator can commit section assignments.', 'error');
          return;
        }
        const d = P.getData();
        for (const item of STATE.sectionAssignPreview) {
          const st = d.students.find((s) => s.id === item.studentId);
          if (st) st.section = item.recommendedSection;
        }
        P.saveData(d, 'sections_assigned');
        P.logActivity({
          description: `Executed intelligent section assignment (${STATE.sectionAssignStrategy}) for ${STATE.sectionAssignGrade} (${STATE.sectionAssignPreview.length} students)`,
          userName: session.fullName,
          userRole: session.role,
          category: 'Section Assignment',
          relatedClassSubject: STATE.sectionAssignGrade,
          portal: 'School Management System',
        });
        STATE.sectionAssignPreview = null;
        P.showToast('Sections automatically assigned and saved.', 'success');
        renderApp();
      });
    }

    document.querySelectorAll('[data-manual-section]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const studentId = sel.getAttribute('data-manual-section');
        const newSection = sel.value;
        const d = P.getData();
        const st = d.students.find((s) => s.id === studentId);
        if (!st) return;
        st.section = newSection;
        P.saveData(d, 'manual_section_override');
        P.logActivity({
          description: `Manually reassigned ${st.fullName} to Section ${newSection}`,
          userName: session.fullName,
          userRole: session.role,
          category: 'Section Assignment',
          relatedClassSubject: `${st.grade} Section ${newSection}`,
          portal: 'School Management System',
        });
        P.showToast(`${st.fullName} moved to Section ${newSection}.`, 'success');
        renderApp();
      });
    });
  }

  // ========================================================================
  // 4. Teachers & Staff Registration (with Profile Photographs)
  // ========================================================================

  function renderTeachersView(main, data, session) {
    const filtered = data.teachers.filter((t) => {
      const q = STATE.teacherSearch.toLowerCase();
      return (
        !q ||
        t.fullName.toLowerCase().includes(q) ||
        (t.subjects || '').toLowerCase().includes(q) ||
        (t.assignedClasses || '').toLowerCase().includes(q)
      );
    });

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Teachers &amp; Staff Management</h1>
          <p class="page-subtitle">Register teachers with profile photographs. Published practice exams and video tutorials display the teacher's photo and full name.</p>
        </div>
      </div>

      <div class="surface-panel section-block">
        <h2 style="margin-bottom:14px;">Register New Teacher</h2>
        <form id="sms-add-teacher-form" class="form-grid-3">
          <div class="form-field">
            <label class="form-label" for="tch-name">Teacher Full Name</label>
            <input class="input" id="tch-name" required placeholder="e.g. Abebe Kebede" />
          </div>
          <div class="form-field">
            <label class="form-label" for="tch-subjects">Teaching Subject(s)</label>
            <input class="input" id="tch-subjects" required placeholder="e.g. Mathematics, Physics" />
          </div>
          <div class="form-field">
            <label class="form-label" for="tch-classes">Assigned Grades / Classes</label>
            <input class="input" id="tch-classes" placeholder="e.g. Grade 9, Grade 10" />
          </div>
          <div class="form-field">
            <label class="form-label" for="tch-qual">Qualification</label>
            <input class="input" id="tch-qual" placeholder="e.g. B.Sc. in Mathematics" />
          </div>
          <div class="form-field">
            <label class="form-label" for="tch-email">Email</label>
            <input class="input" type="email" id="tch-email" placeholder="teacher@school.edu" />
          </div>
          <div class="form-field">
            <label class="form-label" for="tch-phone">Phone Number</label>
            <input class="input font-mono" id="tch-phone" placeholder="+251..." />
          </div>
          <div class="form-field">
            <label class="form-label" for="tch-username">Portal Username</label>
            <input class="input" id="tch-username" required placeholder="Teacher login username" />
          </div>
          <div class="form-field">
            <label class="form-label" for="tch-passcode">Portal Password</label>
            <input class="input" type="password" id="tch-passcode" required minlength="4" placeholder="Create password" />
          </div>
          <div class="form-field">
            <label class="form-label" for="tch-photo">Profile Photograph (Upload)</label>
            <input class="input" type="file" id="tch-photo" accept="image/*" />
          </div>
          <div class="form-field full-span">
            <button type="submit" class="btn btn-primary">Register Teacher Profile</button>
          </div>
        </form>
      </div>

      <div class="toolbar-row">
        <div class="search-input-wrap">
          <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input class="input" id="sms-teacher-search" value="${P.escapeHTML(STATE.teacherSearch)}" placeholder="Search teachers by name, subject, or grade..." />
        </div>
      </div>

      ${
        filtered.length === 0
          ? '<div class="empty-state"><h3>No Teachers Registered</h3><p>Add your faculty members above along with their profile photographs.</p></div>'
          : `<div class="grid-3">
              ${filtered
                .map(
                  (t) => `
                <div class="surface-panel" style="display:flex; flex-direction:column; gap:12px;">
                  <div style="display:flex; align-items:center; gap:14px;">
                    ${P.renderAvatarHTML(t.photoDataUrl, t.fullName, 'avatar-lg')}
                    <div style="min-width:0;">
                      <div style="font-weight:700; font-size:1rem;">${P.escapeHTML(t.fullName)}</div>
                      <div class="form-hint">${P.escapeHTML(t.qualification || 'Secondary School Teacher')}</div>
                    </div>
                  </div>
                  <div class="meta-line">
                    <span>Subjects: ${P.escapeHTML(t.subjects || '—')}</span>
                  </div>
                  <div class="meta-line">
                    <span>Classes: ${P.escapeHTML(t.assignedClasses || 'All Assigned')}</span>
                    <span aria-hidden="true">·</span>
                    <span class="font-mono">@${P.escapeHTML(t.username)}</span>
                  </div>
                  <div style="display:flex; gap:8px; margin-top:auto; padding-top:10px; border-top:1px solid var(--border-hairline);">
                    <button type="button" class="btn btn-sm" data-update-tch-photo="${t.id}">Update Photo</button>
                    <button type="button" class="btn btn-sm" data-delete-teacher="${t.id}">Remove</button>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>`
      }
    `;

    document.getElementById('sms-add-teacher-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fullName = document.getElementById('tch-name').value.trim();
      const subjects = document.getElementById('tch-subjects').value.trim();
      const assignedClasses = document.getElementById('tch-classes').value.trim();
      const qualification = document.getElementById('tch-qual').value.trim();
      const email = document.getElementById('tch-email').value.trim();
      const phone = document.getElementById('tch-phone').value.trim();
      const username = document.getElementById('tch-username').value.trim();
      const passcode = document.getElementById('tch-passcode').value;
      const photoFile = document.getElementById('tch-photo').files[0];

      const d = P.getData();
      if (d.teachers.some((t) => t.username.toLowerCase() === username.toLowerCase())) {
        P.showToast('Teacher username already exists.', 'error');
        return;
      }

      let photoDataUrl = '';
      if (photoFile) {
        try {
          photoDataUrl = await P.readImageAsDataUrl(photoFile);
        } catch (err) {
          P.showToast(err.message, 'error');
          return;
        }
      }

      d.teachers.push({
        id: P.generateId('tch'),
        fullName,
        subjects,
        assignedClasses,
        qualification,
        email,
        phone,
        username,
        passcode,
        photoDataUrl,
        status: 'Active',
        createdAt: new Date().toISOString(),
      });
      P.saveData(d, 'teacher_registered');
      P.logActivity({
        description: `Registered teacher ${fullName} (${subjects})`,
        userName: session.fullName,
        userRole: session.role,
        category: 'Teacher Management',
        relatedClassSubject: subjects,
        portal: 'School Management System',
      });
      P.showToast(`Teacher ${fullName} registered.`, 'success');
      renderApp();
    });

    document.getElementById('sms-teacher-search').addEventListener('input', (e) => {
      STATE.teacherSearch = e.target.value;
      renderApp();
      const input = document.getElementById('sms-teacher-search');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    });

    document.querySelectorAll('[data-update-tch-photo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-update-tch-photo');
        P.openModal({
          title: 'Update Teacher Profile Photograph',
          bodyHTML: `
            <form id="update-tch-photo-form">
              <div class="form-field">
                <label class="form-label" for="new-tch-photo-file">Select Photograph</label>
                <input class="input" type="file" id="new-tch-photo-file" accept="image/*" required />
              </div>
              <div class="modal-footer">
                <button type="button" class="btn" onclick="window.IBDPlatform.closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Save Photograph</button>
              </div>
            </form>
          `,
          onMount: () => {
            document.getElementById('update-tch-photo-form').addEventListener('submit', async (e) => {
              e.preventDefault();
              const file = document.getElementById('new-tch-photo-file').files[0];
              if (!file) return;
              const dataUrl = await P.readImageAsDataUrl(file);
              const d = P.getData();
              const tch = d.teachers.find((t) => t.id === id);
              if (!tch) return;
              tch.photoDataUrl = dataUrl;
              // Sync teacher photo into existing practice exams & video tutorials
              d.practiceExams.forEach((ex) => {
                if (ex.teacherId === id) ex.teacherPhoto = dataUrl;
              });
              d.videoTutorials.forEach((vt) => {
                if (vt.teacherId === id) vt.teacherPhoto = dataUrl;
              });
              P.saveData(d, 'teacher_photo_updated');
              P.closeModal();
              P.showToast('Teacher photograph updated across platform.', 'success');
              renderApp();
            });
          },
        });
      });
    });

    document.querySelectorAll('[data-delete-teacher]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-delete-teacher');
        const d = P.getData();
        const tch = d.teachers.find((t) => t.id === id);
        d.teachers = d.teachers.filter((t) => t.id !== id);
        P.saveData(d, 'teacher_deleted');
        if (tch) {
          P.logActivity({
            description: `Removed teacher profile ${tch.fullName}`,
            userName: session.fullName,
            userRole: session.role,
            category: 'Teacher Management',
            portal: 'School Management System',
          });
        }
        renderApp();
      });
    });
  }

  // ========================================================================
  // 5. Academic Years, Classes/Sections & Subjects Setup
  // ========================================================================

  function renderAcademicSetupView(main, data, config, session) {
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Academic Years, Classes &amp; Subjects</h1>
          <p class="page-subtitle">Define the active academic year, school grade levels with available sections, and curriculum subjects.</p>
        </div>
      </div>

      <div class="grid-3 section-block">
        <div class="surface-panel">
          <h2 style="margin-bottom:12px;">Add Academic Year</h2>
          <form id="sms-add-year-form" class="form-grid" style="grid-template-columns:1fr;">
            <div class="form-field">
              <label class="form-label" for="yr-name">Academic Year Title</label>
              <input class="input" id="yr-name" required placeholder="e.g. 2026/2027" />
            </div>
            <div class="form-field">
              <label class="form-label" for="yr-start">Start Date</label>
              <input class="input" type="date" id="yr-start" />
            </div>
            <button type="submit" class="btn btn-primary">Create Academic Year</button>
          </form>
        </div>

        <div class="surface-panel">
          <h2 style="margin-bottom:12px;">Add Grade &amp; Sections</h2>
          <form id="sms-add-class-form" class="form-grid" style="grid-template-columns:1fr;">
            <div class="form-field">
              <label class="form-label" for="cls-grade">Grade Name</label>
              <input class="input" id="cls-grade" required placeholder="e.g. Grade 9" />
            </div>
            <div class="form-field">
              <label class="form-label" for="cls-sections">Sections (Comma Separated)</label>
              <input class="input" id="cls-sections" required placeholder="e.g. A, B, C" />
            </div>
            <button type="submit" class="btn btn-primary">Add Class &amp; Sections</button>
          </form>
        </div>

        <div class="surface-panel">
          <h2 style="margin-bottom:12px;">Add Curriculum Subject</h2>
          <form id="sms-add-subject-form" class="form-grid" style="grid-template-columns:1fr;">
            <div class="form-field">
              <label class="form-label" for="sub-name">Subject Name</label>
              <input class="input" id="sub-name" required placeholder="e.g. Biology" />
            </div>
            <div class="form-field">
              <label class="form-label" for="sub-code">Subject Code</label>
              <input class="input font-mono" id="sub-code" required placeholder="e.g. BIO-101" />
            </div>
            <button type="submit" class="btn btn-primary">Add Subject</button>
          </form>
        </div>
      </div>

      <div class="grid-3">
        <div class="surface-panel">
          <h3 style="margin-bottom:12px;">Academic Years (${data.academicYears.length})</h3>
          ${
            data.academicYears.length === 0
              ? '<p class="form-hint">No academic years added yet.</p>'
              : data.academicYears
                  .map(
                    (y) => `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid var(--border-hairline);">
                  <div>
                    <div style="font-weight:600;">${P.escapeHTML(y.name)}</div>
                    <div class="form-hint">${y.id === config.activeAcademicYearId ? 'Active Academic Year' : 'Inactive'}</div>
                  </div>
                  ${
                    y.id === config.activeAcademicYearId
                      ? '<span class="status-text status-success">Active</span>'
                      : `<button type="button" class="btn btn-sm" data-set-active-year="${y.id}">Set Active</button>`
                  }
                </div>
              `
                  )
                  .join('')
          }
        </div>

        <div class="surface-panel">
          <h3 style="margin-bottom:12px;">Classes &amp; Sections (${data.classes.length})</h3>
          ${
            data.classes.length === 0
              ? '<p class="form-hint">No classes configured yet.</p>'
              : data.classes
                  .map(
                    (c) => `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid var(--border-hairline);">
                  <div>
                    <div style="font-weight:600;">${P.escapeHTML(c.grade)}</div>
                    <div class="form-hint">Sections: ${c.sections.map((s) => P.escapeHTML(s)).join(', ')}</div>
                  </div>
                  <button type="button" class="btn btn-sm" data-delete-class="${c.id}">Remove</button>
                </div>
              `
                  )
                  .join('')
          }
        </div>

        <div class="surface-panel">
          <h3 style="margin-bottom:12px;">Subjects (${data.subjects.length})</h3>
          ${
            data.subjects.length === 0
              ? '<p class="form-hint">No subjects configured yet.</p>'
              : data.subjects
                  .map(
                    (s) => `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid var(--border-hairline);">
                  <div>
                    <div style="font-weight:600;">${P.escapeHTML(s.name)}</div>
                    <div class="form-hint font-mono">${P.escapeHTML(s.code)}</div>
                  </div>
                  <button type="button" class="btn btn-sm" data-delete-subject="${s.id}">Remove</button>
                </div>
              `
                  )
                  .join('')
          }
        </div>
      </div>
    `;

    document.getElementById('sms-add-year-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('yr-name').value.trim();
      const startDate = document.getElementById('yr-start').value;
      const d = P.getData();
      const cfg = P.getConfig();
      const id = P.generateId('yr');
      d.academicYears.push({ id, name, startDate, createdAt: new Date().toISOString() });
      if (!cfg.activeAcademicYearId) {
        cfg.activeAcademicYearId = id;
        P.saveConfig(cfg, 'active_year_set');
      }
      P.saveData(d, 'academic_year_added');
      P.logActivity({
        description: `Created academic year ${name}`,
        userName: session.fullName,
        userRole: session.role,
        category: 'Academic Setup',
        portal: 'School Management System',
      });
      renderApp();
    });

    document.getElementById('sms-add-class-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const grade = document.getElementById('cls-grade').value.trim();
      const sections = document
        .getElementById('cls-sections')
        .value.split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (!grade || sections.length === 0) return;
      const d = P.getData();
      if (d.classes.some((c) => c.grade.toLowerCase() === grade.toLowerCase())) {
        P.showToast('This grade already exists.', 'error');
        return;
      }
      d.classes.push({ id: P.generateId('cls'), grade, sections });
      P.saveData(d, 'class_added');
      P.logActivity({
        description: `Added class ${grade} with sections ${sections.join(', ')}`,
        userName: session.fullName,
        userRole: session.role,
        category: 'Academic Setup',
        relatedClassSubject: grade,
        portal: 'School Management System',
      });
      renderApp();
    });

    document.getElementById('sms-add-subject-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('sub-name').value.trim();
      const code = document.getElementById('sub-code').value.trim();
      const d = P.getData();
      d.subjects.push({ id: P.generateId('sub'), name, code });
      P.saveData(d, 'subject_added');
      P.logActivity({
        description: `Added subject ${name} (${code})`,
        userName: session.fullName,
        userRole: session.role,
        category: 'Academic Setup',
        relatedClassSubject: name,
        portal: 'School Management System',
      });
      renderApp();
    });

    document.querySelectorAll('[data-set-active-year]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cfg = P.getConfig();
        cfg.activeAcademicYearId = btn.getAttribute('data-set-active-year');
        P.saveConfig(cfg, 'active_year_changed');
        renderApp();
      });
    });

    document.querySelectorAll('[data-delete-class]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-delete-class');
        const d = P.getData();
        d.classes = d.classes.filter((c) => c.id !== id);
        P.saveData(d, 'class_deleted');
        renderApp();
      });
    });

    document.querySelectorAll('[data-delete-subject]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-delete-subject');
        const d = P.getData();
        d.subjects = d.subjects.filter((s) => s.id !== id);
        P.saveData(d, 'subject_deleted');
        renderApp();
      });
    });
  }

  // ========================================================================
  // 6. Student Promotion Management
  // ========================================================================

  function renderPromotionView(main, data, session) {
    const grades = data.classes.map((c) => c.grade);

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Student Promotion Management</h1>
          <p class="page-subtitle">Promote passing students to the next grade level based on recorded averages or previous academic performance.</p>
        </div>
      </div>

      ${
        grades.length < 2
          ? '<div class="empty-state"><h3>At Least Two Grades Required</h3><p>Configure source and target grades in Academic Setup to promote students.</p></div>'
          : `
        <div class="surface-panel section-block">
          <form id="sms-promotion-form" class="form-grid-3">
            <div class="form-field">
              <label class="form-label" for="promo-from">Source Grade</label>
              <select class="select" id="promo-from">
                ${grades.map((g) => `<option value="${P.escapeHTML(g)}">${P.escapeHTML(g)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="promo-to">Target Grade</label>
              <select class="select" id="promo-to">
                ${grades.map((g, i) => `<option value="${P.escapeHTML(g)}" ${i === 1 ? 'selected' : ''}>${P.escapeHTML(g)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="promo-pass">Passing Average Threshold (%)</label>
              <input class="input font-mono" type="number" id="promo-pass" value="50" min="0" max="100" />
            </div>
            <div class="form-field full-span">
              <button type="submit" class="btn btn-primary">Promote Eligible Students</button>
            </div>
          </form>
        </div>
      `
      }
    `;

    const promoForm = document.getElementById('sms-promotion-form');
    if (promoForm) {
      promoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fromGrade = document.getElementById('promo-from').value;
        const toGrade = document.getElementById('promo-to').value;
        const threshold = Number(document.getElementById('promo-pass').value || 50);

        if (fromGrade === toGrade) {
          P.showToast('Source and target grades must differ.', 'error');
          return;
        }

        const d = P.getData();
        let promotedCount = 0;
        for (const st of d.students) {
          if (st.grade !== fromGrade) continue;
          const recs = d.academicRecords.filter((r) => r.studentId === st.id);
          const avg =
            recs.length > 0
              ? recs.reduce((acc, r) => acc + Number(r.total || 0), 0) / recs.length
              : Number(st.previousAverage || 0);
          if (avg >= threshold) {
            st.previousAverage = Number(avg.toFixed(1));
            st.grade = toGrade;
            st.section = 'Unassigned';
            promotedCount++;
          }
        }

        if (promotedCount === 0) {
          P.showToast('No students met the promotion threshold in the selected source grade.', 'info');
          return;
        }

        P.saveData(d, 'students_promoted');
        P.logActivity({
          description: `Promoted ${promotedCount} student(s) from ${fromGrade} to ${toGrade} (Threshold: ${threshold}%)`,
          userName: session.fullName,
          userRole: session.role,
          category: 'Student Promotion',
          relatedClassSubject: `${fromGrade} -> ${toGrade}`,
          portal: 'School Management System',
        });
        P.showToast(`Promoted ${promotedCount} student(s) to ${toGrade}.`, 'success');
        renderApp();
      });
    }
  }

  // ========================================================================
  // 7. Student & Teacher Attendance Tracking
  // ========================================================================

  function renderAttendanceView(main, data, session) {
    const grades = data.classes.map((c) => c.grade);
    if (!STATE.attendanceGrade && grades.length > 0) STATE.attendanceGrade = grades[0];
    const cls = data.classes.find((c) => c.grade === STATE.attendanceGrade);
    const sections = cls ? cls.sections : [];
    if (!STATE.attendanceSection && sections.length > 0) STATE.attendanceSection = sections[0];

    const classStudents = data.students.filter(
      (s) => s.grade === STATE.attendanceGrade && (!STATE.attendanceSection || s.section === STATE.attendanceSection)
    );

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Student &amp; Teacher Attendance Tracking</h1>
          <p class="page-subtitle">Record daily attendance for classes and faculty members.</p>
        </div>
      </div>

      <div class="grid-2">
        <div class="surface-panel">
          <h2 style="margin-bottom:14px;">Student Attendance</h2>
          <div class="form-grid-3" style="margin-bottom:14px;">
            <div class="form-field">
              <label class="form-label" for="att-date">Date</label>
              <input class="input" type="date" id="att-date" value="${STATE.attendanceDate}" />
            </div>
            <div class="form-field">
              <label class="form-label" for="att-grade">Grade</label>
              <select class="select" id="att-grade">
                ${grades.map((g) => `<option value="${P.escapeHTML(g)}" ${g === STATE.attendanceGrade ? 'selected' : ''}>${P.escapeHTML(g)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="att-section">Section</label>
              <select class="select" id="att-section">
                <option value="">All Sections</option>
                ${sections.map((s) => `<option value="${P.escapeHTML(s)}" ${s === STATE.attendanceSection ? 'selected' : ''}>Section ${P.escapeHTML(s)}</option>`).join('')}
              </select>
            </div>
          </div>

          ${
            classStudents.length === 0
              ? '<div class="empty-state"><p>No students enrolled in this grade/section.</p></div>'
              : `<form id="sms-student-att-form">
                  <div class="table-wrap">
                    <table class="data-table">
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${classStudents
                          .map((st) => {
                            const existing = data.studentAttendance.find(
                              (a) => a.studentId === st.id && a.date === STATE.attendanceDate
                            );
                            const currentStatus = existing ? existing.status : 'Present';
                            return `
                            <tr>
                              <td>
                                <div style="font-weight:600;">${P.escapeHTML(st.fullName)}</div>
                                <div class="form-hint font-mono">${P.escapeHTML(st.studentCode)}</div>
                              </td>
                              <td>
                                <select class="select" data-st-att="${st.id}">
                                  <option value="Present" ${currentStatus === 'Present' ? 'selected' : ''}>Present</option>
                                  <option value="Absent" ${currentStatus === 'Absent' ? 'selected' : ''}>Absent</option>
                                  <option value="Late" ${currentStatus === 'Late' ? 'selected' : ''}>Late</option>
                                </select>
                              </td>
                            </tr>
                          `;
                          })
                          .join('')}
                      </tbody>
                    </table>
                  </div>
                  <div style="margin-top:14px;">
                    <button type="submit" class="btn btn-primary">Save Student Attendance</button>
                  </div>
                </form>`
          }
        </div>

        <div class="surface-panel">
          <h2 style="margin-bottom:14px;">Teacher Attendance</h2>
          <div class="form-field" style="margin-bottom:14px; max-width:220px;">
            <label class="form-label" for="t-att-date">Date</label>
            <input class="input" type="date" id="t-att-date" value="${STATE.teacherAttendanceDate}" />
          </div>

          ${
            data.teachers.length === 0
              ? '<div class="empty-state"><p>No teachers registered yet.</p></div>'
              : `<form id="sms-teacher-att-form">
                  <div class="table-wrap">
                    <table class="data-table">
                      <thead>
                        <tr>
                          <th>Teacher</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${data.teachers
                          .map((t) => {
                            const existing = data.teacherAttendance.find(
                              (a) => a.teacherId === t.id && a.date === STATE.teacherAttendanceDate
                            );
                            const currentStatus = existing ? existing.status : 'Present';
                            return `
                            <tr>
                              <td>
                                <div style="display:flex; align-items:center; gap:8px;">
                                  ${P.renderAvatarHTML(t.photoDataUrl, t.fullName)}
                                  <span style="font-weight:600;">${P.escapeHTML(t.fullName)}</span>
                                </div>
                              </td>
                              <td>
                                <select class="select" data-tch-att="${t.id}">
                                  <option value="Present" ${currentStatus === 'Present' ? 'selected' : ''}>Present</option>
                                  <option value="Absent" ${currentStatus === 'Absent' ? 'selected' : ''}>Absent</option>
                                  <option value="On Leave" ${currentStatus === 'On Leave' ? 'selected' : ''}>On Leave</option>
                                </select>
                              </td>
                            </tr>
                          `;
                          })
                          .join('')}
                      </tbody>
                    </table>
                  </div>
                  <div style="margin-top:14px;">
                    <button type="submit" class="btn btn-primary">Save Teacher Attendance</button>
                  </div>
                </form>`
          }
        </div>
      </div>
    `;

    document.getElementById('att-date').addEventListener('change', (e) => {
      STATE.attendanceDate = e.target.value;
      renderApp();
    });
    document.getElementById('att-grade').addEventListener('change', (e) => {
      STATE.attendanceGrade = e.target.value;
      STATE.attendanceSection = '';
      renderApp();
    });
    document.getElementById('att-section').addEventListener('change', (e) => {
      STATE.attendanceSection = e.target.value;
      renderApp();
    });
    document.getElementById('t-att-date').addEventListener('change', (e) => {
      STATE.teacherAttendanceDate = e.target.value;
      renderApp();
    });

    const stAttForm = document.getElementById('sms-student-att-form');
    if (stAttForm) {
      stAttForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const d = P.getData();
        stAttForm.querySelectorAll('[data-st-att]').forEach((sel) => {
          const studentId = sel.getAttribute('data-st-att');
          const status = sel.value;
          d.studentAttendance = d.studentAttendance.filter(
            (a) => !(a.studentId === studentId && a.date === STATE.attendanceDate)
          );
          d.studentAttendance.push({
            id: P.generateId('satt'),
            date: STATE.attendanceDate,
            grade: STATE.attendanceGrade,
            section: STATE.attendanceSection,
            studentId,
            status,
            recordedBy: session.fullName,
            timestamp: new Date().toISOString(),
          });
        });
        P.saveData(d, 'student_attendance_saved');
        P.logActivity({
          description: `Recorded student attendance for ${STATE.attendanceGrade} ${STATE.attendanceSection} (${STATE.attendanceDate})`,
          userName: session.fullName,
          userRole: session.role,
          category: 'Attendance',
          relatedClassSubject: `${STATE.attendanceGrade} ${STATE.attendanceSection}`,
          portal: 'School Management System',
        });
        P.showToast('Student attendance saved.', 'success');
        renderApp();
      });
    }

    const tchAttForm = document.getElementById('sms-teacher-att-form');
    if (tchAttForm) {
      tchAttForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const d = P.getData();
        tchAttForm.querySelectorAll('[data-tch-att]').forEach((sel) => {
          const teacherId = sel.getAttribute('data-tch-att');
          const status = sel.value;
          d.teacherAttendance = d.teacherAttendance.filter(
            (a) => !(a.teacherId === teacherId && a.date === STATE.teacherAttendanceDate)
          );
          d.teacherAttendance.push({
            id: P.generateId('tatt'),
            date: STATE.teacherAttendanceDate,
            teacherId,
            status,
            recordedBy: session.fullName,
            timestamp: new Date().toISOString(),
          });
        });
        P.saveData(d, 'teacher_attendance_saved');
        P.logActivity({
          description: `Recorded teacher attendance for ${STATE.teacherAttendanceDate}`,
          userName: session.fullName,
          userRole: session.role,
          category: 'Attendance',
          portal: 'School Management System',
        });
        P.showToast('Teacher attendance saved.', 'success');
        renderApp();
      });
    }
  }

  // ========================================================================
  // 8. Academic Records & Grades + Performance Reports
  // ========================================================================

  function computeGradeLetter(score) {
    if (score >= 90) return 'A';
    if (score >= 80) return 'B';
    if (score >= 70) return 'C';
    if (score >= 50) return 'D';
    return 'F';
  }

  function renderAcademicRecordsView(main, data, session) {
    const grades = data.classes.map((c) => c.grade);
    if (!STATE.selectedRecordGrade && grades.length > 0) STATE.selectedRecordGrade = grades[0];
    if (!STATE.selectedRecordSubject && data.subjects.length > 0) STATE.selectedRecordSubject = data.subjects[0].name;

    const students = data.students.filter(
      (s) =>
        (!STATE.selectedRecordGrade || s.grade === STATE.selectedRecordGrade) &&
        (!STATE.selectedRecordSection || s.section === STATE.selectedRecordSection)
    );
    const cls = data.classes.find((c) => c.grade === STATE.selectedRecordGrade);
    const sections = cls ? cls.sections : [];

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Student Academic Records &amp; Gradebook</h1>
          <p class="page-subtitle">Record continuous assessment, mid-exam, and final-exam marks (100% total).</p>
        </div>
      </div>

      <div class="surface-panel section-block">
        <div class="form-grid-3" style="grid-template-columns: repeat(4, minmax(0, 1fr));">
          <div class="form-field">
            <label class="form-label" for="rec-grade">Grade</label>
            <select class="select" id="rec-grade">
              ${grades.map((g) => `<option value="${P.escapeHTML(g)}" ${g === STATE.selectedRecordGrade ? 'selected' : ''}>${P.escapeHTML(g)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="rec-section">Section</label>
            <select class="select" id="rec-section">
              <option value="">All Sections</option>
              ${sections.map((s) => `<option value="${P.escapeHTML(s)}" ${s === STATE.selectedRecordSection ? 'selected' : ''}>Section ${P.escapeHTML(s)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="rec-subject">Subject</label>
            <select class="select" id="rec-subject">
              ${data.subjects.map((sub) => `<option value="${P.escapeHTML(sub.name)}" ${sub.name === STATE.selectedRecordSubject ? 'selected' : ''}>${P.escapeHTML(sub.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="rec-sem">Semester</label>
            <select class="select" id="rec-sem">
              <option value="First Semester" ${STATE.selectedRecordSemester === 'First Semester' ? 'selected' : ''}>First Semester</option>
              <option value="Second Semester" ${STATE.selectedRecordSemester === 'Second Semester' ? 'selected' : ''}>Second Semester</option>
            </select>
          </div>
        </div>
      </div>

      ${
        students.length === 0 || !STATE.selectedRecordSubject
          ? '<div class="empty-state"><h3>Ready for Grade Entry</h3><p>Ensure students, classes, and subjects are configured, then select a grade and subject above.</p></div>'
          : `
        <form id="sms-records-form" class="surface-panel">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th class="num-col">Continuous (20)</th>
                  <th class="num-col">Mid Exam (30)</th>
                  <th class="num-col">Final Exam (50)</th>
                  <th class="num-col">Total (100)</th>
                  <th>Grade</th>
                </tr>
              </thead>
              <tbody>
                ${students
                  .map((st) => {
                    const rec = data.academicRecords.find(
                      (r) =>
                        r.studentId === st.id &&
                        r.subject === STATE.selectedRecordSubject &&
                        r.semester === STATE.selectedRecordSemester
                    );
                    const cont = rec ? rec.continuous : 0;
                    const mid = rec ? rec.mid : 0;
                    const fin = rec ? rec.final : 0;
                    const total = cont + mid + fin;
                    return `
                    <tr data-rec-student="${st.id}">
                      <td>
                        <div style="font-weight:600;">${P.escapeHTML(st.fullName)}</div>
                        <div class="form-hint font-mono">${P.escapeHTML(st.studentCode)} · Sec ${P.escapeHTML(st.section || '—')}</div>
                      </td>
                      <td class="num-col"><input class="input font-mono" type="number" min="0" max="20" step="0.5" data-field="cont" value="${cont}" style="max-width:96px; margin-left:auto;" /></td>
                      <td class="num-col"><input class="input font-mono" type="number" min="0" max="30" step="0.5" data-field="mid" value="${mid}" style="max-width:96px; margin-left:auto;" /></td>
                      <td class="num-col"><input class="input font-mono" type="number" min="0" max="50" step="0.5" data-field="fin" value="${fin}" style="max-width:96px; margin-left:auto;" /></td>
                      <td class="num-col" data-total-cell>${total.toFixed(1)}</td>
                      <td data-letter-cell>${computeGradeLetter(total)}</td>
                    </tr>
                  `;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
          <div style="margin-top:16px; display:flex; justify-content:flex-end;">
            <button type="submit" class="btn btn-primary">Save Academic Records</button>
          </div>
        </form>
      `
      }
    `;

    ['rec-grade', 'rec-section', 'rec-subject', 'rec-sem'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => {
        if (id === 'rec-grade') {
          STATE.selectedRecordGrade = el.value;
          STATE.selectedRecordSection = '';
        }
        if (id === 'rec-section') STATE.selectedRecordSection = el.value;
        if (id === 'rec-subject') STATE.selectedRecordSubject = el.value;
        if (id === 'rec-sem') STATE.selectedRecordSemester = el.value;
        renderApp();
      });
    });

    const form = document.getElementById('sms-records-form');
    if (form) {
      form.querySelectorAll('input[type="number"]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const row = inp.closest('tr');
          const c = Number(row.querySelector('[data-field="cont"]').value || 0);
          const m = Number(row.querySelector('[data-field="mid"]').value || 0);
          const f = Number(row.querySelector('[data-field="fin"]').value || 0);
          const tot = c + m + f;
          row.querySelector('[data-total-cell]').textContent = tot.toFixed(1);
          row.querySelector('[data-letter-cell]').textContent = computeGradeLetter(tot);
        });
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const d = P.getData();
        form.querySelectorAll('[data-rec-student]').forEach((row) => {
          const studentId = row.getAttribute('data-rec-student');
          const continuous = Number(row.querySelector('[data-field="cont"]').value || 0);
          const mid = Number(row.querySelector('[data-field="mid"]').value || 0);
          const final = Number(row.querySelector('[data-field="fin"]').value || 0);
          const total = continuous + mid + final;
          d.academicRecords = d.academicRecords.filter(
            (r) =>
              !(
                r.studentId === studentId &&
                r.subject === STATE.selectedRecordSubject &&
                r.semester === STATE.selectedRecordSemester
              )
          );
          d.academicRecords.push({
            id: P.generateId('rec'),
            studentId,
            subject: STATE.selectedRecordSubject,
            semester: STATE.selectedRecordSemester,
            continuous,
            mid,
            final,
            total,
            letter: computeGradeLetter(total),
            updatedBy: session.fullName,
            updatedAt: new Date().toISOString(),
          });
        });
        P.saveData(d, 'academic_records_updated');
        P.logActivity({
          description: `Updated academic records for ${STATE.selectedRecordGrade} · ${STATE.selectedRecordSubject} (${STATE.selectedRecordSemester})`,
          userName: session.fullName,
          userRole: session.role,
          category: 'Academic Records',
          relatedClassSubject: `${STATE.selectedRecordGrade} · ${STATE.selectedRecordSubject}`,
          portal: 'School Management System',
        });
        P.showToast('Academic records saved.', 'success');
        renderApp();
      });
    }
  }

  function renderReportsView(main, data) {
    const grades = [...new Set(data.students.map((s) => s.grade))];
    const filteredStudents = data.students.filter(
      (s) => STATE.reportFilterGrade === 'ALL' || s.grade === STATE.reportFilterGrade
    );

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Academic Performance Reports</h1>
          <p class="page-subtitle">Comprehensive student transcript summaries combining gradebook averages and practice exam performance.</p>
        </div>
        <div style="display:flex; gap:10px;" class="no-print">
          <button type="button" class="btn" id="sms-print-report-btn">Print Report</button>
          <button type="button" class="btn btn-primary" id="sms-csv-report-btn">Export CSV</button>
        </div>
      </div>

      <div class="toolbar-row no-print">
        <div class="segmented-bar">
          <button type="button" class="segmented-btn ${STATE.reportFilterGrade === 'ALL' ? 'active' : ''}" data-rep-grade="ALL">All Grades</button>
          ${grades
            .map(
              (g) => `<button type="button" class="segmented-btn ${STATE.reportFilterGrade === g ? 'active' : ''}" data-rep-grade="${P.escapeHTML(g)}">${P.escapeHTML(g)}</button>`
            )
            .join('')}
        </div>
      </div>

      ${
        filteredStudents.length === 0
          ? '<div class="empty-state"><h3>No Student Performance Data</h3><p>Register students and record grades to generate academic performance reports.</p></div>'
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Grade &amp; Section</th>
                    <th class="num-col">Subjects Graded</th>
                    <th class="num-col">Gradebook Avg</th>
                    <th class="num-col">Practice Tests</th>
                    <th class="num-col">Practice Avg</th>
                    <th>Standing</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredStudents
                    .map((st) => {
                      const recs = data.academicRecords.filter((r) => r.studentId === st.id);
                      const gbAvg =
                        recs.length > 0
                          ? recs.reduce((a, r) => a + Number(r.total || 0), 0) / recs.length
                          : null;
                      const pRes = data.practiceResults.filter((r) => r.studentId === st.id);
                      const pAvg =
                        pRes.length > 0
                          ? pRes.reduce((a, r) => a + Number(r.percentage || 0), 0) / pRes.length
                          : null;
                      const standing =
                        gbAvg === null ? 'Pending Grades' : gbAvg >= 50 ? 'Satisfactory / Pass' : 'Needs Support';
                      return `
                      <tr>
                        <td>
                          <div style="font-weight:600;">${P.escapeHTML(st.fullName)}</div>
                          <div class="form-hint font-mono">${P.escapeHTML(st.studentCode)}</div>
                        </td>
                        <td>${P.escapeHTML(st.grade)} · Sec ${P.escapeHTML(st.section || '—')}</td>
                        <td class="num-col">${recs.length}</td>
                        <td class="num-col">${gbAvg !== null ? gbAvg.toFixed(1) + '%' : '—'}</td>
                        <td class="num-col">${pRes.length}</td>
                        <td class="num-col">${pAvg !== null ? pAvg.toFixed(1) + '%' : '—'}</td>
                        <td><span class="status-text ${gbAvg !== null && gbAvg < 50 ? 'status-danger' : 'status-success'}">${standing}</span></td>
                      </tr>
                    `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>`
      }
    `;

    document.querySelectorAll('[data-rep-grade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.reportFilterGrade = btn.getAttribute('data-rep-grade');
        renderApp();
      });
    });

    document.getElementById('sms-print-report-btn').addEventListener('click', () => window.print());
    document.getElementById('sms-csv-report-btn').addEventListener('click', () => {
      P.exportCSV(
        'ifa-boru-dima-performance-report.csv',
        ['Student ID', 'Full Name', 'Grade', 'Section', 'Gradebook Avg %', 'Practice Avg %'],
        filteredStudents.map((st) => {
          const recs = data.academicRecords.filter((r) => r.studentId === st.id);
          const gbAvg = recs.length ? (recs.reduce((a, r) => a + Number(r.total || 0), 0) / recs.length).toFixed(1) : 'N/A';
          const pRes = data.practiceResults.filter((r) => r.studentId === st.id);
          const pAvg = pRes.length ? (pRes.reduce((a, r) => a + Number(r.percentage || 0), 0) / pRes.length).toFixed(1) : 'N/A';
          return [st.studentCode, st.fullName, st.grade, st.section, gbAvg, pAvg];
        })
      );
    });
  }

  // ========================================================================
  // 9. Assignments & Study Materials (Published to Student Study System)
  // ========================================================================

  function renderAssignmentsView(main, data, session) {
    const grades = data.classes.map((c) => c.grade);

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Assignments &amp; Learning Resources</h1>
          <p class="page-subtitle">Publish class assignments and study notes directly to students in the Student Study System.</p>
        </div>
      </div>

      <div class="grid-2 section-block">
        <div class="surface-panel">
          <h2 style="margin-bottom:14px;">Create Assignment</h2>
          <form id="sms-add-assignment-form" class="form-grid">
            <div class="form-field full-span">
              <label class="form-label" for="asg-title">Assignment Title</label>
              <input class="input" id="asg-title" required placeholder="e.g. Algebra Quadratic Equations Worksheet" />
            </div>
            <div class="form-field">
              <label class="form-label" for="asg-subject">Subject</label>
              <input class="input" id="asg-subject" required placeholder="e.g. Mathematics" list="subject-suggestions" />
            </div>
            <div class="form-field">
              <label class="form-label" for="asg-grade">Grade</label>
              <select class="select" id="asg-grade" required>
                <option value="">Select Grade</option>
                ${grades.map((g) => `<option value="${P.escapeHTML(g)}">${P.escapeHTML(g)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="asg-due">Due Date</label>
              <input class="input" type="date" id="asg-due" required />
            </div>
            <div class="form-field">
              <label class="form-label" for="asg-pts">Max Points</label>
              <input class="input font-mono" type="number" id="asg-pts" value="20" min="1" />
            </div>
            <div class="form-field full-span">
              <label class="form-label" for="asg-desc">Instructions</label>
              <textarea class="textarea" id="asg-desc" required placeholder="Provide assignment instructions..."></textarea>
            </div>
            <div class="form-field full-span">
              <button type="submit" class="btn btn-primary">Publish Assignment</button>
            </div>
          </form>
        </div>

        <div class="surface-panel">
          <h2 style="margin-bottom:14px;">Publish Study Material / Resource</h2>
          <form id="sms-add-material-form" class="form-grid">
            <div class="form-field full-span">
              <label class="form-label" for="mat-title">Material Title</label>
              <input class="input" id="mat-title" required placeholder="e.g. Cell Biology Summary Notes" />
            </div>
            <div class="form-field">
              <label class="form-label" for="mat-subject">Subject</label>
              <input class="input" id="mat-subject" required placeholder="e.g. Biology" list="subject-suggestions" />
            </div>
            <div class="form-field">
              <label class="form-label" for="mat-grade">Grade</label>
              <select class="select" id="mat-grade" required>
                <option value="All Grades">All Grades</option>
                ${grades.map((g) => `<option value="${P.escapeHTML(g)}">${P.escapeHTML(g)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field full-span">
              <label class="form-label" for="mat-url">Resource Link (Optional)</label>
              <input class="input" type="url" id="mat-url" placeholder="https://..." />
            </div>
            <div class="form-field full-span">
              <label class="form-label" for="mat-summary">Summary &amp; Study Notes</label>
              <textarea class="textarea" id="mat-summary" required placeholder="Key concepts, reading guide, or notes..."></textarea>
            </div>
            <div class="form-field full-span">
              <button type="submit" class="btn btn-primary">Publish Study Material</button>
            </div>
          </form>
        </div>
      </div>

      <datalist id="subject-suggestions">
        ${data.subjects.map((s) => `<option value="${P.escapeHTML(s.name)}"></option>`).join('')}
      </datalist>

      <div class="grid-2">
        <div class="surface-panel">
          <h3 style="margin-bottom:12px;">Published Assignments (${data.assignments.length})</h3>
          ${
            data.assignments.length === 0
              ? '<p class="form-hint">No assignments published yet.</p>'
              : data.assignments
                  .map(
                    (a) => `
                <div style="padding:12px 0; border-bottom:1px solid var(--border-hairline); display:flex; justify-content:space-between; gap:12px;">
                  <div>
                    <div style="font-weight:600;">${P.escapeHTML(a.title)}</div>
                    <div class="meta-line" style="margin-top:4px;">
                      <span>${P.escapeHTML(a.subject)}</span> · <span>${P.escapeHTML(a.grade)}</span> · <span>Due ${P.escapeHTML(a.dueDate)}</span> · <span>${a.maxPoints} pts</span>
                    </div>
                  </div>
                  <button type="button" class="btn btn-sm" data-del-asg="${a.id}">Delete</button>
                </div>
              `
                  )
                  .join('')
          }
        </div>

        <div class="surface-panel">
          <h3 style="margin-bottom:12px;">Study Materials (${data.studyMaterials.length})</h3>
          ${
            data.studyMaterials.length === 0
              ? '<p class="form-hint">No study materials published yet.</p>'
              : data.studyMaterials
                  .map(
                    (m) => `
                <div style="padding:12px 0; border-bottom:1px solid var(--border-hairline); display:flex; justify-content:space-between; gap:12px;">
                  <div>
                    <div style="font-weight:600;">${P.escapeHTML(m.title)}</div>
                    <div class="meta-line" style="margin-top:4px;">
                      <span>${P.escapeHTML(m.subject)}</span> · <span>${P.escapeHTML(m.grade)}</span> · <span>By ${P.escapeHTML(m.teacherName)}</span>
                    </div>
                  </div>
                  <button type="button" class="btn btn-sm" data-del-mat="${m.id}">Delete</button>
                </div>
              `
                  )
                  .join('')
          }
        </div>
      </div>
    `;

    document.getElementById('sms-add-assignment-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const d = P.getData();
      const title = document.getElementById('asg-title').value.trim();
      const subject = document.getElementById('asg-subject').value.trim();
      const grade = document.getElementById('asg-grade').value;
      const dueDate = document.getElementById('asg-due').value;
      const maxPoints = Number(document.getElementById('asg-pts').value || 20);
      const description = document.getElementById('asg-desc').value.trim();

      d.assignments.unshift({
        id: P.generateId('asg'),
        title,
        subject,
        grade,
        dueDate,
        maxPoints,
        description,
        teacherName: session.fullName,
        createdAt: new Date().toISOString(),
      });
      P.saveData(d, 'assignment_published');
      P.logActivity({
        description: `Published assignment "${title}"`,
        userName: session.fullName,
        userRole: session.role,
        category: 'Assignments',
        relatedClassSubject: `${grade} · ${subject}`,
        portal: 'School Management System',
      });
      P.showToast('Assignment published to Student Study System.', 'success');
      renderApp();
    });

    document.getElementById('sms-add-material-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const d = P.getData();
      const title = document.getElementById('mat-title').value.trim();
      const subject = document.getElementById('mat-subject').value.trim();
      const grade = document.getElementById('mat-grade').value;
      const resourceUrl = document.getElementById('mat-url').value.trim();
      const summary = document.getElementById('mat-summary').value.trim();

      d.studyMaterials.unshift({
        id: P.generateId('mat'),
        title,
        subject,
        grade,
        resourceUrl,
        summary,
        teacherName: session.fullName,
        createdAt: new Date().toISOString(),
      });
      P.saveData(d, 'material_published');
      P.logActivity({
        description: `Published study material "${title}"`,
        userName: session.fullName,
        userRole: session.role,
        category: 'Study Materials',
        relatedClassSubject: `${grade} · ${subject}`,
        portal: 'School Management System',
      });
      P.showToast('Study material published.', 'success');
      renderApp();
    });

    document.querySelectorAll('[data-del-asg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = P.getData();
        d.assignments = d.assignments.filter((a) => a.id !== btn.getAttribute('data-del-asg'));
        P.saveData(d, 'assignment_deleted');
        renderApp();
      });
    });

    document.querySelectorAll('[data-del-mat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = P.getData();
        d.studyMaterials = d.studyMaterials.filter((m) => m.id !== btn.getAttribute('data-del-mat'));
        P.saveData(d, 'material_deleted');
        renderApp();
      });
    });
  }

  // ========================================================================
  // 10. Practice Examinations (Connected to Student Study System + Teacher Photo/Name)
  // ========================================================================

  function renderPracticeExamsView(main, data, session) {
    const grades = data.classes.map((c) => c.grade);

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Practice Examinations (Student Study Sync)</h1>
          <p class="page-subtitle">Practice tests published here automatically appear in the Student Study System alongside the preparing teacher's photograph and full name.</p>
        </div>
      </div>

      <div class="notice-box notice-success section-block">
        <div>
          <strong>Public Practice Assessment Channel</strong>
          <p class="form-hint" style="margin-top:4px;">
            Practice examinations are strictly separated from Confidential Official Examinations. Only practice tests created here are visible to students.
          </p>
        </div>
      </div>

      <div class="surface-panel section-block">
        <h2 style="margin-bottom:14px;">Create &amp; Publish Practice Examination</h2>
        ${
          data.teachers.length === 0
            ? '<div class="empty-state"><h3>Register a Teacher First</h3><p>Register at least one teacher (with profile photograph) before publishing practice examinations so teacher attribution appears accurately for students.</p><button type="button" class="btn btn-primary" id="pe-go-teachers">Go to Teachers</button></div>'
            : `
          <form id="sms-practice-exam-form">
            <div class="form-grid-3" style="margin-bottom:18px;">
              <div class="form-field">
                <label class="form-label" for="pe-teacher">Preparing Teacher (Photo &amp; Name)</label>
                <select class="select" id="pe-teacher" required>
                  ${data.teachers
                    .map(
                      (t) => `<option value="${t.id}" ${t.id === session.id ? 'selected' : ''}>${P.escapeHTML(t.fullName)} (${P.escapeHTML(t.subjects || 'Teacher')})</option>`
                    )
                    .join('')}
                </select>
              </div>
              <div class="form-field">
                <label class="form-label" for="pe-title">Practice Exam Title</label>
                <input class="input" id="pe-title" required placeholder="e.g. Kinematics Practice Quiz 1" />
              </div>
              <div class="form-field">
                <label class="form-label" for="pe-subject">Subject</label>
                <input class="input" id="pe-subject" required placeholder="e.g. Physics" list="pe-subject-list" />
              </div>
              <div class="form-field">
                <label class="form-label" for="pe-grade">Target Grade</label>
                <select class="select" id="pe-grade" required>
                  <option value="">Select Grade</option>
                  ${grades.map((g) => `<option value="${P.escapeHTML(g)}">${P.escapeHTML(g)}</option>`).join('')}
                </select>
              </div>
              <div class="form-field">
                <label class="form-label" for="pe-section">Target Section</label>
                <select class="select" id="pe-section">
                  <option value="All Sections">All Sections</option>
                </select>
              </div>
              <div class="form-field">
                <label class="form-label" for="pe-duration">Duration (Minutes)</label>
                <input class="input font-mono" type="number" id="pe-duration" value="20" min="1" max="240" required />
              </div>
              <div class="form-field full-span">
                <label class="form-label" for="pe-instructions">Student Instructions</label>
                <input class="input" id="pe-instructions" placeholder="Answer all multiple-choice questions carefully." />
              </div>
            </div>

            <div style="border-top:1px solid var(--border-hairline); padding-top:18px;">
              <div class="section-heading-row">
                <h3>Multiple-Choice Questions (${STATE.practiceQuestionsDraft.length})</h3>
                <button type="button" class="btn btn-sm" id="pe-add-q-btn">+ Add Question</button>
              </div>

              <div id="pe-questions-list">
                ${
                  STATE.practiceQuestionsDraft.length === 0
                    ? '<p class="form-hint" style="margin-bottom:14px;">Click "+ Add Question" to compose multiple-choice questions for this practice exam.</p>'
                    : STATE.practiceQuestionsDraft
                        .map(
                          (q, idx) => `
                      <div class="question-box" data-pe-q="${idx}">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                          <strong>Question ${idx + 1}</strong>
                          <button type="button" class="btn btn-sm" data-pe-remove-q="${idx}">Remove</button>
                        </div>
                        <div class="form-grid">
                          <div class="form-field full-span">
                            <label class="form-label">Question Prompt</label>
                            <input class="input" data-q-field="prompt" value="${P.escapeHTML(q.prompt)}" required placeholder="Enter question text" />
                          </div>
                          <div class="form-field">
                            <label class="form-label">Option A</label>
                            <input class="input" data-q-field="opt0" value="${P.escapeHTML(q.options[0])}" required />
                          </div>
                          <div class="form-field">
                            <label class="form-label">Option B</label>
                            <input class="input" data-q-field="opt1" value="${P.escapeHTML(q.options[1])}" required />
                          </div>
                          <div class="form-field">
                            <label class="form-label">Option C</label>
                            <input class="input" data-q-field="opt2" value="${P.escapeHTML(q.options[2])}" required />
                          </div>
                          <div class="form-field">
                            <label class="form-label">Option D</label>
                            <input class="input" data-q-field="opt3" value="${P.escapeHTML(q.options[3])}" required />
                          </div>
                          <div class="form-field">
                            <label class="form-label">Correct Answer</label>
                            <select class="select" data-q-field="correctIndex">
                              <option value="0" ${q.correctIndex === 0 ? 'selected' : ''}>Option A</option>
                              <option value="1" ${q.correctIndex === 1 ? 'selected' : ''}>Option B</option>
                              <option value="2" ${q.correctIndex === 2 ? 'selected' : ''}>Option C</option>
                              <option value="3" ${q.correctIndex === 3 ? 'selected' : ''}>Option D</option>
                            </select>
                          </div>
                          <div class="form-field">
                            <label class="form-label">Points</label>
                            <input class="input font-mono" type="number" data-q-field="points" value="${q.points}" min="1" />
                          </div>
                        </div>
                      </div>
                    `
                        )
                        .join('')
                }
              </div>

              <button type="submit" class="btn btn-primary">Publish Practice Examination to Student Study System</button>
            </div>
          </form>
        `
        }
      </div>

      <datalist id="pe-subject-list">
        ${data.subjects.map((s) => `<option value="${P.escapeHTML(s.name)}"></option>`).join('')}
      </datalist>

      <div class="grid-2">
        <div class="surface-panel">
          <h3 style="margin-bottom:14px;">Published Practice Examinations (${data.practiceExams.length})</h3>
          ${
            data.practiceExams.length === 0
              ? '<p class="form-hint">No practice examinations published yet.</p>'
              : data.practiceExams
                  .map(
                    (ex) => `
                <div style="padding:14px 0; border-bottom:1px solid var(--border-hairline);">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px;">
                    <div style="display:flex; align-items:center; gap:10px;">
                      ${P.renderAvatarHTML(ex.teacherPhoto, ex.teacherName)}
                      <div>
                        <div style="font-weight:600;">${P.escapeHTML(ex.title)}</div>
                        <div class="meta-line">
                          <span>By ${P.escapeHTML(ex.teacherName)}</span> · <span>${P.escapeHTML(ex.subject)}</span> · <span>${P.escapeHTML(ex.grade)} (${P.escapeHTML(ex.section)})</span> · <span>${ex.questions.length} Qs</span>
                        </div>
                      </div>
                    </div>
                    <button type="button" class="btn btn-sm" data-del-pe="${ex.id}">Remove</button>
                  </div>
                </div>
              `
                  )
                  .join('')
          }
        </div>

        <div class="surface-panel">
          <h3 style="margin-bottom:14px;">Student Practice Performance Monitor (${data.practiceResults.length})</h3>
          ${
            data.practiceResults.length === 0
              ? '<p class="form-hint">When students complete practice exams in the Student Study System, their scores appear here automatically.</p>'
              : `<div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Practice Exam</th>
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
                          <td>
                            <div style="font-weight:600;">${P.escapeHTML(r.studentName)}</div>
                            <div class="form-hint">${P.escapeHTML(r.grade)} · Sec ${P.escapeHTML(r.section)}</div>
                          </td>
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

    const goTch = document.getElementById('pe-go-teachers');
    if (goTch) {
      goTch.addEventListener('click', () => {
        STATE.view = 'teachers';
        renderApp();
      });
    }

    const peGrade = document.getElementById('pe-grade');
    const peSection = document.getElementById('pe-section');
    if (peGrade && peSection) {
      peGrade.addEventListener('change', () => {
        const cls = data.classes.find((c) => c.grade === peGrade.value);
        const sections = cls ? cls.sections : [];
        peSection.innerHTML =
          '<option value="All Sections">All Sections</option>' +
          sections.map((s) => `<option value="${P.escapeHTML(s)}">Section ${P.escapeHTML(s)}</option>`).join('');
      });
    }

    function syncDraftFromInputs() {
      document.querySelectorAll('[data-pe-q]').forEach((box) => {
        const idx = Number(box.getAttribute('data-pe-q'));
        if (!STATE.practiceQuestionsDraft[idx]) return;
        STATE.practiceQuestionsDraft[idx].prompt = box.querySelector('[data-q-field="prompt"]').value;
        STATE.practiceQuestionsDraft[idx].options = [
          box.querySelector('[data-q-field="opt0"]').value,
          box.querySelector('[data-q-field="opt1"]').value,
          box.querySelector('[data-q-field="opt2"]').value,
          box.querySelector('[data-q-field="opt3"]').value,
        ];
        STATE.practiceQuestionsDraft[idx].correctIndex = Number(box.querySelector('[data-q-field="correctIndex"]').value);
        STATE.practiceQuestionsDraft[idx].points = Number(box.querySelector('[data-q-field="points"]').value || 1);
      });
    }

    const addQBtn = document.getElementById('pe-add-q-btn');
    if (addQBtn) {
      addQBtn.addEventListener('click', () => {
        syncDraftFromInputs();
        STATE.practiceQuestionsDraft.push({
          id: P.generateId('pq'),
          prompt: '',
          options: ['', '', '', ''],
          correctIndex: 0,
          points: 1,
        });
        renderApp();
      });
    }

    document.querySelectorAll('[data-pe-remove-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncDraftFromInputs();
        const idx = Number(btn.getAttribute('data-pe-remove-q'));
        STATE.practiceQuestionsDraft.splice(idx, 1);
        renderApp();
      });
    });

    const peForm = document.getElementById('sms-practice-exam-form');
    if (peForm) {
      peForm.addEventListener('submit', (e) => {
        e.preventDefault();
        syncDraftFromInputs();
        if (STATE.practiceQuestionsDraft.length === 0) {
          P.showToast('Add at least one multiple-choice question before publishing.', 'error');
          return;
        }
        const d = P.getData();
        const teacherId = document.getElementById('pe-teacher').value;
        const teacher = d.teachers.find((t) => t.id === teacherId);
        if (!teacher) return;

        const title = document.getElementById('pe-title').value.trim();
        const subject = document.getElementById('pe-subject').value.trim();
        const grade = document.getElementById('pe-grade').value;
        const section = document.getElementById('pe-section').value;
        const durationMinutes = Number(document.getElementById('pe-duration').value || 20);
        const instructions = document.getElementById('pe-instructions').value.trim();

        d.practiceExams.unshift({
          id: P.generateId('pexam'),
          title,
          subject,
          grade,
          section,
          durationMinutes,
          instructions,
          teacherId: teacher.id,
          teacherName: teacher.fullName,
          teacherPhoto: teacher.photoDataUrl || '',
          questions: structuredClone(STATE.practiceQuestionsDraft),
          createdAt: new Date().toISOString(),
        });
        P.saveData(d, 'practice_exam_published');
        P.pushNotification({
          targetPortal: 'student',
          title: `New Practice Exam: ${title}`,
          message: `${teacher.fullName} published a ${subject} practice exam for ${grade} (${section}).`,
        });
        P.logActivity({
          description: `Published practice examination "${title}" (${STATE.practiceQuestionsDraft.length} questions)`,
          userName: teacher.fullName,
          userRole: 'Teacher',
          category: 'Practice Examination',
          relatedClassSubject: `${grade} ${section} · ${subject}`,
          portal: 'School Management System',
        });
        STATE.practiceQuestionsDraft = [];
        P.showToast('Practice examination published to Student Study System.', 'success');
        renderApp();
      });
    }

    document.querySelectorAll('[data-del-pe]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = P.getData();
        d.practiceExams = d.practiceExams.filter((x) => x.id !== btn.getAttribute('data-del-pe'));
        P.saveData(d, 'practice_exam_deleted');
        renderApp();
      });
    });
  }

  // ========================================================================
  // 11. Teacher Video Tutorial Management (Synced to Student Study System)
  // ========================================================================

  function renderVideoTutorialsView(main, data, session) {
    const grades = data.classes.map((c) => c.grade);
    const editingItem = STATE.editingTutorialId
      ? data.videoTutorials.find((v) => v.id === STATE.editingTutorialId)
      : null;

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Teacher Video Tutorial Management</h1>
          <p class="page-subtitle">Publish video lessons with teacher photographs and attribution directly to the Student Study System.</p>
        </div>
      </div>

      <div class="surface-panel section-block">
        <h2 style="margin-bottom:14px;">${editingItem ? 'Update Video Tutorial' : 'Publish New Video Tutorial'}</h2>
        ${
          data.teachers.length === 0
            ? '<div class="empty-state"><h3>Register a Teacher First</h3><p>Add a teacher profile so video tutorials carry the preparing teacher\'s name and photograph.</p></div>'
            : `
          <form id="sms-video-form" class="form-grid-3">
            <div class="form-field">
              <label class="form-label" for="vt-teacher">Teacher (Photo &amp; Name)</label>
              <select class="select" id="vt-teacher" required>
                ${data.teachers
                  .map(
                    (t) =>
                      `<option value="${t.id}" ${(editingItem ? editingItem.teacherId === t.id : t.id === session.id) ? 'selected' : ''}>${P.escapeHTML(t.fullName)}</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="vt-title">Tutorial Title</label>
              <input class="input" id="vt-title" required value="${P.escapeHTML(editingItem ? editingItem.title : '')}" placeholder="e.g. Laws of Motion Explained" />
            </div>
            <div class="form-field">
              <label class="form-label" for="vt-topic">Topic</label>
              <input class="input" id="vt-topic" required value="${P.escapeHTML(editingItem ? editingItem.topic : '')}" placeholder="e.g. Newton's Second Law" />
            </div>
            <div class="form-field">
              <label class="form-label" for="vt-subject">Subject</label>
              <input class="input" id="vt-subject" required value="${P.escapeHTML(editingItem ? editingItem.subject : '')}" placeholder="e.g. Physics" />
            </div>
            <div class="form-field">
              <label class="form-label" for="vt-grade">Grade</label>
              <select class="select" id="vt-grade" required>
                <option value="All Grades">All Grades</option>
                ${grades
                  .map(
                    (g) => `<option value="${P.escapeHTML(g)}" ${editingItem && editingItem.grade === g ? 'selected' : ''}>${P.escapeHTML(g)}</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="vt-duration">Duration</label>
              <input class="input font-mono" id="vt-duration" value="${P.escapeHTML(editingItem ? editingItem.duration : '12:00')}" placeholder="e.g. 14:30" />
            </div>
            <div class="form-field full-span">
              <label class="form-label" for="vt-url">Video Tutorial URL (YouTube, Vimeo, MP4/WebM link)</label>
              <input class="input" type="url" id="vt-url" required value="${P.escapeHTML(editingItem ? editingItem.videoUrl : '')}" placeholder="https://www.youtube.com/watch?v=..." />
            </div>
            <div class="form-field full-span">
              <label class="form-label" for="vt-desc">Lesson Summary</label>
              <textarea class="textarea" id="vt-desc" placeholder="Describe key learning objectives...">${P.escapeHTML(editingItem ? editingItem.description : '')}</textarea>
            </div>
            <div class="form-field full-span" style="flex-direction:row; gap:10px;">
              <button type="submit" class="btn btn-primary">${editingItem ? 'Update Tutorial' : 'Publish Video Tutorial'}</button>
              ${editingItem ? '<button type="button" class="btn" id="vt-cancel-edit">Cancel Edit</button>' : ''}
            </div>
          </form>
        `
        }
      </div>

      ${
        data.videoTutorials.length === 0
          ? '<div class="empty-state"><h3>No Video Tutorials Published</h3><p>Publish your first teacher video lesson above to make it available in the Student Study System.</p></div>'
          : `<div class="grid-3">
              ${data.videoTutorials
                .map(
                  (vt) => `
                <div class="surface-panel" style="display:flex; flex-direction:column;">
                  <div class="meta-line" style="margin-bottom:6px;">
                    <span>${P.escapeHTML(vt.subject)}</span> · <span>${P.escapeHTML(vt.grade)}</span> · <span>${P.escapeHTML(vt.duration || 'Video')}</span>
                  </div>
                  <h3 style="font-size:1rem;">${P.escapeHTML(vt.title)}</h3>
                  <p class="form-hint" style="margin-top:4px;">Topic: ${P.escapeHTML(vt.topic)}</p>
                  <div class="teacher-attribution">
                    ${P.renderAvatarHTML(vt.teacherPhoto, vt.teacherName)}
                    <div>
                      <div class="teacher-attribution-name">${P.escapeHTML(vt.teacherName)}</div>
                      <div class="teacher-attribution-role">Instructor · ${vt.watchCount || 0} view(s)</div>
                    </div>
                  </div>
                  <div style="display:flex; gap:8px; margin-top:auto;">
                    <button type="button" class="btn btn-sm" data-preview-vt="${vt.id}">Preview</button>
                    <button type="button" class="btn btn-sm" data-edit-vt="${vt.id}">Edit</button>
                    <button type="button" class="btn btn-sm" data-del-vt="${vt.id}">Delete</button>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>`
      }
    `;

    const vtForm = document.getElementById('sms-video-form');
    if (vtForm) {
      vtForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const d = P.getData();
        const teacherId = document.getElementById('vt-teacher').value;
        const teacher = d.teachers.find((t) => t.id === teacherId);
        if (!teacher) return;

        const payload = {
          title: document.getElementById('vt-title').value.trim(),
          topic: document.getElementById('vt-topic').value.trim(),
          subject: document.getElementById('vt-subject').value.trim(),
          grade: document.getElementById('vt-grade').value,
          duration: document.getElementById('vt-duration').value.trim(),
          videoUrl: document.getElementById('vt-url').value.trim(),
          description: document.getElementById('vt-desc').value.trim(),
          teacherId: teacher.id,
          teacherName: teacher.fullName,
          teacherPhoto: teacher.photoDataUrl || '',
        };

        if (STATE.editingTutorialId) {
          const idx = d.videoTutorials.findIndex((v) => v.id === STATE.editingTutorialId);
          if (idx !== -1) {
            d.videoTutorials[idx] = { ...d.videoTutorials[idx], ...payload, updatedAt: new Date().toISOString() };
          }
          STATE.editingTutorialId = null;
          P.logActivity({
            description: `Updated video tutorial "${payload.title}"`,
            userName: teacher.fullName,
            userRole: 'Teacher',
            category: 'Video Tutorial',
            relatedClassSubject: `${payload.grade} · ${payload.subject}`,
            portal: 'School Management System',
          });
          P.showToast('Video tutorial updated.', 'success');
        } else {
          d.videoTutorials.unshift({
            id: P.generateId('vid'),
            ...payload,
            watchCount: 0,
            createdAt: new Date().toISOString(),
          });
          P.pushNotification({
            targetPortal: 'student',
            title: `New Video Tutorial: ${payload.title}`,
            message: `${teacher.fullName} uploaded a ${payload.subject} video lesson on ${payload.topic}.`,
          });
          P.logActivity({
            description: `Published video tutorial "${payload.title}" (${payload.topic})`,
            userName: teacher.fullName,
            userRole: 'Teacher',
            category: 'Video Tutorial',
            relatedClassSubject: `${payload.grade} · ${payload.subject}`,
            portal: 'School Management System',
          });
          P.showToast('Video tutorial published to Student Study System.', 'success');
        }
        P.saveData(d, 'video_tutorial_saved');
        renderApp();
      });
    }

    const cancelEdit = document.getElementById('vt-cancel-edit');
    if (cancelEdit) {
      cancelEdit.addEventListener('click', () => {
        STATE.editingTutorialId = null;
        renderApp();
      });
    }

    document.querySelectorAll('[data-edit-vt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.editingTutorialId = btn.getAttribute('data-edit-vt');
        renderApp();
      });
    });

    document.querySelectorAll('[data-del-vt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = P.getData();
        d.videoTutorials = d.videoTutorials.filter((v) => v.id !== btn.getAttribute('data-del-vt'));
        P.saveData(d, 'video_tutorial_deleted');
        renderApp();
      });
    });

    document.querySelectorAll('[data-preview-vt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const vt = data.videoTutorials.find((v) => v.id === btn.getAttribute('data-preview-vt'));
        if (!vt) return;
        P.openModal({
          title: vt.title,
          large: true,
          bodyHTML: `
            ${P.convertToVideoPlayerMarkup(vt.videoUrl)}
            <div class="teacher-attribution">
              ${P.renderAvatarHTML(vt.teacherPhoto, vt.teacherName)}
              <div>
                <div class="teacher-attribution-name">${P.escapeHTML(vt.teacherName)}</div>
                <div class="teacher-attribution-role">${P.escapeHTML(vt.subject)} · ${P.escapeHTML(vt.grade)} · Topic: ${P.escapeHTML(vt.topic)}</div>
              </div>
            </div>
            <p style="font-size:0.9375rem; color:var(--text-secondary);">${P.escapeHTML(vt.description || '')}</p>
          `,
        });
      });
    });
  }

  // ========================================================================
  // 12. CONFIDENTIAL MAIN EXAMINATION SYSTEM (Restricted Repository)
  // ========================================================================

  const OFFICIAL_EXAM_TYPES = [
    'First Semester Mid Examination',
    'First Semester Final Examination',
    'Second Semester Mid Examination',
    'Second Semester Final Examination',
  ];

  function renderOfficialExamsView(main, data, officialExams, session) {
    const grades = data.classes.map((c) => c.grade);

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Confidential Main Examination System</h1>
          <p class="page-subtitle">Prepare and securely store official semester examinations. Strictly restricted from the Student Study System.</p>
        </div>
      </div>

      <div class="notice-box notice-restricted section-block">
        <div>
          <strong class="status-danger">Restricted Examination Vault — Never Published to Students</strong>
          <p class="form-hint" style="margin-top:4px; color:var(--text-primary);">
            Official examinations prepared here are stored exclusively inside the restricted examination repository and are accessible only to authorized school management staff and the Super Admin.
          </p>
        </div>
      </div>

      ${
        STATE.officialExamConfirmMsg
          ? `<div class="notice-box notice-success section-block" id="official-exam-success-banner">
              <div>
                <strong class="status-success">Official Examination Securely Submitted</strong>
                <p style="margin-top:6px; font-size:0.9375rem;">${P.escapeHTML(STATE.officialExamConfirmMsg)}</p>
              </div>
              <button type="button" class="btn btn-sm" id="dismiss-official-msg">Dismiss</button>
            </div>`
          : ''
      }

      <div class="surface-panel section-block">
        <h2 style="margin-bottom:14px;">Prepare &amp; Submit Official Examination</h2>
        <form id="sms-official-exam-form">
          <div class="form-grid-3" style="margin-bottom:18px;">
            <div class="form-field">
              <label class="form-label" for="oe-type">Official Examination Type</label>
              <select class="select" id="oe-type" required>
                ${OFFICIAL_EXAM_TYPES.map((t) => `<option value="${P.escapeHTML(t)}">${P.escapeHTML(t)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="oe-title">Examination Paper Title</label>
              <input class="input" id="oe-title" required placeholder="e.g. Grade 10 Chemistry Final Paper" />
            </div>
            <div class="form-field">
              <label class="form-label" for="oe-subject">Subject</label>
              <input class="input" id="oe-subject" required placeholder="e.g. Chemistry" />
            </div>
            <div class="form-field">
              <label class="form-label" for="oe-grade">Grade</label>
              <select class="select" id="oe-grade" required>
                <option value="">Select Grade</option>
                ${grades.map((g) => `<option value="${P.escapeHTML(g)}">${P.escapeHTML(g)}</option>`).join('')}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="oe-section">Section</label>
              <select class="select" id="oe-section">
                <option value="All Sections">All Sections</option>
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="oe-teacher">Preparing Teacher</label>
              <input class="input" id="oe-teacher" required value="${P.escapeHTML(session.fullName)}" />
            </div>
            <div class="form-field">
              <label class="form-label" for="oe-duration">Duration (Minutes)</label>
              <input class="input font-mono" type="number" id="oe-duration" value="90" min="15" required />
            </div>
            <div class="form-field">
              <label class="form-label" for="oe-marks">Total Marks</label>
              <input class="input font-mono" type="number" id="oe-marks" value="50" min="1" required />
            </div>
            <div class="form-field">
              <label class="form-label" for="oe-instructions">Examination Instructions</label>
              <input class="input" id="oe-instructions" placeholder="Time allowed, permitted materials..." />
            </div>
          </div>

          <div style="border-top:1px solid var(--border-hairline); padding-top:18px;">
            <div class="section-heading-row">
              <h3>Examination Questions (${STATE.officialQuestionsDraft.length})</h3>
              <button type="button" class="btn btn-sm" id="oe-add-q-btn">+ Add Official Question</button>
            </div>

            <div id="oe-questions-list">
              ${
                STATE.officialQuestionsDraft.length === 0
                  ? '<p class="form-hint" style="margin-bottom:14px;">Click "+ Add Official Question" to prepare official examination items.</p>'
                  : STATE.officialQuestionsDraft
                      .map(
                        (q, idx) => `
                    <div class="question-box" data-oe-q="${idx}">
                      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                        <strong>Item ${idx + 1}</strong>
                        <button type="button" class="btn btn-sm" data-oe-remove-q="${idx}">Remove</button>
                      </div>
                      <div class="form-grid-3">
                        <div class="form-field">
                          <label class="form-label">Item Format</label>
                          <select class="select" data-oq-field="format">
                            <option value="Multiple Choice" ${q.format === 'Multiple Choice' ? 'selected' : ''}>Multiple Choice</option>
                            <option value="Short Answer" ${q.format === 'Short Answer' ? 'selected' : ''}>Short Answer</option>
                            <option value="Essay / Problem" ${q.format === 'Essay / Problem' ? 'selected' : ''}>Essay / Problem</option>
                          </select>
                        </div>
                        <div class="form-field">
                          <label class="form-label">Marks</label>
                          <input class="input font-mono" type="number" data-oq-field="marks" value="${q.marks}" min="1" />
                        </div>
                        <div class="form-field">
                          <label class="form-label">Answer Key / Rubric</label>
                          <input class="input" data-oq-field="answerKey" value="${P.escapeHTML(q.answerKey)}" placeholder="Confidential marking key" />
                        </div>
                        <div class="form-field full-span">
                          <label class="form-label">Question Prompt</label>
                          <textarea class="textarea" data-oq-field="prompt" required placeholder="Enter official examination question...">${P.escapeHTML(q.prompt)}</textarea>
                        </div>
                      </div>
                    </div>
                  `
                      )
                      .join('')
              }
            </div>

            <button type="submit" class="btn btn-primary">Submit Confidential Official Examination</button>
          </div>
        </form>
      </div>

      <div class="surface-panel">
        <div class="section-heading-row">
          <h2>Authorized Restricted Examination Repository (${officialExams.length})</h2>
        </div>
        ${
          officialExams.length === 0
            ? '<p class="form-hint">No official examinations submitted yet.</p>'
            : `<div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Examination Type</th>
                      <th>Title &amp; Subject</th>
                      <th>Grade / Section</th>
                      <th>Prepared By</th>
                      <th class="num-col">Items / Marks</th>
                      <th>Submitted</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${officialExams
                      .map(
                        (ex) => `
                      <tr>
                        <td><strong>${P.escapeHTML(ex.examType)}</strong></td>
                        <td>
                          <div>${P.escapeHTML(ex.title)}</div>
                          <div class="form-hint">${P.escapeHTML(ex.subject)}</div>
                        </td>
                        <td>${P.escapeHTML(ex.grade)} · ${P.escapeHTML(ex.section)}</td>
                        <td>${P.escapeHTML(ex.teacherName)}</td>
                        <td class="num-col">${ex.questions.length} Qs / ${ex.totalMarks}</td>
                        <td class="font-mono" style="font-size:0.8125rem;">${P.formatDateTime(ex.submittedAt)}</td>
                        <td>
                          <div style="display:flex; gap:6px;">
                            <button type="button" class="btn btn-sm" data-view-oe="${ex.id}">Inspect</button>
                            <button type="button" class="btn btn-sm" data-del-oe="${ex.id}">Delete</button>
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
    `;

    const dismissBtn = document.getElementById('dismiss-official-msg');
    if (dismissBtn) {
      dismissBtn.addEventListener('click', () => {
        STATE.officialExamConfirmMsg = '';
        renderApp();
      });
    }

    const oeGrade = document.getElementById('oe-grade');
    const oeSection = document.getElementById('oe-section');
    if (oeGrade && oeSection) {
      oeGrade.addEventListener('change', () => {
        const cls = data.classes.find((c) => c.grade === oeGrade.value);
        const sections = cls ? cls.sections : [];
        oeSection.innerHTML =
          '<option value="All Sections">All Sections</option>' +
          sections.map((s) => `<option value="${P.escapeHTML(s)}">Section ${P.escapeHTML(s)}</option>`).join('');
      });
    }

    function syncOfficialDraft() {
      document.querySelectorAll('[data-oe-q]').forEach((box) => {
        const idx = Number(box.getAttribute('data-oe-q'));
        if (!STATE.officialQuestionsDraft[idx]) return;
        STATE.officialQuestionsDraft[idx].format = box.querySelector('[data-oq-field="format"]').value;
        STATE.officialQuestionsDraft[idx].marks = Number(box.querySelector('[data-oq-field="marks"]').value || 1);
        STATE.officialQuestionsDraft[idx].answerKey = box.querySelector('[data-oq-field="answerKey"]').value;
        STATE.officialQuestionsDraft[idx].prompt = box.querySelector('[data-oq-field="prompt"]').value;
      });
    }

    document.getElementById('oe-add-q-btn').addEventListener('click', () => {
      syncOfficialDraft();
      STATE.officialQuestionsDraft.push({
        id: P.generateId('oq'),
        format: 'Multiple Choice',
        marks: 2,
        answerKey: '',
        prompt: '',
      });
      renderApp();
    });

    document.querySelectorAll('[data-oe-remove-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncOfficialDraft();
        STATE.officialQuestionsDraft.splice(Number(btn.getAttribute('data-oe-remove-q')), 1);
        renderApp();
      });
    });

    document.getElementById('sms-official-exam-form').addEventListener('submit', (e) => {
      e.preventDefault();
      syncOfficialDraft();
      if (STATE.officialQuestionsDraft.length === 0) {
        P.showToast('Prepare at least one question before submitting the official examination.', 'error');
        return;
      }

      const examType = document.getElementById('oe-type').value;
      const title = document.getElementById('oe-title').value.trim();
      const subject = document.getElementById('oe-subject').value.trim();
      const grade = document.getElementById('oe-grade').value;
      const section = document.getElementById('oe-section').value;
      const teacherName = document.getElementById('oe-teacher').value.trim();
      const durationMinutes = Number(document.getElementById('oe-duration').value || 90);
      const totalMarks = Number(document.getElementById('oe-marks').value || 50);
      const instructions = document.getElementById('oe-instructions').value.trim();

      P.saveOfficialExam('sms_authorized', {
        examType,
        title,
        subject,
        grade,
        section,
        teacherId: session.id,
        teacherName,
        durationMinutes,
        totalMarks,
        instructions,
        questions: structuredClone(STATE.officialQuestionsDraft),
      });

      P.logActivity({
        description: `Submitted confidential official examination: ${examType} — "${title}"`,
        userName: teacherName,
        userRole: session.role,
        category: 'Official Examination (Restricted)',
        relatedClassSubject: `${grade} ${section} · ${subject}`,
        portal: 'School Management System',
      });

      STATE.officialQuestionsDraft = [];
      STATE.officialExamConfirmMsg =
        'Your official examination has been securely submitted and stored within this school platform. It will not be published to the student learning system. Your real examinations are protected and accessible only through authorized school management interfaces.';
      P.showToast('Official examination stored securely in restricted repository.', 'success');
      renderApp();
    });

    document.querySelectorAll('[data-view-oe]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ex = officialExams.find((x) => x.id === btn.getAttribute('data-view-oe'));
        if (!ex) return;
        P.openModal({
          title: `${ex.examType} — ${ex.title}`,
          large: true,
          bodyHTML: `
            <div class="meta-line" style="margin-bottom:14px;">
              <span>Subject: ${P.escapeHTML(ex.subject)}</span> ·
              <span>${P.escapeHTML(ex.grade)} (${P.escapeHTML(ex.section)})</span> ·
              <span>Prepared by ${P.escapeHTML(ex.teacherName)}</span> ·
              <span>${ex.durationMinutes} min · ${ex.totalMarks} marks</span>
            </div>
            ${ex.instructions ? `<p style="margin-bottom:14px;"><strong>Instructions:</strong> ${P.escapeHTML(ex.instructions)}</p>` : ''}
            ${ex.questions
              .map(
                (q, i) => `
              <div class="question-box">
                <div style="display:flex; justify-content:space-between;">
                  <strong>Question ${i + 1} (${P.escapeHTML(q.format)})</strong>
                  <span class="font-mono">${q.marks} marks</span>
                </div>
                <p style="margin-top:6px;">${P.escapeHTML(q.prompt)}</p>
                ${q.answerKey ? `<p class="form-hint" style="margin-top:6px;">Marking Key: ${P.escapeHTML(q.answerKey)}</p>` : ''}
              </div>
            `
              )
              .join('')}
          `,
          footerHTML: '<button type="button" class="btn" onclick="window.print()">Print Exam Paper</button><button type="button" class="btn btn-primary" onclick="window.IBDPlatform.closeModal()">Close</button>',
        });
      });
    });

    document.querySelectorAll('[data-del-oe]').forEach((btn) => {
      btn.addEventListener('click', () => {
        P.deleteOfficialExam('sms_authorized', btn.getAttribute('data-del-oe'));
        P.showToast('Official examination removed from restricted vault.', 'info');
        renderApp();
      });
    });
  }

  // ========================================================================
  // 13. Announcements
  // ========================================================================

  function renderAnnouncementsView(main, data, session) {
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Announcements &amp; School Notices</h1>
          <p class="page-subtitle">Broadcast official updates to teachers, students, or the entire school community.</p>
        </div>
      </div>

      <div class="surface-panel section-block">
        <form id="sms-announcement-form" class="form-grid">
          <div class="form-field">
            <label class="form-label" for="ann-title">Announcement Title</label>
            <input class="input" id="ann-title" required placeholder="e.g. Semester Examination Schedule Released" />
          </div>
          <div class="form-field">
            <label class="form-label" for="ann-audience">Target Audience</label>
            <select class="select" id="ann-audience">
              <option value="All">All (Teachers &amp; Students)</option>
              <option value="Students">Students Only</option>
              <option value="Teachers">Teachers Only</option>
            </select>
          </div>
          <div class="form-field full-span">
            <label class="form-label" for="ann-message">Announcement Message</label>
            <textarea class="textarea" id="ann-message" required placeholder="Write clear details..."></textarea>
          </div>
          <div class="form-field full-span">
            <button type="submit" class="btn btn-primary">Publish Announcement</button>
          </div>
        </form>
      </div>

      <div class="surface-panel">
        <h2 style="margin-bottom:12px;">Published Announcements (${data.announcements.length})</h2>
        ${
          data.announcements.length === 0
            ? '<p class="form-hint">No announcements published yet.</p>'
            : data.announcements
                .map(
                  (a) => `
              <div style="padding:14px 0; border-bottom:1px solid var(--border-hairline); display:flex; justify-content:space-between; gap:14px;">
                <div>
                  <div style="font-weight:600;">${P.escapeHTML(a.title)}</div>
                  <p style="font-size:0.875rem; color:var(--text-secondary); margin-top:4px;">${P.escapeHTML(a.message)}</p>
                  <div class="meta-line" style="margin-top:6px;">
                    <span>Audience: ${P.escapeHTML(a.audience)}</span> · <span>By ${P.escapeHTML(a.authorName)}</span> · <span>${P.formatDateTime(a.createdAt)}</span>
                  </div>
                </div>
                <button type="button" class="btn btn-sm" data-del-ann="${a.id}">Delete</button>
              </div>
            `
                )
                .join('')
        }
      </div>
    `;

    document.getElementById('sms-announcement-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const d = P.getData();
      const title = document.getElementById('ann-title').value.trim();
      const audience = document.getElementById('ann-audience').value;
      const message = document.getElementById('ann-message').value.trim();

      d.announcements.unshift({
        id: P.generateId('ann'),
        title,
        audience,
        message,
        authorName: session.fullName,
        authorRole: session.role,
        createdAt: new Date().toISOString(),
      });
      P.saveData(d, 'announcement_published');
      P.pushNotification({
        targetPortal: audience === 'Students' ? 'student' : 'all',
        title,
        message,
      });
      P.logActivity({
        description: `Published announcement "${title}" for ${audience}`,
        userName: session.fullName,
        userRole: session.role,
        category: 'Announcement',
        portal: 'School Management System',
      });
      P.showToast('Announcement published.', 'success');
      renderApp();
    });

    document.querySelectorAll('[data-del-ann]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = P.getData();
        d.announcements = d.announcements.filter((a) => a.id !== btn.getAttribute('data-del-ann'));
        P.saveData(d, 'announcement_deleted');
        renderApp();
      });
    });
  }

  // ========================================================================
  // Boot System One
  // ========================================================================

  P.initTheme();
  P.applyBrowserSecurityRestrictions('sms');
  P.enforceServiceAvailability('sms', (enabled) => {
    if (enabled) {
      renderApp();
    }
  });
  P.syncFromSupabase('sms');

  window.addEventListener('storage', () => {
    const cfg = P.getConfig();
    if (cfg.services.smsEnabled) renderApp();
  });
  if (P.broadcast) {
    P.broadcast.addEventListener('message', (evt) => {
      if (evt.data && evt.data.reason === 'theme_changed') P.initTheme();
      const cfg = P.getConfig();
      if (cfg.services.smsEnabled && !document.getElementById('ibd-modal-backdrop')) {
        renderApp();
      }
    });
  }
})();
