// Online admission applications: public submission with documents, status checks by reference,
// and the administrator's review, decision and enrolment tools.
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { all, get, run, insert, update, transaction, newAdmissionReference, UPLOAD_DIR } from './db.js';
import { tooManyAttempts, recordFailure } from './auth.js';
import { HttpError } from './access.js';
import { onCreated } from './notify.js';

export const ADMISSION_STATUSES = ['Pending', 'Under Review', 'Assessment Scheduled', 'Approved', 'Waitlisted', 'Rejected', 'Enrolled'];
const DECISIONS = ADMISSION_STATUSES.filter((s) => s !== 'Enrolled'); // enrolment has its own action

/** What each status means for the family (shown on the public status page). */
const PUBLIC_TEXT = {
  Pending: 'We have received your application. The admissions office will review it shortly.',
  'Under Review': 'The admissions office is reviewing your application and documents.',
  'Assessment Scheduled': 'Your child has been invited for an entrance assessment and a short visit with the head teacher.',
  Approved: 'Congratulations! A place has been offered. The school will contact you about fees, uniforms and the start date.',
  Waitlisted: 'The class is currently full. Your child is on the waiting list and we will contact you if a place becomes available.',
  Rejected: 'We are unable to offer a place at this time. Please contact the admissions office if you have any questions.',
  Enrolled: 'Your child is now enrolled at the school. Welcome to the family!',
};

export const DOCUMENT_TYPES = [
  { kind: 'birth_certificate', label: 'Birth certificate', required: true },
  { kind: 'passport_photo', label: 'Passport photograph', required: true },
  { kind: 'school_report', label: 'Last school report', required: false },
  { kind: 'health_record', label: 'Immunisation / health card', required: false },
];
const DOC_LABEL = Object.fromEntries(DOCUMENT_TYPES.map((d) => [d.kind, d.label]));
const MAX_FILE = 2 * 1024 * 1024;

/** Detect the real file type from its first bytes (never trust the browser's label). */
function sniff(buf) {
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return { mime: 'application/pdf', ext: 'pdf' };
  if (buf[0] === 0x89 && buf.subarray(1, 4).toString('latin1') === 'PNG') return { mime: 'image/png', ext: 'png' };
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return { mime: 'image/webp', ext: 'webp' };
  return null;
}

function decodeDocument(doc) {
  const label = DOC_LABEL[doc?.kind];
  if (!label) throw new HttpError(400, 'Unknown document type.');
  const m = /^data:[\w.+/-]*;base64,([A-Za-z0-9+/=\s]+)$/.exec(String(doc.data || ''));
  if (!m) throw new HttpError(400, `The ${label.toLowerCase()} could not be read. Please choose the file again.`);
  const buf = Buffer.from(m[1], 'base64');
  if (!buf.length) throw new HttpError(400, `The ${label.toLowerCase()} file is empty.`);
  if (buf.length > MAX_FILE) throw new HttpError(400, `The ${label.toLowerCase()} is larger than 2 MB.`);
  const type = sniff(buf);
  if (!type) throw new HttpError(400, `The ${label.toLowerCase()} must be a PDF, JPG, PNG or WEBP file.`);
  const name = String(doc.name || label).replace(/[^\w .()-]/g, '_').slice(0, 120);
  return { kind: doc.kind, label, buf, ...type, name };
}

const dirFor = (admissionId) => path.join(UPLOAD_DIR, 'admissions', String(Number(admissionId)));
export function removeAdmissionFiles(admissionId) {
  fs.rmSync(dirFor(admissionId), { recursive: true, force: true });
}

const text = (v, max = 200) => (v == null ? null : String(v).trim().slice(0, max) || null);
const digits = (v) => String(v || '').replace(/\D/g, '');
/** Phone numbers match on their last nine digits (+233 24 … and 024 … are the same number). */
const samePhone = (a, b) => digits(a).length >= 9 && digits(a).slice(-9) === digits(b).slice(-9);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const now = () => new Date().toISOString().replace('T', ' ').slice(0, 19);

function admissionYear() {
  const y = get("SELECT value FROM settings WHERE key = 'academic_year'")?.value || '';
  const m = /^(\d{4})\/(\d{4})$/.exec(y);
  return m ? `${Number(m[1]) + 1}/${Number(m[2]) + 1}` : y;
}

/** Classes open for application, with the programme and typical entry age. */
function classOptions() {
  return all(`SELECT c.id, c.name, p.name AS programme FROM classes c LEFT JOIN programmes p ON p.id = c.programme_id ORDER BY c.id`)
    .map((c, i) => ({ ...c, age: i + 4 })); // KG 1 starts at about 4 years old, one year per class after that
}

function history(admissionId, { includeNotes = false } = {}) {
  return all('SELECT * FROM admission_history WHERE admission_id = ? ORDER BY created_at, id', admissionId)
    .map(({ note, by_name, ...h }) => (includeNotes ? { ...h, note, by_name } : h));
}
const documents = (admissionId) => all('SELECT id, kind, file_name, mime, size, created_at FROM admission_documents WHERE admission_id = ? ORDER BY id', admissionId)
  .map((d) => ({ ...d, label: DOC_LABEL[d.kind] || d.kind }));

function fullAdmission(id) {
  const a = get('SELECT a.*, c.name AS class_name FROM admissions a LEFT JOIN classes c ON c.id = a.class_id WHERE a.id = ?', id);
  if (!a) throw new HttpError(404, 'Application not found.');
  const student = a.student_id ? get('SELECT id, name, student_no FROM students WHERE id = ?', a.student_id) : null;
  return { ...a, student, documents: documents(id), history: history(id, { includeNotes: true }) };
}

export function registerAdmissions(app, { wrap, requireUser, requireAdmin }) {
  // ---------- public ----------
  app.get('/public/admissions/options', wrap(() => ({
    year: admissionYear(),
    classes: classOptions(),
    documents: DOCUMENT_TYPES,
    maxFileMb: MAX_FILE / 1024 / 1024,
  })));

  // registered with its own body limit: up to four 2 MB documents, base64-encoded
  app.post('/public/admissions', express.json({ limit: '12mb' }), wrap((req) => {
    const ipKey = `admission|${req.ip}`;
    if (tooManyAttempts(ipKey)) throw new HttpError(429, 'Too many applications from this connection. Please try again later or contact the admissions office.');
    const b = req.body || {};
    if (b.website) throw new HttpError(400, 'Your application could not be submitted.'); // hidden field: only bots fill it in

    const child = text(b.child_name, 120);
    const parent = text(b.parent_name, 120);
    const phone = text(b.phone, 30);
    const email = text(b.email, 120);
    const cls = get('SELECT id, name FROM classes WHERE id = ?', Number(b.class_id));
    const missing = [];
    if (!child) missing.push('the child’s full name');
    if (!b.dob) missing.push('date of birth');
    if (!['Female', 'Male'].includes(b.gender)) missing.push('gender');
    if (!parent) missing.push('the parent or guardian’s name');
    if (!text(b.relationship)) missing.push('relationship to the child');
    if (!phone) missing.push('a phone number');
    if (!text(b.address)) missing.push('the home address');
    if (!cls) missing.push('the class you are applying for');
    if (missing.length) throw new HttpError(400, `Please provide ${missing.join(', ')}.`);
    if (digits(phone).length < 9 || digits(phone).length > 15) throw new HttpError(400, 'Please enter a valid phone number.');
    if (b.alt_phone && (digits(b.alt_phone).length < 9 || digits(b.alt_phone).length > 15)) throw new HttpError(400, 'Please enter a valid alternative phone number.');
    if (email && !EMAIL_RE.test(email)) throw new HttpError(400, 'Please enter a valid email address.');
    const dob = new Date(`${b.dob}T00:00:00`);
    const ageYears = (Date.now() - dob.getTime()) / (365.25 * 864e5);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.dob) || Number.isNaN(ageYears) || ageYears < 2 || ageYears > 18) throw new HttpError(400, 'Please check the date of birth: children must be between 2 and 18 years old.');
    if (!b.consent) throw new HttpError(400, 'Please confirm that the information you have given is correct.');

    const docs = (Array.isArray(b.documents) ? b.documents : []).slice(0, DOCUMENT_TYPES.length).map(decodeDocument);
    if (new Set(docs.map((d) => d.kind)).size !== docs.length) throw new HttpError(400, 'Each document can only be uploaded once.');
    const missingDocs = DOCUMENT_TYPES.filter((t) => t.required && !docs.some((d) => d.kind === t.kind));
    if (missingDocs.length) throw new HttpError(400, `Please upload the ${missingDocs.map((d) => d.label.toLowerCase()).join(' and ')}.`);

    recordFailure(ipKey); // counts submissions per connection for the limit above
    const row = {
      reference: newAdmissionReference(), status: 'Pending', child_name: child, dob: b.dob, gender: b.gender,
      nationality: text(b.nationality, 60), previous_school: text(b.previous_school, 120), previous_class: text(b.previous_class, 60),
      medical_notes: text(b.medical_notes, 600), class_id: cls.id, programme: classOptions().find((c) => c.id === cls.id)?.programme || cls.name,
      academic_year: admissionYear(), parent_name: parent, relationship: text(b.relationship, 40), phone, alt_phone: text(b.alt_phone, 30),
      email, occupation: text(b.occupation, 80), address: text(b.address, 200), created_at: now(), updated_at: now(),
    };
    let id;
    let folder = null;
    try {
      id = transaction(() => {
        const newId = insert('admissions', row);
        folder = dirFor(newId);
        fs.mkdirSync(folder, { recursive: true });
        for (const d of docs) {
          const stored = `${d.kind}-${crypto.randomBytes(8).toString('hex')}.${d.ext}`;
          fs.writeFileSync(path.join(dirFor(newId), stored), d.buf);
          insert('admission_documents', { admission_id: newId, kind: d.kind, file_name: d.name, stored_name: stored, mime: d.mime, size: d.buf.length });
        }
        insert('admission_history', { admission_id: newId, status: 'Pending', message: 'Application submitted online.', by_name: parent, created_at: now() });
        return newId;
      });
    } catch (e) {
      if (folder) fs.rmSync(folder, { force: true, recursive: true }); // the database insert was rolled back too
      throw e;
    }
    onCreated('admissions', { ...row, id, class_name: cls.name });
    return { reference: row.reference, child_name: child, class_name: cls.name, academic_year: row.academic_year, status: 'Pending', created_at: row.created_at };
  }));

  app.post('/public/admissions/status', wrap((req) => {
    const ipKey = `admission-status|${req.ip}`;
    if (tooManyAttempts(ipKey)) throw new HttpError(429, 'Too many attempts. Please wait a few minutes and try again.');
    const reference = String(req.body?.reference || '').trim().toUpperCase().slice(0, 40);
    const contact = String(req.body?.contact || '').trim().slice(0, 120);
    if (!reference || !contact) throw new HttpError(400, 'Enter your reference number and the phone number or email used on the application.');
    const a = get('SELECT a.*, c.name AS class_name FROM admissions a LEFT JOIN classes c ON c.id = a.class_id WHERE a.reference = ?', reference);
    const matches = a && (samePhone(contact, a.phone) || samePhone(contact, a.alt_phone) || (a.email && contact.toLowerCase() === a.email.toLowerCase()));
    if (!matches) {
      recordFailure(ipKey);
      throw new HttpError(404, 'We could not find an application with that reference number and phone number or email. Please check and try again.');
    }
    return {
      reference: a.reference, child_name: a.child_name, class_name: a.class_name || a.programme, academic_year: a.academic_year,
      status: a.status, status_text: PUBLIC_TEXT[a.status] || '', message: a.parent_message, assessment_date: a.assessment_date,
      created_at: a.created_at, updated_at: a.updated_at || a.created_at,
      history: history(a.id).map(({ status, message, created_at }) => ({ status, message, created_at })),
      documents: documents(a.id).map(({ label, file_name }) => ({ label, file_name })),
    };
  }));

  // ---------- administrators ----------
  app.get('/admissions/:id/full', requireUser, requireAdmin, wrap((req) => fullAdmission(req.params.id)));

  app.get('/admissions/:id/documents/:docId', requireUser, requireAdmin, (req, res, next) => {
    const d = get('SELECT * FROM admission_documents WHERE id = ? AND admission_id = ?', req.params.docId, req.params.id);
    if (!d) return next(new HttpError(404, 'Document not found.'));
    const file = path.join(dirFor(d.admission_id), path.basename(d.stored_name));
    if (!fs.existsSync(file)) return next(new HttpError(404, 'The file for this document is missing.'));
    res.set({
      'Content-Type': d.mime,
      'Content-Disposition': `inline; filename="${String(d.file_name || 'document').replace(/["\\\r\n]/g, '_')}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    });
    fs.createReadStream(file).pipe(res);
  });

  app.post('/admissions/:id/review', requireUser, requireAdmin, wrap((req) => {
    const a = get('SELECT * FROM admissions WHERE id = ?', req.params.id);
    if (!a) throw new HttpError(404, 'Application not found.');
    if (a.status === 'Enrolled') throw new HttpError(400, 'This child has already been enrolled.');
    const b = req.body || {};
    if (!DECISIONS.includes(b.status)) throw new HttpError(400, 'Choose a valid status.');
    if (b.status === 'Assessment Scheduled' && !/^\d{4}-\d{2}-\d{2}/.test(b.assessment_date || '')) throw new HttpError(400, 'Choose the date of the entrance assessment.');
    const message = text(b.message, 1000);
    const note = text(b.note, 1000);
    if (b.status === a.status && !message && !note && (b.assessment_date || null) === (a.assessment_date || null)) throw new HttpError(400, 'Nothing to update: change the status or add a message or note.');
    transaction(() => {
      update('admissions', a.id, {
        status: b.status, parent_message: message ?? (b.status === a.status ? a.parent_message : null), assessment_date: b.status === 'Assessment Scheduled' ? b.assessment_date : a.assessment_date,
        notes: note ? [a.notes, `${now().slice(0, 10)} ${req.user.name}: ${note}`].filter(Boolean).join('\n') : a.notes,
        reviewed_by: req.user.name, reviewed_at: now(), updated_at: now(),
      });
      insert('admission_history', { admission_id: a.id, status: b.status, message: message || (b.status !== a.status ? PUBLIC_TEXT[b.status] : null), note, by_name: req.user.name, created_at: now() });
    });
    return fullAdmission(a.id);
  }));

  /** Turn an approved application into a student record (and a parent record if the family is new). */
  app.post('/admissions/:id/enrol', requireUser, requireAdmin, wrap((req) => {
    const a = get('SELECT * FROM admissions WHERE id = ?', req.params.id);
    if (!a) throw new HttpError(404, 'Application not found.');
    if (a.student_id || a.status === 'Enrolled') throw new HttpError(400, 'This child has already been enrolled.');
    if (a.status !== 'Approved') throw new HttpError(400, 'Approve the application before enrolling the child.');
    const classId = Number(req.body?.class_id) || a.class_id;
    if (!get('SELECT id FROM classes WHERE id = ?', classId)) throw new HttpError(400, 'Choose the class to enrol the child in.');

    const out = transaction(() => {
      let parent = all('SELECT * FROM parents').find((p) => samePhone(p.phone, a.phone) || (a.email && p.email && p.email.toLowerCase() === a.email.toLowerCase()));
      const createdParent = !parent;
      if (!parent) {
        const pid = insert('parents', { name: a.parent_name, phone: a.phone, email: a.email, address: a.address, occupation: a.occupation, relationship: a.relationship || 'Parent' });
        parent = get('SELECT * FROM parents WHERE id = ?', pid);
      }
      const year = new Date().getFullYear();
      const used = new Set(all('SELECT student_no FROM students').map((s) => s.student_no));
      let seq = all('SELECT student_no FROM students').reduce((m, s) => Math.max(m, Number(/\/(\d+)$/.exec(s.student_no || '')?.[1]) || 0), 0) + 1;
      while (used.has(`ST/${year}/${String(seq).padStart(3, '0')}`)) seq++;
      const studentNo = `ST/${year}/${String(seq).padStart(3, '0')}`;
      const photoDoc = get("SELECT * FROM admission_documents WHERE admission_id = ? AND kind = 'passport_photo' AND mime LIKE 'image/%'", a.id);
      let photo = null;
      if (photoDoc) {
        try { photo = `data:${photoDoc.mime};base64,${fs.readFileSync(path.join(dirFor(a.id), path.basename(photoDoc.stored_name))).toString('base64')}`; } catch { photo = null; }
      }
      const sid = insert('students', {
        name: a.child_name, student_no: studentNo, class_id: classId, parent_id: parent.id, gender: a.gender, dob: a.dob,
        admission_date: now().slice(0, 10), medical_notes: a.medical_notes, photo,
      });
      update('admissions', a.id, { status: 'Enrolled', student_id: sid, parent_message: null, updated_at: now(), reviewed_by: req.user.name, reviewed_at: now() });
      insert('admission_history', {
        admission_id: a.id, status: 'Enrolled', message: PUBLIC_TEXT.Enrolled,
        note: `Student record ${studentNo} created${createdParent ? ' with a new parent record' : ` and linked to ${parent.name}`}.`, by_name: req.user.name, created_at: now(),
      });
      return { student: get('SELECT id, name, student_no, class_id FROM students WHERE id = ?', sid), parent: { id: parent.id, name: parent.name }, createdParent };
    });
    return { ...out, admission: fullAdmission(a.id) };
  }));
}
