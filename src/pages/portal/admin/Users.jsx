import { useEffect, useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { Badge, Card, StatusBadge } from '../../../components/portal/ui';
import { opt, usePortal } from '../../../context/PortalContext';
import { timeAgo } from '../../../lib/format';
import { list } from '../../../services/api';

// ---------------- accounts ----------------
export function UsersPanel() {
  const { me } = usePortal();
  const [refs, setRefs] = useState({ student: [], parent: [], teacher: [] });
  useEffect(() => {
    Promise.all([list('students'), list('parents'), list('teachers')]).then(([s, p, t]) => setRefs({ student: s, parent: p, teacher: t })).catch(() => {});
  }, []);
  const refOpts = (role) => opt(refs[role] || []);
  const base = [
    { name: 'name', label: 'Display name', required: true },
    { name: 'username', label: 'Username', required: true },
    { name: 'role', label: 'Role', type: 'select', required: true, options: [{ value: 'admin', label: 'School admin' }, { value: 'teacher', label: 'Teacher' }, { value: 'parent', label: 'Parent' }, { value: 'student', label: 'Student' }], display: (r) => <Badge color={{ admin: 'purple', teacher: 'orange', parent: 'blue', student: 'teal' }[r.role]}>{r.role}</Badge> },
    { name: 'ref_id', label: 'Linked record', short: 'Linked to', type: 'select', showIf: (v) => v.role && v.role !== 'admin', required: true, options: (_l, v = {}) => refOpts(v.role), display: (r) => (r.role === 'admin' ? '—' : (refs[r.role] || []).find((x) => x.id === r.ref_id)?.name || '—') },
    { name: 'email', label: 'Email', type: 'email', table: false },
    {
      name: 'permissions', label: 'Administrator can manage', short: 'Access', type: 'checks', showIf: (v) => v.role === 'admin',
      options: [{ value: 'all', label: 'Everything (full administrator)' }, ...Object.entries(me.adminAreas || {}).map(([value, label]) => ({ value, label }))],
      help: 'Only full administrators can create or change administrator accounts.',
      display: (r) => (r.role !== 'admin' ? '—' : r.permissions.includes('all') ? 'Full' : r.permissions.map((p) => me.adminAreas?.[p] || p).join(', ')),
    },
    { name: 'active', label: 'Account active', short: 'Status', type: 'checkbox', display: (r) => <StatusBadge status={!r.active ? 'Disabled' : r.must_change_password ? 'Temporary password' : 'Active'} /> },
    { name: 'last_login', label: 'Last sign-in', form: false, display: (r) => (r.last_login ? timeAgo(r.last_login) : 'Never') },
  ];
  return (
    <>
      <CrudPanel
        resource="users" title="User accounts & permissions" avatar="navy" subtitle="Create portal logins, reset passwords and disable accounts." icon={KeyRound} createLabel="User account"
        defaults={{ role: 'parent', active: 1, permissions: 'all' }}
        beforeSave={(v) => ({ ...v, permissions: Array.isArray(v.permissions) ? v.permissions.join(',') : v.permissions })}
        filters={[{ name: 'role', label: 'Role', options: ['admin', 'teacher', 'parent', 'student'] }]}
        canDelete={(r) => r.id !== me.user.id}
        fields={[...base, { name: 'password', label: 'Temporary password', type: 'password', required: true, help: 'At least 8 characters with a letter and a number. They will choose their own at first sign-in.' }]}
        editFields={[...base, { name: 'password', label: 'Reset password (leave blank to keep)', type: 'password', help: 'A reset signs them out everywhere and asks them to choose a new password.' }]}
      />
      <Card title="What each role can access" icon={ShieldCheck}>
        <div className="perm-grid">
          <div><Badge color="purple">School admin</Badge><p>Full administrators manage everything. Others only see and change the areas ticked on their account (for example Meals or Admissions).</p></div>
          <div><Badge color="orange">Teacher</Badge><p>Only their assigned classes and students: exercises, submissions, scores, results, attendance, class announcements and messages with those students’ parents.</p></div>
          <div><Badge color="blue">Parent</Badge><p>Only their own children: meals, homework, results, attendance, notices, and messages with their children’s teachers. Can send feedback.</p></div>
          <div><Badge color="teal">Student</Badge><p>Only their own records and class: timetable, work, submissions, results, attendance, notices and resources.</p></div>
        </div>
        <p className="muted p-note">These rules are enforced by the server on every request, not just hidden in the interface.</p>
      </Card>
    </>
  );
}
