import { BookOpenCheck } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { usePortal } from '../../../context/PortalContext';
import { COLORS } from './helpers';

export function ProgrammesPanel() {
  const { refreshLookups } = usePortal();
  return (
    <CrudPanel
      resource="programmes" title="Academic programmes" subtitle="Programmes shown on the website and used to group classes." icon={BookOpenCheck} createLabel="Programme" onChanged={refreshLookups}
      fields={[
        { name: 'name', label: 'Programme name', required: true },
        { name: 'levels', label: 'Levels', placeholder: 'Basic 1 – Basic 6' },
        { name: 'age', label: 'Age range' },
        { name: 'color', label: 'Colour', type: 'select', options: COLORS },
        { name: 'description', label: 'Description', type: 'textarea', full: true, table: false },
        { name: 'points', label: 'Highlights (separate with |)', type: 'textarea', full: true, table: false },
        { name: 'image', label: 'Image', type: 'image', full: true, table: false },
      ]}
    />
  );
}
