import { BookOpen } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { usePortal } from '../../../context/PortalContext';
import { COLORS } from './helpers';

export function SubjectsPanel() {
  const { refreshLookups } = usePortal();
  return (
    <CrudPanel
      resource="subjects" title="Subjects" subtitle="Subjects taught across KG, Primary and JHS." icon={BookOpen} createLabel="Subject" onChanged={refreshLookups}
      fields={[
        { name: 'name', label: 'Subject name', required: true },
        { name: 'code', label: 'Short code', required: true, placeholder: 'e.g. MTH' },
        { name: 'color', label: 'Colour', type: 'select', options: COLORS, display: (r) => <span className={`subject-chip tint-${r.color}`}>{r.color}</span> },
      ]}
    />
  );
}
