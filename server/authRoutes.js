// Sign-in, sign-out, passwords, parent self-registration and account management rules.
//
// Who can register:
//   parents   - themselves, with a one-time sign-up code from the school office plus the phone
//               number the school holds for them (so a pupil cannot open a parent account);
//   students, teachers - accounts are created by the school (temporary password, changed at first sign-in);
//   admins    - only by a full administrator.
import crypto from 'node:crypto';
import { HttpError, adminCan, isFullAdmin, normalisePermissions } from './access.js';
import {
  ROLES, assertPassword, clearFailures, hashPassword, issueToken, recordFailure, revokeAllTokens, revokeToken,
  tooManyAttempts, verifyPassword,
} from './auth.js';
import { all, get, insert, run, transaction } from './db.js';
import { requireAdmin, requireAuth } from './middleware.js';

// ---------- small validators ----------
const str = (v) => (typeof v === 'string' ? v.trim() : '');
const digits = (v) => String(v || '').replace(/\D/g, '');
const last9 = (v) => digits(v).slice(-9);
const USERNAME = /^[a-z0-9][a-z0-9._-]{2,39}$/;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
const invalid = (fields) => new HttpError(400, Object.values(fields)[0], 'VALIDATION', fields);
const now = () => new Date().toISOString().replace('T', ' ').slice(0, 19);

/** The account fields the browser may see. */
export const publicUser = ({ password_hash, token_version, ...u }) => ({
  ...u,
  permissions: u.role === 'admin' ? String(u.permissions || '').split(',').filter(Boolean) : [],
});

function usernameProblem(username, exceptId) {
  if (!USERNAME.test(username)) return 'Use 3–40 lower-case letters, numbers, dots, dashes or underscores, starting with a letter or number.';
  if (get('SELECT 1 FROM users WHERE username = ? AND id != ?', username, exceptId || 0)) return 'That username is already taken.';
  return null;
}
function emailProblem(email, exceptId) {
  if (!email) return null;
  if (email.length > 254 || !EMAIL.test(email)) return 'Enter a valid email address.';
  if (get('SELECT 1 FROM users WHERE email = ? COLLATE NOCASE AND id != ?', email, exceptId || 0)) return 'Another account already uses this email.';
  return null;
}

/** Find the account someone is signing in with: username, email, student number or a parent's phone. */
function findLoginUser(identifier) {
  const byUsername = get('SELECT * FROM users WHERE username = ?', identifier.toLowerCase());
  if (byUsername) return byUsername;
  if (identifier.includes('@')) {
    const rows = all('SELECT * FROM users WHERE email = ? COLLATE NOCASE', identifier);
    return rows.length === 1 ? rows[0] : null; // a shared email is ambiguous: ask for the username
  }
  if (/^ST\//i.test(identifier)) {
    const s = get('SELECT id FROM students WHERE student_no = ? COLLATE NOCASE', identifier);
    return s ? get("SELECT * FROM users WHERE role = 'student' AND ref_id = ?", s.id) : null;
  }
  const d = digits(identifier);
  if (d.length >= 9 && d.length <= 15 && /^[\d\s+()-]+$/.test(identifier)) {
    const parents = all('SELECT id, phone FROM parents').filter((p) => last9(p.phone) === d.slice(-9));
    if (parents.length !== 1) return null;
    return get("SELECT * FROM users WHERE role = 'parent' AND ref_id = ?", parents[0].id);
  }
  return null;
}

// ---------- parent sign-up codes ----------
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
const INVITE_DAYS = 14;
const hashCode = (code) => crypto.createHash('sha256').update(code.replace(/[^A-Z0-9]/gi, '').toUpperCase()).digest('hex');
function newInviteCode() {
  let c = '';
  for (let i = 0; i < 8; i++) c += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
  return `${c.slice(0, 4)}-${c.slice(4)}`;
}

export function registerAuthRoutes(app, { wrap }) {
  // ---------- sign in ----------
  app.post('/auth/login', wrap(async (req) => {
    const b = req.body || {};
    const identifier = str(b.username);
    const password = typeof b.password === 'string' ? b.password : '';
    const fields = {};
    if (!identifier) fields.username = 'Enter your username.';
    if (!password) fields.password = 'Enter your password.';
    if (Object.keys(fields).length) throw invalid(fields);
    if (b.role !== undefined && !ROLES.includes(b.role)) throw new HttpError(400, 'Unknown portal.', 'VALIDATION');

    const key = `login|${req.ip}|${identifier.toLowerCase()}`;
    const ipKey = `login|${req.ip}`;
    if (tooManyAttempts(key) || tooManyAttempts(ipKey, 30)) {
      throw new HttpError(429, 'Too many failed attempts. Please wait 10 minutes and try again.', 'RATE_LIMITED');
    }
    const user = identifier.length <= 120 ? findLoginUser(identifier) : null;
    const { ok, needsRehash } = await verifyPassword(password, user?.password_hash);
    if (!user || !ok) {
      recordFailure(key);
      recordFailure(ipKey);
      throw new HttpError(401, 'Incorrect username or password.', 'BAD_CREDENTIALS');
    }
    if (b.role && user.role !== b.role) {
      recordFailure(key);
      throw new HttpError(403, `This is a ${user.role} account. Please use the ${user.role} sign-in page.`, 'WRONG_PORTAL');
    }
    if (!user.active) throw new HttpError(403, 'This account has been disabled. Please contact the school office.', 'ACCOUNT_DISABLED');
    clearFailures(key);
    if (needsRehash) run('UPDATE users SET password_hash = ? WHERE id = ?', await hashPassword(password), user.id);
    run("UPDATE users SET last_login = datetime('now') WHERE id = ?", user.id);
    return { ...issueToken(user, b.remember === true), user: publicUser(user) };
  }));

  // ---------- sign out ----------
  app.post('/auth/logout', wrap((req) => {
    if (req.auth) revokeToken(req.auth); // works even with an expired or missing token
    return { ok: true };
  }));
  app.post('/auth/logout-all', requireAuth, wrap((req) => {
    revokeAllTokens(req.user.id);
    return { ok: true };
  }));

  // ---------- change own password ----------
  app.post('/auth/password', requireAuth, wrap(async (req) => {
    const b = req.body || {};
    const current = typeof b.current === 'string' ? b.current : '';
    const next = typeof b.next === 'string' ? b.next : '';
    if (!current) throw invalid({ current: 'Enter your current password.' });
    if (b.confirm !== undefined && b.confirm !== next) throw invalid({ confirm: 'The new passwords do not match.' });
    const key = `password|${req.user.id}`;
    if (tooManyAttempts(key, 5)) throw new HttpError(429, 'Too many attempts. Please wait 10 minutes and try again.', 'RATE_LIMITED');
    const u = get('SELECT * FROM users WHERE id = ?', req.user.id);
    if (!(await verifyPassword(current, u.password_hash)).ok) {
      recordFailure(key);
      throw invalid({ current: 'Your current password is incorrect.' });
    }
    assertPassword(next, u);
    if (next === current) throw invalid({ next: 'Choose a password different from your current one.' });
    clearFailures(key);
    run(
      "UPDATE users SET password_hash = ?, must_change_password = 0, token_version = token_version + 1, password_changed_at = datetime('now') WHERE id = ?",
      await hashPassword(next), u.id,
    );
    revokeToken(req.auth);
    // Every other device is now signed out; this one gets a fresh token.
    const fresh = get('SELECT * FROM users WHERE id = ?', u.id);
    return { ok: true, ...issueToken(fresh, req.auth.rem === 1), user: publicUser(fresh) };
  }));

  // ---------- parent self-registration ----------
  app.post('/auth/register', wrap(async (req, res) => {
    const b = req.body || {};
    const ipKey = `register|${req.ip}`;
    if (tooManyAttempts(ipKey, 10)) throw new HttpError(429, 'Too many attempts. Please wait 10 minutes and try again.', 'RATE_LIMITED');
    const code = str(b.code).toUpperCase();
    const phone = str(b.phone);
    const username = str(b.username).toLowerCase();
    const email = str(b.email).toLowerCase() || null;
    const password = typeof b.password === 'string' ? b.password : '';

    const fields = {};
    if (!/^[A-Z0-9]{4}-?[A-Z0-9]{4}$/.test(code)) fields.code = 'Enter the 8-character sign-up code from the school office, e.g. K7QP-4XZM.';
    if (digits(phone).length < 9 || digits(phone).length > 15) fields.phone = 'Enter the phone number the school has for you.';
    if (!USERNAME.test(username)) fields.username = usernameProblem(username);
    if (email && !EMAIL.test(email)) fields.email = 'Enter a valid email address.';
    if (b.confirm !== undefined && b.confirm !== password) fields.confirm = 'The passwords do not match.';
    if (Object.keys(fields).length) throw invalid(fields);

    const invite = get('SELECT * FROM parent_invites WHERE code_hash = ?', hashCode(code));
    const parent = invite && get('SELECT * FROM parents WHERE id = ?', invite.parent_id);
    const usable = invite && !invite.used_at && invite.expires_at > new Date().toISOString();
    if (!usable || !parent || last9(parent.phone) !== last9(phone)) {
      recordFailure(ipKey);
      throw new HttpError(400, 'That code and phone number do not match our records, or the code has expired. Please check them or ask the school office for a new code.', 'INVITE_INVALID');
    }
    if (get("SELECT 1 FROM users WHERE role = 'parent' AND ref_id = ?", parent.id)) {
      throw new HttpError(409, 'An account already exists for you. Sign in, or ask the school office to reset your password.', 'ACCOUNT_EXISTS');
    }
    // Only someone holding a valid code learns whether a username or email is taken.
    const taken = {};
    const uProblem = usernameProblem(username);
    if (uProblem) taken.username = uProblem;
    const eProblem = emailProblem(email);
    if (eProblem) taken.email = eProblem;
    if (Object.keys(taken).length) throw new HttpError(409, Object.values(taken)[0], 'VALIDATION', taken);
    assertPassword(password, { username, email, name: parent.name });

    const hash = await hashPassword(password);
    let user;
    transaction(() => {
      const id = insert('users', {
        role: 'parent', username, email, name: [parent.title, parent.name].filter(Boolean).join(' '), password_hash: hash,
        ref_id: parent.id, permissions: '', active: 1, last_login: now(), password_changed_at: now(),
      });
      run('UPDATE parent_invites SET used_at = ? WHERE id = ?', now(), invite.id);
      user = get('SELECT * FROM users WHERE id = ?', id);
    });
    clearFailures(ipKey);
    res.status(201);
    return { ...issueToken(user, false), user: publicUser(user) };
  }));

  // ---------- sign-up codes, issued by the school office ----------
  app.post('/parents/:id/invite', requireAuth, requireAdmin('students'), wrap((req) => {
    const parent = get('SELECT id, name, phone FROM parents WHERE id = ?', req.params.id);
    if (!parent) throw new HttpError(404, 'Parent not found.');
    if (digits(parent.phone).length < 9) throw new HttpError(400, 'Add this parent’s phone number first: they need it to sign up.', 'VALIDATION');
    if (get("SELECT 1 FROM users WHERE role = 'parent' AND ref_id = ?", parent.id)) {
      throw new HttpError(409, 'This parent already has an account. Reset their password from Users & permissions instead.', 'ACCOUNT_EXISTS');
    }
    let code;
    do code = newInviteCode(); while (get('SELECT 1 FROM parent_invites WHERE code_hash = ?', hashCode(code)));
    const expiresAt = new Date(Date.now() + INVITE_DAYS * 864e5).toISOString();
    transaction(() => {
      run('DELETE FROM parent_invites WHERE parent_id = ? AND used_at IS NULL', parent.id); // older codes stop working
      insert('parent_invites', { parent_id: parent.id, code_hash: hashCode(code), expires_at: expiresAt, created_by: req.user.name, created_at: now() });
    });
    return { code, expiresAt, parent: parent.name };
  }));
}

// ---------- account management (used by /r/users) ----------
const PROFILE_TABLE = { teacher: 'teachers', parent: 'parents', student: 'students' };
const MANAGE_AREA = { teacher: 'staff', parent: 'students', student: 'students' };

function assertCanManage(actor, role) {
  if (role === 'admin') {
    if (!isFullAdmin(actor)) throw new HttpError(403, 'Only a full administrator can manage administrator accounts.', 'FORBIDDEN');
  } else if (!adminCan(actor, 'users') && !adminCan(actor, MANAGE_AREA[role])) {
    throw new HttpError(403, 'Your administrator account cannot manage these accounts.', 'FORBIDDEN');
  }
}
const otherFullAdmins = (id) => get("SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND active = 1 AND permissions = 'all' AND id != ?", id).n;

/**
 * Validate an account create (existing = null) or update. Returns { data, revoke } where `revoke`
 * means the user's current sign-ins must end (their password was reset).
 */
export async function prepareUserWrite(actor, body, existing = null) {
  const creating = !existing;
  const role = body.role ?? existing?.role;
  if (!ROLES.includes(role)) throw invalid({ role: 'Choose a role.' });
  assertCanManage(actor, role);
  if (existing && existing.role !== role) assertCanManage(actor, existing.role);

  const self = existing && existing.id === actor.id;
  const data = {};
  const fields = {};
  const has = (k) => body[k] !== undefined;

  if (creating || has('name')) {
    const name = str(body.name);
    if (name.length < 2 || name.length > 120) fields.name = 'Enter a name of 2–120 characters.';
    data.name = name;
  }
  if (creating || has('username')) {
    const username = str(body.username).toLowerCase();
    const p = usernameProblem(username, existing?.id);
    if (p) fields.username = p;
    data.username = username;
  }
  if (has('email')) {
    const email = str(body.email).toLowerCase() || null;
    const p = emailProblem(email, existing?.id);
    if (p) fields.email = p;
    data.email = email;
  }
  if (creating || has('role')) data.role = role;

  if (role === 'admin') {
    data.ref_id = null;
    if (creating || has('permissions')) {
      if (self && normalisePermissions(body.permissions) !== existing.permissions) throw new HttpError(400, 'You cannot change your own permissions.', 'VALIDATION');
      data.permissions = normalisePermissions(body.permissions ?? (creating ? null : existing.permissions));
    }
  } else {
    data.permissions = '';
    if (creating || has('ref_id') || existing.role !== role) {
      const refId = Number(body.ref_id ?? existing?.ref_id);
      if (!refId || !get(`SELECT 1 FROM ${PROFILE_TABLE[role]} WHERE id = ?`, refId)) fields.ref_id = 'Choose the person this account belongs to.';
      else if (get('SELECT 1 FROM users WHERE role = ? AND ref_id = ? AND id != ?', role, refId, existing?.id || 0)) fields.ref_id = 'This person already has an account.';
      data.ref_id = refId;
    }
  }

  if (has('active')) data.active = body.active === true || Number(body.active) === 1 ? 1 : 0;
  if (self && (data.active === 0 || role !== 'admin')) throw new HttpError(400, 'You cannot disable or demote your own account.', 'VALIDATION');

  let revoke = false;
  const password = typeof body.password === 'string' ? body.password : '';
  if (password) {
    assertPassword(password, { username: data.username ?? existing?.username, name: data.name ?? existing?.name, email: data.email ?? existing?.email });
    data.password_hash = await hashPassword(password);
    data.must_change_password = self ? 0 : 1; // a password set by someone else is temporary
    data.password_changed_at = now();
    revoke = !creating;
  } else if (creating) {
    fields.password = 'Set a temporary password.';
  } else if (has('must_change_password')) {
    data.must_change_password = Number(body.must_change_password) ? 1 : 0;
  }
  if (Object.keys(fields).length) throw invalid(fields);

  // Never leave the school without an active full administrator.
  if (existing && existing.role === 'admin' && existing.permissions === 'all') {
    const stillFull = (data.role ?? 'admin') === 'admin' && (data.permissions ?? 'all') === 'all' && (data.active ?? existing.active) === 1;
    if (!stillFull && !otherFullAdmins(existing.id)) throw new HttpError(400, 'This is the only full administrator. Create another one first.', 'VALIDATION');
  }
  return { data, revoke };
}

/** Checks before an account is deleted. */
export function assertCanDeleteUser(actor, existing) {
  assertCanManage(actor, existing.role);
  if (existing.id === actor.id) throw new HttpError(400, 'You cannot delete your own account.', 'VALIDATION');
  if (existing.role === 'admin' && existing.permissions === 'all' && !otherFullAdmins(existing.id)) {
    throw new HttpError(400, 'This is the only full administrator. Create another one first.', 'VALIDATION');
  }
}

export { revokeAllTokens };
