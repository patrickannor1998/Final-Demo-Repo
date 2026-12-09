// Addresses used by website links and buttons.
import { session } from '../services/api';

/** Sign-in page for a role, or straight to the portal if already signed in as that role. */
export const loginHref = (role) => (session.token && session.role === role ? '/portal' : `/login/${role}`);

/** Online application, optionally with a programme already chosen. */
export const admissionHref = (programme) => `/admission${programme ? `?programme=${encodeURIComponent(programme)}` : ''}`;

/** Anchor name for a heading or card, e.g. "Junior High School" → "junior-high-school". */
export const slug = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
