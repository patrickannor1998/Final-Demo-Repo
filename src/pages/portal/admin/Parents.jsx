import { useEffect, useState } from 'react';
import { KeyRound, Users } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { Modal } from '../../../components/portal/Modal';
import { useToast } from '../../../components/portal/Toast';
import { ErrorNote, Loading } from '../../../components/portal/ui';
import { useApi } from '../../../hooks/useApi';
import { fmtDateTime } from '../../../lib/format';
import { loginFields, makeLogin } from './helpers';
import { api } from '../../../services/api';

/** One-time code a parent uses to create their own portal account at /register. */
function InviteModal({ parent, onClose }) {
  const [res, setRes] = useState(null);
  const [error, setError] = useState('');
  const toast = useToast();
  useEffect(() => {
    api(`/parents/${parent.id}/invite`, { method: 'POST' }).then(setRes).catch((e) => setError(e.message));
  }, [parent.id]);
  const copy = () => navigator.clipboard?.writeText(res.code).then(() => toast('Code copied.'), () => {});
  return (
    <Modal title="Parent sign-up code" onClose={onClose}>
      {error ? <ErrorNote error={error} /> : !res ? <Loading /> : (
        <div className="invite">
          <p>Give this code to <strong>{res.parent}</strong> in person or by SMS. With it and their phone number on file ({parent.phone}) they can create their own account.</p>
          <div className="invite__code"><code>{res.code}</code><button type="button" className="p-btn p-btn--soft p-btn--sm" onClick={copy}>Copy</button></div>
          <ol>
            <li>Open <strong>{window.location.origin}/register</strong></li>
            <li>Enter the code and the phone number the school has for them</li>
            <li>Choose a username and password</li>
          </ol>
          <p className="muted p-note">Works once, until {fmtDateTime(res.expiresAt)}. Making a new code cancels this one.</p>
        </div>
      )}
    </Modal>
  );
}

export function ParentsPanel() {
  const { data: students } = useApi('/r/students');
  const { data: accounts, reload: reloadAccounts } = useApi('/r/users?role=parent');
  const [inviting, setInviting] = useState(null);
  const hasAccount = (r) => (accounts || []).some((u) => u.ref_id === r.id);
  return (
    <>
    {inviting && <InviteModal parent={inviting} onClose={() => setInviting(null)} />}
    <CrudPanel
      rowActions={(r) => accounts && !hasAccount(r) && (
        <button className="p-btn p-btn--soft p-btn--xs" title="Create a one-time sign-up code" onClick={(e) => { e.stopPropagation(); setInviting(r); }}><KeyRound size={13} /> Sign-up code</button>
      )}
      onChanged={reloadAccounts}
      resource="parents" title="Parents & guardians" avatar="blue" subtitle="Manage parent records and their portal access." icon={Users} createLabel="Parent"
      defaults={{ relationship: 'Mother' }}
      fields={[
        { name: 'title', label: 'Title', type: 'select', options: ['Mr.', 'Mrs.', 'Ms.', 'Dr.', 'Rev.'], table: false },
        { name: 'name', label: 'Full name', required: true },
        { name: 'relationship', label: 'Relationship', type: 'select', options: ['Mother', 'Father', 'Guardian', 'Grandparent', 'Other'] },
        { name: 'phone', label: 'Phone', required: true },
        { name: 'email', label: 'Email', type: 'email' },
        { name: '_children', label: 'Children', form: false, display: (r) => (students || []).filter((s) => s.parent_id === r.id).map((s) => s.name).join(', ') || '—' },
        { name: 'address', label: 'Home address', table: false, full: true },
        { name: 'occupation', label: 'Occupation', table: false },
        { name: 'photo', label: 'Photo', type: 'image', table: false, full: true },
        ...loginFields('parent'),
      ]}
      afterSave={makeLogin('parent')}
    />
    </>
  );
}
