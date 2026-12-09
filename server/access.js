// Role-based access control. Every read is filtered by readScope() and every
// write passes through guardWrite(), so users only ever touch their own records:
//  - teachers: only the classes (and students) assigned to them
//  - parents:  only their own children
//  - students: only themselves and their class
import { all, get } from './db.js';

export class HttpError extends Error {
  /** status: HTTP status; code: machine-readable reason; fields: { fieldName: message } for forms. */
  constructor(status, message, code, fields) {
    super(message);
    this.status = status;
    if (code) this.code = code;
    if (fields) this.fields = fields;
  }
}
export const forbid = (msg = 'You do not have permission to do that.') => {
  throw new HttpError(403, msg);
};

// ---------- administrator permissions ----------
/** Admin areas. An administrator holds "all" or a comma list of these. */
export const ADMIN_AREAS = {
  students: 'Students & parents',
  staff: 'Teachers',
  academics: 'Classes, subjects, timetables, work & results',
  attendance: 'Attendance',
  admissions: 'Admissions',
  meals: 'Meals',
  communication: 'Notices, activities, feedback & notifications',
  website: 'Website content & gallery',
  users: 'User accounts',
  settings: 'School settings',
};
export const permissionsOf = (user) =>
  String(user?.permissions || '').split(',').map((p) => p.trim()).filter(Boolean);
export const isFullAdmin = (user) => user?.role === 'admin' && permissionsOf(user).includes('all');
/** May this user use an admin area? (no area = any administrator) */
export const adminCan = (user, area) =>
  user?.role === 'admin' && (!area || permissionsOf(user).includes('all') || permissionsOf(user).includes(area));

/** Clean a permissions value from a form: "all" or a comma list of known areas. */
export function normalisePermissions(value) {
  const list = (Array.isArray(value) ? value : String(value || '').split(',')).map((p) => String(p).trim()).filter(Boolean);
  const unknown = list.filter((p) => p !== 'all' && !ADMIN_AREAS[p]);
  if (unknown.length) throw new HttpError(400, `Unknown permission: ${unknown.join(', ')}.`, 'VALIDATION', { permissions: 'Choose from the listed areas.' });
  if (!list.length) throw new HttpError(400, 'Give the administrator at least one area.', 'VALIDATION', { permissions: 'Choose at least one area.' });
  return list.includes('all') ? 'all' : [...new Set(list)].join(',');
}

/** The admin area that may change each table. */
export const WRITE_AREA = {
  students: 'students', parents: 'students', teachers: 'staff', admissions: 'admissions', users: 'users',
  classes: 'academics', subjects: 'academics', assignments: 'academics', programmes: 'academics', timetable: 'academics',
  exams: 'academics', results: 'academics', tasks: 'academics', submissions: 'academics', resources: 'academics',
  attendance: 'attendance', meals: 'meals', meal_timetable: 'meals',
  activities: 'communication', notices: 'communication', feedback: 'communication', gallery: 'website',
};
// Areas that may also read a table (e.g. the gradebook lists pupils).
const READ_AREAS = {
  students: ['students', 'academics', 'attendance', 'admissions'],
  parents: ['students', 'admissions'],
  users: ['users', 'students', 'staff'],
  assignments: ['academics', 'staff'],
  timetable: ['academics', 'staff'],
  feedback: ['communication', 'meals'],
};
const readAreas = (res) => READ_AREAS[res] || (WRITE_AREA[res] ? [WRITE_AREA[res]] : []);
/** Private to each person, administrators included. */
const OWN_ONLY = new Set(['messages', 'notifications']);

const uniq = (a) => [...new Set(a.filter((x) => x !== null && x !== undefined))];

/** Work out what the signed-in user is linked to. */
export function buildContext(user) {
  const c = { user, role: user.role, id: user.ref_id, classIds: [], studentIds: [], parentIds: [], pairs: [] };

  if (user.role === 'teacher') {
    c.pairs = all('SELECT class_id, subject_id FROM assignments WHERE teacher_id = ?', c.id);
    c.homeroomIds = all('SELECT id FROM classes WHERE class_teacher_id = ?', c.id).map((r) => r.id);
    c.classIds = uniq([...c.pairs.map((p) => p.class_id), ...c.homeroomIds]);
    if (c.classIds.length) {
      const rows = all(`SELECT id, parent_id FROM students WHERE class_id IN (${c.classIds.map(() => '?').join(',')})`, ...c.classIds);
      c.studentIds = rows.map((r) => r.id);
      c.parentIds = uniq(rows.map((r) => r.parent_id));
    }
  } else if (user.role === 'parent') {
    const kids = all('SELECT id, class_id FROM students WHERE parent_id = ?', c.id);
    c.studentIds = kids.map((k) => k.id);
    c.classIds = uniq(kids.map((k) => k.class_id));
    c.parentIds = [c.id];
  } else if (user.role === 'student') {
    const s = get('SELECT id, class_id, parent_id FROM students WHERE id = ?', c.id);
    c.studentIds = s ? [s.id] : [];
    c.classIds = s?.class_id ? [s.class_id] : [];
    c.parentIds = s?.parent_id ? [s.parent_id] : [];
  }
  return c;
}

const inList = (col, ids) =>
  ids.length ? { where: `${col} IN (${ids.map(() => '?').join(',')})`, params: [...ids] } : { where: '0', params: [] };
const ALL = { where: '1=1', params: [] };
const and = (a, b) => ({ where: `(${a.where}) AND (${b.where})`, params: [...a.params, ...b.params] });

const PUBLIC_READ = new Set([
  'classes', 'subjects', 'programmes', 'activities', 'meal_timetable', 'meals', 'gallery', 'teachers', 'site_content', 'settings',
]);
const AUDIENCE = { teacher: 'teachers', parent: 'parents', student: 'students' };

/** SQL filter describing which rows of `res` the user may read (null = none). */
export function readScope(res, c) {
  if (PUBLIC_READ.has(res)) return ALL;
  if (c.role === 'admin' && !OWN_ONLY.has(res)) return readAreas(res).some((a) => adminCan(c.user, a)) ? ALL : null;
  const self = c.role === 'student' || c.role === 'parent';

  switch (res) {
    case 'students':
      return c.role === 'teacher' ? inList('class_id', c.classIds) : inList('id', c.studentIds);
    case 'parents':
      return inList('id', c.parentIds);
    case 'assignments':
      return c.role === 'teacher' ? { where: 'teacher_id = ?', params: [c.id] } : inList('class_id', c.classIds);
    case 'timetable':
      return c.role === 'teacher'
        ? { where: `teacher_id = ? OR ${inList('class_id', c.classIds).where}`, params: [c.id, ...c.classIds] }
        : inList('class_id', c.classIds);
    case 'exams':
    case 'resources':
      return inList('class_id', c.classIds);
    case 'tasks':
      return self ? and(inList('class_id', c.classIds), { where: 'published = 1', params: [] }) : inList('class_id', c.classIds);
    case 'submissions':
      if (c.role === 'teacher') {
        const s = inList('class_id', c.classIds);
        return { where: `task_id IN (SELECT id FROM tasks WHERE ${s.where})`, params: s.params };
      }
      return inList('student_id', c.studentIds);
    case 'results':
    case 'attendance':
      return c.role === 'teacher' ? inList('class_id', c.classIds) : inList('student_id', c.studentIds);
    case 'notices': {
      const cls = inList('class_id', c.classIds);
      return {
        where: `(published = 1 AND audience IN ('all', ?) AND (class_id IS NULL OR ${cls.where})) OR author_id = ?`,
        params: [AUDIENCE[c.role], ...cls.params, c.user.id],
      };
    }
    case 'notifications':
      return { where: 'user_id = ?', params: [c.user.id] };
    case 'messages':
      return { where: 'from_user = ? OR to_user = ?', params: [c.user.id, c.user.id] };
    case 'feedback':
      return c.role === 'parent' ? { where: 'parent_id = ?', params: [c.id] } : null;
    default:
      return null;
  }
}

const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
const need = (cond, msg) => { if (!cond) forbid(msg); };

const settingOn = (key) => (get('SELECT value FROM settings WHERE key = ?', key)?.value ?? 'on') !== 'off';

/** Users this person is allowed to message. */
export function allowedContacts(c) {
  const admins = all("SELECT id, name, 'School Administration' AS label FROM users WHERE role = 'admin' AND active = 1");
  if (c.role === 'admin') return all("SELECT id, name, role AS label FROM users WHERE active = 1 AND role != 'student' AND id != ?", c.user.id);
  if ((c.role === 'parent' || c.role === 'teacher') && !settingOn('parent_teacher_messaging')) return admins;
  if (c.role === 'parent') {
    if (!c.classIds.length) return admins;
    const q = inList('a.class_id', c.classIds);
    const teachers = all(
      `SELECT DISTINCT u.id, u.name, 'Teacher' AS label FROM users u
       JOIN teachers t ON u.role = 'teacher' AND u.ref_id = t.id
       WHERE u.active = 1 AND (t.id IN (SELECT a.teacher_id FROM assignments a WHERE ${q.where})
          OR t.id IN (SELECT class_teacher_id FROM classes WHERE ${q.where.replaceAll('a.class_id', 'id')}))`,
      ...q.params, ...q.params
    );
    return [...teachers, ...admins];
  }
  if (c.role === 'teacher') {
    if (!c.parentIds.length) return admins;
    const q = inList('ref_id', c.parentIds);
    const parents = all(`SELECT id, name, 'Parent' AS label FROM users WHERE role = 'parent' AND active = 1 AND ${q.where}`, ...q.params);
    return [...parents, ...admins];
  }
  return [];
}

/**
 * Validate (and sanitise) a write. Returns the data that may be saved.
 * op: 'create' | 'update' | 'delete'; existing: current row for update/delete.
 */
export function guardWrite(res, op, c, data = {}, existing = null) {
  if (c.role === 'admin') {
    if (res === 'messages') return guardMessage(op, c, data, existing);
    if (res === 'notifications' && op !== 'create') {
      need(existing.user_id === c.user.id, 'Not your notification.');
      return op === 'delete' ? data : pick(data, ['is_read']);
    }
    const area = res === 'notifications' ? 'communication' : WRITE_AREA[res];
    need(area && adminCan(c.user, area), `Your administrator account does not include ${ADMIN_AREAS[area] || 'this area'}.`);
    return data;
  }
  const row = { ...existing, ...data };
  const inClass = (id) => c.classIds.includes(Number(id));

  if (c.role === 'teacher') {
    switch (res) {
      case 'tasks':
        if (op !== 'create') need(existing.teacher_id === c.id, 'You can only change exercises you created.');
        need(inClass(row.class_id), 'That class is not assigned to you.');
        return op === 'delete' ? data : { ...data, teacher_id: c.id };
      case 'submissions':
        need(op === 'update', 'Teachers can only grade submissions.');
        need(inClass(get('SELECT class_id FROM tasks WHERE id = ?', existing.task_id)?.class_id), 'Not your class.');
        return pick(data, ['score', 'feedback', 'status']);
      case 'results':
      case 'attendance':
        need(inClass(row.class_id), 'That class is not assigned to you.');
        if (op !== 'delete') {
          need(c.studentIds.includes(Number(row.student_id)), 'That student is not in your classes.');
          need(get('SELECT class_id FROM students WHERE id = ?', row.student_id)?.class_id === Number(row.class_id), 'That student is not in this class.');
        }
        if (res === 'results') {
          const teaches = c.pairs.some((p) => p.class_id === Number(row.class_id) && p.subject_id === Number(row.subject_id));
          need(teaches || c.homeroomIds.includes(Number(row.class_id)), 'You do not teach that subject in this class.');
        }
        return res === 'attendance' ? { ...data, recorded_by: c.user.id } : { ...data, teacher_id: c.id };
      case 'resources':
        need(inClass(row.class_id), 'That class is not assigned to you.');
        return op === 'delete' ? data : { ...data, teacher_id: c.id };
      case 'notices':
        if (op !== 'create') need(existing.author_id === c.user.id, 'You can only change announcements you wrote.');
        need(inClass(row.class_id), 'Class announcements must target one of your classes.');
        need(['parents', 'students', 'all'].includes(row.audience || 'all'), 'Invalid audience.');
        return op === 'delete' ? data : { ...data, author_id: c.user.id, author_name: c.user.name };
      case 'messages':
        return guardMessage(op, c, data, existing);
      case 'teachers':
        need(op === 'update' && existing.id === c.id, 'You can only edit your own profile.');
        return pick(data, ['phone', 'email', 'qualification', 'bio', 'photo']);
      case 'notifications':
        need(op !== 'create' && existing.user_id === c.user.id, 'Not your notification.');
        return op === 'delete' ? data : pick(data, ['is_read']);
    }
  }

  if (c.role === 'parent') {
    switch (res) {
      case 'feedback':
        need(op === 'create', 'Feedback cannot be edited once sent.');
        need(data.type !== 'Meal' || settingOn('meal_feedback'), 'Meal feedback is currently turned off by the school.');
        return { ...pick(data, ['type', 'subject', 'message', 'rating', 'meal_id']), parent_id: c.id, status: 'New' };
      case 'parents':
        need(op === 'update' && existing.id === c.id, 'You can only edit your own profile.');
        return pick(data, ['phone', 'email', 'address', 'occupation', 'photo']);
      case 'messages':
        return guardMessage(op, c, data, existing);
      case 'notifications':
        need(op !== 'create' && existing.user_id === c.user.id, 'Not your notification.');
        return op === 'delete' ? data : pick(data, ['is_read']);
    }
  }

  if (c.role === 'student') {
    switch (res) {
      case 'submissions': {
        need(op !== 'delete', 'Submissions cannot be deleted.');
        const task = get('SELECT class_id, published FROM tasks WHERE id = ?', row.task_id);
        need(task && task.published && inClass(task.class_id), 'That task is not for your class.');
        if (op === 'update') need(existing.student_id === c.id && existing.status !== 'Graded', 'This work has already been graded.');
        return { ...pick(data, ['task_id', 'content', 'attachment']), student_id: c.id, status: 'Submitted', submitted_at: new Date().toISOString() };
      }
      case 'notifications':
        need(op !== 'create' && existing.user_id === c.user.id, 'Not your notification.');
        return op === 'delete' ? data : pick(data, ['is_read']);
    }
  }

  forbid();
}

function guardMessage(op, c, data, existing) {
  if (op === 'create') {
    const allowed = allowedContacts(c).map((u) => u.id);
    need(allowed.includes(Number(data.to_user)), 'You cannot message this person.');
    if (data.student_id !== undefined && data.student_id !== null && data.student_id !== '') {
      need(c.role === 'admin' || c.studentIds.includes(Number(data.student_id)), 'You can only write about your own children or pupils.');
    }
    return { ...pick(data, ['to_user', 'subject', 'body', 'student_id']), from_user: c.user.id, is_read: 0 };
  }
  need(op === 'update' && existing.to_user === c.user.id, 'You can only mark your own messages as read.');
  return pick(data, ['is_read']);
}
