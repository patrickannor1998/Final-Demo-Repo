import { create } from '../../../services/api';

export const COLORS = ['blue', 'teal', 'orange', 'purple', 'indigo', 'green', 'red'];

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export const TERMS = ['First Term', 'Second Term', 'Third Term'];

// ---------------- overview (powerful & professional) ----------------
export const short = (n) => n.replace('Basic ', 'B').replace('JHS ', 'J');

// ---------------- people (with optional login creation) ----------------
export const loginFields = (role) => [
  { name: '_login', label: `Create a ${role} portal login for this person`, type: 'checkbox', table: false, full: true, showIf: (v) => !v.id },
  { name: '_username', label: 'Username', table: false, showIf: (v) => !v.id && Number(v._login), required: true, help: 'e.g. firstname.lastname' },
  { name: '_password', label: 'Temporary password', type: 'password', table: false, showIf: (v) => !v.id && Number(v._login), required: true, help: 'At least 8 characters with a letter and a number. They will choose their own at first sign-in.' },
];

export const makeLogin = (role) => async (row, values, isNew) => {
  if (!isNew || !Number(values._login)) return;
  await create('users', { role, username: values._username, password: values._password, name: row.name, email: row.email || null, ref_id: row.id, active: 1 });
};
