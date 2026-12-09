// Building blocks shared by every McCarthy Hill School Mongoose model.
import mongoose from 'mongoose';

export const { Schema } = mongoose;
export const { ObjectId } = Schema.Types;

// ---------- vocabulary (kept identical to the values the app already uses) ----------
export const ROLES = ['admin', 'teacher', 'parent', 'student'];
export const ROLE_PROFILE = { admin: 'SchoolAdmin', teacher: 'Teacher', parent: 'Parent', student: 'Student' };
export const TERMS = ['First Term', 'Second Term', 'Third Term'];
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
export const GENDERS = ['Male', 'Female'];
export const PROGRAMMES = ['Kindergarten', 'Primary', 'Junior High School'];
export const CLASS_LEVELS = [
  'KG 1', 'KG 2', 'Basic 1', 'Basic 2', 'Basic 3', 'Basic 4', 'Basic 5', 'Basic 6', 'JHS 1', 'JHS 2', 'JHS 3',
];
export const RELATIONSHIPS = ['Mother', 'Father', 'Guardian', 'Grandparent', 'Uncle', 'Aunt', 'Sibling', 'Other'];
export const MEAL_TYPES = ['Breakfast', 'Lunch', 'Snack'];
/** Ghanaian basic-school grade bands, the same as the teacher gradebook: 30% class work + 70% exam. */
export const GRADES = [[80, 'A'], [70, 'B'], [60, 'C'], [50, 'D'], [40, 'E'], [0, 'F']];
export const gradeOf = (total) => GRADES.find(([min]) => total >= min)[1];

// ---------- reusable field definitions ----------
const consecutiveYears = (v) => {
  const [a, b] = String(v).split('/').map(Number);
  return b === a + 1;
};
/** "2026/2027" */
export const academicYear = (required = true) => ({
  type: String,
  trim: true,
  required: required ? [true, 'Academic year is required.'] : false,
  validate: [{ validator: (v) => !v || /^\d{4}\/\d{4}$/.test(v), message: 'Use the form 2026/2027.' },
    { validator: (v) => !v || consecutiveYears(v), message: 'The two years must follow each other, e.g. 2026/2027.' }],
});
export const term = (required = true) => ({ type: String, enum: TERMS, required: required ? [true, 'Term is required.'] : false });
/** 24-hour "08:30" */
export const time = { type: String, trim: true, match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Use 24-hour time, e.g. 08:30.'] };
export const phone = (required = false) => ({
  type: String,
  trim: true,
  required: required ? [true, 'Phone number is required.'] : false,
  validate: { validator: (v) => !v || /^\+?[\d\s()-]+$/.test(v) && (v.replace(/\D/g, '').length >= 9 && v.replace(/\D/g, '').length <= 15), message: 'Enter a valid phone number.' },
});
export const email = (required = false) => ({
  type: String,
  trim: true,
  lowercase: true,
  required: required ? [true, 'Email is required.'] : false,
  match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.'],
});
/** Calendar days are stored as midnight UTC so "one record per student per day" indexes work. */
export const startOfDay = (v) => {
  if (v == null || v === '') return v;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};
export const day = (required = true, label = 'Date') => ({ type: Date, set: startOfDay, required: required ? [true, `${label} is required.`] : false });
export const ref = (model, required = false, label = model) => ({ type: ObjectId, ref: model, required: required ? [true, `${label} is required.`] : false });
export const attachment = new Schema({
  name: { type: String, trim: true, required: true },
  url: { type: String, trim: true, required: true },
  mime: String,
  size: { type: Number, min: 0 },
}, { _id: false });

// ---------- schema options ----------
/** JSON uses `id` instead of `_id` and drops `__v`, matching what the React app expects. */
export function options(extra = {}) {
  const transform = (_doc, ret) => {
    if (ret._id) ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return extra.hide ? (extra.hide.forEach((k) => delete ret[k]), ret) : ret;
  };
  const { hide, ...rest } = extra;
  return { timestamps: true, toJSON: { virtuals: true, transform }, toObject: { virtuals: true }, ...rest };
}

/** Register a model once (safe with Vite hot reloads). */
export const model = (name, schema) => mongoose.models[name] || mongoose.model(name, schema);

/** Rejects a list that names the same item twice. */
export const noDuplicates = (key, message) => ({
  validator: (list) => {
    const seen = list.map((x) => String(key ? x[key] : x));
    return new Set(seen).size === seen.length;
  },
  message,
});
