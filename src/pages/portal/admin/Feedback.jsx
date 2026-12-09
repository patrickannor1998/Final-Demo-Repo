import { MessageCircle } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { StatusBadge } from '../../../components/portal/ui';
import { useApi } from '../../../hooks/useApi';
import { timeAgo } from '../../../lib/format';
import { Stars } from '../common/Meals';

export function FeedbackPanel() {
  const { data: parents } = useApi('/r/parents');
  const who = (r) => r.name || (parents || []).find((p) => p.id === r.parent_id)?.name || '—';
  return (
    <CrudPanel
      resource="feedback" title="Parent feedback" subtitle="Feedback and contact messages from parents and website visitors. Replies are shown to the parent and notify them." icon={MessageCircle} createLabel="Feedback"
      canCreate={false}
      filters={[{ name: 'type', label: 'Type', options: ['General', 'Academic', 'Meal', 'Contact'] }, { name: 'status', label: 'Status', options: ['New', 'Reviewed', 'Resolved'] }]}
      editFields={[
        { name: 'status', label: 'Status', type: 'select', required: true, options: ['New', 'Reviewed', 'Resolved'] },
        { name: 'reply', label: 'Reply to the parent', type: 'textarea', full: true, rows: 5 },
      ]}
      fields={[
        { name: '_from', label: 'From', form: false, display: who },
        { name: 'type', label: 'Type', type: 'select', options: ['General', 'Academic', 'Meal', 'Contact'] },
        { name: 'subject', label: 'Subject' },
        { name: 'rating', label: 'Rating', form: false, display: (r) => (r.rating ? <Stars value={r.rating} /> : '—') },
        { name: 'message', label: 'Message', type: 'textarea' },
        { name: 'phone', label: 'Phone', table: false },
        { name: 'email', label: 'Email', table: false },
        { name: 'status', label: 'Status', type: 'select', options: ['New', 'Reviewed', 'Resolved'], display: (r) => <StatusBadge status={r.status} /> },
        { name: 'reply', label: 'School reply', type: 'textarea', table: false },
        { name: 'created_at', label: 'Received', form: false, display: (r) => timeAgo(r.created_at) },
      ]}
    />
  );
}
