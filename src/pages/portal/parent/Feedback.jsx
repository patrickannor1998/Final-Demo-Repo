import { useState } from 'react';
import { MessageCircle, Plus, Reply } from 'lucide-react';
import { FormModal } from '../../../components/portal/Form';
import { useToast } from '../../../components/portal/Toast';
import { Badge, Card, Empty, Loading, PageHeader, StatusBadge, Tabs } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { timeAgo } from '../../../lib/format';
import { Stars } from '../common/Meals';
import { create } from '../../../services/api';

// ---------------- feedback ----------------
export function FeedbackView() {
  const { me } = usePortal();
  const toast = useToast();
  const { data, loading, reload } = useApi('/r/feedback');
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('All');
  const rows = (data || []).filter((f) => tab === 'All' || f.type === tab);
  return (
    <>
      <PageHeader title="Feedback to the school" subtitle="Share suggestions, concerns or compliments. The school will reply here." icon={MessageCircle}
        actions={<button className="p-btn p-btn--primary" onClick={() => setOpen(true)}><Plus size={16} /> New feedback</button>} />
      <Card pad>
        <Tabs tabs={['All', 'General', 'Academic', 'Meal']} value={tab} onChange={setTab} />
        {loading ? <Loading /> : !rows.length ? <Empty icon={MessageCircle} title="No feedback yet" text="Your feedback helps us serve your child better." /> : (
          <ul className="feedback-list">
            {rows.map((f) => (
              <li key={f.id}>
                <div className="feedback-list__top">
                  <Badge color={f.type === 'Meal' ? 'orange' : f.type === 'Academic' ? 'indigo' : 'blue'}>{f.type}</Badge>
                  <StatusBadge status={f.status} />
                  {f.rating ? <Stars value={f.rating} /> : null}
                  <small>{timeAgo(f.created_at)}</small>
                </div>
                <strong>{f.subject}</strong>
                <p>{f.message}</p>
                {f.reply ? <p className="feedback-list__reply"><Reply size={14} /> <strong>School reply:</strong> {f.reply}</p> : <small className="muted">Awaiting a response from the school.</small>}
              </li>
            ))}
          </ul>
        )}
      </Card>
      {open && (
        <FormModal
          title="Send feedback"
          submitLabel="Send feedback"
          initial={{ type: 'General' }}
          fields={[
            { name: 'type', label: 'Type', type: 'select', required: true, options: ['General', 'Academic', 'Meal'] },
            { name: 'rating', label: 'Overall rating (optional)', type: 'select', emptyLabel: 'No rating', options: [5, 4, 3, 2, 1].map((n) => ({ value: n, label: `${n} star${n > 1 ? 's' : ''}` })) },
            { name: 'subject', label: 'Subject', required: true, full: true },
            { name: 'message', label: 'Message', type: 'textarea', required: true, full: true, rows: 6 },
          ]}
          onSubmit={async (v) => {
            await create('feedback', { ...v, rating: v.rating ? Number(v.rating) : null, name: me.user.name });
            toast('Thank you. Your feedback has been sent.');
            reload();
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
