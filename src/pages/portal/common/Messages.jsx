import { useState } from 'react';
import { Inbox, MessageSquare, Pencil, Reply } from 'lucide-react';
import { FormModal } from '../../../components/portal/Form';
import { Modal } from '../../../components/portal/Modal';
import { useToast } from '../../../components/portal/Toast';
import { Avatar, Card, Empty, Loading, PageHeader, Tabs } from '../../../components/portal/ui';
import { opt, usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { fmtDateTime, timeAgo } from '../../../lib/format';
import { create, save } from '../../../services/api';

// ---------------- messages ----------------
export function MessagesView({ title = 'Messages', subtitle = 'Private conversations with teachers, parents and the school office.' }) {
  const { me, lookups, children } = usePortal();
  const toast = useToast();
  const { data, loading, reload } = useApi('/r/messages');
  const { data: contacts } = useApi('/portal/contacts');
  const { data: teacherStudents } = useApi(me.user.role === 'teacher' ? '/r/students' : null);
  const [tab, setTab] = useState('Inbox');
  const [open, setOpen] = useState(null);
  const [compose, setCompose] = useState(null);
  const userName = (id) => (id === me.user.id ? 'You' : (contacts || []).find((c) => c.id === id)?.name || 'School user');
  const rows = (data || []).filter((m) => (tab === 'Inbox' ? m.to_user === me.user.id : m.from_user === me.user.id));
  const students = me.user.role === 'parent' ? children : teacherStudents || [];

  const openMsg = async (m) => {
    setOpen(m);
    if (m.to_user === me.user.id && !m.is_read) { await save('messages', m.id, { is_read: 1 }).catch(() => {}); reload(); }
  };

  return (
    <>
      <PageHeader title={title} subtitle={subtitle} icon={MessageSquare}
        actions={<button className="p-btn p-btn--primary" onClick={() => setCompose({})}><Pencil size={16} /> New message</button>} />
      <Card pad>
        <Tabs tabs={[{ value: 'Inbox', label: `Inbox (${(data || []).filter((m) => m.to_user === me.user.id && !m.is_read).length} new)` }, 'Sent']} value={tab} onChange={setTab} />
        {loading ? <Loading /> : rows.length === 0 ? <Empty icon={Inbox} title={tab === 'Inbox' ? 'No messages yet' : 'You haven’t sent any messages'} /> : (
          <ul className="msg-list">
            {rows.map((m) => (
              <li key={m.id}>
                <button className={m.to_user === me.user.id && !m.is_read ? 'is-unread' : ''} onClick={() => openMsg(m)}>
                  <Avatar name={userName(tab === 'Inbox' ? m.from_user : m.to_user)} size={40} color="blue" />
                  <span>
                    <strong>{tab === 'Inbox' ? userName(m.from_user) : `To: ${userName(m.to_user)}`}</strong>
                    <em>{m.subject || '(no subject)'}</em>
                    <small>{m.body.slice(0, 90)}</small>
                  </span>
                  <time>{timeAgo(m.created_at)}</time>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {open && (
        <Modal title={open.subject || 'Message'} onClose={() => setOpen(null)}
          footer={open.to_user === me.user.id && (
            <button className="p-btn p-btn--primary" onClick={() => { setCompose({ to_user: open.from_user, subject: open.subject?.startsWith('Re:') ? open.subject : `Re: ${open.subject || ''}`, student_id: open.student_id }); setOpen(null); }}>
              <Reply size={16} /> Reply
            </button>
          )}>
          <p className="muted">From <strong>{userName(open.from_user)}</strong> to <strong>{userName(open.to_user)}</strong> · {fmtDateTime(open.created_at)}</p>
          {open.student_id && <p className="muted">About: {students.find((s) => s.id === open.student_id)?.name || 'a student'}</p>}
          <p className="p-pre">{open.body}</p>
        </Modal>
      )}
      {compose && (
        <FormModal
          title="New message"
          submitLabel="Send message"
          initial={compose}
          lookups={lookups}
          fields={[
            { name: 'to_user', label: 'To', type: 'select', required: true, full: true, options: (contacts || []).map((c) => ({ value: c.id, label: `${c.name} — ${c.label}` })) },
            ...(students.length ? [{ name: 'student_id', label: 'About (optional)', type: 'select', full: true, emptyLabel: 'General', options: opt(students) }] : []),
            { name: 'subject', label: 'Subject', required: true, full: true },
            { name: 'body', label: 'Message', type: 'textarea', required: true, full: true, rows: 6 },
          ]}
          onSubmit={async (v) => {
            await create('messages', { ...v, to_user: Number(v.to_user), student_id: v.student_id ? Number(v.student_id) : null });
            toast('Message sent.');
            setTab('Sent');
            reload();
          }}
          onClose={() => setCompose(null)}
        />
      )}
    </>
  );
}
