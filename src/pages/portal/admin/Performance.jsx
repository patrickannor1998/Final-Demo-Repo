import { useMemo, useState } from 'react';
import { Activity, Award, BookOpen, School, TrendingUp, Trophy, Users } from 'lucide-react';
import { DataTable } from '../../../components/portal/DataTable';
import { Bars, Card, Empty, Loading, PageHeader, Stat, StatusBadge } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { average } from '../../../lib/academics';
import { TERMS } from './helpers';
import { gradeOf } from '../teacher/helpers';

export function PerformanceAdmin() {
  const { me, lookups } = usePortal();
  const [term, setTerm] = useState(me.settings.results_term || 'Third Term');
  const [year, setYear] = useState(me.settings.results_year || me.settings.academic_year);
  const [classId, setClassId] = useState('');
  const { data, loading } = useApi(`/r/results?${new URLSearchParams({ term, year, ...(classId ? { class_id: classId } : {}) })}`);
  const { data: students } = useApi('/r/students');
  const rows = data || [];
  const byClass = lookups.classes.map((c) => ({ label: c.name.replace('Basic ', 'B').replace('JHS ', 'J'), value: average(rows.filter((r) => r.class_id === c.id).map((r) => r.total)), color: 'purple' })).filter((x) => x.value != null);
  const bySubject = lookups.subjects.map((s) => ({ label: s.code, value: average(rows.filter((r) => r.subject_id === s.id).map((r) => r.total)), color: s.color })).filter((x) => x.value != null);
  const grades = ['A', 'B', 'C', 'D', 'E', 'F'].map((g) => ({ label: g, value: rows.filter((r) => r.grade === g).length, color: { A: 'green', B: 'teal', C: 'blue', D: 'indigo', E: 'orange', F: 'red' }[g] }));
  const ranking = useMemo(() => {
    const m = {};
    rows.forEach((r) => { (m[r.student_id] ||= []).push(r.total); });
    return Object.entries(m).map(([id, t]) => {
      const s = (students || []).find((x) => x.id === Number(id));
      const avg = average(t);
      return { id: Number(id), name: s?.name || '—', class_id: s?.class_id, avg, subjects: t.length, grade: gradeOf(avg) };
    }).sort((a, b) => b.avg - a.avg);
  }, [rows, students]);

  return (
    <>
      <PageHeader title="Academic performance" subtitle="Results across classes and subjects." icon={TrendingUp}
        actions={(
          <div className="p-inline">
            <select className="p-select" value={classId} onChange={(e) => setClassId(e.target.value)} aria-label="Class"><option value="">All classes</option>{lookups.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <select className="p-select" value={term} onChange={(e) => setTerm(e.target.value)} aria-label="Term">{TERMS.map((t) => <option key={t}>{t}</option>)}</select>
            <input className="p-select" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Academic year" style={{ width: 110 }} />
          </div>
        )} />
      {loading ? <Loading /> : !rows.length ? <Card><Empty icon={Award} title="No results for this term yet" /></Card> : (
        <>
          <div className="p-stats">
            <Stat icon={TrendingUp} color="blue" label="School average" value={`${average(rows.map((r) => r.total))}%`} />
            <Stat icon={Award} color="green" label="A & B grades" value={`${Math.round((rows.filter((r) => ['A', 'B'].includes(r.grade)).length / rows.length) * 100)}%`} />
            <Stat icon={Activity} color="red" label="Below 40% (F)" value={rows.filter((r) => r.grade === 'F').length} hint="subject results" />
            <Stat icon={Users} color="purple" label="Students with results" value={ranking.length} />
          </div>
          <div className="p-grid p-grid--2">
            {!classId && <Card title="Average by class" icon={School}><Bars data={byClass} /></Card>}
            <Card title="Average by subject" icon={BookOpen}><Bars data={bySubject} /></Card>
            <Card title="Grade distribution" icon={Award}><Bars data={grades} max={Math.max(1, ...grades.map((g) => g.value))} /></Card>
          </div>
          <Card title="Student ranking" icon={Trophy} pad>
            <DataTable rows={ranking} pageSize={12}
              columns={[
                { key: 'rank', label: '#', render: (r) => ranking.indexOf(r) + 1, width: 50 },
                { key: 'name', label: 'Student', render: (r) => <strong>{r.name}</strong>, text: (r) => r.name },
                { key: 'class', label: 'Class', render: (r) => lookups.classMap[r.class_id]?.name, text: (r) => lookups.classMap[r.class_id]?.name },
                { key: 'subjects', label: 'Subjects' },
                { key: 'avg', label: 'Average', render: (r) => <strong>{r.avg}%</strong> },
                { key: 'grade', label: 'Grade', render: (r) => <StatusBadge status={r.grade} /> },
              ]} />
          </Card>
        </>
      )}
    </>
  );
}
