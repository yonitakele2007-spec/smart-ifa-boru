/* ==========================================================================
   System Two: Student Study System (Vanilla ES6+ JavaScript)
   Ifa Boru Dima Secondary School — Developed by Problem Solvers Team
   Security Rule: Never accesses or renders Confidential Official Examinations.
   ========================================================================== */

(function () {
  'use strict';

  const P = window.IBDPlatform;
  const rootEl = document.getElementById('student-app');

  const STATE = {
    view: 'dashboard',
    sidebarOpen: false,
    subjectFilter: 'ALL',
    videoSearch: '',
    videoSubjectFilter: 'ALL',
    activeExamId: null,
    activeAnswers: {},
    examTimerInterval: null,
    examSecondsLeft: 0,
    lastSubmittedResult: null,
  };

  function getStudentSession() {
    try {
      const raw = sessionStorage.getItem(P.KEYS.STUDENT_SESSION);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      // Always verify against current student record with active login credentials
      const data = P.getData();
      const found = data.students.find((s) => s.id === parsed.id && s.studentCode);
      if (!found) {
        sessionStorage.removeItem(P.KEYS.STUDENT_SESSION);
        return null;
      }
      return found;
    } catch {
      return null;
    }
  }

  function setStudentSession(student) {
    if (student) {
      sessionStorage.setItem(P.KEYS.STUDENT_SESSION, JSON.stringify({ id: student.id }));
    } else {
      sessionStorage.removeItem(P.KEYS.STUDENT_SESSION);
    }
  }

  function clearExamTimer() {
    if (STATE.examTimerInterval) {
      clearInterval(STATE.examTimerInterval);
      STATE.examTimerInterval = null;
    }
  }

  // ========================================================================
  // Student Sign-In Gate
  // ========================================================================

  function renderStudentGate() {
    const data = P.getData();

    rootEl.innerHTML = `
      <div class="gate-screen">
        <div class="gate-card">
          <div class="gate-header">
            <div style="display:flex; align-items:center; gap:12px;">
              ${P.renderCrestSVG(36)}
              <div>
                <h1 style="font-size:1.25rem;">Ifa Boru Dima Secondary School</h1>
                <p class="form-hint">Student Study System — Learning Portal</p>
              </div>
            </div>
            <p style="font-size:0.875rem; color:var(--text-secondary);">
              Sign in with your registered Student ID to access your practice examinations, teacher video tutorials, and study materials.
            </p>
          </div>

          ${
            !data.students.some((s) => s.studentCode)
              ? `
            <div class="notice-box" style="margin-bottom:18px;">
              <div>
                <strong>No Active Student Login Credentials</strong>
                <p class="form-hint" style="margin-top:4px;">
                  Students must have an active Student ID assigned by an authorized registrar in the School Management System before signing in.
                </p>
              </div>
            </div>
          `
              : `
            <form id="student-login-form" class="form-grid" style="grid-template-columns:1fr;">
              <div class="form-field">
                <label class="form-label" for="stu-code-input">Student ID</label>
                <input class="input font-mono" id="stu-code-input" required placeholder="e.g. IBD-2026-001" />
              </div>
              <div class="form-field">
                <label class="form-label" for="stu-name-input">Student Full Name (Verification)</label>
                <input class="input" id="stu-name-input" required placeholder="Enter your registered full name" />
              </div>
              <div id="stu-login-err" class="form-hint status-danger hidden"></div>
              <button type="submit" class="btn btn-primary" style="width:100%;">Open Student Study Portal</button>
            </form>
          `
          }

          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:20px; padding-top:16px; border-top:1px solid var(--border-hairline); font-size:0.8125rem;">
            <a href="school%20management%20system.html">School Management System</a>
            <a href="Super%20admin.html">Super Admin Console</a>
          </div>
          <p class="form-hint" style="margin-top:12px;">Developed by Problem Solvers Team</p>
        </div>
      </div>
    `;

    const form = document.getElementById('student-login-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = document.getElementById('stu-code-input').value.trim().toLowerCase();
        const name = document.getElementById('stu-name-input').value.trim().toLowerCase();
        const err = document.getElementById('stu-login-err');

        const match = P.getData().students.find(
          (s) => s.studentCode && s.studentCode.toLowerCase() === code && s.fullName.toLowerCase() === name
        );
        if (!match) {
          err.textContent = 'No student record matches that Student ID and Full Name.';
          err.classList.remove('hidden');
          return;
        }
        setStudentSession(match);
        P.logActivity({
          description: `Student ${match.fullName} signed into Student Study System`,
          userName: match.fullName,
          userRole: 'Student',
          category: 'Authentication',
          relatedClassSubject: `${match.grade} Section ${match.section || '—'}`,
          portal: 'Student Study System',
        });
        renderApp();
      });
    }
  }

  // ========================================================================
  // Navigation & Shell
  // ========================================================================

  const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'practice-exams', label: 'Practice Examinations' },
    { id: 'results', label: 'Practice Results' },
    { id: 'video-tutorials', label: 'Teacher Video Tutorials' },
    { id: 'subjects', label: 'Subjects & Materials' },
    { id: 'announcements', label: 'Announcements' },
    { id: 'profile', label: 'My Profile & Progress' },
  ];

  function getNavIcon(id) {
    const map = {
      dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',
      'practice-exams': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
      results: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
      'video-tutorials': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>',
      subjects: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
      announcements: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
      profile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    };
    return map[id] || map.dashboard;
  }

  function getAccessiblePracticeExams(data, student) {
    return data.practiceExams.filter((ex) => {
      const gradeMatch = !ex.grade || ex.grade === student.grade;
      const sectionMatch = !ex.section || ex.section === 'All Sections' || ex.section === student.section;
      return gradeMatch && sectionMatch;
    });
  }

  function getAccessibleVideos(data, student) {
    return data.videoTutorials.filter(
      (vt) => !vt.grade || vt.grade === 'All Grades' || vt.grade === student.grade
    );
  }

  function renderApp() {
    const student = getStudentSession();
    if (!student) {
      clearExamTimer();
      renderStudentGate();
      return;
    }

    const data = P.getData();
    const config = P.getConfig();
    const theme = document.documentElement.getAttribute('data-theme') || 'light';
    const availableExams = getAccessiblePracticeExams(data, student);
    const availableVideos = getAccessibleVideos(data, student);
    const myResults = data.practiceResults.filter((r) => r.studentId === student.id);
    const studentNotifications = data.notifications.filter(
      (n) => n.targetPortal === 'all' || n.targetPortal === 'student'
    );

    const counts = {
      'practice-exams': availableExams.length,
      results: myResults.length,
      'video-tutorials': availableVideos.length,
    };

    const currentLabel = (NAV_ITEMS.find((i) => i.id === STATE.view) || NAV_ITEMS[0]).label;

    rootEl.innerHTML = `
      <div class="app-shell">
        <div class="sidebar-scrim ${STATE.sidebarOpen ? 'open' : ''}" id="stu-sidebar-scrim"></div>
        <aside class="sidebar ${STATE.sidebarOpen ? 'open' : ''}" aria-label="Student Study Navigation">
          <div class="sidebar-brand">
            <div class="sidebar-crest">${P.renderCrestSVG(24)}</div>
            <div class="sidebar-brand-text">
              <div class="sidebar-school-name">${P.escapeHTML(config.schoolName)}</div>
              <div class="sidebar-portal-label">Student Study System</div>
            </div>
          </div>

          <nav class="sidebar-nav">
            <div>
              <div class="nav-group-title">Learning Space</div>
              <div class="nav-list">
                ${NAV_ITEMS.map(
                  (item) => `
                  <button type="button" class="nav-item ${STATE.view === item.id ? 'active' : ''}" data-stu-nav="${item.id}">
                    ${getNavIcon(item.id)}
                    <span>${P.escapeHTML(item.label)}</span>
                    ${counts[item.id] !== undefined ? `<span class="nav-count">${counts[item.id]}</span>` : ''}
                  </button>
                `
                ).join('')}
              </div>
            </div>
          </nav>

          <div class="sidebar-footer">
            <div class="portal-links">
              <a class="portal-link" href="school%20management%20system.html">
                <span>School Management System</span>
                <span>&rarr;</span>
              </a>
              <a class="portal-link" href="Super%20admin.html">
                <span>Super Admin Dashboard</span>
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
              <button type="button" class="mobile-menu-btn" id="stu-menu-btn" aria-label="Open menu">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
              </button>
              <div class="topbar-title-group">
                <div class="topbar-breadcrumb">${P.escapeHTML(currentLabel)}</div>
              </div>
            </div>

            <div class="topbar-actions">
              <span class="meta-line" style="margin-right:6px;">
                <span>${P.escapeHTML(student.fullName)}</span>
                <span aria-hidden="true">·</span>
                <span>${P.escapeHTML(student.grade)} ${student.section && student.section !== 'Unassigned' ? 'Sec ' + P.escapeHTML(student.section) : ''}</span>
              </span>
              <button type="button" class="icon-btn" id="stu-notif-btn" title="Notifications" aria-label="Notifications">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                ${studentNotifications.length > 0 ? `<span class="icon-btn-count">${studentNotifications.length}</span>` : ''}
              </button>
              <button type="button" class="icon-btn" id="stu-theme-btn" title="Toggle theme" aria-label="Toggle theme">
                ${theme === 'dark' ? '☀' : '☾'}
              </button>
              <button type="button" class="btn btn-sm" id="stu-logout-btn">Sign Out</button>
            </div>
          </header>

          <main class="main-content" id="stu-main-view"></main>
        </div>
      </div>
    `;

    bindShellEvents(studentNotifications);
    renderView(student, data, config, availableExams, availableVideos, myResults);
  }

  function bindShellEvents(studentNotifications) {
    document.querySelectorAll('[data-stu-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (STATE.activeExamId) {
          P.showToast('Finish or cancel the active practice exam before switching sections.', 'error');
          return;
        }
        STATE.view = btn.getAttribute('data-stu-nav');
        STATE.sidebarOpen = false;
        renderApp();
      });
    });

    const menuBtn = document.getElementById('stu-menu-btn');
    const scrim = document.getElementById('stu-sidebar-scrim');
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

    document.getElementById('stu-theme-btn').addEventListener('click', () => {
      P.toggleTheme();
      renderApp();
    });

    document.getElementById('stu-logout-btn').addEventListener('click', () => {
      clearExamTimer();
      STATE.activeExamId = null;
      setStudentSession(null);
      renderApp();
    });

    document.getElementById('stu-notif-btn').addEventListener('click', () => {
      P.openModal({
        title: 'Student Notifications',
        bodyHTML:
          studentNotifications.length === 0
            ? '<div class="empty-state"><p>No new notifications.</p></div>'
            : studentNotifications
                .slice(0, 20)
                .map(
                  (n) => `
              <div style="padding:12px 0; border-bottom:1px solid var(--border-hairline);">
                <div style="font-weight:600;">${P.escapeHTML(n.title)}</div>
                <div style="font-size:0.875rem; color:var(--text-secondary); margin-top:2px;">${P.escapeHTML(n.message)}</div>
                <div class="meta-line" style="margin-top:4px;">${P.formatDateTime(n.createdAt)}</div>
              </div>
            `
                )
                .join(''),
      });
    });
  }

  function renderView(student, data, config, availableExams, availableVideos, myResults) {
    const main = document.getElementById('stu-main-view');

    if (STATE.activeExamId) {
      const exam = availableExams.find((e) => e.id === STATE.activeExamId);
      if (exam) {
        renderExamRunner(main, student, exam);
        return;
      }
      STATE.activeExamId = null;
      clearExamTimer();
    }

    switch (STATE.view) {
      case 'dashboard':
        renderDashboard(main, student, data, config, availableExams, availableVideos, myResults);
        break;
      case 'practice-exams':
        renderPracticeExamsView(main, student, availableExams, myResults);
        break;
      case 'results':
        renderResultsView(main, student, myResults);
        break;
      case 'video-tutorials':
        renderVideoTutorialsView(main, student, availableVideos);
        break;
      case 'subjects':
        renderSubjectsMaterialsView(main, student, data);
        break;
      case 'announcements':
        renderAnnouncementsView(main, data);
        break;
      case 'profile':
        renderProfileView(main, student, data, myResults);
        break;
      default:
        renderDashboard(main, student, data, config, availableExams, availableVideos, myResults);
    }
  }

  // ========================================================================
  // 1. Student Dashboard
  // ========================================================================

  function renderDashboard(main, student, data, config, availableExams, availableVideos, myResults) {
    const avgScore =
      myResults.length > 0
        ? Math.round(myResults.reduce((a, r) => a + Number(r.percentage || 0), 0) / myResults.length)
        : 0;
    const studentAnnouncements = data.announcements.filter(
      (a) => a.audience === 'All' || a.audience === 'Students'
    );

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
            <h2>Welcome, ${P.escapeHTML(student.fullName)}</h2>
            <p>
              Student ID: ${P.escapeHTML(student.studentCode)} · ${P.escapeHTML(student.grade)} · Section ${P.escapeHTML(student.section || 'Unassigned')} · ${P.escapeHTML(config.schoolName)}
            </p>
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" data-stu-jump="practice-exams">Take Practice Exam</button>
            <button type="button" class="btn" data-stu-jump="video-tutorials" style="background:rgba(255,255,255,0.14); color:#fff; border-color:rgba(255,255,255,0.28);">Watch Video Tutorials</button>
          </div>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Available Practice Exams</div>
          <div class="kpi-value">${availableExams.length}</div>
          <div class="kpi-note">Assigned to ${P.escapeHTML(student.grade)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Completed Practice Tests</div>
          <div class="kpi-value">${myResults.length}</div>
          <div class="kpi-note">Automatically scored</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Practice Average Score</div>
          <div class="kpi-value">${avgScore}%</div>
          <div class="kpi-note">Across completed tests</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Teacher Video Tutorials</div>
          <div class="kpi-value">${availableVideos.length}</div>
          <div class="kpi-note">Ready to stream</div>
        </div>
      </div>

      <div class="grid-2 section-block">
        <div class="chart-panel">
          <div class="chart-title">Practice Exam Progress</div>
          <div class="chart-subtitle">Your recent practice test scores</div>
          ${
            myResults.length === 0
              ? '<div class="empty-state"><p>Complete a practice examination to track your score progress here.</p></div>'
              : `<div class="bar-chart-list">
                  ${myResults
                    .slice(0, 6)
                    .map(
                      (r) => `
                    <div class="bar-row">
                      <div class="bar-label" title="${P.escapeHTML(r.examTitle)}">${P.escapeHTML(r.examTitle)}</div>
                      <div class="bar-track"><div class="bar-fill" style="width:${Number(r.percentage || 0)}%"></div></div>
                      <div class="bar-value">${Number(r.percentage || 0)}%</div>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
          }
        </div>

        <div class="surface-panel">
          <div class="section-heading-row">
            <h2>Recent Announcements</h2>
            <button type="button" class="btn btn-sm" data-stu-jump="announcements">View All</button>
          </div>
          ${
            studentAnnouncements.length === 0
              ? '<p class="form-hint">No announcements posted for students yet.</p>'
              : studentAnnouncements
                  .slice(0, 4)
                  .map(
                    (a) => `
                <div style="padding:12px 0; border-bottom:1px solid var(--border-hairline);">
                  <div style="font-weight:600;">${P.escapeHTML(a.title)}</div>
                  <p style="font-size:0.875rem; color:var(--text-secondary); margin-top:4px;">${P.escapeHTML(a.message)}</p>
                  <div class="meta-line" style="margin-top:4px;">By ${P.escapeHTML(a.authorName)} · ${P.formatDateTime(a.createdAt)}</div>
                </div>
              `
                  )
                  .join('')
          }
        </div>
      </div>
    `;

    main.querySelectorAll('[data-stu-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.view = btn.getAttribute('data-stu-jump');
        renderApp();
      });
    });
  }

  // ========================================================================
  // 2. Practice Examinations + Teacher Attribution + Interactive Runner
  // ========================================================================

  function renderPracticeExamsView(main, student, availableExams, myResults) {
    const subjects = [...new Set(availableExams.map((e) => e.subject))];
    const filtered = availableExams.filter(
      (e) => STATE.subjectFilter === 'ALL' || e.subject === STATE.subjectFilter
    );

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Practice Examinations</h1>
          <p class="page-subtitle">Interactive practice tests prepared by your teachers for ${P.escapeHTML(student.grade)} (${P.escapeHTML(student.section || 'All Sections')}).</p>
        </div>
      </div>

      ${
        STATE.lastSubmittedResult
          ? `
        <div class="notice-box notice-success section-block">
          <div>
            <strong class="status-success">Practice Examination Scored: ${STATE.lastSubmittedResult.score} / ${STATE.lastSubmittedResult.totalPoints} (${STATE.lastSubmittedResult.percentage}%)</strong>
            <p style="font-size:0.875rem; margin-top:4px;">
              Your result for "${P.escapeHTML(STATE.lastSubmittedResult.examTitle)}" has been recorded for you, your teachers, and the Super Admin.
            </p>
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-sm" id="stu-review-last-btn">Review Answers</button>
            <button type="button" class="btn btn-sm" id="stu-dismiss-last-btn">Dismiss</button>
          </div>
        </div>
      `
          : ''
      }

      <div class="toolbar-row">
        <div class="segmented-bar">
          <button type="button" class="segmented-btn ${STATE.subjectFilter === 'ALL' ? 'active' : ''}" data-pe-sub="ALL">All Subjects</button>
          ${subjects
            .map(
              (s) => `<button type="button" class="segmented-btn ${STATE.subjectFilter === s ? 'active' : ''}" data-pe-sub="${P.escapeHTML(s)}">${P.escapeHTML(s)}</button>`
            )
            .join('')}
        </div>
      </div>

      ${
        filtered.length === 0
          ? '<div class="empty-state"><h3>No Practice Examinations Available</h3><p>When your teachers publish practice examinations for your grade and section in the School Management System, they will appear here with the teacher\'s photograph and name.</p></div>'
          : `<div class="grid-3">
              ${filtered
                .map((ex) => {
                  const attempts = myResults.filter((r) => r.examId === ex.id);
                  const best = attempts.length ? Math.max(...attempts.map((a) => a.percentage)) : null;
                  return `
                  <div class="surface-panel" style="display:flex; flex-direction:column;">
                    <div class="meta-line" style="margin-bottom:6px;">
                      <span>${P.escapeHTML(ex.subject)}</span> · <span>${P.escapeHTML(ex.grade)} (${P.escapeHTML(ex.section)})</span>
                    </div>
                    <h3 style="font-size:1.0625rem;">${P.escapeHTML(ex.title)}</h3>
                    <div class="meta-line" style="margin-top:6px;">
                      <span>${ex.questions.length} Questions</span> · <span>${ex.durationMinutes} Minutes</span>
                      ${best !== null ? ` · <span class="status-success">Best: ${best}%</span>` : ''}
                    </div>

                    <div class="teacher-attribution">
                      ${P.renderAvatarHTML(ex.teacherPhoto, ex.teacherName)}
                      <div>
                        <div class="teacher-attribution-name">${P.escapeHTML(ex.teacherName)}</div>
                        <div class="teacher-attribution-role">Prepared by Teacher</div>
                      </div>
                    </div>

                    ${ex.instructions ? `<p class="form-hint" style="margin-bottom:14px;">${P.escapeHTML(ex.instructions)}</p>` : ''}
                    <button type="button" class="btn btn-primary" style="margin-top:auto;" data-start-exam="${ex.id}">
                      ${attempts.length > 0 ? 'Retake Practice Exam' : 'Start Practice Exam'}
                    </button>
                  </div>
                `;
                })
                .join('')}
            </div>`
      }
    `;

    document.querySelectorAll('[data-pe-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.subjectFilter = btn.getAttribute('data-pe-sub');
        renderApp();
      });
    });

    document.querySelectorAll('[data-start-exam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exam = availableExams.find((e) => e.id === btn.getAttribute('data-start-exam'));
        if (!exam) return;
        STATE.activeExamId = exam.id;
        STATE.activeAnswers = {};
        STATE.examSecondsLeft = Math.max(60, Number(exam.durationMinutes || 15) * 60);
        clearExamTimer();
        STATE.examTimerInterval = setInterval(() => {
          STATE.examSecondsLeft--;
          const timerEl = document.getElementById('exam-countdown-display');
          if (timerEl) {
            const mins = Math.floor(Math.max(0, STATE.examSecondsLeft) / 60);
            const secs = Math.max(0, STATE.examSecondsLeft) % 60;
            timerEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
          }
          if (STATE.examSecondsLeft <= 0) {
            clearExamTimer();
            submitActiveExam(student, exam);
          }
        }, 1000);
        renderApp();
      });
    });

    const reviewBtn = document.getElementById('stu-review-last-btn');
    if (reviewBtn && STATE.lastSubmittedResult) {
      reviewBtn.addEventListener('click', () => showResultReviewModal(STATE.lastSubmittedResult));
    }
    const dismissBtn = document.getElementById('stu-dismiss-last-btn');
    if (dismissBtn) {
      dismissBtn.addEventListener('click', () => {
        STATE.lastSubmittedResult = null;
        renderApp();
      });
    }
  }

  function renderExamRunner(main, student, exam) {
    const mins = Math.floor(STATE.examSecondsLeft / 60);
    const secs = STATE.examSecondsLeft % 60;

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>${P.escapeHTML(exam.title)}</h1>
          <p class="page-subtitle">${P.escapeHTML(exam.subject)} · Prepared by ${P.escapeHTML(exam.teacherName)}</p>
        </div>
        <div style="display:flex; align-items:center; gap:12px;">
          <div class="surface-panel" style="padding:8px 16px;">
            <span class="form-hint">Time Left: </span>
            <strong class="font-mono" id="exam-countdown-display">${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}</strong>
          </div>
          <button type="button" class="btn" id="cancel-exam-btn">Exit</button>
        </div>
      </div>

      <div class="surface-panel section-block">
        <div class="teacher-attribution" style="margin:0; border:none; padding:0;">
          ${P.renderAvatarHTML(exam.teacherPhoto, exam.teacherName)}
          <div>
            <div class="teacher-attribution-name">${P.escapeHTML(exam.teacherName)}</div>
            <div class="teacher-attribution-role">${P.escapeHTML(exam.instructions || 'Select the best answer for each question.')}</div>
          </div>
        </div>
      </div>

      <form id="stu-exam-runner-form">
        ${exam.questions
          .map(
            (q, qIdx) => `
          <div class="question-box">
            <div style="display:flex; justify-content:space-between; gap:12px; margin-bottom:8px;">
              <strong>Question ${qIdx + 1}</strong>
              <span class="font-mono form-hint">${q.points || 1} pt(s)</span>
            </div>
            <p style="font-weight:500; margin-bottom:10px;">${P.escapeHTML(q.prompt)}</p>
            ${q.options
              .map((opt, optIdx) => {
                const checked = STATE.activeAnswers[q.id] === optIdx;
                return `
                <label class="option-choice ${checked ? 'selected' : ''}">
                  <input type="radio" name="q_${q.id}" value="${optIdx}" ${checked ? 'checked' : ''} />
                  <span><strong>${['A', 'B', 'C', 'D'][optIdx]}.</strong> ${P.escapeHTML(opt)}</span>
                </label>
              `;
              })
              .join('')}
          </div>
        `
          )
          .join('')}

        <div style="display:flex; justify-content:flex-end; gap:12px; margin-top:18px;">
          <button type="submit" class="btn btn-primary">Submit Practice Examination</button>
        </div>
      </form>
    `;

    main.querySelectorAll('input[type="radio"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        const qId = radio.name.replace(/^q_/, '');
        STATE.activeAnswers[qId] = Number(radio.value);
        // Highlight selected choice cleanly
        const box = radio.closest('.question-box');
        box.querySelectorAll('.option-choice').forEach((lbl) => lbl.classList.remove('selected'));
        radio.closest('.option-choice').classList.add('selected');
      });
    });

    document.getElementById('cancel-exam-btn').addEventListener('click', () => {
      clearExamTimer();
      STATE.activeExamId = null;
      renderApp();
    });

    document.getElementById('stu-exam-runner-form').addEventListener('submit', (e) => {
      e.preventDefault();
      clearExamTimer();
      submitActiveExam(student, exam);
    });
  }

  function submitActiveExam(student, exam) {
    let score = 0;
    let totalPoints = 0;
    const answerBreakdown = exam.questions.map((q) => {
      const pts = Number(q.points || 1);
      totalPoints += pts;
      const chosen = STATE.activeAnswers[q.id];
      const correct = chosen === Number(q.correctIndex);
      if (correct) score += pts;
      return {
        questionId: q.id,
        prompt: q.prompt,
        options: q.options,
        chosenIndex: chosen !== undefined ? chosen : null,
        correctIndex: Number(q.correctIndex),
        isCorrect: correct,
        points: pts,
      };
    });

    const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
    const resultRecord = {
      id: P.generateId('pres'),
      examId: exam.id,
      examTitle: exam.title,
      subject: exam.subject,
      grade: student.grade,
      section: student.section || '—',
      teacherName: exam.teacherName,
      studentId: student.id,
      studentName: student.fullName,
      studentCode: student.studentCode,
      score,
      totalPoints,
      percentage,
      answerBreakdown,
      submittedAt: new Date().toISOString(),
    };

    const d = P.getData();
    d.practiceResults.unshift(resultRecord);
    P.saveData(d, 'practice_result_recorded');

    P.pushNotification({
      targetPortal: 'sms',
      title: `Practice Exam Completed: ${student.fullName}`,
      message: `Scored ${score}/${totalPoints} (${percentage}%) on "${exam.title}".`,
    });

    P.logActivity({
      description: `Student ${student.fullName} completed practice exam "${exam.title}" with ${score}/${totalPoints} (${percentage}%)`,
      userName: student.fullName,
      userRole: 'Student',
      category: 'Practice Exam Result',
      relatedClassSubject: `${student.grade} · ${exam.subject}`,
      portal: 'Student Study System',
    });

    STATE.activeExamId = null;
    STATE.activeAnswers = {};
    STATE.lastSubmittedResult = resultRecord;
    P.showToast(`Exam scored automatically: ${percentage}%`, 'success');
    renderApp();
  }

  function showResultReviewModal(result) {
    const breakdown = result.answerBreakdown || [];
    P.openModal({
      title: `Answer Review — ${result.examTitle}`,
      large: true,
      bodyHTML: `
        <div class="meta-line" style="margin-bottom:14px;">
          <span>Score: <strong>${result.score}/${result.totalPoints} (${result.percentage}%)</strong></span> ·
          <span>Subject: ${P.escapeHTML(result.subject)}</span> ·
          <span>Teacher: ${P.escapeHTML(result.teacherName || '—')}</span>
        </div>
        ${breakdown
          .map(
            (item, i) => `
          <div class="question-box">
            <div style="display:flex; justify-content:space-between;">
              <strong>Question ${i + 1}</strong>
              <span class="status-text ${item.isCorrect ? 'status-success' : 'status-danger'}">
                ${item.isCorrect ? 'Correct' : 'Incorrect'}
              </span>
            </div>
            <p style="margin:6px 0;">${P.escapeHTML(item.prompt)}</p>
            <div class="form-hint">
              Your answer: ${item.chosenIndex !== null ? P.escapeHTML(item.options[item.chosenIndex]) : 'Not answered'}
            </div>
            <div class="form-hint status-success">
              Correct answer: ${P.escapeHTML(item.options[item.correctIndex])}
            </div>
          </div>
        `
          )
          .join('')}
      `,
      footerHTML: '<button type="button" class="btn btn-primary" onclick="window.IBDPlatform.closeModal()">Close</button>',
    });
  }

  // ========================================================================
  // 3. Previous Practice Results
  // ========================================================================

  function renderResultsView(main, student, myResults) {
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>My Practice Examination Results</h1>
          <p class="page-subtitle">History of completed online practice tests and automated scoring breakdown.</p>
        </div>
      </div>

      ${
        myResults.length === 0
          ? '<div class="empty-state"><h3>No Completed Practice Exams</h3><p>Take an interactive practice examination to see your detailed score history here.</p></div>'
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Examination</th>
                    <th>Subject</th>
                    <th>Teacher</th>
                    <th class="num-col">Score</th>
                    <th class="num-col">%</th>
                    <th>Completed</th>
                    <th>Review</th>
                  </tr>
                </thead>
                <tbody>
                  ${myResults
                    .map(
                      (r) => `
                    <tr>
                      <td><strong>${P.escapeHTML(r.examTitle)}</strong></td>
                      <td>${P.escapeHTML(r.subject)}</td>
                      <td>${P.escapeHTML(r.teacherName || '—')}</td>
                      <td class="num-col">${r.score}/${r.totalPoints}</td>
                      <td class="num-col">${r.percentage}%</td>
                      <td class="font-mono" style="font-size:0.8125rem;">${P.formatDateTime(r.submittedAt)}</td>
                      <td><button type="button" class="btn btn-sm" data-review-res="${r.id}">Review</button></td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
      }
    `;

    document.querySelectorAll('[data-review-res]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = myResults.find((r) => r.id === btn.getAttribute('data-review-res'));
        if (res) showResultReviewModal(res);
      });
    });
  }

  // ========================================================================
  // 4. Teacher Video Tutorials
  // ========================================================================

  function renderVideoTutorialsView(main, student, availableVideos) {
    const subjects = [...new Set(availableVideos.map((v) => v.subject))];
    const filtered = availableVideos.filter((v) => {
      const subOk = STATE.videoSubjectFilter === 'ALL' || v.subject === STATE.videoSubjectFilter;
      const q = STATE.videoSearch.toLowerCase();
      const qOk =
        !q ||
        v.title.toLowerCase().includes(q) ||
        v.topic.toLowerCase().includes(q) ||
        v.teacherName.toLowerCase().includes(q);
      return subOk && qOk;
    });

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Teacher Video Tutorials</h1>
          <p class="page-subtitle">Video lessons categorized by subject, class, and topic — featuring your teacher's photograph and full name.</p>
        </div>
      </div>

      <div class="toolbar-row">
        <div class="search-input-wrap">
          <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input class="input" id="stu-video-search" value="${P.escapeHTML(STATE.videoSearch)}" placeholder="Search by title, topic, or teacher..." />
        </div>
        <div class="segmented-bar">
          <button type="button" class="segmented-btn ${STATE.videoSubjectFilter === 'ALL' ? 'active' : ''}" data-vt-sub="ALL">All Subjects</button>
          ${subjects
            .map(
              (s) => `<button type="button" class="segmented-btn ${STATE.videoSubjectFilter === s ? 'active' : ''}" data-vt-sub="${P.escapeHTML(s)}">${P.escapeHTML(s)}</button>`
            )
            .join('')}
        </div>
      </div>

      ${
        filtered.length === 0
          ? '<div class="empty-state"><h3>No Video Tutorials Available</h3><p>Video tutorials published by teachers in the School Management System appear here automatically.</p></div>'
          : `<div class="grid-3">
              ${filtered
                .map(
                  (vt) => `
                <div class="surface-panel" style="display:flex; flex-direction:column;">
                  <div class="meta-line" style="margin-bottom:6px;">
                    <span>${P.escapeHTML(vt.subject)}</span> · <span>${P.escapeHTML(vt.grade)}</span> · <span>${P.escapeHTML(vt.duration || 'Lesson')}</span>
                  </div>
                  <h3 style="font-size:1.0625rem;">${P.escapeHTML(vt.title)}</h3>
                  <p class="form-hint" style="margin-top:4px;">Topic: ${P.escapeHTML(vt.topic)}</p>

                  <div class="teacher-attribution">
                    ${P.renderAvatarHTML(vt.teacherPhoto, vt.teacherName)}
                    <div>
                      <div class="teacher-attribution-name">${P.escapeHTML(vt.teacherName)}</div>
                      <div class="teacher-attribution-role">Teacher · ${vt.watchCount || 0} view(s)</div>
                    </div>
                  </div>

                  ${vt.description ? `<p class="form-hint" style="margin-bottom:14px;">${P.escapeHTML(vt.description)}</p>` : ''}
                  <button type="button" class="btn btn-primary" style="margin-top:auto;" data-watch-vt="${vt.id}">Watch Video Tutorial</button>
                </div>
              `
                )
                .join('')}
            </div>`
      }
    `;

    document.getElementById('stu-video-search').addEventListener('input', (e) => {
      STATE.videoSearch = e.target.value;
      renderApp();
      const inp = document.getElementById('stu-video-search');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });

    document.querySelectorAll('[data-vt-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        STATE.videoSubjectFilter = btn.getAttribute('data-vt-sub');
        renderApp();
      });
    });

    document.querySelectorAll('[data-watch-vt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-watch-vt');
        const d = P.getData();
        const vt = d.videoTutorials.find((v) => v.id === id);
        if (!vt) return;
        vt.watchCount = (vt.watchCount || 0) + 1;
        P.saveData(d, 'video_watched');
        P.logActivity({
          description: `Student ${student.fullName} watched video tutorial "${vt.title}"`,
          userName: student.fullName,
          userRole: 'Student',
          category: 'Video Tutorial',
          relatedClassSubject: `${vt.grade} · ${vt.subject}`,
          portal: 'Student Study System',
        });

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
  // 5. Subject-Based Learning, Study Materials & Assignments
  // ========================================================================

  function renderSubjectsMaterialsView(main, student, data) {
    const materials = data.studyMaterials.filter(
      (m) => m.grade === 'All Grades' || m.grade === student.grade
    );
    const assignments = data.assignments.filter((a) => a.grade === student.grade);

    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Subjects, Assignments &amp; Study Materials</h1>
          <p class="page-subtitle">Learning guides and assignments for ${P.escapeHTML(student.grade)}.</p>
        </div>
      </div>

      <div class="grid-2">
        <div class="surface-panel">
          <h2 style="margin-bottom:14px;">Study Materials (${materials.length})</h2>
          ${
            materials.length === 0
              ? '<p class="form-hint">No study materials posted yet.</p>'
              : materials
                  .map(
                    (m) => `
                <div style="padding:14px 0; border-bottom:1px solid var(--border-hairline);">
                  <div class="meta-line">${P.escapeHTML(m.subject)} · By ${P.escapeHTML(m.teacherName)}</div>
                  <div style="font-weight:600; margin-top:4px;">${P.escapeHTML(m.title)}</div>
                  <p style="font-size:0.875rem; color:var(--text-secondary); margin-top:4px;">${P.escapeHTML(m.summary)}</p>
                  ${
                    m.resourceUrl
                      ? `<div style="margin-top:8px;"><a class="btn btn-sm" href="${P.escapeHTML(m.resourceUrl)}" target="_blank" rel="noopener noreferrer">Open Resource</a></div>`
                      : ''
                  }
                </div>
              `
                  )
                  .join('')
          }
        </div>

        <div class="surface-panel">
          <h2 style="margin-bottom:14px;">Class Assignments (${assignments.length})</h2>
          ${
            assignments.length === 0
              ? '<p class="form-hint">No assignments posted for your grade yet.</p>'
              : assignments
                  .map(
                    (a) => `
                <div style="padding:14px 0; border-bottom:1px solid var(--border-hairline);">
                  <div class="meta-line">${P.escapeHTML(a.subject)} · Due ${P.escapeHTML(a.dueDate)} · ${a.maxPoints} pts</div>
                  <div style="font-weight:600; margin-top:4px;">${P.escapeHTML(a.title)}</div>
                  <p style="font-size:0.875rem; color:var(--text-secondary); margin-top:4px;">${P.escapeHTML(a.description)}</p>
                </div>
              `
                  )
                  .join('')
          }
        </div>
      </div>
    `;
  }

  // ========================================================================
  // 6. Announcements & 7. Personal Profile / Performance Report
  // ========================================================================

  function renderAnnouncementsView(main, data) {
    const items = data.announcements.filter((a) => a.audience === 'All' || a.audience === 'Students');
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>School Announcements</h1>
          <p class="page-subtitle">Official notices from school administration and teachers.</p>
        </div>
      </div>
      <div class="surface-panel">
        ${
          items.length === 0
            ? '<div class="empty-state"><p>No announcements posted yet.</p></div>'
            : items
                .map(
                  (a) => `
              <div style="padding:14px 0; border-bottom:1px solid var(--border-hairline);">
                <div style="font-weight:600; font-size:1rem;">${P.escapeHTML(a.title)}</div>
                <p style="font-size:0.9375rem; color:var(--text-secondary); margin-top:6px;">${P.escapeHTML(a.message)}</p>
                <div class="meta-line" style="margin-top:8px;">
                  <span>Posted by ${P.escapeHTML(a.authorName)} (${P.escapeHTML(a.authorRole)})</span> · <span>${P.formatDateTime(a.createdAt)}</span>
                </div>
              </div>
            `
                )
                .join('')
        }
      </div>
    `;
  }

  function renderProfileView(main, student, data, myResults) {
    const myGrades = data.academicRecords.filter((r) => r.studentId === student.id);
    main.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Personal Profile &amp; Academic Report</h1>
          <p class="page-subtitle">Your enrollment information, class section, and official subject grades.</p>
        </div>
        <button type="button" class="btn no-print" onclick="window.print()">Print Report</button>
      </div>

      <div class="surface-panel section-block">
        <div style="display:flex; align-items:center; gap:18px; flex-wrap:wrap;">
          ${P.renderAvatarHTML(student.photoDataUrl, student.fullName, 'avatar-lg')}
          <div>
            <h2 style="font-size:1.25rem;">${P.escapeHTML(student.fullName)}</h2>
            <div class="meta-line" style="margin-top:4px;">
              <span class="font-mono">${P.escapeHTML(student.studentCode)}</span> ·
              <span>${P.escapeHTML(student.grade)}</span> ·
              <span>Section ${P.escapeHTML(student.section || 'Unassigned')}</span> ·
              <span>Previous Avg: ${Number(student.previousAverage || 0).toFixed(1)}%</span>
            </div>
          </div>
        </div>
      </div>

      <div class="surface-panel">
        <h2 style="margin-bottom:12px;">Subject Gradebook Summary (${myGrades.length})</h2>
        ${
          myGrades.length === 0
            ? '<p class="form-hint">No semester subject grades recorded yet.</p>'
            : `<div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Semester</th>
                      <th class="num-col">Continuous</th>
                      <th class="num-col">Mid</th>
                      <th class="num-col">Final</th>
                      <th class="num-col">Total</th>
                      <th>Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${myGrades
                      .map(
                        (g) => `
                      <tr>
                        <td><strong>${P.escapeHTML(g.subject)}</strong></td>
                        <td>${P.escapeHTML(g.semester)}</td>
                        <td class="num-col">${g.continuous}</td>
                        <td class="num-col">${g.mid}</td>
                        <td class="num-col">${g.final}</td>
                        <td class="num-col">${Number(g.total).toFixed(1)}</td>
                        <td><strong>${P.escapeHTML(g.letter)}</strong></td>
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
  }

  // ========================================================================
  // Boot System Two
  // ========================================================================

  P.initTheme();
  P.applyBrowserSecurityRestrictions('student');
  P.enforceServiceAvailability('student', (enabled) => {
    if (enabled) {
      renderApp();
    }
  });
  P.syncFromSupabase('student');

  window.addEventListener('storage', () => {
    const cfg = P.getConfig();
    if (cfg.services.studentEnabled && !STATE.activeExamId) renderApp();
  });
  if (P.broadcast) {
    P.broadcast.addEventListener('message', (evt) => {
      if (evt.data && evt.data.reason === 'theme_changed') P.initTheme();
      const cfg = P.getConfig();
      if (cfg.services.studentEnabled && !STATE.activeExamId && !document.getElementById('ibd-modal-backdrop')) {
        renderApp();
      }
    });
  }
})();
