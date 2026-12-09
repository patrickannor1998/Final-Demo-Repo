// McCarthy Hill School REST API (mounted at /api)
import express from 'express';
import { all, get, run, insert, update, columns, transaction } from './db.js';
import { revokeAllTokens, tooManyAttempts, recordFailure } from './auth.js';
import { validateRecord, assertComplete, validateKv, validatePublic, rules } from './validation.js';
import { readScope, guardWrite, allowedContacts, HttpError, forbid, adminCan, ADMIN_AREAS } from './access.js';
import { authenticate, requireAuth, requireAdmin } from './middleware.js';
import { assertCanDeleteUser, prepareUserWrite, publicUser, registerAuthRoutes } from './authRoutes.js';
import { onCreated, onUpdated, notifyUsers, usersByRole } from './notify.js';
import { ensureSeed } from './seed.js';
import { registerAdmissions, removeAdmissionFiles } from './admissions.js';
import { newAdmissionReference } from './db.js';

ensureSeed();

const RESOURCES = new Set([
  'programmes', 'teachers', 'classes', 'subjects', 'parents', 'students', 'assignments', 'timetable',
  'meal_timetable', 'meals', 'tasks', 'submissions', 'exams', 'results', 'attendance', 'activities',
  'notices', 'notifications', 'feedback', 'messages', 'admissions', 'gallery', 'resources', 'users',
]);

const ORDER = {
  notices: 'date DESC, id DESC', meals: 'date DESC, id', attendance: 'date DESC, id', notifications: 'created_at DESC, id DESC',
  messages: 'created_at DESC, id DESC', timetable: "CASE day WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3 WHEN 'Thursday' THEN 4 ELSE 5 END, period",
  meal_timetable: "CASE day WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3 WHEN 'Thursday' THEN 4 ELSE 5 END",
  exams: 'date, start_time', activities: 'date', tasks: 'created_at DESC, id DESC', classes: 'id', subjects: 'name',
  students: 'name', teachers: 'name', parents: 'name', feedback: 'created_at DESC', admissions: 'created_at DESC',
  results: 'year DESC, term DESC, subject_id', programmes: 'id', gallery: 'id',
};

const GRADES = [
  [80, 'A', 'Excellent'], [70, 'B', 'Very Good'], [60, 'C', 'Good'], [50, 'D', 'Credit'], [40, 'E', 'Pass'], [0, 'F', 'Fail'],
];
export function gradeFor(total) {
  const g = GRADES.find(([min]) => total >= min) || GRADES[GRADES.length - 1];
  return { grade: g[1], remarks: g[2] };
}

function prepareResult(data, existing = {}) {
  const row = { ...existing, ...data };
  const cs = Number(row.class_score ?? 0);
  const es = Number(row.exam_score ?? 0);
  if (!Number.isFinite(cs) || !Number.isFinite(es) || cs < 0 || cs > 30 || es < 0 || es > 70) throw new HttpError(400, 'Class score must be 0–30 and exam score 0–70.');
  const total = Math.round((cs + es) * 10) / 10;
  return { ...data, total, ...gradeFor(total), remarks: data.remarks || gradeFor(total).remarks };
}

const stripUser = publicUser;
// Route handlers may be sync or async; errors (thrown or rejected) go to the error handler.
const wrap = (fn) => (req, res, next) => {
  Promise.resolve()
    .then(() => fn(req, res))
    .then((out) => { if (out !== undefined && !res.headersSent) res.json(out); })
    .catch(next);
};

export function createApi() {
  const app = express();
  app.disable('x-powered-by');
  // behind Vercel's proxy the visitor's address is in X-Forwarded-For; locally only trust the dev proxy
  app.set('trust proxy', process.env.VERCEL ? true : 'loopback');
  app.use((_req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY' });
    next();
  });
  const json = express.json({ limit: '6mb' });
  // the online application (with documents) has its own, larger limit in admissions.js
  app.use((req, res, next) => (req.method === 'POST' && req.path === '/public/admissions' ? next() : json(req, res, next)));

  // ---------- auth ----------
  app.use(authenticate); // every request: read and verify the JWT, if any
  const requireUser = requireAuth;

  registerAdmissions(app, { wrap, requireUser, requireAdmin: requireAdmin('admissions') });
  registerAuthRoutes(app, { wrap });

  // ---------- public website ----------
  app.get('/public/site', wrap(() => ({
    content: Object.fromEntries(all('SELECT key, value FROM site_content').map((r) => [r.key, r.value])),
    settings: Object.fromEntries(all("SELECT key, value FROM settings WHERE key IN ('school_name','academic_year','current_term','motto','results_term','results_year')").map((r) => [r.key, r.value])),
    notices: all("SELECT id, title, category, date, text FROM notices WHERE published = 1 AND audience = 'all' AND class_id IS NULL ORDER BY date DESC LIMIT 12"),
    activities: all("SELECT * FROM activities WHERE date >= date('now', '-1 day') ORDER BY date LIMIT 8"),
    gallery: all('SELECT * FROM gallery ORDER BY id'),
    programmes: all('SELECT * FROM programmes ORDER BY id'),
    teachers: all('SELECT id, name, title, role_title, qualification, photo FROM teachers WHERE show_on_website = 1 ORDER BY id LIMIT 8'),
  })));

  // public forms: validated here, limited per address to stop spam; a filled-in hidden "website" field marks a bot
  const publicLimit = (req, kind, max) => {
    const key = `${kind}:${req.ip}`;
    if (tooManyAttempts(key, max)) throw new HttpError(429, 'Too many submissions from this connection. Please try again in a few minutes.', 'RATE_LIMITED');
    recordFailure(key);
  };
  app.post('/public/contact', wrap((req) => {
    if (req.body?.website) return { ok: true };
    publicLimit(req, 'contact', 5);
    const b = validatePublic(req.body, {
      name: { ...rules.text(80), required: true }, email: rules.EMAIL, phone: rules.PHONE,
      subject: rules.text(120), message: { ...rules.long(3000), required: true },
    });
    if (!b.email && !b.phone) throw new HttpError(400, 'Please give an email address or phone number so the school can reply.', 'VALIDATION', { email: 'Give an email or a phone number.' });
    const row = { type: 'Contact', subject: b.subject ? `${b.subject} — ${b.name}` : `Website enquiry from ${b.name}`, message: b.message, name: b.name, email: b.email, phone: b.phone, status: 'New' };
    row.id = insert('feedback', row);
    onCreated('feedback', row);
    return { ok: true };
  }));

  // newsletter: the address is stored once; the school exports the list to its own mailing service
  app.post('/public/subscribe', wrap((req) => {
    if (req.body?.website) return { ok: true };
    publicLimit(req, 'subscribe', 5);
    const { email } = validatePublic(req.body, { email: { ...rules.EMAIL, required: true } });
    run('INSERT INTO subscribers (email) VALUES (?) ON CONFLICT(email) DO NOTHING', email);
    return { ok: true };
  }));
  const websiteAdmin = (req) => { if (!adminCan(req.user, 'website')) forbid(`Your administrator account does not include ${ADMIN_AREAS.website}.`); };
  app.get('/admin/subscribers', requireUser, requireAdmin(), wrap((req) => {
    websiteAdmin(req);
    return all('SELECT id, email, created_at FROM subscribers ORDER BY created_at DESC, id DESC');
  }));
  app.delete('/admin/subscribers/:id', requireUser, requireAdmin(), wrap((req) => {
    websiteAdmin(req);
    if (!run('DELETE FROM subscribers WHERE id = ?', Number(req.params.id)).changes) throw new HttpError(404, 'Record not found.');
    return { ok: true };
  }));

  // ---------- signed-in user ----------
  app.get('/auth/me', requireUser, wrap((req) => portalContext(req.ctx)));

  app.get('/portal/contacts', requireUser, wrap((req) => allowedContacts(req.ctx)));

  app.post('/notifications/read-all', requireUser, wrap((req) => {
    run('UPDATE notifications SET is_read = 1 WHERE user_id = ?', req.user.id);
    return { ok: true };
  }));

  // ---------- bulk teacher tools ----------
  app.post('/attendance/bulk', requireUser, wrap((req) => {
    const { class_id, date, records = [] } = req.body || {};
    if (!class_id || !date) throw new HttpError(400, 'Class and date are required.');
    if (!Array.isArray(records) || records.length > 500) throw new HttpError(400, 'Send between 1 and 500 attendance records.');
    if (!['admin', 'teacher'].includes(req.user.role)) forbid();
    if (req.user.role === 'admin' && !adminCan(req.user, 'attendance')) forbid(`Your administrator account does not include ${ADMIN_AREAS.attendance}.`);
    transaction(() => {
      for (const r of records) {
        const data = guardWrite('attendance', 'create', req.ctx, validateRecord('attendance', { student_id: r.student_id, class_id, date, status: r.status, note: r.note || '' }));
        const existing = get('SELECT * FROM attendance WHERE student_id = ? AND date = ?', r.student_id, date);
        if (existing) {
          update('attendance', existing.id, data);
          if (existing.status !== data.status) onCreated('attendance', { ...existing, ...data });
        } else {
          data.id = insert('attendance', { ...data, recorded_by: req.user.id });
          onCreated('attendance', data);
        }
      }
    });
    return { ok: true, saved: records.length };
  }));

  app.post('/results/bulk', requireUser, wrap((req) => {
    const { class_id, subject_id, term, year, rows = [] } = req.body || {};
    if (!class_id || !subject_id || !term || !year) throw new HttpError(400, 'Class, subject, term and year are required.');
    if (!Array.isArray(rows) || rows.length > 500) throw new HttpError(400, 'Send between 1 and 500 result rows.');
    if (req.user.role === 'teacher') {
      const c = req.ctx;
      const ok = c.pairs.some((p) => p.class_id === Number(class_id) && p.subject_id === Number(subject_id)) || c.homeroomIds.includes(Number(class_id));
      if (!ok) forbid('You do not teach that subject in this class.');
    } else if (!adminCan(req.user, 'academics')) forbid();
    let saved = 0;
    transaction(() => {
      for (const r of rows) {
        if (r.class_score === '' && r.exam_score === '') continue;
        let data = guardWrite('results', 'create', req.ctx, validateRecord('results', { student_id: r.student_id, class_id, subject_id, term, year, class_score: r.class_score, exam_score: r.exam_score, remarks: r.remarks }));
        const existing = get('SELECT * FROM results WHERE student_id = ? AND subject_id = ? AND term = ? AND year = ?', r.student_id, subject_id, term, year);
        data = prepareResult(data, existing || {});
        if (existing) update('results', existing.id, data);
        else onCreated('results', { ...data, id: insert('results', data) });
        saved++;
      }
    });
    return { ok: true, saved };
  }));

  // ---------- admin tools ----------
  app.get('/admin/stats', requireUser, requireAdmin(), wrap(() => {
    const count = (t, w = '1=1') => get(`SELECT COUNT(*) AS n FROM ${t} WHERE ${w}`).n;
    const lastDay = get('SELECT MAX(date) AS d FROM attendance')?.d;
    const att = lastDay ? get("SELECT SUM(status IN ('Present','Late')) AS p, COUNT(*) AS n FROM attendance WHERE date = ?", lastDay) : { p: 0, n: 0 };
    return {
      students: count('students'), teachers: count('teachers'), parents: count('parents'), classes: count('classes'),
      subjects: count('subjects'), pendingAdmissions: count('admissions', "status = 'Pending'"),
      newFeedback: count('feedback', "status = 'New'"), activeTasks: count('tasks', "published = 1 AND (due_date IS NULL OR due_date >= date('now'))"),
      attendance: { date: lastDay, rate: att.n ? Math.round((att.p / att.n) * 100) : 0, present: att.p || 0, total: att.n || 0 },
      classPerformance: all(
        `SELECT c.id, c.name, ROUND(AVG(r.total),1) AS average, COUNT(DISTINCT r.student_id) AS students
         FROM classes c LEFT JOIN results r ON r.class_id = c.id AND r.term = (SELECT value FROM settings WHERE key='results_term')
         AND r.year = (SELECT value FROM settings WHERE key='results_year') GROUP BY c.id ORDER BY c.id`
      ),
      enrolment: all('SELECT c.name, COUNT(s.id) AS n FROM classes c LEFT JOIN students s ON s.class_id = c.id GROUP BY c.id ORDER BY c.id'),
      attendanceTrend: all("SELECT date, ROUND(100.0 * SUM(status IN ('Present','Late')) / COUNT(*)) AS rate FROM attendance GROUP BY date ORDER BY date DESC LIMIT 10").reverse(),
      recentAdmissions: all('SELECT * FROM admissions ORDER BY created_at DESC LIMIT 5'),
      recentFeedback: all('SELECT * FROM feedback ORDER BY created_at DESC LIMIT 5'),
      grades: all(
        `SELECT grade, COUNT(*) AS n FROM results WHERE term = (SELECT value FROM settings WHERE key='results_term')
         AND year = (SELECT value FROM settings WHERE key='results_year') GROUP BY grade ORDER BY grade`
      ),
      gender: all('SELECT gender, COUNT(*) AS n FROM students GROUP BY gender'),
      submissionsPending: count('submissions', "status = 'Submitted'"),
      unreadMessages: count('messages', 'is_read = 0'),
      resultsTerm: get("SELECT value FROM settings WHERE key='results_term'")?.value || '',
      resultsYear: get("SELECT value FROM settings WHERE key='results_year'")?.value || '',
    };
  }));

  // Recent events across the school, newest first (admin dashboard feed).
  app.get('/admin/activity', requireUser, requireAdmin(), wrap(() => {
    const ts = (v) => (v ? String(v).replace('T', ' ').slice(0, 19) : '');
    const rows = [
      ...all('SELECT id, child_name, programme, created_at FROM admissions ORDER BY created_at DESC LIMIT 6')
        .map((r) => ({ kind: 'admission', title: `New admission enquiry: ${r.child_name}`, text: r.programme, time: r.created_at, link: 'admissions' })),
      ...all('SELECT id, type, subject, rating, created_at FROM feedback ORDER BY created_at DESC LIMIT 6')
        .map((r) => ({ kind: 'feedback', title: `${r.type} feedback received`, text: r.subject + (r.rating ? ` · ${r.rating}/5` : ''), time: r.created_at, link: 'feedback' })),
      ...all(`SELECT t.title, t.type, t.created_at, te.name AS teacher, c.name AS cls FROM tasks t LEFT JOIN teachers te ON te.id = t.teacher_id
               LEFT JOIN classes c ON c.id = t.class_id WHERE t.published = 1 ORDER BY t.created_at DESC LIMIT 6`)
        .map((r) => ({ kind: 'task', title: `${r.teacher || 'A teacher'} set ${r.type.toLowerCase()} for ${r.cls}`, text: r.title, time: r.created_at, link: 'tasks' })),
      ...all(`SELECT s.submitted_at, st.name AS student, t.title FROM submissions s JOIN students st ON st.id = s.student_id
               JOIN tasks t ON t.id = s.task_id ORDER BY s.submitted_at DESC LIMIT 6`)
        .map((r) => ({ kind: 'submission', title: `${r.student} submitted work`, text: r.title, time: r.submitted_at, link: 'tasks' })),
      ...all("SELECT title, category, date FROM notices WHERE published = 1 ORDER BY date DESC LIMIT 4")
        .map((r) => ({ kind: 'notice', title: `Notice published: ${r.title}`, text: r.category, time: `${r.date} 08:00:00`, link: 'notices' })),
      ...all("SELECT name, role, last_login FROM users WHERE last_login IS NOT NULL ORDER BY last_login DESC LIMIT 5")
        .map((r) => ({ kind: 'login', title: `${r.name} signed in`, text: `${r.role[0].toUpperCase()}${r.role.slice(1)} portal`, time: r.last_login, link: 'users' })),
    ].map((r) => ({ ...r, time: ts(r.time) }));
    return rows.filter((r) => r.time).sort((a, b) => b.time.localeCompare(a.time)).slice(0, 14);
  }));

  app.post('/admin/broadcast', requireUser, requireAdmin('communication'), wrap((req) => {
    const { audience = 'all', title, message } = req.body || {};
    if (!title) throw new HttpError(400, 'A title is required.');
    const roles = audience === 'all' ? ['parent', 'student', 'teacher'] : [audience];
    return { ok: true, sent: notifyUsers(usersByRole(...roles), { title, message, kind: 'notice', link: 'notifications' }) };
  }));

  // settings need the "settings" area, website text the "website" area
  const kvTable = (req) => {
    const t = req.params.table === 'settings' ? 'settings' : 'site_content';
    if (!adminCan(req.user, t === 'settings' ? 'settings' : 'website')) forbid(`Your administrator account does not include ${ADMIN_AREAS[t === 'settings' ? 'settings' : 'website']}.`);
    return t;
  };
  app.get('/admin/kv/:table', requireUser, requireAdmin(), wrap((req) => {
    const t = kvTable(req);
    return Object.fromEntries(all(`SELECT key, value FROM ${t}`).map((r) => [r.key, r.value]));
  }));
  app.put('/admin/kv/:table', requireUser, requireAdmin(), wrap((req) => {
    const t = kvTable(req);
    const values = validateKv(t, req.body);
    transaction(() => {
      for (const [k, v] of Object.entries(values)) run(`INSERT INTO ${t} (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, k, String(v ?? ''));
    });
    return { ok: true };
  }));

  app.get('/settings', requireUser, wrap(() => Object.fromEntries(all('SELECT key, value FROM settings').map((r) => [r.key, r.value]))));

  // ---------- generic secured CRUD ----------
  app.param('res', (req, _res, next, name) => (RESOURCES.has(name) ? next() : next(new HttpError(404, 'Unknown resource.'))));

  app.get('/r/:res', requireUser, wrap((req) => {
    const { res } = req.params;
    const scope = readScope(res, req.ctx);
    if (!scope) forbid();
    const cols = columns(res);
    const where = [scope.where];
    const params = [...scope.params];
    for (const [k, v] of Object.entries(req.query)) {
      if (cols.includes(k) && v !== '') {
        where.push(`${k} = ?`);
        params.push(v);
      }
    }
    if (req.query.date_from && cols.includes('date')) { where.push('date >= ?'); params.push(req.query.date_from); }
    if (req.query.date_to && cols.includes('date')) { where.push('date <= ?'); params.push(req.query.date_to); }
    const limit = Math.min(Number(req.query.limit) || 2000, 5000);
    const rows = all(`SELECT * FROM ${res} WHERE ${where.map((w) => `(${w})`).join(' AND ')} ORDER BY ${ORDER[res] || 'id DESC'} LIMIT ${limit}`, ...params);
    return res === 'users' ? rows.map(stripUser) : rows;
  }));

  app.post('/r/:res', requireUser, wrap(async (req) => {
    const { res } = req.params;
    let data = sanitize(res, req.body || {});
    if (res === 'users') {
      if (req.user.role !== 'admin') forbid();
      data = (await prepareUserWrite(req.user, req.body || {})).data;
    } else {
      data = guardWrite(res, 'create', req.ctx, validateRecord(res, data));
    }
    if (res === 'results') data = prepareResult(data);
    if (res === 'notices' && !data.date) data.date = new Date().toISOString().slice(0, 10);
    if (res === 'notices' && req.user.role === 'admin' && !data.author_name) Object.assign(data, { author_id: req.user.id, author_name: req.user.name });
    if (res === 'admissions') Object.assign(data, { reference: newAdmissionReference(), status: data.status || 'Pending', created_at: new Date().toISOString().replace('T', ' ').slice(0, 19) });
    if (res !== 'users') assertComplete(res, data);
    const id = insertSafe(res, data);
    if (res === 'admissions') insert('admission_history', { admission_id: id, status: data.status, message: 'Application recorded by the school office.', by_name: req.user.name, created_at: data.created_at });
    const row = get(`SELECT * FROM ${res} WHERE id = ?`, id);
    onCreated(res, row);
    return res === 'users' ? stripUser(row) : row;
  }));

  app.put('/r/:res/:id', requireUser, wrap(async (req) => {
    const { res, id } = req.params;
    const existing = get(`SELECT * FROM ${res} WHERE id = ?`, id);
    if (!existing) throw new HttpError(404, 'Record not found.');
    let data = sanitize(res, req.body || {});
    let revoke = false;
    if (res === 'users') {
      if (req.user.role !== 'admin') forbid();
      ({ data, revoke } = await prepareUserWrite(req.user, req.body || {}, existing));
    } else {
      // make sure the user can see the row before they can change it
      const scope = readScope(res, req.ctx);
      if (!scope || !get(`SELECT id FROM ${res} WHERE id = ? AND (${scope.where})`, id, ...scope.params)) forbid();
      data = guardWrite(res, 'update', req.ctx, validateRecord(res, data), existing);
    }
    if (res === 'results') data = prepareResult(data, existing);
    if (res === 'submissions' && data.score !== undefined && data.score !== null && data.score !== '') data.status = 'Graded';
    try {
      if (Object.keys(data).length) update(res, id, data);
    } catch (e) {
      throw friendlyDbError(e);
    }
    if (revoke) revokeAllTokens(Number(id)); // password reset: end that person's current sign-ins
    const row = get(`SELECT * FROM ${res} WHERE id = ?`, id);
    onUpdated(res, existing, row);
    return res === 'users' ? stripUser(row) : row;
  }));

  app.delete('/r/:res/:id', requireUser, wrap((req) => {
    const { res, id } = req.params;
    const existing = get(`SELECT * FROM ${res} WHERE id = ?`, id);
    if (!existing) throw new HttpError(404, 'Record not found.');
    if (res === 'users') {
      if (req.user.role !== 'admin') forbid();
      assertCanDeleteUser(req.user, existing);
    } else {
      const scope = readScope(res, req.ctx);
      if (!scope || !get(`SELECT id FROM ${res} WHERE id = ? AND (${scope.where})`, id, ...scope.params)) forbid();
      guardWrite(res, 'delete', req.ctx, {}, existing);
    }
    transaction(() => {
      run(`DELETE FROM ${res} WHERE id = ?`, id);
      const role = { parents: 'parent', teachers: 'teacher', students: 'student' }[res];
      if (role) run('DELETE FROM users WHERE role = ? AND ref_id = ?', role, id);
    });
    if (res === 'admissions') removeAdmissionFiles(id);
    return { ok: true };
  }));

  // ---------- errors ----------
  app.use((req, _res, next) => next(new HttpError(404, 'Not found.')));
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') err = new HttpError(400, 'The request was not valid JSON.', 'BAD_JSON');
    else if (err.type === 'entity.too.large') err = new HttpError(413, 'The request is too large.', 'TOO_LARGE');
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error('[api]', err);
    const body = { error: status >= 500 ? 'Something went wrong on the server.' : err.message };
    if (status < 500 && err.code) body.code = err.code;
    if (status < 500 && err.fields) body.fields = err.fields;
    res.status(status).json(body);
  });

  return app;
}

// ---------- helpers ----------
function sanitize(res, body) {
  const cols = columns(res);
  const out = {};
  for (const [k, v] of Object.entries(body)) {
    if (k === 'id') continue;
    if (cols.includes(k) || (res === 'users' && k === 'password')) out[k] = v === '' ? null : typeof v === 'boolean' ? Number(v) : v;
  }
  return out;
}

function friendlyDbError(e) {
  const m = String(e.message);
  if (m.includes('UNIQUE')) return new HttpError(409, 'A record with these details already exists.');
  if (m.includes('NOT NULL')) return new HttpError(400, 'Please fill in all required fields.');
  if (m.includes('FOREIGN KEY')) return new HttpError(400, 'This refers to a record that does not exist.');
  return e;
}

function insertSafe(res, data) {
  try {
    return insert(res, data);
  } catch (e) {
    throw friendlyDbError(e);
  }
}

/** Everything a portal needs to render for the signed-in user. */
function portalContext(c) {
  const u = get('SELECT * FROM users WHERE id = ?', c.user.id);
  const out = { user: stripUser(u), adminAreas: c.role === 'admin' ? ADMIN_AREAS : undefined, classIds: c.classIds, studentIds: c.studentIds, pairs: c.pairs || [] };
  const settings = Object.fromEntries(all('SELECT key, value FROM settings').map((r) => [r.key, r.value]));
  out.settings = settings;
  if (c.role === 'teacher') {
    out.profile = get('SELECT * FROM teachers WHERE id = ?', c.id);
    out.homeroomIds = c.homeroomIds;
  } else if (c.role === 'parent') {
    out.profile = get('SELECT * FROM parents WHERE id = ?', c.id);
    out.children = all('SELECT * FROM students WHERE parent_id = ? ORDER BY name', c.id);
  } else if (c.role === 'student') {
    out.profile = get('SELECT * FROM students WHERE id = ?', c.id);
  }
  out.unread = get('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND is_read = 0', c.user.id).n;
  return out;
}
