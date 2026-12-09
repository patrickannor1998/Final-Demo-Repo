import { useEffect, useState } from 'react';
import { ACTIVITIES, GALLERY, NOTICES, PROGRAMMES, SCHOOL, TEACHERS } from '../data/siteDefaults';

const FALLBACK = {
  live: false,
  school: SCHOOL,
  content: {},
  notices: NOTICES,
  activities: ACTIVITIES,
  gallery: GALLERY,
  programmes: PROGRAMMES,
  teachers: TEACHERS,
};

let cache = null;

let pending = null;

const listeners = new Set();

const PROGRAMME_ICONS = ['Baby', 'BookOpen', 'GraduationCap'];

function normalise(d) {
  const c = d.content || {};
  const school = {
    ...SCHOOL,
    name: d.settings?.school_name || SCHOOL.name,
    tagline: d.settings?.motto || SCHOOL.tagline,
    location: c.location || SCHOOL.location,
    phone: c.phone || SCHOOL.phone,
    phoneAlt: c.phone_alt || SCHOOL.phoneAlt,
    email: c.email || SCHOOL.email,
    address: c.address || SCHOOL.address,
    hours: c.hours || SCHOOL.hours,
    // only links an admin has entered are shown
    socials: Object.fromEntries(['facebook', 'instagram', 'x', 'youtube', 'whatsapp'].map((k) => [k, c[`social_${k}`] || '']).filter(([, v]) => v)),
  };
  const when = (date) => new Date(`${date}T12:00:00`);
  return {
    live: true,
    school,
    content: c,
    notices: d.notices?.length ? d.notices : NOTICES,
    activities: d.activities?.length
      ? d.activities.map((a) => ({
        ...a,
        day: String(when(a.date).getDate()).padStart(2, '0'),
        month: when(a.date).toLocaleDateString('en-GB', { month: 'short' }),
        icon: a.icon || 'CalendarDays',
        color: a.color || 'blue',
      }))
      : ACTIVITIES,
    gallery: d.gallery?.length ? d.gallery.map((g) => ({ ...g, size: g.size || undefined })) : GALLERY,
    programmes: d.programmes?.length
      ? d.programmes.map((p, i) => ({
        ...p,
        icon: p.icon || PROGRAMME_ICONS[i % 3],
        text: p.description,
        points: (p.points || '').split('|').map((x) => x.trim()).filter(Boolean),
      }))
      : PROGRAMMES,
    teachers: d.teachers?.length
      ? d.teachers.map((t) => {
        const [role, subject] = (t.role_title || '').split(' · ');
        return { name: `${t.title ? `${t.title} ` : ''}${t.name}`, role: role || 'Teacher', subject: subject || t.qualification || '', image: t.photo };
      })
      : TEACHERS,
  };
}

export function loadSite(force = false) {
  if (pending && !force) return pending;
  pending = fetch('/api/public/site')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('unavailable'))))
    .then((d) => { cache = normalise(d); listeners.forEach((l) => l(cache)); return cache; })
    .catch(() => FALLBACK);
  return pending;
}

/** Website data: live from the server when available, otherwise the defaults in data.js. */
export function useSite() {
  const [site, setSite] = useState(cache || FALLBACK);
  useEffect(() => {
    listeners.add(setSite);
    if (cache) setSite(cache); else loadSite();
    return () => listeners.delete(setSite);
  }, []);
  return site;
}

/** POST to a public endpoint (admissions, contact). */
export async function postPublic(path, body) {
  const res = await fetch(`/api/public/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.fields ? Object.values(data.fields).join(' ') : data.error || 'Sorry, we could not send this right now. Please call the school office.');
    err.fields = data.fields;
    throw err;
  }
  return data;
}
