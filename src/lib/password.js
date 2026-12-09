// The same password rules the server enforces (server/auth.js), for live hints in forms.
// The server always checks again: these are only there to help people choose.

export const PASSWORD_MIN = 8;

/** Rules with a pass/fail for each, for a checklist under the password field. */
export function passwordChecks(password = '', who = {}) {
  const low = password.toLowerCase();
  const personal = [who.username, String(who.email || '').split('@')[0], ...String(who.name || '').replace(/[.,]/g, ' ').split(/\s+/)]
    .filter((p) => p && p.length >= 3 && !/^(mr|mrs|ms|miss|dr|rev)$/i.test(p))
    .map((p) => p.toLowerCase());
  return [
    { label: `At least ${PASSWORD_MIN} characters`, message: `Use at least ${PASSWORD_MIN} characters (at most 72).`, ok: password.length >= PASSWORD_MIN && new TextEncoder().encode(password).length <= 72 },
    { label: 'A letter and a number', message: 'Use at least one letter and one number.', ok: /[A-Za-z]/.test(password) && /\d/.test(password) },
    { label: 'Not your name or username', message: 'Do not use your name or username in your password.', ok: password.length > 0 && !personal.some((p) => low.includes(p)) },
  ];
}

/** First problem with a password, or '' when it meets the rules. */
export function passwordProblem(password, who) {
  const failed = passwordChecks(password, who).find((c) => !c.ok);
  return failed ? failed.message : '';
}
