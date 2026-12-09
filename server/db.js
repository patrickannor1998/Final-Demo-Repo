// SQLite database (Node's built-in node:sqlite — no native build tools needed)
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
// On Vercel the project folder is read-only, so the database lives in /tmp there.
const defaultDb = process.env.VERCEL ? '/tmp/schooltrack.db' : path.join(here, 'data', 'schooltrack.db');
export const DB_FILE = process.env.SCHOOLTRACK_DB || defaultDb;
fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
export const db = new DatabaseSync(DB_FILE);
db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS site_content (key TEXT PRIMARY KEY, value TEXT);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('admin','teacher','parent','student')),
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  email TEXT,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  ref_id INTEGER,
  permissions TEXT DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  last_login TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS programmes (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, levels TEXT, age TEXT, description TEXT,
  image TEXT, color TEXT DEFAULT 'blue', icon TEXT DEFAULT 'BookOpen', points TEXT
);
CREATE TABLE IF NOT EXISTS teachers (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, title TEXT, staff_no TEXT, phone TEXT, email TEXT,
  qualification TEXT, role_title TEXT, bio TEXT, photo TEXT, show_on_website INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS classes (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, programme_id INTEGER REFERENCES programmes(id) ON DELETE SET NULL,
  class_teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL, room TEXT, capacity INTEGER
);
CREATE TABLE IF NOT EXISTS subjects (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, code TEXT, color TEXT DEFAULT 'blue'
);
CREATE TABLE IF NOT EXISTS parents (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, title TEXT, phone TEXT, email TEXT, address TEXT,
  occupation TEXT, relationship TEXT DEFAULT 'Parent', photo TEXT
);
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, student_no TEXT, class_id INTEGER REFERENCES classes(id) ON DELETE SET NULL,
  parent_id INTEGER REFERENCES parents(id) ON DELETE SET NULL, gender TEXT, dob TEXT, house TEXT,
  admission_date TEXT, photo TEXT, medical_notes TEXT
);
CREATE TABLE IF NOT EXISTS assignments (
  id INTEGER PRIMARY KEY,
  teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  UNIQUE (class_id, subject_id)
);
CREATE TABLE IF NOT EXISTS timetable (
  id INTEGER PRIMARY KEY, class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  day TEXT NOT NULL, period INTEGER NOT NULL, start_time TEXT, end_time TEXT,
  subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
  teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS meal_timetable (
  id INTEGER PRIMARY KEY, day TEXT NOT NULL, breakfast TEXT, lunch TEXT, snack TEXT
);
CREATE TABLE IF NOT EXISTS meals (
  id INTEGER PRIMARY KEY, date TEXT NOT NULL, meal_type TEXT NOT NULL, menu TEXT NOT NULL,
  description TEXT, allergens TEXT
);
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY, class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
  teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL,
  type TEXT NOT NULL DEFAULT 'Homework', title TEXT NOT NULL, instructions TEXT,
  due_date TEXT, max_score INTEGER DEFAULT 10, published INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY, task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  content TEXT, attachment TEXT, submitted_at TEXT DEFAULT (datetime('now')),
  status TEXT DEFAULT 'Submitted', score REAL, feedback TEXT,
  UNIQUE (task_id, student_id)
);
CREATE TABLE IF NOT EXISTS exams (
  id INTEGER PRIMARY KEY, class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL, title TEXT, term TEXT,
  date TEXT, start_time TEXT, end_time TEXT, venue TEXT
);
CREATE TABLE IF NOT EXISTS results (
  id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  class_id INTEGER REFERENCES classes(id) ON DELETE SET NULL,
  subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
  teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL,
  term TEXT, year TEXT, class_score REAL, exam_score REAL, total REAL, grade TEXT, remarks TEXT,
  UNIQUE (student_id, subject_id, term, year)
);
CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  class_id INTEGER REFERENCES classes(id) ON DELETE SET NULL, date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Present', note TEXT, recorded_by INTEGER,
  UNIQUE (student_id, date)
);
CREATE TABLE IF NOT EXISTS activities (
  id INTEGER PRIMARY KEY, title TEXT NOT NULL, date TEXT, time TEXT, place TEXT, description TEXT,
  category TEXT, icon TEXT DEFAULT 'Trophy', color TEXT DEFAULT 'blue'
);
CREATE TABLE IF NOT EXISTS notices (
  id INTEGER PRIMARY KEY, title TEXT NOT NULL, category TEXT DEFAULT 'General', date TEXT, text TEXT,
  audience TEXT DEFAULT 'all', class_id INTEGER REFERENCES classes(id) ON DELETE CASCADE,
  author_id INTEGER REFERENCES users(id) ON DELETE SET NULL, author_name TEXT, published INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL, message TEXT, link TEXT, kind TEXT DEFAULT 'info', is_read INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY, parent_id INTEGER REFERENCES parents(id) ON DELETE CASCADE,
  type TEXT DEFAULT 'General', subject TEXT, message TEXT NOT NULL, rating INTEGER,
  meal_id INTEGER REFERENCES meals(id) ON DELETE SET NULL, status TEXT DEFAULT 'New', reply TEXT,
  name TEXT, email TEXT, phone TEXT, created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY, from_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id INTEGER REFERENCES students(id) ON DELETE SET NULL,
  subject TEXT, body TEXT NOT NULL, is_read INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS admissions (
  id INTEGER PRIMARY KEY, child_name TEXT NOT NULL, dob TEXT, programme TEXT, parent_name TEXT,
  phone TEXT, email TEXT, status TEXT DEFAULT 'Pending', notes TEXT, created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS admission_documents (
  id INTEGER PRIMARY KEY, admission_id INTEGER NOT NULL REFERENCES admissions(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, file_name TEXT, stored_name TEXT NOT NULL, mime TEXT, size INTEGER, created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS admission_history (
  id INTEGER PRIMARY KEY, admission_id INTEGER NOT NULL REFERENCES admissions(id) ON DELETE CASCADE,
  status TEXT, message TEXT, note TEXT, by_name TEXT, created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS gallery (
  id INTEGER PRIMARY KEY, title TEXT NOT NULL, category TEXT, image TEXT NOT NULL, size TEXT DEFAULT ''
);
CREATE TABLE IF NOT EXISTS resources (
  id INTEGER PRIMARY KEY, class_id INTEGER REFERENCES classes(id) ON DELETE CASCADE,
  subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
  teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL,
  title TEXT NOT NULL, type TEXT DEFAULT 'Notes', url TEXT, description TEXT
);
`;
db.exec(SCHEMA);

/** Uploaded files live next to the database (server/data/uploads by default). */
export const UPLOAD_DIR = path.join(path.dirname(DB_FILE), 'uploads');

// ---------- migrations for databases created by earlier versions ----------
function addColumns(table, defs) {
  const have = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
  for (const [name, type] of defs) if (!have.includes(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`);
}
addColumns('admissions', [
  ['reference', 'TEXT'], ['gender', 'TEXT'], ['nationality', 'TEXT'], ['class_id', 'INTEGER REFERENCES classes(id) ON DELETE SET NULL'],
  ['academic_year', 'TEXT'], ['previous_school', 'TEXT'], ['previous_class', 'TEXT'], ['medical_notes', 'TEXT'],
  ['relationship', 'TEXT'], ['occupation', 'TEXT'], ['alt_phone', 'TEXT'], ['address', 'TEXT'],
  ['parent_message', 'TEXT'], ['assessment_date', 'TEXT'], ['reviewed_by', 'TEXT'], ['reviewed_at', 'TEXT'],
  ['updated_at', 'TEXT'], ['student_id', 'INTEGER REFERENCES students(id) ON DELETE SET NULL'],
]);
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_admissions_reference ON admissions(reference)');

// ---------- authentication ----------
// token_version: raised on password change, admin reset or "sign out everywhere"; older JWTs stop working.
// must_change_password: set when an administrator sets a temporary password.
addColumns('users', [
  ['token_version', 'INTEGER NOT NULL DEFAULT 0'], ['must_change_password', 'INTEGER NOT NULL DEFAULT 0'], ['password_changed_at', 'TEXT'],
]);
db.exec(`
CREATE TABLE IF NOT EXISTS revoked_tokens (jti TEXT PRIMARY KEY, expires_at TEXT NOT NULL);
-- One-time sign-up codes the school office gives a parent so they can create their own account.
CREATE TABLE IF NOT EXISTS parent_invites (
  id INTEGER PRIMARY KEY, parent_id INTEGER NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL UNIQUE, expires_at TEXT NOT NULL, used_at TEXT, created_by TEXT, created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email COLLATE NOCASE);
-- Website newsletter sign-ups (exported by the school to its mailing service).
CREATE TABLE IF NOT EXISTS subscribers (
  id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, created_at TEXT DEFAULT (datetime('now'))
);
DROP TABLE IF EXISTS sessions;
`);

const REF_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I to avoid misreading
/** A new, unused application reference such as ADM-2026-K7Q4XP. */
export function newAdmissionReference() {
  for (;;) {
    let code = '';
    for (let i = 0; i < 6; i++) code += REF_CHARS[crypto.randomInt(REF_CHARS.length)];
    const ref = `ADM-${new Date().getFullYear()}-${code}`;
    if (!db.prepare('SELECT 1 FROM admissions WHERE reference = ?').get(ref)) return ref;
  }
}
// older rows: give them references and the newer status names
for (const r of db.prepare('SELECT id FROM admissions WHERE reference IS NULL').all()) {
  db.prepare('UPDATE admissions SET reference = ? WHERE id = ?').run(newAdmissionReference(), r.id);
}
db.exec("UPDATE admissions SET status = 'Under Review' WHERE status = 'Reviewed'; UPDATE admissions SET status = 'Approved' WHERE status = 'Accepted';");

const clean = (params) => params.map((p) => (p === undefined ? null : typeof p === 'boolean' ? Number(p) : p));
export const all = (sql, ...p) => db.prepare(sql).all(...clean(p));
export const get = (sql, ...p) => db.prepare(sql).get(...clean(p));
export const run = (sql, ...p) => db.prepare(sql).run(...clean(p));

const columnCache = {};
export function columns(table) {
  if (!columnCache[table]) columnCache[table] = all(`PRAGMA table_info(${table})`).map((c) => c.name);
  return columnCache[table];
}

export function insert(table, data) {
  const cols = columns(table).filter((c) => c !== 'id' && data[c] !== undefined);
  const info = run(
    `INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
    ...cols.map((c) => data[c])
  );
  return Number(info.lastInsertRowid);
}

export function update(table, id, data) {
  const cols = columns(table).filter((c) => c !== 'id' && data[c] !== undefined);
  if (!cols.length) return;
  run(`UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`, ...cols.map((c) => data[c]), id);
}

export function transaction(fn) {
  db.exec('BEGIN');
  try {
    const out = fn();
    db.exec('COMMIT');
    return out;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
