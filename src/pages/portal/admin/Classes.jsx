import { School } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { opt, usePortal } from '../../../context/PortalContext';

// ---------------- academics ----------------
export function ClassesPanel() {
  const { refreshLookups } = usePortal();
  return (
    <CrudPanel
      resource="classes" title="Classes" subtitle="Classes, rooms and their class teachers." icon={School} createLabel="Class" onChanged={refreshLookups}
      fields={[
        { name: 'name', label: 'Class name', required: true, placeholder: 'e.g. Basic 4' },
        { name: 'programme_id', label: 'Programme', type: 'select', required: true, options: (l) => opt(l.programmes) },
        { name: 'class_teacher_id', label: 'Class teacher', type: 'select', options: (l) => opt(l.teachers) },
        { name: 'room', label: 'Room' },
        { name: 'capacity', label: 'Capacity', type: 'number', min: 1 },
      ]}
    />
  );
}
