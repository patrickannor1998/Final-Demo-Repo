// Server-side validation for every record written through the API.
// The browser checks forms too, but those checks can be bypassed, so the server never relies on them.
// Errors come back as 400 { error, code: 'VALIDATION', fields: { column: message } } so forms can highlight fields.
import { db } from './db.js';
import { HttpError } from './access.js';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TERMS = ['First Term', 'Second Term', 'Third Term'];
const COLORS = ['blue', 'teal', 'orange', 'purple', 'indigo', 'green', 'red', 'navy', 'gray'];
const TITLES = ['Mr.', 'Mrs.', 'Ms.', 'Miss', 'Dr.', 'Rev.', 'Prof.'];
const RELATIONSHIPS = ['Mother', 'Father', 'Guardian', 'Grandparent', 'Other', 'Other relative', 'Parent'];
const TASK_TYPES = ['Class Exercise', 'Homework', 'Assignment'];

// ---------- field kinds ----------
const SHORT = 200;
const LONG = 10000;
const FILE_MAX = 6 * 1024 * 1024; // data URLs (photos, attachments): about 4.5 MB of file

const text = (max = SHORT) => ({ kind: 'text', max });
const long = (max = LONG) => ({ kind: 'text', max });
const oneOf = (...values) => ({ kind: 'enum', values: values.flat() });
const int = (min, max) => ({ kind: 'int', min, max });
const num = (min, max) => ({ kind: 'num', min, max });
const ID = { kind: 'id' };
const BOOL = { kind: 'bool' };
const DATE = { kind: 'date' };
const STAMP = { kind: 'stamp' };
const TIME = { kind: 'time' };
const EMAIL = { kind: 'email' };
const PHONE = { kind: 'phone' };
const IMAGE = { kind: 'image' };
const FILE = { kind: 'file' };
const URL_ = { kind: 'url' };
const ICON = { kind: 'pattern', re: /^[A-Za-z][A-Za-z0-9]{0,39}$/, message: 'Choose an icon from the list.' };
const YEAR = { kind: 'pattern', re: /^\d{4}\/\d{4}$/, message: 'Use the form 2026/2027.' };

/** Rules that depend on the column name, used by every table unless overridden below. */
function byName(col) {
  if (col.endsWith('_id') || col === 'from_user' || col === 'to_user' || col === 'recorded_by') return ID;
  if (['date', 'dob', 'due_date', 'admission_date', 'assessment_date'].includes(col)) return DATE;
  if (['created_at', 'updated_at', 'submitted_at', 'reviewed_at', 'last_login'].includes(col)) return STAMP;
  if (['start_time', 'end_time'].includes(col)) return TIME;
  if (col === 'email') return EMAIL;
  if (col === 'phone' || col === 'alt_phone') return PHONE;
  if (col === 'photo' || col === 'image') return IMAGE;
  if (col === 'attachment') return FILE;
  if (col === 'url') return URL_;
  if (['published', 'show_on_website', 'is_read', 'active'].includes(col)) return BOOL;
  if (col === 'color') return oneOf(COLORS);
  if (col === 'icon') return ICON;
  if (col === 'title') return text(SHORT);
  if (['description', 'instructions', 'bio', 'message', 'body', 'content', 'text', 'notes', 'medical_notes',
    'feedback', 'reply', 'remarks', 'points', 'parent_message', 'note'].includes(col)) return long();
  return text();
}

/** Table-specific rules (allowed choices, number ranges). */
const TABLES = {
  teachers: { title: oneOf(TITLES) },
  parents: { title: oneOf(TITLES), relationship: oneOf(RELATIONSHIPS) },
  students: { gender: oneOf('Male', 'Female') },
  classes: { capacity: int(1, 500) },
  timetable: { day: oneOf(DAYS), period: int(1, 15) },
  meal_timetable: { day: oneOf(DAYS), breakfast: text(500), lunch: text(500), snack: text(500) },
  meals: { meal_type: oneOf('Breakfast', 'Lunch', 'Snack', 'Dinner'), menu: text(500), allergens: text(500) },
  tasks: { type: oneOf(TASK_TYPES), max_score: int(1, 1000) },
  submissions: { status: oneOf('Submitted', 'Graded', 'Returned', 'Late'), score: num(0, 1000) },
  exams: { term: text(60) },
  results: { term: oneOf(TERMS), year: YEAR, class_score: num(0, 30), exam_score: num(0, 70), total: num(0, 100), grade: text(4) },
  attendance: { status: oneOf('Present', 'Late', 'Absent', 'Excused') },
  activities: { category: oneOf('Sports', 'Culture', 'Academic', 'Community', 'Event', 'Events', 'Excursion'), time: text(60) },
  notices: { category: oneOf('General', 'Admission', 'Examination', 'PTA', 'Academic', 'Events', 'Class'), audience: oneOf('all', 'parents', 'students', 'teachers') },
  notifications: { kind: { kind: 'pattern', re: /^[a-z_]{1,30}$/, message: 'Unknown notification type.' }, link: text(120) },
  feedback: { type: oneOf('General', 'Academic', 'Meal', 'Contact'), status: oneOf('New', 'Reviewed', 'Resolved'), rating: int(1, 5) },
  admissions: {
    status: oneOf('Pending', 'Under Review', 'Assessment Scheduled', 'Approved', 'Waitlisted', 'Rejected', 'Enrolled'),
    gender: oneOf('Male', 'Female'), relationship: oneOf(RELATIONSHIPS), academic_year: YEAR,
  },
  gallery: { size: oneOf('', 'wide', 'tall'), category: text(60) },
  resources: { type: oneOf('Notes', 'Worksheet', 'Link', 'Video', 'Past questions') },
};

// ---------- checks ----------
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[\d\s().-]{7,24}$/;
const IMAGE_DATA = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const FILE_DATA = /^data:(image\/(png|jpe?g|webp|gif)|application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.[a-z.]+|text\/plain);base64,[A-Za-z0-9+/=]+$/;
const LOCAL_PATH = /^\/(images|uploads)\/[\w./-]{1,200}$/;
const WEB_URL = /^https?:\/\/[^\s<>"]{3,2000}$/i;

function validDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** Check one value; returns [cleanValue] or [undefined, errorMessage]. */
function check(rule, raw) {
  if (raw === null || raw === undefined) return [null];
  const v = typeof raw === 'string' ? raw.trim() : raw;
  if (v === '' && rule.kind !== 'enum') return [null];
  switch (rule.kind) {
    case 'id': {
      const n = Number(v);
      return Number.isInteger(n) && n > 0 ? [n] : [undefined, 'Choose an option from the list.'];
    }
    case 'int':
    case 'num': {
      const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'));
      if (!Number.isFinite(n) || (rule.kind === 'int' && !Number.isInteger(n))) return [undefined, rule.kind === 'int' ? 'Enter a whole number.' : 'Enter a number.'];
      if (n < rule.min || n > rule.max) return [undefined, `Enter a value from ${rule.min} to ${rule.max}.`];
      return [n];
    }
    case 'bool':
      if ([true, 1, '1', 'true'].includes(v)) return [1];
      if ([false, 0, '0', 'false'].includes(v)) return [0];
      return [undefined, 'Must be yes or no.'];
    case 'date':
      return typeof v === 'string' && validDate(v) ? [v] : [undefined, 'Enter a valid date.'];
    case 'stamp':
      return typeof v === 'string' && validDate(v.slice(0, 10)) && v.length <= 30 ? [v] : [undefined, 'Enter a valid date and time.'];
    case 'time':
      return typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? [v] : [undefined, 'Enter a time such as 08:30.'];
    case 'email':
      return typeof v === 'string' && v.length <= 120 && EMAIL_RE.test(v) ? [v.toLowerCase()] : [undefined, 'Enter a valid email address.'];
    case 'phone':
      return typeof v === 'string' && PHONE_RE.test(v) && v.replace(/\D/g, '').length >= 7 ? [v] : [undefined, 'Enter a valid phone number.'];
    case 'image':
    case 'file': {
      if (typeof v !== 'string') return [undefined, 'Upload a file.'];
      if (v.startsWith('data:')) {
        if (v.length > FILE_MAX) return [undefined, 'This file is too large (about 4 MB at most).'];
        return (rule.kind === 'image' ? IMAGE_DATA : FILE_DATA).test(v) ? [v] : [undefined, rule.kind === 'image' ? 'Upload a PNG, JPG, WebP or GIF image.' : 'This type of file is not accepted.'];
      }
      return LOCAL_PATH.test(v) || WEB_URL.test(v) ? [v] : [undefined, 'Upload a file or give a web address starting with https://'];
    }
    case 'url':
      return typeof v === 'string' && WEB_URL.test(v) ? [v] : [undefined, 'Enter a web address starting with https://'];
    case 'enum':
      return rule.values.includes(v) ? [v] : [undefined, 'Choose one of the options.'];
    case 'pattern':
      return typeof v === 'string' && rule.re.test(v) ? [v] : [undefined, rule.message];
    default: {
      const s = String(v);
      if (typeof v === 'object') return [undefined, 'Not a valid value.'];
      return s.length <= rule.max ? [s] : [undefined, `Keep this under ${rule.max.toLocaleString('en')} characters.`];
    }
  }
}

const schemaCache = new Map();
/** Columns of a table: { name: { required } } (NOT NULL without a default = required). */
function schema(table) {
  if (!schemaCache.has(table)) {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all();
    schemaCache.set(table, Object.fromEntries(cols.filter((c) => !c.pk).map((c) => [c.name, { required: !!c.notnull && c.dflt_value === null }])));
  }
  return schemaCache.get(table);
}

const LABELS = { _id: '', from_user: 'Sender', to_user: 'Recipient' };
const label = (col) => LABELS[col] ?? (col.replace(/_id$/, '').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()));

function fail(fields) {
  const n = Object.keys(fields).length;
  const first = Object.entries(fields)[0];
  throw new HttpError(400, n === 1 ? `${label(first[0])}: ${first[1]}` : 'Please correct the highlighted fields.', 'VALIDATION', fields);
}

/**
 * Validate and normalise the columns present in `data` for `table`.
 * Unknown columns must already have been removed (see sanitize in api.js).
 */
export function validateRecord(table, data) {
  const rules = TABLES[table] || {};
  const cols = schema(table);
  const out = {};
  const fields = {};
  for (const [col, raw] of Object.entries(data)) {
    if (!(col in cols)) continue;
    const [value, error] = check(rules[col] || byName(col), raw);
    if (error) fields[col] = error;
    else if (value === null && cols[col].required) fields[col] = 'This field is required.';
    else out[col] = value;
  }
  if (Object.keys(fields).length) fail(fields);
  return out;
}

/** Before inserting: every required column must have a value. */
export function assertComplete(table, data) {
  const fields = {};
  for (const [col, { required }] of Object.entries(schema(table))) {
    if (required && (data[col] === undefined || data[col] === null || data[col] === '')) fields[col] = 'This field is required.';
  }
  if (Object.keys(fields).length) fail(fields);
}

// ---------- website text and school settings (key/value tables) ----------
const SITE_KEYS = {
  hero_badge: text(80), hero_heading: text(200), hero_text: text(600), hero_script_1: text(40), hero_script_2: text(40),
  about_text: long(2000), cta_heading: text(160), admissions_label: text(80), location: text(80), address: text(200),
  phone: PHONE, phone_alt: PHONE, email: EMAIL, hours: text(120),
  video_url: URL_, social_facebook: URL_, social_instagram: URL_, social_x: URL_, social_youtube: URL_, social_whatsapp: URL_,
};
const SETTING_KEYS = {
  school_name: text(80), motto: text(80), head_teacher: text(80), academic_year: YEAR,
  current_term: oneOf(TERMS), term_start: DATE, term_end: DATE, results_term: oneOf(TERMS), results_year: YEAR,
  school_start: text(20), school_close: text(20), school_phone: PHONE, school_email: EMAIL, school_address: text(200),
  parent_teacher_messaging: oneOf('on', 'off'), meal_feedback: oneOf('on', 'off'),
};

/** Validate a settings/website-text update; unknown keys are refused. */
export function validateKv(table, body) {
  const allowed = table === 'settings' ? SETTING_KEYS : SITE_KEYS;
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Nothing to save.');
  const out = {};
  const fields = {};
  for (const [k, raw] of Object.entries(body)) {
    if (!(k in allowed)) { fields[k] = 'This setting is not recognised.'; continue; }
    const [value, error] = check(allowed[k], raw);
    if (error) fields[k] = error;
    else out[k] = value ?? '';
  }
  if (Object.keys(fields).length) fail(fields);
  if (out.term_start && out.term_end && out.term_end < out.term_start) fail({ term_end: 'The term must end after it starts.' });
  return out;
}

/** Validate a small public form (contact, newsletter) against simple rules. */
export function validatePublic(body, rules) {
  const out = {};
  const fields = {};
  for (const [k, rule] of Object.entries(rules)) {
    const [value, error] = check(rule, body?.[k]);
    if (error) fields[k] = error;
    else if (rule.required && (value === null || value === '')) fields[k] = 'This field is required.';
    else out[k] = value;
  }
  if (Object.keys(fields).length) fail(fields);
  return out;
}

export const rules = { text, long, EMAIL, PHONE, oneOf };
