// Tiny client for the McCarthy Hill School API.

const TOKEN_KEY = 'schooltrack_token';

const ROLE_KEY = 'schooltrack_role';

export const session = {
  get token() { return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY); },
  get role() { return localStorage.getItem(ROLE_KEY) || sessionStorage.getItem(ROLE_KEY) || 'parent'; },
  save(token, role, remember) {
    const store = remember ? localStorage : sessionStorage;
    [localStorage, sessionStorage].forEach((s) => { s.removeItem(TOKEN_KEY); s.removeItem(ROLE_KEY); });
    localStorage.removeItem('schooltrack_child');
    store.setItem(TOKEN_KEY, token);
    store.setItem(ROLE_KEY, role);
  },
  clear() {
    [localStorage, sessionStorage].forEach((s) => s.removeItem(TOKEN_KEY));
  },
  /** Replace the token after a password change, keeping where it was stored. */
  replace(token) {
    const store = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
    store.setItem(TOKEN_KEY, token);
  },
};

const qs = (params = {}) => {
  const p = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return p.length ? `?${new URLSearchParams(p)}` : '';
};

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (session.token) headers.Authorization = `Bearer ${session.token}`;
  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Cannot reach the McCarthy Hill School server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && session.token && !path.startsWith('/auth/')) {
    session.clear();
    window.dispatchEvent(new CustomEvent('schooltrack:signed-out', { detail: data.error }));
  }
  if (res.status === 403 && data.code === 'PASSWORD_CHANGE_REQUIRED') {
    window.dispatchEvent(new Event('schooltrack:password-required'));
  }
  if (!res.ok) {
    // err.fields = { fieldName: message } for forms; err.code = the server's reason
    throw Object.assign(new Error(data.error || 'Something went wrong.'), { status: res.status, code: data.code, fields: data.fields || {} });
  }
  return data;
}

export const list = (resource, params) => api(`/r/${resource}${qs(params)}`);

export const create = (resource, body) => api(`/r/${resource}`, { method: 'POST', body });

export const save = (resource, id, body) => api(`/r/${resource}/${id}`, { method: 'PUT', body });

export const remove = (resource, id) => api(`/r/${resource}/${id}`, { method: 'DELETE' });
