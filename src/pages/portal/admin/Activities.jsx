import { Trophy } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { todayISO } from '../../../lib/format';
import { COLORS } from './helpers';

// ---------------- school life ----------------
export function ActivitiesPanel() {
  return (
    <CrudPanel
      resource="activities" title="School activities" subtitle="Events shown on the website and in the portals. Parents and students are notified." icon={Trophy} createLabel="Activity"
      defaults={{ color: 'blue', category: 'Event', date: todayISO() }}
      fields={[
        { name: 'title', label: 'Title', required: true, full: true },
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'time', label: 'Time', placeholder: '9:00 AM' },
        { name: 'place', label: 'Venue' },
        { name: 'category', label: 'Category', type: 'select', options: ['Sports', 'Culture', 'Academic', 'Community', 'Event', 'Excursion'] },
        { name: 'color', label: 'Colour', type: 'select', options: COLORS, table: false },
        { name: 'description', label: 'Description', type: 'textarea', full: true, table: false },
      ]}
    />
  );
}
