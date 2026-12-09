import { CalendarDays, Mail, MapPin, Phone, School } from 'lucide-react';
import { Card, PageHeader } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { fmtDate, telHref, todayISO } from '../../../lib/format';

// ---------------- school info ----------------
export function SchoolInfoView() {
  const { me } = usePortal();
  const s = me.settings;
  const { data: activities } = useApi('/r/activities');
  return (
    <>
      <PageHeader title="School information" subtitle="Key information about McCarthy Hill School." icon={School} />
      <div className="p-grid p-grid--2">
        <Card title={s.school_name} icon={School}>
          <dl className="p-details">
            <div><dt>Motto</dt><dd>{s.motto}</dd></div>
            <div><dt>Head Teacher</dt><dd>{s.head_teacher}</dd></div>
            <div><dt>Academic year</dt><dd>{s.academic_year}</dd></div>
            <div><dt>Current term</dt><dd>{s.current_term}</dd></div>
            <div><dt>Term dates</dt><dd>{fmtDate(s.term_start)} – {fmtDate(s.term_end)}</dd></div>
            <div><dt>School hours</dt><dd>{s.school_start} – {s.school_close}</dd></div>
          </dl>
        </Card>
        <Card title="Contact the school" icon={Phone}>
          <ul className="contact-list">
            <li><MapPin size={18} /> {s.school_address}</li>
            <li><Phone size={18} /> <a href={telHref(s.school_phone)}>{s.school_phone}</a></li>
            <li><Mail size={18} /> <a href={`mailto:${s.school_email}`}>{s.school_email}</a></li>
          </ul>
          <h3 className="p-subhead">Upcoming events</h3>
          {(activities || []).filter((a) => a.date >= todayISO()).slice(0, 3).map((a) => (
            <div key={a.id} className="mini-event"><CalendarDays size={16} /> <strong>{a.title}</strong> <span>{fmtDate(a.date)}</span></div>
          ))}
        </Card>
      </div>
    </>
  );
}
