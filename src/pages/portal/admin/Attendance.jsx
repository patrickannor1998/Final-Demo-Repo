import { useState } from 'react';
import { CalendarCheck, School } from 'lucide-react';
import { DataTable } from '../../../components/portal/DataTable';
import { Badge, Card, Donut, Loading, PageHeader, Tabs } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { attendanceSummary } from '../../../lib/academics';
import { fmtDate, todayISO } from '../../../lib/format';
import { AttendanceRegister } from '../teacher/Attendance';

// ---------------- monitoring ----------------
export function AttendanceAdmin() {
  const { lookups } = usePortal();
  const [tab, setTab] = useState('Overview');
  const [date, setDate] = useState(todayISO());
  const { data } = useApi(tab === 'Overview' ? `/r/attendance?date=${date}` : null);
  const rows = lookups.classes.map((c) => ({ ...c, ...attendanceSummary((data || []).filter((a) => a.class_id === c.id)) }));
  const total = attendanceSummary(data || []);
  return (
    <>
      <PageHeader title="Attendance" subtitle="Monitor daily attendance across the school, or take a register." icon={CalendarCheck} />
      <div className="p-tabs-top"><Tabs tabs={['Overview', 'Take register']} value={tab} onChange={setTab} /></div>
      {tab === 'Overview' ? (
        <>
          <div className="p-filters">
            <label className="p-field"><span>Date</span><input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} /></label>
          </div>
          <div className="p-grid p-grid--att">
            <Card className="att-summary">
              <Donut value={total.rate} label="whole school" color="#10b3a3" />
              <ul>
                <li><span className="dot bg-green" /> Present <strong>{total.present}</strong></li>
                <li><span className="dot bg-orange" /> Late <strong>{total.late}</strong></li>
                <li><span className="dot bg-red" /> Absent <strong>{total.absent}</strong></li>
                <li><span className="dot bg-purple" /> Excused <strong>{total.excused}</strong></li>
              </ul>
            </Card>
            <Card title={`By class · ${fmtDate(date, { weekday: 'short' })}`} icon={School} pad={false}>
              {!data ? <Loading /> : (
                <DataTable searchable={false} rows={rows} pageSize={20}
                  columns={[
                    { key: 'name', label: 'Class', render: (r) => <strong>{r.name}</strong> },
                    { key: 'n', label: 'Marked', render: (r) => (r.n ? r.n : <Badge color="orange">Not taken</Badge>) },
                    { key: 'present', label: 'Present' }, { key: 'late', label: 'Late' }, { key: 'absent', label: 'Absent' },
                    { key: 'rate', label: 'Rate', render: (r) => (r.n ? `${r.rate}%` : '—') },
                  ]} />
              )}
            </Card>
          </div>
        </>
      ) : <AttendanceRegister />}
    </>
  );
}
