import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, Save } from 'lucide-react';
import { useToast } from '../../../components/portal/Toast';
import { Avatar, Card, ErrorNote, Loading, PageHeader } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { useMyClasses } from '../../../hooks/useMyClasses';
import { todayISO } from '../../../lib/format';
import { api } from '../../../services/api';

// ---------------- attendance register ----------------
const STATUSES = [['Present', 'P'], ['Late', 'L'], ['Absent', 'A'], ['Excused', 'E']];

export function AttendanceRegister() {
  const { me } = usePortal();
  const toast = useToast();
  const classes = useMyClasses();
  const defaultClass = classes.find((c) => (me.homeroomIds || []).includes(c.id)) || classes[0];
  const [classId, setClassId] = useState(defaultClass?.id || '');
  const [date, setDate] = useState(todayISO());
  const [marks, setMarks] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { data: students } = useApi(classId ? `/r/students?class_id=${classId}` : null);
  const { data: existing, reload } = useApi(classId ? `/r/attendance?class_id=${classId}&date=${date}` : null);
  const weekend = [0, 6].includes(new Date(`${date}T12:00`).getDay());

  useEffect(() => {
    if (!students) return;
    const m = {};
    students.forEach((s) => {
      const r = (existing || []).find((a) => a.student_id === s.id);
      m[s.id] = { status: r?.status || 'Present', note: r?.note || '' };
    });
    setMarks(m);
  }, [students, existing]);

  const counts = useMemo(() => Object.fromEntries(STATUSES.map(([s]) => [s, Object.values(marks).filter((m) => m.status === s).length])), [marks]);
  const taken = (existing || []).length > 0;

  const submit = async () => {
    setBusy(true); setError('');
    try {
      await api('/attendance/bulk', { method: 'POST', body: { class_id: Number(classId), date, records: Object.entries(marks).map(([student_id, m]) => ({ student_id: Number(student_id), ...m })) } });
      toast('Attendance saved. Parents of absent or late pupils have been notified.');
      reload();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Mark attendance" subtitle="Take the daily register for your class." icon={CalendarCheck} />
      <Card pad>
        <div className="p-filters">
          <label className="p-field"><span>Class</span>
            <select value={classId} onChange={(e) => setClassId(Number(e.target.value))}>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </label>
          <label className="p-field"><span>Date</span><input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} /></label>
          <div className="att-counts">
            {STATUSES.map(([s]) => <span key={s} className={`att-count att-count--${s.toLowerCase()}`}><strong>{counts[s] || 0}</strong> {s}</span>)}
          </div>
        </div>
        {taken && <p className="p-note"><CheckCircle2 size={14} /> The register for this day has already been taken. Saving again will update it.</p>}
        {weekend && <p className="p-note p-note--warn">The date you chose is a weekend.</p>}
        <ErrorNote error={error} />
        {!students ? <Loading /> : (
          <>
            <div className="p-form__actions p-form__actions--start">
              <button className="p-btn p-btn--soft p-btn--sm" onClick={() => setMarks((m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, { ...v, status: 'Present' }])))}>Mark everyone present</button>
            </div>
            <ul className="register">
              {students.map((s) => (
                <li key={s.id}>
                  <Avatar name={s.name} src={s.photo} size={38} color="teal" />
                  <span className="register__name"><strong>{s.name}</strong><small>{s.student_no}</small></span>
                  <div className="register__opts" role="radiogroup" aria-label={`Attendance for ${s.name}`}>
                    {STATUSES.map(([st, k]) => (
                      <button key={st} role="radio" aria-checked={marks[s.id]?.status === st} title={st}
                        className={`reg-btn reg-btn--${st.toLowerCase()} ${marks[s.id]?.status === st ? 'is-on' : ''}`}
                        onClick={() => setMarks((m) => ({ ...m, [s.id]: { ...m[s.id], status: st } }))}>
                        {k}<span className="sr-only"> {st}</span>
                      </button>
                    ))}
                  </div>
                  <input className="register__note" placeholder="Note (optional)" value={marks[s.id]?.note || ''} onChange={(e) => setMarks((m) => ({ ...m, [s.id]: { ...m[s.id], note: e.target.value } }))} aria-label={`Note for ${s.name}`} />
                </li>
              ))}
            </ul>
            <div className="p-form__actions">
              <button className="p-btn p-btn--primary" disabled={busy || !students.length} onClick={submit}><Save size={16} /> {busy ? 'Saving…' : taken ? 'Update register' : 'Save register'}</button>
            </div>
          </>
        )}
      </Card>
    </>
  );
}
