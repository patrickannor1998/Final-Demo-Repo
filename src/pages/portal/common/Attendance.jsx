import { CalendarCheck, CalendarDays, FileText } from 'lucide-react';
import { Card, Donut, Empty, Loading, PageHeader, StatusBadge } from '../../../components/portal/ui';
import { useApi } from '../../../hooks/useApi';
import { attendanceSummary } from '../../../lib/academics';
import { fmtDate } from '../../../lib/format';

export function AttendanceView({ studentId, name }) {
  const { data, loading } = useApi(studentId ? `/r/attendance?student_id=${studentId}` : null);
  const rows = data || [];
  const s = attendanceSummary(rows);
  return (
    <>
      <PageHeader title="Attendance" subtitle={name ? `Attendance record for ${name}` : 'Your attendance record'} icon={CalendarCheck} />
      {loading ? <Loading /> : (
        <>
          <div className="p-grid p-grid--att">
            <Card className="att-summary">
              <Donut value={s.rate} label="attendance" color={s.rate >= 90 ? '#10b3a3' : s.rate >= 75 ? '#f59e0b' : '#ef4444'} />
              <ul>
                <li><span className="dot bg-green" /> Present <strong>{s.present}</strong></li>
                <li><span className="dot bg-orange" /> Late <strong>{s.late}</strong></li>
                <li><span className="dot bg-red" /> Absent <strong>{s.absent}</strong></li>
                <li><span className="dot bg-purple" /> Excused <strong>{s.excused}</strong></li>
              </ul>
            </Card>
            <Card title="Last school days" icon={CalendarDays}>
              <div className="att-strip">
                {[...rows].slice(0, 20).reverse().map((r) => (
                  <span key={r.id} className={`att-day att-day--${r.status.toLowerCase()}`} title={`${fmtDate(r.date)}: ${r.status}`}>
                    <small>{fmtDate(r.date, { day: 'numeric', month: 'short', year: undefined })}</small>
                    <strong>{r.status[0]}</strong>
                  </span>
                ))}
              </div>
            </Card>
          </div>
          <Card title="Attendance history" icon={FileText} pad={false}>
            {rows.length === 0 ? <Empty title="No attendance recorded yet" /> : (
              <div className="p-table-scroll">
                <table className="p-table">
                  <thead><tr><th>Date</th><th>Status</th><th>Note</th></tr></thead>
                  <tbody>{rows.slice(0, 40).map((r) => <tr key={r.id}><td data-label="Date">{fmtDate(r.date, { weekday: 'short' })}</td><td data-label="Status"><StatusBadge status={r.status} /></td><td data-label="Note">{r.note || '—'}</td></tr>)}</tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </>
  );
}
