// Authentication: password hashing (bcrypt), password policy, JWT sign-in tokens and attempt limits.
//
// A JWT alone cannot be withdrawn, so every request also checks the database:
//  - the account still exists, is active and still has the role in the token;
//  - the token's version (`tv`) matches users.token_version, which is raised when the password
//    changes, an administrator resets it, or the user signs out everywhere;
//  - the token's id (`jti`) is not in revoked_tokens, which is where logout puts it.
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { HttpError } from './access.js';
import { get, run } from './db.js';

export const ROLES = ['admin', 'teacher', 'parent', 'student'];

// ---------- passwords ----------
export const PASSWORD_MIN = 8;
const PASSWORD_MAX_BYTES = 72; // bcrypt ignores anything longer
const COMMON = new Set([
  'password', 'password1', 'password12', 'password123', 'passw0rd', '12345678', '123456789', '1234567890', 'qwerty123',
  'qwertyuiop', 'iloveyou1', 'admin123', 'admin1234', 'welcome1', 'welcome123', 'letmein1', 'abc12345', 'abcd1234',
  'football1', 'monkey123', 'school123', 'schooltrack', 'schooltrack1', 'ghana123', 'accra123', 'teacher1', 'student1', 'parent123',
]);

/** Why a new password is not acceptable, or null when it is. */
export function passwordProblem(password, who = {}) {
  if (typeof password !== 'string' || password.length < PASSWORD_MIN) return `Passwords need at least ${PASSWORD_MIN} characters.`;
  if (Buffer.byteLength(password) > PASSWORD_MAX_BYTES) return `Passwords can be at most ${PASSWORD_MAX_BYTES} characters.`;
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Use at least one letter and one number.';
  const low = password.toLowerCase();
  if (COMMON.has(low) || /^(.)\1+$/.test(password)) return 'That password is too easy to guess. Choose another.';
  const personal = [who.username, String(who.email || '').split('@')[0], ...String(who.name || '').replace(/[.,]/g, ' ').split(/\s+/)]
    .filter((p) => p && p.length >= 3 && !/^(mr|mrs|ms|miss|dr|rev)$/i.test(p))
    .map((p) => p.toLowerCase());
  if (personal.some((p) => low.includes(p))) return 'Do not use your name or username in your password.';
  return null;
}
export function assertPassword(password, who) {
  const problem = passwordProblem(password, who);
  if (problem) throw new HttpError(400, problem, 'WEAK_PASSWORD', { password: problem });
}

export const hashPassword = (password) => bcrypt.hash(password, config.bcryptRounds);
/** Synchronous version, only for seeding demo data at start-up. */
export const hashPasswordSync = (password) => bcrypt.hashSync(password, config.bcryptRounds);

// Compared against when the account does not exist, so a missing username takes as long as a wrong password.
let dummyHash;
const dummy = () => (dummyHash ??= bcrypt.hash(crypto.randomBytes(16).toString('hex'), config.bcryptRounds));

/**
 * Check a password against a stored hash. Accepts bcrypt and the older `scrypt$salt$hash`
 * format; `needsRehash` asks the caller to upgrade an old hash to bcrypt.
 */
export async function verifyPassword(password, stored) {
  if (typeof password !== 'string' || !password || Buffer.byteLength(password) > 1024) {
    await bcrypt.compare('x', await dummy());
    return { ok: false };
  }
  if (typeof stored === 'string' && stored.startsWith('scrypt$')) {
    const [, salt, hash] = stored.split('$');
    const test = crypto.scryptSync(password, salt, 64);
    const known = Buffer.from(hash || '', 'hex');
    const ok = known.length === test.length && crypto.timingSafeEqual(known, test);
    return { ok, needsRehash: ok };
  }
  if (typeof stored !== 'string' || !stored.startsWith('$2')) {
    await bcrypt.compare(password, await dummy());
    return { ok: false };
  }
  return { ok: await bcrypt.compare(password, stored), needsRehash: false };
}

// ---------- tokens ----------
const { secret, issuer, audience } = config.jwt;
const VERIFY = { algorithms: ['HS256'], issuer, audience };

/** Sign a JWT for this user. `remember` gives the longer lifetime. */
export function issueToken(user, remember = false) {
  const token = jwt.sign({ role: user.role, tv: user.token_version || 0, rem: remember ? 1 : 0 }, secret, {
    algorithm: 'HS256', subject: String(user.id), issuer, audience, jwtid: crypto.randomUUID(),
    expiresIn: remember ? config.jwt.rememberExpiresIn : config.jwt.expiresIn,
  });
  return { token, expiresAt: new Date(jwt.decode(token).exp * 1000).toISOString() };
}

const USER_COLUMNS = 'id, role, username, email, name, ref_id, permissions, active, token_version, must_change_password, last_login';
const expired = () => new HttpError(401, 'Your session has expired. Please sign in again.', 'SESSION_EXPIRED');
const invalid = () => new HttpError(401, 'Please sign in again.', 'SESSION_INVALID');

/** Verify a JWT and load its user. Throws a 401 HttpError when the token cannot be used. */
export function verifyToken(token) {
  let claims;
  try {
    claims = jwt.verify(token, secret, VERIFY);
  } catch (e) {
    throw e.name === 'TokenExpiredError' ? expired() : invalid();
  }
  if (!claims.jti || !claims.sub || get('SELECT 1 FROM revoked_tokens WHERE jti = ?', claims.jti)) throw invalid();
  const user = get(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, Number(claims.sub));
  if (!user || user.role !== claims.role || user.token_version !== claims.tv) throw invalid();
  if (!user.active) throw new HttpError(401, 'This account has been disabled. Please contact the school office.', 'ACCOUNT_DISABLED');
  return { user, claims };
}

/** Withdraw one token (logout). Kept only until it would have expired anyway. */
export function revokeToken(claims) {
  if (!claims?.jti) return;
  run('INSERT OR IGNORE INTO revoked_tokens (jti, expires_at) VALUES (?, ?)', claims.jti, new Date(claims.exp * 1000).toISOString());
  run('DELETE FROM revoked_tokens WHERE expires_at < ?', new Date().toISOString());
}

/** Withdraw every token this user holds (password change, reset, "sign out everywhere"). */
export function revokeAllTokens(userId) {
  run('UPDATE users SET token_version = token_version + 1 WHERE id = ?', userId);
}

// ---------- attempt limits (in memory, per server process) ----------
const attempts = new Map();
const WINDOW = 10 * 60e3;
/** True when `key` has failed `max` times in the last 10 minutes. */
export function tooManyAttempts(key, max = 8) {
  const now = Date.now();
  const list = (attempts.get(key) || []).filter((t) => now - t < WINDOW);
  if (list.length) attempts.set(key, list); else attempts.delete(key);
  return list.length >= max;
}
export function recordFailure(key) {
  attempts.set(key, [...(attempts.get(key) || []), Date.now()]);
}
export function clearFailures(key) {
  attempts.delete(key);
}
