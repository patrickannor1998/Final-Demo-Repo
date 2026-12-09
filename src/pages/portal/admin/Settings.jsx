import { Settings } from 'lucide-react';
import { usePortal } from '../../../context/PortalContext';
import { KvEditor, SETTINGS_FIELDS } from './KvEditor';

export function SettingsAdmin() {
  const { refreshMe } = usePortal();
  return <KvEditor table="settings" title="School settings" subtitle="Academic calendar, contact details and portal features." icon={Settings} fields={SETTINGS_FIELDS} onSaved={refreshMe} />;
}
