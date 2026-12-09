// Express middleware for authentication and authorisation.
//
//   authenticate         reads "Authorization: Bearer <jwt>" on every request (never rejects by itself)
//   requireAuth          401 unless signed in; 403 until a temporary password has been changed
//   requireRole(...)     403 unless the user has one of the roles
//   requireAdmin(area?)  403 unless the user is an administrator allowed to use that admin area
//
// Record-level rules (a parent's own children, a teacher's own classes…) live in access.js.
import { ADMIN_AREAS, HttpError, adminCan, buildContext } from './access.js';
import { verifyToken } from './auth.js';

export { ADMIN_AREAS, adminCan, isFullAdmin, normalisePermissions, permissionsOf } from './access.js';

export function authenticate(req, _res, next) {
  req.user = null;
  req.auth = null;
  const header = req.headers.authorization;
  if (!header) return next();
  const m = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(header);
  if (!m) {
    req.authError = new HttpError(401, 'Please sign in again.', 'SESSION_INVALID');
    return next();
  }
  try {
    const { user, claims } = verifyToken(m[1]);
    req.user = user;
    req.auth = claims;
  } catch (e) {
    req.authError = e; // public routes still work; protected ones report why
  }
  next();
}

// While a temporary password is in force, only these routes may be used.
const DURING_PASSWORD_CHANGE = new Set(['/auth/me', '/auth/password', '/auth/logout', '/auth/logout-all']);

export function requireAuth(req, _res, next) {
  if (!req.user) return next(req.authError || new HttpError(401, 'Please sign in to continue.', 'AUTH_REQUIRED'));
  if (req.user.must_change_password && !DURING_PASSWORD_CHANGE.has(req.path)) {
    return next(new HttpError(403, 'Please choose a new password before continuing.', 'PASSWORD_CHANGE_REQUIRED'));
  }
  req.ctx = buildContext(req.user);
  next();
}

const ROLE_NAMES = { admin: 'school administrators', teacher: 'teachers', parent: 'parents', student: 'students' };
export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, 'Please sign in to continue.', 'AUTH_REQUIRED'));
  if (!roles.includes(req.user.role)) return next(new HttpError(403, `Only ${roles.map((r) => ROLE_NAMES[r]).join(' and ')} can do this.`, 'FORBIDDEN'));
  next();
};

export const requireAdmin = (area = null) => (req, _res, next) => {
  if (req.user?.role !== 'admin') return next(new HttpError(403, 'Only school administrators can do this.', 'FORBIDDEN'));
  if (!adminCan(req.user, area)) {
    return next(new HttpError(403, `Your administrator account does not include ${ADMIN_AREAS[area] || area}.`, 'FORBIDDEN'));
  }
  next();
};
