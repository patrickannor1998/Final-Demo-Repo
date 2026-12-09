// A sign-in account. Every person who can log in has exactly one User, which points at
// their role profile (SchoolAdmin, Teacher, Parent or Student) through `profile`.
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { ROLES, ROLE_PROFILE, Schema, email, model, options } from './shared.js';

const BCRYPT_ROUNDS = 12;
export const MIN_PASSWORD = 8;

const userSchema = new Schema({
  role: { type: String, enum: ROLES, required: [true, 'Role is required.'], index: true },
  username: {
    type: String, required: [true, 'Username is required.'], trim: true, lowercase: true, unique: true,
    match: [/^[a-z0-9._-]{3,40}$/, 'Usernames use 3–40 letters, numbers, dots, dashes or underscores.'],
  },
  email: { ...email(), index: true },
  name: { type: String, required: [true, 'Name is required.'], trim: true, maxlength: 120 },
  passwordHash: { type: String, required: true, select: false },
  /** The role profile this account belongs to. */
  profile: { type: Schema.Types.ObjectId, refPath: 'profileModel' },
  profileModel: { type: String, enum: Object.values(ROLE_PROFILE) },
  active: { type: Boolean, default: true },
  lastLoginAt: Date,
  /** Raised on password change or "sign out everywhere": JWTs carrying an older version are refused. */
  tokenVersion: { type: Number, default: 0, select: false },
}, options({ hide: ['passwordHash', 'tokenVersion'] }));

userSchema.index({ role: 1, profile: 1 }, { unique: true, partialFilterExpression: { profile: { $type: 'objectId' } } });

userSchema.pre('validate', function linkProfileModel(next) {
  if (this.profile) this.profileModel = ROLE_PROFILE[this.role];
  else this.profileModel = undefined;
  next();
});

/** Hash and store a new password (bcrypt). Also invalidates existing tokens. */
userSchema.methods.setPassword = async function setPassword(plain) {
  if (typeof plain !== 'string' || plain.length < MIN_PASSWORD) {
    throw Object.assign(new Error(`Passwords need at least ${MIN_PASSWORD} characters.`), { status: 400 });
  }
  this.passwordHash = await bcrypt.hash(plain, BCRYPT_ROUNDS);
  if (!this.isNew) this.tokenVersion = (this.tokenVersion || 0) + 1;
};

/**
 * Check a password. Also accepts the `scrypt$salt$hash` format used by the current SQLite
 * database, so migrated accounts keep working; `needsRehash` tells the caller to upgrade it.
 * The document must be loaded with `.select('+passwordHash')`.
 */
userSchema.methods.verifyPassword = async function verifyPassword(plain) {
  const stored = this.passwordHash;
  if (!stored || typeof plain !== 'string') return { ok: false };
  if (stored.startsWith('scrypt$')) {
    const [, salt, hash] = stored.split('$');
    const test = crypto.scryptSync(plain, salt, 64);
    const known = Buffer.from(hash, 'hex');
    const ok = known.length === test.length && crypto.timingSafeEqual(known, test);
    return { ok, needsRehash: ok };
  }
  return { ok: await bcrypt.compare(plain, stored), needsRehash: false };
};

/** Find an active account by username or email, including the password hash, for sign-in. */
userSchema.statics.findForLogin = function findForLogin(identifier, role) {
  const id = String(identifier || '').trim().toLowerCase();
  const query = { active: true, $or: [{ username: id }, { email: id }] };
  if (role) query.role = role;
  return this.findOne(query).select('+passwordHash +tokenVersion');
};

export default model('User', userSchema);
