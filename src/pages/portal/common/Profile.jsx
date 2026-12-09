import { useState } from 'react';
import { KeyRound, Pencil, UserCircle2 } from 'lucide-react';
import { FormModal } from '../../../components/portal/Form';
import { PasswordModal } from '../../../components/portal/PasswordForm';
import { useToast } from '../../../components/portal/Toast';
import { Avatar, Badge, Card, PageHeader } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { fmtDate, fmtDateTime } from '../../../lib/format';
import { save } from '../../../services/api';

// ---------------- profile ----------------
const PROFILE_FIELDS = {
  parent: [
    ['name', 'Full name'], ['relationship', 'Relationship'], ['phone', 'Phone', true], ['email', 'Email', true], ['address', 'Home address', true], ['occupation', 'Occupation', true],
  ],
  teacher: [
    ['name', 'Full name'], ['staff_no', 'Staff ID'], ['role_title', 'Position'], ['phone', 'Phone', true], ['email', 'Email', true], ['qualification', 'Qualification', true], ['bio', 'About me', true],
  ],
  student: [['name', 'Full name'], ['student_no', 'Student ID'], ['gender', 'Gender'], ['dob', 'Date of birth'], ['house', 'House'], ['admission_date', 'Admission date']],
  admin: [],
};

export function ProfileView() {
  const { me, refreshMe, lookups } = usePortal();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [pw, setPw] = useState(false);
  const role = me.user.role;
  const p = me.profile || {};
  const fields = PROFILE_FIELDS[role];
  const editable = fields.filter((f) => f[2]);
  const resource = { parent: 'parents', teacher: 'teachers' }[role];

  return (
    <>
      <PageHeader title="My profile" subtitle="Your personal details and account settings." icon={UserCircle2} />
      <div className="p-grid p-grid--profile">
        <Card className="profile-card">
          <Avatar name={me.user.name} src={p.photo} size={96} color="blue" />
          <h2>{me.user.name}</h2>
          <p className="muted">{role === 'student' ? lookups.classMap[p.class_id]?.name : role === 'teacher' ? p.role_title : role === 'parent' ? `${p.relationship || 'Parent'}` : 'School Administrator'}</p>
          <dl className="p-mini">
            <div><dt>Username</dt><dd>{me.user.username}</dd></div>
            <div><dt>Account</dt><dd><Badge color="green">Active</Badge></dd></div>
            <div><dt>Last sign-in</dt><dd>{me.user.last_login ? fmtDateTime(me.user.last_login) : '—'}</dd></div>
          </dl>
          <button className="p-btn p-btn--ghost p-btn--block" onClick={() => setPw(true)}><KeyRound size={16} /> Change password</button>
        </Card>
        <Card title="Personal details" icon={UserCircle2} actions={editable.length > 0 && <button className="p-btn p-btn--soft p-btn--sm" onClick={() => setEditing(true)}><Pencil size={14} /> Edit</button>}>
          {fields.length ? (
            <dl className="p-details">
              {fields.map(([k, label]) => (
                <div key={k}><dt>{label}</dt><dd>{k === 'dob' || k === 'admission_date' ? fmtDate(p[k]) : p[k] || '—'}</dd></div>
              ))}
              {role === 'student' && <div><dt>Class</dt><dd>{lookups.classMap[p.class_id]?.name}</dd></div>}
            </dl>
          ) : (
            <dl className="p-details"><div><dt>Name</dt><dd>{me.user.name}</dd></div><div><dt>Email</dt><dd>{me.user.email || '—'}</dd></div></dl>
          )}
          {role === 'student' && <p className="muted p-note">To update your details, please speak to your class teacher or the school office.</p>}
        </Card>
      </div>
      {editing && (
        <FormModal
          title="Edit my details"
          fields={editable.map(([name, label]) => ({ name, label, type: name === 'bio' ? 'textarea' : name === 'email' ? 'email' : 'text', full: name === 'bio' || name === 'address' }))}
          initial={p}
          onSubmit={async (v) => {
            await save(resource, p.id, Object.fromEntries(editable.map(([k]) => [k, v[k]])));
            await refreshMe();
            toast('Profile updated.');
          }}
          onClose={() => setEditing(false)}
        />
      )}
      {pw && <PasswordModal onClose={() => setPw(false)} />}
    </>
  );
}
