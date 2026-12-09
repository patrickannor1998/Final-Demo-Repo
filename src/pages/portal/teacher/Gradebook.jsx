import { useEffect, useState } from 'react';
import { FileSpreadsheet, Save, Upload } from 'lucide-react';
import { Modal } from '../../../components/portal/Modal';
import { useToast } from '../../../components/portal/Toast';
import { Card, Empty, ErrorNote, Loading, PageHeader, StatusBadge } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { useMyClasses } from '../../../hooks/useMyClasses';
import { gradeOf, subjectsFor, TERMS } from './helpers';
import { api } from '../../../services/api';

// ---------------- gradebook ----------------
export function Gradebook() {
  const { me, lookups } = usePortal();
  const toast = useToast();
  const classes = useMyClasses();
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const subjects = subjectsFor(me, lookups, classId);
  const [subjectId, setSubjectId] = useState('');
  const [term, setTerm] = useState(me.settings.current_term || 'First Term');
  const [year, setYear] = useState(me.settings.academic_year || '');
  const [grid, setGrid] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [csv, setCsv] = useState(false);
  const sid = subjectId || subjects[0]?.id || '';

  const { data: students } = useApi(classId ? `/r/students?class_id=${classId}` : null);
  const { data: existing, reload } = useApi(classId && sid ? `/r/results?${new URLSearchParams({ class_id: classId, subject_id: sid, term, year })}` : null);

  useEffect(() => {
    if (!students) return;
    const g = {};
    students.forEach((s) => {
      const r = (existing || []).find((x) => x.student_id === s.id);
      g[s.id] = { class_score: r?.class_score ?? '', exam_score: r?.exam_score ?? '', remarks: r?.remarks ?? '' };
    });
    setGrid(g);
  }, [students, existing]);

  const set = (id, k, v) => setGrid((g) => ({ ...g, [id]: { ...g[id], [k]: v } }));
  const total = (r) => (r.class_score === '' && r.exam_score === '' ? null : Math.round((Number(r.class_score || 0) + Number(r.exam_score || 0)) * 10) / 10);
  const invalid = Object.values(grid).some((r) => Number(r.class_score) > 30 || Number(r.exam_score) > 70 || Number(r.class_score) < 0 || Number(r.exam_score) < 0);

  const submit = async () => {
    setBusy(true); setError('');
    try {
      const rows = Object.entries(grid).map(([student_id, r]) => ({ student_id: Number(student_id), ...r }));
      const out = await api('/results/bulk', { method: 'POST', body: { class_id: Number(classId), subject_id: Number(sid), term, year, rows } });
      toast(`${out.saved} result${out.saved === 1 ? '' : 's'} saved. Students and parents have been notified of new results.`);
      reload();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const importCsv = (text) => {
    const byNo = Object.fromEntries((students || []).map((s) => [String(s.student_no).toLowerCase(), s.id]));
    let n = 0;
    const next = { ...grid };
    text.split(/\r?\n/).forEach((line) => {
      const [no, cs, es, rem] = line.split(/[,\t;]/).map((x) => x?.trim());
      const id = byNo[(no || '').toLowerCase()];
      if (id && cs !== undefined) { next[id] = { class_score: cs, exam_score: es ?? '', remarks: rem || next[id]?.remarks || '' }; n++; }
    });
    setGrid(next);
    return n;
  };

  return (
    <>
      <PageHeader title="Scores & exam results" subtitle="Record class scores (30%) and exam scores (70%). Totals and grades are worked out automatically." icon={FileSpreadsheet} />
      <Card pad>
        <div className="p-filters">
          <label className="p-field"><span>Class</span>
            <select value={classId} onChange={(e) => { setClassId(Number(e.target.value)); setSubjectId(''); }}>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="p-field"><span>Subject</span>
            <select value={sid} onChange={(e) => setSubjectId(Number(e.target.value))}>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label className="p-field"><span>Term</span>
            <select value={term} onChange={(e) => setTerm(e.target.value)}>{TERMS.map((t) => <option key={t}>{t}</option>)}</select>
          </label>
          <label className="p-field"><span>Academic year</span><input value={year} onChange={(e) => setYear(e.target.value)} placeholder="2026/2027" /></label>
        </div>
        <ErrorNote error={error} />
        {!students ? <Loading /> : !students.length ? <Empty title="No students in this class" /> : (
          <div className="p-table-scroll">
            <table className="p-table gradebook">
              <thead><tr><th>Student</th><th>Class score /30</th><th>Exam score /70</th><th>Total</th><th>Grade</th><th>Remarks</th></tr></thead>
              <tbody>
                {students.map((s) => {
                  const r = grid[s.id] || {};
                  const t = total(r);
                  return (
                    <tr key={s.id}>
                      <td data-label="Student"><strong>{s.name}</strong><br /><small className="muted">{s.student_no}</small></td>
                      <td data-label="Class score"><input type="number" min="0" max="30" step="0.5" value={r.class_score ?? ''} onChange={(e) => set(s.id, 'class_score', e.target.value)} className={Number(r.class_score) > 30 ? 'is-invalid' : ''} aria-label={`Class score for ${s.name}`} /></td>
                      <td data-label="Exam score"><input type="number" min="0" max="70" step="0.5" value={r.exam_score ?? ''} onChange={(e) => set(s.id, 'exam_score', e.target.value)} className={Number(r.exam_score) > 70 ? 'is-invalid' : ''} aria-label={`Exam score for ${s.name}`} /></td>
                      <td data-label="Total"><strong>{t ?? '—'}</strong></td>
                      <td data-label="Grade">{t != null ? <StatusBadge status={gradeOf(t)} /> : '—'}</td>
                      <td data-label="Remarks"><input value={r.remarks ?? ''} onChange={(e) => set(s.id, 'remarks', e.target.value)} placeholder="Auto" aria-label={`Remarks for ${s.name}`} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="p-form__actions">
          <button className="p-btn p-btn--ghost" onClick={() => setCsv(true)}><Upload size={16} /> Import from spreadsheet</button>
          <button className="p-btn p-btn--primary" disabled={busy || invalid || !sid} onClick={submit}><Save size={16} /> {busy ? 'Saving…' : 'Save & publish results'}</button>
        </div>
        {invalid && <p className="p-note p-note--warn">Class scores must be 0–30 and exam scores 0–70.</p>}
      </Card>
      {csv && <CsvModal onImport={importCsv} onClose={() => setCsv(false)} />}
    </>
  );
}

function CsvModal({ onImport, onClose }) {
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  return (
    <Modal title="Import scores" onClose={onClose}
      footer={<><button className="p-btn p-btn--ghost" onClick={onClose}>Close</button><button className="p-btn p-btn--primary" onClick={() => { const n = onImport(text); setMsg(n ? `${n} rows filled in. Check them, then press “Save & publish results”.` : 'No matching student IDs found.'); }}>Fill in scores</button></>}>
      <p className="muted">Paste rows from Excel or a CSV file in this order: <strong>Student ID, Class score, Exam score, Remarks (optional)</strong>.</p>
      <label className="p-field is-full">
        <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={'ST-JHS3-01, 24, 58\nST-JHS3-02, 27, 63, Excellent effort'} />
      </label>
      <label className="p-btn p-btn--soft p-btn--sm">
        <Upload size={14} /> Choose CSV file
        <input type="file" accept=".csv,.txt" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); }} />
      </label>
      {msg && <p className="p-note">{msg}</p>}
    </Modal>
  );
}
