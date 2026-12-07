/* ==========================================================================
   Ifa Boru Dima Secondary School — Shared Platform Core & Data Layer (ES6+)
   Developed by Problem Solvers Team
   Architecture: LocalStorage + SessionStorage + BroadcastChannel (Supabase-Ready)
   ========================================================================== */

(function (global) {
  'use strict';

  const KEYS = {
    DATA: 'ibd_platform_data_v1',
    OFFICIAL_EXAMS: 'ibd_restricted_official_exams_v1',
    CONFIG: 'ibd_platform_config_v1',
    ACTIVITIES: 'ibd_platform_activities_v1',
    THEME: 'ibd_platform_theme_v1',
    SMS_SESSION: 'ibd_sms_session_v1',
    REGISTRAR_UNLOCK: 'ibd_registrar_unlock_v1',
    STUDENT_SESSION: 'ibd_student_session_v1',
    ADMIN_SESSION: 'ibd_super_admin_session_v1',
  };

  const CHANNEL_NAME = 'ibd_platform_sync_v1';
  const broadcast = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;

  const DEFAULT_CLASSES = [
    { id: 'cls_grade_9', grade: 'Grade 9', sections: ['A', 'B', 'C'] },
    { id: 'cls_grade_10', grade: 'Grade 10', sections: ['A', 'B', 'C'] },
    { id: 'cls_grade_11', grade: 'Grade 11', sections: ['A', 'B', 'C'] },
    { id: 'cls_grade_12', grade: 'Grade 12', sections: ['A', 'B', 'C'] },
  ];

  const DEFAULT_DATA = {
    academicYears: [],
    classes: structuredClone(DEFAULT_CLASSES),
    subjects: [],
    teachers: [],
    students: [],
    staffUsers: [],
    studentAttendance: [],
    teacherAttendance: [],
    academicRecords: [],
    assignments: [],
    practiceExams: [],
    practiceResults: [],
    videoTutorials: [],
    studyMaterials: [],
    announcements: [],
    notifications: [],
  };

  const DEFAULT_CONFIG = {
    schoolName: 'Ifa Boru Dima Secondary School',
    motto: 'Knowledge, Integrity, Service',
    campusBannerUrl: '/src/assets/images/campus_banner_1796369490056.jpg',
    activeAcademicYearId: '',
    registrarPasscode: 'IBD-REG-2026',
    superAdminUsername: 'superadmin',
    superAdminPasscode: 'IBD-ADMIN-2026',
    superAdminConfigured: false,
    services: {
      smsEnabled: true,
      studentEnabled: true,
      smsShutdownMessage:
        'The School Management System is currently offline for scheduled administrative maintenance. Please check back shortly.',
      studentShutdownMessage:
        'The Student Study System is temporarily unavailable while school administrators perform updates.',
    },
    security: {
      disableRightClick: false,
      disableViewSource: false,
      disableFind: false,
      disableDevTools: false,
    },
  };

  function safeParse(raw, fallback) {
    if (!raw) return structuredClone(fallback);
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
      return structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  function generateId(prefix) {
    const rand = Math.random().toString(36).slice(2, 8);
    return `${prefix}_${Date.now().toString(36)}_${rand}`;
  }

  function notifySync(reason) {
    if (broadcast) {
      broadcast.postMessage({ reason, at: Date.now() });
    }
  }

  // ========================================================================
  // Supabase Cloud Sync Bridge (Activated when js/supabase-config.js is set)
  // ========================================================================

  let cachedSbClient = null;
  let syncQueueTimer = null;

  function getSupabaseClient() {
    if (cachedSbClient) return cachedSbClient;
    const cfg = global.IBD_SUPABASE_CONFIG;
    if (!cfg || !cfg.url || !cfg.anonKey || !global.supabase || typeof global.supabase.createClient !== 'function') {
      return null;
    }
    try {
      cachedSbClient = global.supabase.createClient(cfg.url.trim(), cfg.anonKey.trim());
      return cachedSbClient;
    } catch {
      return null;
    }
  }

  async function upsertAndPrune(sb, table, rows, idField = 'id') {
    if (rows.length > 0) {
      const { error } = await sb.from(table).upsert(rows, { onConflict: idField });
      if (error) throw error;
    }
    const { data: existing, error: selErr } = await sb.from(table).select(idField);
    if (selErr) throw selErr;
    const keep = new Set(rows.map((r) => r[idField]));
    const staleIds = (existing || []).map((r) => r[idField]).filter((id) => !keep.has(id));
    if (staleIds.length > 0) {
      const { error: delErr } = await sb.from(table).delete().in(idField, staleIds);
      if (delErr) throw delErr;
    }
  }

  function scheduleDataSync(data) {
    const sb = getSupabaseClient();
    if (!sb) return;
    if (syncQueueTimer) clearTimeout(syncQueueTimer);
    syncQueueTimer = setTimeout(async () => {
      try {
        await upsertAndPrune(sb, 'academic_years', data.academicYears.map((y) => ({
          id: y.id, name: y.name, start_date: y.startDate || null, created_at: y.createdAt || new Date().toISOString(),
        })));
        await upsertAndPrune(sb, 'classes', data.classes.map((c) => ({
          id: c.id, grade: c.grade, sections: c.sections || [],
        })));
        await upsertAndPrune(sb, 'subjects', data.subjects.map((s) => ({
          id: s.id, name: s.name, code: s.code,
        })));
        await upsertAndPrune(sb, 'staff_users', data.staffUsers.map((u) => ({
          id: u.id, full_name: u.fullName, role: u.role, username: u.username || null, status: u.status || 'Active', created_at: u.createdAt || new Date().toISOString(),
        })));
        await upsertAndPrune(sb, 'teachers', data.teachers.map((t) => ({
          id: t.id, full_name: t.fullName, subjects: t.subjects || '', assigned_classes: t.assignedClasses || '', qualification: t.qualification || '', email: t.email || '', phone: t.phone || '', photo_url: t.photoDataUrl || '', username: t.username || null, status: t.status || 'Active', created_at: t.createdAt || new Date().toISOString(),
        })));
        await upsertAndPrune(sb, 'students', data.students.map((s) => ({
          id: s.id, student_code: s.studentCode || null, full_name: s.fullName, gender: s.gender || '', dob: s.dob || null, guardian_name: s.guardianName || '', guardian_phone: s.guardianPhone || '', grade: s.grade, section: s.section || 'Unassigned', previous_average: Number(s.previousAverage || 0), academic_year_id: s.academicYearId || null, photo_url: s.photoDataUrl || '', status: s.status || 'Active', created_at: s.createdAt || new Date().toISOString(),
        })));
        await upsertAndPrune(sb, 'student_attendance', data.studentAttendance.map((a) => ({
          id: a.id, date: a.date, grade: a.grade, section: a.section || '', student_id: a.studentId, status: a.status, recorded_by: a.recordedBy || '', created_at: a.timestamp || new Date().toISOString(),
        })));
        await upsertAndPrune(sb, 'teacher_attendance', data.teacherAttendance.map((a) => ({
          id: a.id, date: a.date, teacher_id: a.teacherId, status: a.status, recorded_by: a.recordedBy || '', created_at: a.timestamp || new Date().toISOString(),
        })));
        await upsertAndPrune(sb, 'academic_records', data.academicRecords.map((r) => ({
          id: r.id, student_id: r.studentId, subject: r.subject, semester: r.semester, continuous: Number(r.continuous || 0), mid: Number(r.mid || 0), final: Number(r.final || 0), total: Number(r.total || 0), letter: r.letter || '', updated_by: r.updatedBy || '', updated_at: r.updatedAt || new Date().toISOString(),
        })));
        await upsertAndPrune(sb, 'assignments', data.assignments.map((a) => ({
          id: a.id, title: a.title, subject: a.subject, grade: a.grade, due_date: a.dueDate || null, max_points: Number(a.maxPoints || 20), description: a.description || '', teacher_name: a.teacherName || '', created_at: a.createdAt || new Date().toISOString(),
        })));
        await upsertAndPrune(sb, 'study_materials', data.studyMaterials.map((m) => ({
          id: m.id, title: m.title, subject: m.subject, grade: m.grade, resource_url: m.resourceUrl || '', summary: m.summary || '', teacher_name: m.teacherName || '', created_at: m.createdAt || new Date().toISOString(),
        })));
        await upsertAndPrune(sb, 'practice_exams', data.practiceExams.map((e) => ({
          id: e.id, title: e.title, subject: e.subject, grade: e.grade, section: e.section, duration_minutes: Number(e.durationMinutes || 20), instructions: e.instructions || '', teacher_id: e.teacherId || null, teacher_name: e.teacherName, teacher_photo: e.teacherPhoto || '', questions: e.questions || [], created_at: e.createdAt || new Date().toISOString(),
        })));
        await upsertAndPrune(sb, 'practice_results', data.practiceResults.map((r) => ({
          id: r.id, exam_id: r.examId, exam_title: r.examTitle, subject: r.subject, grade: r.grade, section: r.section || '', teacher_name: r.teacherName || '', student_id: r.studentId, student_name: r.studentName, student_code: r.studentCode || '', score: Number(r.score || 0), total_points: Number(r.totalPoints || 0), percentage: Number(r.percentage || 0), answer_breakdown: r.answerBreakdown || [], submitted_at: r.submittedAt || new Date().toISOString(),
        })));
        await upsertAndPrune(sb, 'video_tutorials', data.videoTutorials.map((v) => ({
          id: v.id, title: v.title, topic: v.topic, subject: v.subject, grade: v.grade, duration: v.duration || '', video_url: v.videoUrl, description: v.description || '', teacher_id: v.teacherId || null, teacher_name: v.teacherName, teacher_photo: v.teacherPhoto || '', watch_count: Number(v.watchCount || 0), created_at: v.createdAt || new Date().toISOString(),
        })));
        await upsertAndPrune(sb, 'announcements', data.announcements.map((a) => ({
          id: a.id, title: a.title, audience: a.audience, message: a.message, author_name: a.authorName || '', author_role: a.authorRole || '', created_at: a.createdAt || new Date().toISOString(),
        })));
        await upsertAndPrune(sb, 'notifications', data.notifications.map((n) => ({
          id: n.id, target_portal: n.targetPortal || 'all', title: n.title, message: n.message, created_at: n.createdAt || new Date().toISOString(),
        })));
      } catch (err) {
        console.warn('Supabase data sync warning:', err && err.message ? err.message : err);
      }
    }, 150);
  }

  async function pushConfigToSupabase(config) {
    const sb = getSupabaseClient();
    if (!sb) return;
    try {
      await sb.from('platform_config').upsert({
        id: 'main',
        school_name: config.schoolName,
        motto: config.motto || '',
        campus_banner_url: config.campusBannerUrl || '',
        active_academic_year_id: config.activeAcademicYearId || '',
        sms_enabled: Boolean(config.services && config.services.smsEnabled),
        student_enabled: Boolean(config.services && config.services.studentEnabled),
        sms_shutdown_message: (config.services && config.services.smsShutdownMessage) || '',
        student_shutdown_message: (config.services && config.services.studentShutdownMessage) || '',
        security_settings: config.security || {},
      });
    } catch (err) {
      console.warn('Supabase config sync warning:', err && err.message ? err.message : err);
    }
  }

  async function pushActivityToSupabase(entry) {
    const sb = getSupabaseClient();
    if (!sb) return;
    try {
      await sb.from('platform_activities').insert({
        id: entry.id,
        description: entry.description,
        user_name: entry.userName,
        user_role: entry.userRole,
        category: entry.category,
        related_class_subject: entry.relatedClassSubject,
        portal: entry.portal,
        created_at: entry.timestamp,
      });
    } catch (err) {
      console.warn('Supabase activity sync warning:', err && err.message ? err.message : err);
    }
  }

  async function syncFromSupabase(portalType = 'sms') {
    const sb = getSupabaseClient();
    if (!sb) return false;
    try {
      const localData = getData();
      const localPassByStaff = new Map(localData.staffUsers.map((u) => [u.id, u.passcode || '']));
      const localPassByTeacher = new Map(localData.teachers.map((t) => [t.id, t.passcode || '']));

      const [
        yrs, cls, subs, stf, tchs, stus, satt, tatt, recs, asgs, mats, pex, pres, vids, anns, ntfs, acts, cfgRes,
      ] = await Promise.all([
        sb.from('academic_years').select('*'),
        sb.from('classes').select('*'),
        sb.from('subjects').select('*'),
        sb.from('staff_users').select('*'),
        sb.from('teachers').select('*'),
        sb.from('students').select('*'),
        sb.from('student_attendance').select('*'),
        sb.from('teacher_attendance').select('*'),
        sb.from('academic_records').select('*'),
        sb.from('assignments').select('*'),
        sb.from('study_materials').select('*'),
        sb.from('practice_exams').select('*').order('created_at', { ascending: false }),
        sb.from('practice_results').select('*').order('submitted_at', { ascending: false }),
        sb.from('video_tutorials').select('*').order('created_at', { ascending: false }),
        sb.from('announcements').select('*').order('created_at', { ascending: false }),
        sb.from('notifications').select('*').order('created_at', { ascending: false }),
        sb.from('platform_activities').select('*').order('created_at', { ascending: false }).limit(300),
        sb.from('platform_config').select('*').eq('id', 'main').maybeSingle(),
      ]);

      const nextData = {
        academicYears: (yrs.data || []).map((y) => ({ id: y.id, name: y.name, startDate: y.start_date || '', createdAt: y.created_at })),
        classes: (cls.data && cls.data.length > 0 ? cls.data : localData.classes).map((c) => ({ id: c.id, grade: c.grade, sections: c.sections || ['A', 'B', 'C'] })),
        subjects: (subs.data || []).map((s) => ({ id: s.id, name: s.name, code: s.code })),
        staffUsers: (stf.data || []).map((u) => ({
          id: u.id, fullName: u.full_name, role: u.role, username: u.username || '', passcode: localPassByStaff.get(u.id) || '', status: u.status || 'Active', createdAt: u.created_at,
        })),
        teachers: (tchs.data || []).map((t) => ({
          id: t.id, fullName: t.full_name, subjects: t.subjects || '', assignedClasses: t.assigned_classes || '', qualification: t.qualification || '', email: t.email || '', phone: t.phone || '', photoDataUrl: t.photo_url || '', username: t.username || '', passcode: localPassByTeacher.get(t.id) || '', status: t.status || 'Active', createdAt: t.created_at,
        })),
        students: (stus.data || []).map((s) => ({
          id: s.id, studentCode: s.student_code || '', fullName: s.full_name, gender: s.gender || '', dob: s.dob || '', guardianName: s.guardian_name || '', guardianPhone: s.guardian_phone || '', grade: s.grade, section: s.section || 'Unassigned', previousAverage: Number(s.previous_average || 0), academicYearId: s.academic_year_id || '', photoDataUrl: s.photo_url || '', status: s.status || 'Active', createdAt: s.created_at,
        })),
        studentAttendance: (satt.data || []).map((a) => ({
          id: a.id, date: a.date, grade: a.grade, section: a.section || '', studentId: a.student_id, status: a.status, recordedBy: a.recorded_by || '', timestamp: a.created_at,
        })),
        teacherAttendance: (tatt.data || []).map((a) => ({
          id: a.id, date: a.date, teacherId: a.teacher_id, status: a.status, recordedBy: a.recorded_by || '', timestamp: a.created_at,
        })),
        academicRecords: (recs.data || []).map((r) => ({
          id: r.id, studentId: r.student_id, subject: r.subject, semester: r.semester, continuous: Number(r.continuous || 0), mid: Number(r.mid || 0), final: Number(r.final || 0), total: Number(r.total || 0), letter: r.letter || '', updatedBy: r.updated_by || '', updatedAt: r.updated_at,
        })),
        assignments: (asgs.data || []).map((a) => ({
          id: a.id, title: a.title, subject: a.subject, grade: a.grade, dueDate: a.due_date || '', maxPoints: Number(a.max_points || 20), description: a.description || '', teacherName: a.teacher_name || '', createdAt: a.created_at,
        })),
        studyMaterials: (mats.data || []).map((m) => ({
          id: m.id, title: m.title, subject: m.subject, grade: m.grade, resourceUrl: m.resource_url || '', summary: m.summary || '', teacherName: m.teacher_name || '', createdAt: m.created_at,
        })),
        practiceExams: (pex.data || []).map((e) => ({
          id: e.id, title: e.title, subject: e.subject, grade: e.grade, section: e.section, durationMinutes: Number(e.duration_minutes || 20), instructions: e.instructions || '', teacherId: e.teacher_id || '', teacherName: e.teacher_name, teacherPhoto: e.teacher_photo || '', questions: e.questions || [], createdAt: e.created_at,
        })),
        practiceResults: (pres.data || []).map((r) => ({
          id: r.id, examId: r.exam_id, examTitle: r.exam_title, subject: r.subject, grade: r.grade, section: r.section || '', teacherName: r.teacher_name || '', studentId: r.student_id, studentName: r.student_name, studentCode: r.student_code || '', score: Number(r.score || 0), totalPoints: Number(r.total_points || 0), percentage: Number(r.percentage || 0), answerBreakdown: r.answer_breakdown || [], submittedAt: r.submitted_at,
        })),
        videoTutorials: (vids.data || []).map((v) => ({
          id: v.id, title: v.title, topic: v.topic, subject: v.subject, grade: v.grade, duration: v.duration || '', videoUrl: v.video_url, description: v.description || '', teacherId: v.teacher_id || '', teacherName: v.teacher_name, teacherPhoto: v.teacher_photo || '', watchCount: Number(v.watch_count || 0), createdAt: v.created_at,
        })),
        announcements: (anns.data || []).map((a) => ({
          id: a.id, title: a.title, audience: a.audience, message: a.message, authorName: a.author_name || '', authorRole: a.author_role || '', createdAt: a.created_at,
        })),
        notifications: (ntfs.data || []).map((n) => ({
          id: n.id, targetPortal: n.target_portal || 'all', title: n.title, message: n.message, createdAt: n.created_at,
        })),
        _classesSeeded: true,
      };
      localStorage.setItem(KEYS.DATA, JSON.stringify(nextData));

      if (acts.data) {
        const mappedActs = acts.data.map((a) => ({
          id: a.id,
          description: a.description,
          userName: a.user_name,
          userRole: a.user_role,
          category: a.category,
          relatedClassSubject: a.related_class_subject || 'General',
          portal: a.portal,
          timestamp: a.created_at,
        }));
        localStorage.setItem(KEYS.ACTIVITIES, JSON.stringify(mappedActs));
      }

      if (cfgRes.data) {
        const currentCfg = getConfig();
        const remote = cfgRes.data;
        const nextCfg = {
          ...currentCfg,
          schoolName: remote.school_name || currentCfg.schoolName,
          motto: remote.motto ?? currentCfg.motto,
          campusBannerUrl: remote.campus_banner_url || currentCfg.campusBannerUrl,
          activeAcademicYearId: remote.active_academic_year_id ?? currentCfg.activeAcademicYearId,
          services: {
            ...currentCfg.services,
            smsEnabled: remote.sms_enabled !== undefined ? Boolean(remote.sms_enabled) : currentCfg.services.smsEnabled,
            studentEnabled: remote.student_enabled !== undefined ? Boolean(remote.student_enabled) : currentCfg.services.studentEnabled,
            smsShutdownMessage: remote.sms_shutdown_message || currentCfg.services.smsShutdownMessage,
            studentShutdownMessage: remote.student_shutdown_message || currentCfg.services.studentShutdownMessage,
          },
          security: {
            ...currentCfg.security,
            ...(remote.security_settings || {}),
          },
        };
        localStorage.setItem(KEYS.CONFIG, JSON.stringify(nextCfg));
      }

      // Strictly restricted: only SMS & Super Admin ever query official_exams_restricted
      if (portalType === 'sms' || portalType === 'super_admin') {
        const oeRes = await sb.from('official_exams_restricted').select('*').order('submitted_at', { ascending: false });
        if (oeRes.data) {
          const mappedOe = oeRes.data.map((o) => ({
            id: o.id,
            examType: o.exam_type,
            title: o.title,
            subject: o.subject,
            grade: o.grade,
            section: o.section,
            teacherId: o.teacher_id || '',
            teacherName: o.teacher_name,
            durationMinutes: Number(o.duration_minutes || 90),
            totalMarks: Number(o.total_marks || 50),
            instructions: o.instructions || '',
            questions: o.questions || [],
            visibility: 'RESTRICTED_INTERNAL_ONLY',
            submittedAt: o.submitted_at,
          }));
          localStorage.setItem(KEYS.OFFICIAL_EXAMS, JSON.stringify(mappedOe));
        }
      }

      global.dispatchEvent(new Event('storage'));
      return true;
    } catch (err) {
      console.warn('Supabase hydration warning:', err && err.message ? err.message : err);
      return false;
    }
  }

  // ========================================================================
  // Core Storage Accessors
  // ========================================================================

  function getData() {
    const raw = localStorage.getItem(KEYS.DATA);
    const parsed = safeParse(raw, DEFAULT_DATA);
    const merged = {};
    for (const key of Object.keys(DEFAULT_DATA)) {
      merged[key] = Array.isArray(parsed[key]) ? parsed[key] : structuredClone(DEFAULT_DATA[key]);
    }
    if (!parsed._classesSeeded && merged.classes.length === 0) {
      merged.classes = structuredClone(DEFAULT_CLASSES);
    }
    merged._classesSeeded = true;
    return merged;
  }

  function saveData(data, reason = 'data_update') {
    const payload = { ...data, _classesSeeded: true };
    localStorage.setItem(KEYS.DATA, JSON.stringify(payload));
    notifySync(reason);
    scheduleDataSync(payload);
  }

  function getConfig() {
    const raw = localStorage.getItem(KEYS.CONFIG);
    const parsed = safeParse(raw, DEFAULT_CONFIG);
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      services: {
        ...DEFAULT_CONFIG.services,
        ...(parsed.services || {}),
      },
      security: {
        ...DEFAULT_CONFIG.security,
        ...(parsed.security || {}),
      },
    };
  }

  function saveConfig(config, reason = 'config_update') {
    localStorage.setItem(KEYS.CONFIG, JSON.stringify(config));
    notifySync(reason);
    pushConfigToSupabase(config);
  }

  function getActivities() {
    const raw = localStorage.getItem(KEYS.ACTIVITIES);
    const parsed = safeParse(raw, []);
    return Array.isArray(parsed) ? parsed : [];
  }

  function logActivity({ description, userName, userRole, category, relatedClassSubject = 'General', portal }) {
    const list = getActivities();
    const entry = {
      id: generateId('act'),
      description: String(description || ''),
      userName: String(userName || 'System User'),
      userRole: String(userRole || 'Staff'),
      category: String(category || 'General'),
      relatedClassSubject: String(relatedClassSubject || 'General'),
      portal: String(portal || 'Platform'),
      timestamp: new Date().toISOString(),
    };
    list.unshift(entry);
    if (list.length > 1000) list.length = 1000;
    localStorage.setItem(KEYS.ACTIVITIES, JSON.stringify(list));
    notifySync('activity_logged');
    pushActivityToSupabase(entry);
    return entry;
  }

  function pushNotification({ targetPortal = 'all', title, message }) {
    const data = getData();
    data.notifications.unshift({
      id: generateId('ntf'),
      targetPortal,
      title: String(title || ''),
      message: String(message || ''),
      read: false,
      createdAt: new Date().toISOString(),
    });
    if (data.notifications.length > 200) data.notifications.length = 200;
    saveData(data, 'notification_added');
  }

  // ========================================================================
  // Confidential Official Examination Repository (Restricted Access Only)
  // ========================================================================

  function getOfficialExams(callerPortal) {
    if (callerPortal !== 'sms_authorized' && callerPortal !== 'super_admin') {
      throw new Error('Access denied: Official examinations are restricted to authorized management interfaces.');
    }
    const raw = localStorage.getItem(KEYS.OFFICIAL_EXAMS);
    const parsed = safeParse(raw, []);
    return Array.isArray(parsed) ? parsed : [];
  }

  function saveOfficialExam(callerPortal, examPayload) {
    if (callerPortal !== 'sms_authorized' && callerPortal !== 'super_admin') {
      throw new Error('Access denied: Unauthorized portal cannot submit official examinations.');
    }
    const list = getOfficialExams(callerPortal);
    const record = {
      id: generateId('official_exam'),
      ...examPayload,
      visibility: 'RESTRICTED_INTERNAL_ONLY',
      submittedAt: new Date().toISOString(),
    };
    list.unshift(record);
    localStorage.setItem(KEYS.OFFICIAL_EXAMS, JSON.stringify(list));
    notifySync('official_exam_submitted');
    const sb = getSupabaseClient();
    if (sb) {
      (async () => {
        try {
          await sb.from('official_exams_restricted').upsert({
            id: record.id,
            exam_type: record.examType,
            title: record.title,
            subject: record.subject,
            grade: record.grade,
            section: record.section,
            teacher_id: record.teacherId || null,
            teacher_name: record.teacherName,
            duration_minutes: Number(record.durationMinutes || 90),
            total_marks: Number(record.totalMarks || 50),
            instructions: record.instructions || '',
            questions: record.questions || [],
            submitted_at: record.submittedAt,
          });
        } catch (err) {
          console.warn('Supabase official exam sync warning:', err && err.message ? err.message : err);
        }
      })();
    }
    return record;
  }

  function deleteOfficialExam(callerPortal, examId) {
    if (callerPortal !== 'sms_authorized' && callerPortal !== 'super_admin') {
      throw new Error('Access denied.');
    }
    const list = getOfficialExams(callerPortal).filter((e) => e.id !== examId);
    localStorage.setItem(KEYS.OFFICIAL_EXAMS, JSON.stringify(list));
    notifySync('official_exam_deleted');
    const sb = getSupabaseClient();
    if (sb) {
      (async () => {
        try {
          await sb.from('official_exams_restricted').delete().eq('id', examId);
        } catch (err) {
          console.warn('Supabase official exam delete warning:', err && err.message ? err.message : err);
        }
      })();
    }
  }

  // ========================================================================
  // Intelligent Student Section Assignment Engine
  // ========================================================================

  function computeIntelligentSectionAssignment(studentsInGrade, availableSections, strategy = 'balanced') {
    if (!Array.isArray(studentsInGrade) || studentsInGrade.length === 0) return [];
    if (!Array.isArray(availableSections) || availableSections.length === 0) return [];

    const sorted = [...studentsInGrade].sort((a, b) => {
      const avgDiff = Number(b.previousAverage || 0) - Number(a.previousAverage || 0);
      if (avgDiff !== 0) return avgDiff;
      return String(a.fullName || '').localeCompare(String(b.fullName || ''));
    });

    const secCount = availableSections.length;
    return sorted.map((student, idx) => {
      let targetSection;
      if (strategy === 'tiered') {
        const chunkSize = Math.ceil(sorted.length / secCount);
        const secIndex = Math.min(secCount - 1, Math.floor(idx / chunkSize));
        targetSection = availableSections[secIndex];
      } else {
        // Serpentine / Snake distribution balances high-performing & developing learners across sections
        const cycle = Math.floor(idx / secCount);
        const offset = idx % secCount;
        const secIndex = cycle % 2 === 0 ? offset : secCount - 1 - offset;
        targetSection = availableSections[secIndex];
      }
      return {
        studentId: student.id,
        studentCode: student.studentCode,
        fullName: student.fullName,
        previousAverage: Number(student.previousAverage || 0),
        rank: idx + 1,
        currentSection: student.section || 'Unassigned',
        recommendedSection: targetSection,
      };
    });
  }

  // ========================================================================
  // Theme, Formatting & Security Utilities
  // ========================================================================

  function escapeHTML(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    });
  }

  function initTheme() {
    const saved = localStorage.getItem(KEYS.THEME) || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    return saved;
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(KEYS.THEME, next);
    notifySync('theme_changed');
    return next;
  }

  function getInitials(name) {
    const parts = String(name || 'IB').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
  }

  function renderAvatarHTML(photoUrl, name, sizeClass = '') {
    const initials = escapeHTML(getInitials(name));
    const safeName = escapeHTML(name || 'User');
    if (photoUrl && (photoUrl.startsWith('data:image/') || photoUrl.startsWith('http') || photoUrl.startsWith('/'))) {
      return `
        <div class="avatar ${sizeClass}" title="${safeName}">
          <img src="${escapeHTML(photoUrl)}" alt="${safeName}" referrerpolicy="no-referrer"
               onerror="this.style.display='none'; this.parentElement.textContent='${initials}';" />
        </div>
      `;
    }
    return `<div class="avatar ${sizeClass}" title="${safeName}">${initials}</div>`;
  }

  function renderCrestSVG(size = 24) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <path d="M18 3L5 8.5V17.5C5 25.4 10.55 31.85 18 34C25.45 31.85 31 25.4 31 17.5V8.5L18 3Z"
              fill="#0F5C43" stroke="#E5A93C" stroke-width="2"/>
        <path d="M11 14.5C13.5 13.5 16 14 18 15.5C20 14 22.5 13.5 25 14.5V23.5C22.5 22.5 20 23 18 24.5C16 23 13.5 22.5 11 23.5V14.5Z"
              fill="#FFFFFF" fill-opacity="0.95"/>
        <circle cx="18" cy="10.5" r="2.2" fill="#E5A93C"/>
      </svg>
    `;
  }

  function readImageAsDataUrl(file, maxSize = 240) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Please select a valid image file.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.onerror = () => reject(new Error('Unable to process selected image.'));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });
  }

  function convertToVideoPlayerMarkup(rawUrl) {
    const url = String(rawUrl || '').trim();
    if (!url) return '<div class="empty-state"><p>No video source URL was provided.</p></div>';

    // YouTube standard or short links
    const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/);
    if (ytMatch) {
      return `
        <div class="video-frame-wrap">
          <iframe src="https://www.youtube-nocookie.com/embed/${escapeHTML(ytMatch[1])}"
                  title="Teacher Video Tutorial"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowfullscreen></iframe>
        </div>
      `;
    }

    // Vimeo
    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) {
      return `
        <div class="video-frame-wrap">
          <iframe src="https://player.vimeo.com/video/${escapeHTML(vimeoMatch[1])}"
                  title="Teacher Video Tutorial"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowfullscreen></iframe>
        </div>
      `;
    }

    // Direct video file or Data URL
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url) || url.startsWith('data:video/')) {
      return `
        <div class="video-frame-wrap">
          <video controls preload="metadata" src="${escapeHTML(url)}"></video>
        </div>
      `;
    }

    // Generic external lesson URL
    return `
      <div class="notice-box">
        <div>
          <strong>External Video Resource</strong>
          <p class="form-hint" style="margin-top:4px; word-break:break-all;">${escapeHTML(url)}</p>
        </div>
        <a class="btn btn-primary btn-sm" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">Open Video Resource</a>
      </div>
    `;
  }

  // ========================================================================
  // Browser Security Deterrents & Service Availability Guards
  // ========================================================================

  let securityListenersBound = false;

  function applyBrowserSecurityRestrictions(targetPortal) {
    if (targetPortal === 'super_admin') return; // Super Admin always retains full control

    if (!securityListenersBound) {
      securityListenersBound = true;

      document.addEventListener('contextmenu', (e) => {
        const cfg = getConfig().security;
        if (cfg.disableRightClick) {
          e.preventDefault();
          showToast('Right-click menu is disabled by school security policy.', 'error');
        }
      });

      document.addEventListener('keydown', (e) => {
        const cfg = getConfig().security;
        const key = String(e.key || '').toLowerCase();
        const mod = e.ctrlKey || e.metaKey;

        if (cfg.disableViewSource && mod && key === 'u') {
          e.preventDefault();
          showToast('View Source shortcut (Ctrl+U) is restricted by policy.', 'error');
          return;
        }
        if (cfg.disableFind && ((mod && key === 'f') || e.key === 'F3')) {
          e.preventDefault();
          showToast('Find shortcut (Ctrl+F) is restricted by policy.', 'error');
          return;
        }
        if (
          cfg.disableDevTools &&
          (e.key === 'F12' ||
            (mod && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) ||
            (e.metaKey && e.altKey && (key === 'i' || key === 'j' || key === 'c')))
        ) {
          e.preventDefault();
          showToast('Inspection shortcuts are restricted by policy.', 'error');
        }
      });
    }
  }

  function renderOutOfServiceOverlay(portalType, reasonText) {
    let overlay = document.getElementById('ibd-out-of-service-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'ibd-out-of-service-overlay';
      overlay.className = 'out-of-service-overlay';
      document.body.appendChild(overlay);
    }
    const label =
      portalType === 'sms' ? 'School Management System' : 'Student Study System';
    overlay.innerHTML = `
      <div class="out-of-service-card">
        <div style="display:flex; justify-content:center;">${renderCrestSVG(48)}</div>
        <h1>${escapeHTML(label)} — Out of Service</h1>
        <p>${escapeHTML(reasonText || 'This portal has been temporarily disabled by the Super Admin.')}</p>
        <div class="meta-line" style="justify-content:center; margin-bottom:20px;">
          <span>Ifa Boru Dima Secondary School</span>
          <span>·</span>
          <span>Controlled by Super Admin</span>
        </div>
        <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
          <a href="Super%20admin.html" class="btn btn-primary">Super Admin Console</a>
          <button type="button" class="btn" onclick="window.location.reload()">Refresh Status</button>
        </div>
        <p class="form-hint" style="margin-top:20px;">Developed by Problem Solvers Team</p>
      </div>
    `;
  }

  function clearOutOfServiceOverlay() {
    const overlay = document.getElementById('ibd-out-of-service-overlay');
    if (overlay) overlay.remove();
  }

  function enforceServiceAvailability(portalType, onActiveChange) {
    function evaluate() {
      const cfg = getConfig();
      const enabled =
        portalType === 'sms' ? cfg.services.smsEnabled : cfg.services.studentEnabled;
      const reason =
        portalType === 'sms'
          ? cfg.services.smsShutdownMessage
          : cfg.services.studentShutdownMessage;
      if (!enabled) {
        renderOutOfServiceOverlay(portalType, reason);
      } else {
        clearOutOfServiceOverlay();
      }
      if (typeof onActiveChange === 'function') {
        onActiveChange(enabled, cfg);
      }
    }

    evaluate();
    window.addEventListener('storage', evaluate);
    if (broadcast) {
      broadcast.addEventListener('message', evaluate);
    }
  }

  // ========================================================================
  // Toast & Modal UI Primitives
  // ========================================================================

  function ensureToastStack() {
    let stack = document.getElementById('ibd-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'ibd-toast-stack';
      stack.className = 'toast-stack';
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    return stack;
  }

  function showToast(message, type = 'info') {
    const stack = ensureToastStack();
    const toast = document.createElement('div');
    toast.className = `toast-item ${type === 'success' ? 'toast-success' : type === 'error' ? 'toast-error' : ''}`;
    toast.innerHTML = `
      <span>${escapeHTML(message)}</span>
      <button type="button" class="btn-ghost btn-sm" aria-label="Dismiss notification" style="min-height:24px; padding:2px 6px;">✕</button>
    `;
    toast.querySelector('button').addEventListener('click', () => toast.remove());
    stack.appendChild(toast);
    setTimeout(() => {
      if (toast.isConnected) toast.remove();
    }, 4500);
  }

  function openModal({ title, bodyHTML, footerHTML = '', large = false, onMount }) {
    closeModal();
    const backdrop = document.createElement('div');
    backdrop.id = 'ibd-modal-backdrop';
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-dialog ${large ? 'modal-lg' : ''}" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>${escapeHTML(title)}</h3>
          <button type="button" class="icon-btn" id="ibd-modal-close-btn" aria-label="Close modal">✕</button>
        </div>
        <div class="modal-body">${bodyHTML}</div>
        ${footerHTML ? `<div class="modal-footer">${footerHTML}</div>` : ''}
      </div>
    `;
    document.body.appendChild(backdrop);

    const closeBtn = document.getElementById('ibd-modal-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });

    if (typeof onMount === 'function') {
      onMount(backdrop);
    }
    return backdrop;
  }

  function closeModal() {
    const existing = document.getElementById('ibd-modal-backdrop');
    if (existing) existing.remove();
  }

  function exportCSV(filename, headers, rows) {
    const escapeCell = (cell) => {
      const text = String(cell ?? '').replace(/"/g, '""');
      return `"${text}"`;
    };
    const lines = [headers.map(escapeCell).join(',')];
    for (const row of rows) {
      lines.push(row.map(escapeCell).join(','));
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // Supabase-Ready Schema Specification for Future Cloud Migration
  function getSupabaseSchemaSQL() {
    return `-- Ifa Boru Dima Secondary School — Supabase PostgreSQL Schema Blueprint
-- Generated for seamless migration from browser storage to Supabase

create table if not exists academic_years (
  id text primary key,
  name text not null,
  start_date date,
  end_date date,
  is_active boolean default false
);

create table if not exists classes (
  id text primary key,
  grade text not null,
  sections text[] not null default '{}',
  academic_year_id text references academic_years(id)
);

create table if not exists teachers (
  id text primary key,
  full_name text not null,
  email text,
  phone text,
  qualification text,
  photo_url text,
  username text unique,
  assigned_classes text[] default '{}',
  created_at timestamptz default now()
);

create table if not exists students (
  id text primary key,
  student_code text unique not null,
  full_name text not null,
  gender text,
  grade text not null,
  section text,
  previous_average numeric(5,2) default 0,
  academic_year_id text references academic_years(id),
  created_at timestamptz default now()
);

create table if not exists practice_exams (
  id text primary key,
  title text not null,
  subject text not null,
  grade text not null,
  section text not null,
  duration_minutes int not null,
  teacher_id text references teachers(id),
  questions jsonb not null default '[]',
  created_at timestamptz default now()
);

-- Strictly isolated table with Row Level Security (Admin & Teacher only; NEVER exposed to Students)
create table if not exists official_exams_restricted (
  id text primary key,
  exam_type text not null,
  title text not null,
  subject text not null,
  grade text not null,
  section text not null,
  teacher_id text references teachers(id),
  questions jsonb not null default '[]',
  submitted_at timestamptz default now()
);

create table if not exists video_tutorials (
  id text primary key,
  title text not null,
  topic text not null,
  subject text not null,
  grade text not null,
  section text not null,
  video_url text not null,
  teacher_id text references teachers(id),
  watch_count int default 0,
  created_at timestamptz default now()
);

create table if not exists platform_activities (
  id text primary key,
  description text not null,
  user_name text not null,
  user_role text not null,
  category text not null,
  related_class_subject text,
  portal text not null,
  created_at timestamptz default now()
);`;
  }

  // Expose Public API
  global.IBDPlatform = {
    KEYS,
    broadcast,
    generateId,
    getData,
    saveData,
    getConfig,
    saveConfig,
    getActivities,
    logActivity,
    pushNotification,
    getOfficialExams,
    saveOfficialExam,
    deleteOfficialExam,
    computeIntelligentSectionAssignment,
    escapeHTML,
    formatDateTime,
    formatDate,
    initTheme,
    toggleTheme,
    getInitials,
    renderAvatarHTML,
    renderCrestSVG,
    readImageAsDataUrl,
    convertToVideoPlayerMarkup,
    applyBrowserSecurityRestrictions,
    enforceServiceAvailability,
    showToast,
    openModal,
    closeModal,
    exportCSV,
    getSupabaseSchemaSQL,
    getSupabaseClient,
    syncFromSupabase,
  };
})(window);
