import { Megaphone } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { StatusBadge } from '../../../components/portal/ui';
import { opt } from '../../../context/PortalContext';
import { todayISO } from '../../../lib/format';

export function NoticesPanel() {
  return (
    <CrudPanel
      resource="notices" title="Notices & announcements" subtitle="School-wide or class notices. Published notices notify the chosen audience." icon={Megaphone} createLabel="Notice"
      defaults={{ category: 'General', audience: 'all', published: 1, date: todayISO() }}
      filters={[{ name: 'audience', label: 'Audience', options: ['all', 'parents', 'students', 'teachers'] }]}
      fields={[
        { name: 'title', label: 'Title', required: true, full: true },
        { name: 'category', label: 'Category', type: 'select', options: ['General', 'Admission', 'Examination', 'PTA', 'Academic', 'Events', 'Class'] },
        { name: 'audience', label: 'Audience', type: 'select', required: true, options: [{ value: 'all', label: 'Everyone (incl. website)' }, { value: 'parents', label: 'Parents' }, { value: 'students', label: 'Students' }, { value: 'teachers', label: 'Teachers' }] },
        { name: 'class_id', label: 'Only for class (optional)', short: 'Class', type: 'select', emptyLabel: 'Whole school', options: (l) => opt(l.classes) },
        { name: 'date', label: 'Date', type: 'date' },
        { name: 'author_name', label: 'Posted by', table: false },
        { name: 'text', label: 'Notice text', type: 'textarea', required: true, full: true, rows: 6, table: false },
        { name: 'published', label: 'Published', short: 'Status', type: 'checkbox', display: (r) => <StatusBadge status={r.published ? 'Published' : 'Draft'} /> },
      ]}
    />
  );
}
