// Automatic notifications when new information is published.
import { all, get, run } from './db.js';

const placeholders = (a) => a.map(() => '?').join(',');

export function notifyUsers(userIds, { title, message = '', link = '', kind = 'info' }) {
  const ids = [...new Set(userIds.filter(Boolean))];
  const stmt = 'INSERT INTO notifications (user_id, title, message, link, kind) VALUES (?, ?, ?, ?, ?)';
  ids.forEach((id) => run(stmt, id, title, message, link, kind));
  return ids.length;
}

/** User accounts of the given students (and optionally their parents). */
export function usersForStudents(studentIds, { students = true, parents = true } = {}) {
  if (!studentIds.length) return [];
  const ph = placeholders(studentIds);
  const ids = [];
  if (students) ids.push(...all(`SELECT id FROM users WHERE role='student' AND active=1 AND ref_id IN (${ph})`, ...studentIds).map((r) => r.id));
  if (parents) {
    ids.push(
      ...all(
        `SELECT u.id FROM users u WHERE u.role='parent' AND u.active=1 AND u.ref_id IN (SELECT parent_id FROM students WHERE id IN (${ph}))`,
        ...studentIds
      ).map((r) => r.id)
    );
  }
  return ids;
}

export const studentsInClass = (classId) => all('SELECT id FROM students WHERE class_id = ?', classId).map((r) => r.id);
export const usersByRole = (...roles) =>
  all(`SELECT id FROM users WHERE active=1 AND role IN (${placeholders(roles)})`, ...roles).map((r) => r.id);
const subjectName = (id) => get('SELECT name FROM subjects WHERE id = ?', id)?.name || '';

/** Called after a record is created through the API. */
export function onCreated(res, row) {
  switch (res) {
    case 'notices': {
      if (!row.published) return;
      const payload = { title: `New notice: ${row.title}`, message: (row.text || '').slice(0, 140), link: 'notices', kind: 'notice' };
      if (row.class_id) {
        const kids = studentsInClass(row.class_id);
        notifyUsers(usersForStudents(kids, { students: row.audience !== 'parents', parents: row.audience !== 'students' }), payload);
      } else {
        const roles = row.audience === 'all' ? ['parent', 'student', 'teacher'] : [row.audience.replace(/s$/, '')];
        notifyUsers(usersByRole(...roles), payload);
      }
      return;
    }
    case 'tasks':
      if (!row.published) return;
      notifyUsers(usersForStudents(studentsInClass(row.class_id)), {
        title: `New ${row.type.toLowerCase()}: ${row.title}`,
        message: `${subjectName(row.subject_id)}${row.due_date ? ` · due ${row.due_date}` : ''}`,
        link: 'homework',
        kind: 'task',
      });
      return;
    case 'results':
      notifyUsers(usersForStudents([row.student_id]), {
        title: 'New result published',
        message: `${subjectName(row.subject_id)} (${row.term} ${row.year}): ${row.total ?? ''} — ${row.grade ?? ''}`,
        link: 'results',
        kind: 'result',
      });
      return;
    case 'attendance':
      if (!['Absent', 'Late'].includes(row.status)) return;
      notifyUsers(usersForStudents([row.student_id], { students: false }), {
        title: `Attendance: marked ${row.status}`,
        message: `${get('SELECT name FROM students WHERE id = ?', row.student_id)?.name} was marked ${row.status.toLowerCase()} on ${row.date}.`,
        link: 'attendance',
        kind: 'attendance',
      });
      return;
    case 'meals':
      notifyUsers(usersByRole('parent'), {
        title: `School meal update: ${row.meal_type}`,
        message: `${row.date}: ${row.menu}`,
        link: 'meals',
        kind: 'meal',
      });
      return;
    case 'activities':
      notifyUsers(usersByRole('parent', 'student'), {
        title: `New activity: ${row.title}`,
        message: [row.date, row.place].filter(Boolean).join(' · '),
        link: 'activities',
        kind: 'activity',
      });
      return;
    case 'messages': {
      const from = get('SELECT name FROM users WHERE id = ?', row.from_user)?.name;
      notifyUsers([row.to_user], { title: `New message from ${from}`, message: row.subject || row.body.slice(0, 100), link: 'messages', kind: 'message' });
      return;
    }
    case 'submissions': {
      const t = get('SELECT title, teacher_id FROM tasks WHERE id = ?', row.task_id);
      const u = get("SELECT id FROM users WHERE role='teacher' AND ref_id = ?", t?.teacher_id);
      const s = get('SELECT name FROM students WHERE id = ?', row.student_id);
      if (u) notifyUsers([u.id], { title: 'New submission', message: `${s?.name} submitted “${t.title}”.`, link: 'submissions', kind: 'task' });
      return;
    }
    case 'feedback':
    case 'admissions':
      notifyUsers(usersByRole('admin'), {
        title: res === 'feedback' ? `New ${row.type?.toLowerCase() || ''} feedback` : 'New admission application',
        message: res === 'feedback' ? row.subject || row.message.slice(0, 100) : `${row.child_name} — ${row.class_name || row.programme || ''}${row.reference ? ` (${row.reference})` : ''}`,
        link: res,
        kind: 'info',
      });
  }
}

/** Called after a record is updated through the API. */
export function onUpdated(res, before, after) {
  if (res === 'submissions' && after.score !== null && after.score !== undefined && before.score !== after.score) {
    const t = get('SELECT title FROM tasks WHERE id = ?', after.task_id);
    notifyUsers(usersForStudents([after.student_id]), {
      title: 'Work graded',
      message: `“${t?.title}” scored ${after.score}.${after.feedback ? ` ${after.feedback}` : ''}`,
      link: 'homework',
      kind: 'task',
    });
  }
  if (res === 'feedback' && after.reply && after.reply !== before.reply) {
    const u = get("SELECT id FROM users WHERE role='parent' AND ref_id = ?", after.parent_id);
    if (u) notifyUsers([u.id], { title: 'The school replied to your feedback', message: after.reply.slice(0, 140), link: 'feedback', kind: 'message' });
  }
  if ((res === 'tasks' || res === 'notices') && after.published && !before.published) onCreated(res, after);
}
