import { useState } from 'react';
import { Bell, Send } from 'lucide-react';
import { useToast } from '../../../components/portal/Toast';
import { Card, ErrorNote, PageHeader } from '../../../components/portal/ui';
import { NotificationsView } from '../common/Notifications';
import { api } from '../../../services/api';

export function BroadcastView() {
  const toast = useToast();
  const [v, setV] = useState({ audience: 'parent', title: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <>
      <PageHeader title="Notifications" subtitle="Send an instant alert to parents, students or teachers. It appears in their notification bell." icon={Bell} />
      <div className="p-grid p-grid--2">
        <Card title="Send an alert" icon={Send}>
          <form className="p-form" onSubmit={async (e) => {
            e.preventDefault(); setBusy(true); setError('');
            try {
              const out = await api('/admin/broadcast', { method: 'POST', body: v });
              toast(`Alert sent to ${out.sent} user${out.sent === 1 ? '' : 's'}.`);
              setV({ ...v, title: '', message: '' });
            } catch (err) { setError(err.message); } finally { setBusy(false); }
          }}>
            <ErrorNote error={error} />
            <div className="p-form__grid">
              <label className="p-field is-full"><span>Send to</span>
                <select value={v.audience} onChange={(e) => setV({ ...v, audience: e.target.value })}>
                  <option value="parent">All parents</option><option value="student">All students</option><option value="teacher">All teachers</option><option value="all">Everyone</option>
                </select>
              </label>
              <label className="p-field is-full"><span>Title <em>*</em></span><input required value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} placeholder="e.g. School closes early on Friday" /></label>
              <label className="p-field is-full"><span>Message</span><textarea rows={5} value={v.message} onChange={(e) => setV({ ...v, message: e.target.value })} /></label>
            </div>
            <div className="p-form__actions"><button className="p-btn p-btn--primary" disabled={busy}><Send size={16} /> {busy ? 'Sending…' : 'Send alert'}</button></div>
          </form>
        </Card>
        <Card title="Automatic notifications" icon={Bell}>
          <ul className="simple-list">
            <li><strong>Homework & exercises</strong><span>Students and parents when a teacher publishes work.</span></li>
            <li><strong>Results & marks</strong><span>Students and parents when results or marks are recorded.</span></li>
            <li><strong>Attendance</strong><span>Parents when a child is marked absent or late.</span></li>
            <li><strong>Meals</strong><span>Parents when a daily meal is published.</span></li>
            <li><strong>Notices & activities</strong><span>The chosen audience when a notice or activity is published.</span></li>
            <li><strong>Messages & feedback</strong><span>Recipients of messages; parents when the school replies to feedback.</span></li>
          </ul>
        </Card>
      </div>
      <NotificationsView />
    </>
  );
}
