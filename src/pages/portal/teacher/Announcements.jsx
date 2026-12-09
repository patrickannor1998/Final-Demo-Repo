import { Megaphone } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { StatusBadge } from '../../../components/portal/ui';
import { opt, usePortal } from '../../../context/PortalContext';
import { useMyClasses } from '../../../hooks/useMyClasses';
import { todayISO } from '../../../lib/format';

// ---------------- announcements & resources ----------------
export function AnnouncementsPanel() {
  const { me } = usePortal();
  const classes = useMyClasses();
  return (
    <CrudPanel
      resource="notices"
      title="Class announcements"
      subtitle="Post announcements to the students and parents of your classes. Published notices send a notification."
      icon={Megaphone}
      createLabel="Announcement"
      params={{ author_id: me.user.id }}
      defaults={{ category: 'Class', audience: 'all', published: 1, date: todayISO(), class_id: classes[0]?.id }}
      fields={[
        { name: 'title', label: 'Title', required: true, full: true },
        { name: 'class_id', label: 'Class', type: 'select', required: true, options: opt(classes) },
        { name: 'audience', label: 'Who should see it', short: 'Audience', type: 'select', required: true, options: [{ value: 'all', label: 'Students & parents' }, { value: 'parents', label: 'Parents only' }, { value: 'students', label: 'Students only' }] },
        { name: 'category', label: 'Category', type: 'select', options: ['Class', 'Academic', 'Examination', 'Events', 'General'], table: false },
        { name: 'date', label: 'Date', type: 'date' },
        { name: 'text', label: 'Message', type: 'textarea', required: true, full: true, rows: 6 },
        { name: 'published', label: 'Publish now', short: 'Status', type: 'checkbox', display: (r) => <StatusBadge status={r.published ? 'Published' : 'Draft'} /> },
      ]}
    />
  );
}
