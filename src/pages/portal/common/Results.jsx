import { useState } from 'react';
import { Award, BookOpen, FileText, TrendingUp, Trophy } from 'lucide-react';
import { Card, Empty, Loading, PageHeader, Progress, Stat, StatusBadge } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useResults } from '../../../hooks/useResults';
import { average, gradeColor, termKey } from '../../../lib/academics';

export function ResultsView({ studentId, name }) {
  const { lookups } = usePortal();
  const { data, loading, terms } = useResults(studentId);
  const [term, setTerm] = useState(null);
  const active = term || terms[terms.length - 1];
  const rows = data.filter((r) => termKey(r) === active);
  const avg = average(rows.map((r) => r.total));
  const best = [...rows].sort((a, b) => b.total - a.total)[0];

  return (
    <>
      <PageHeader title="Examination results" subtitle={name ? `Results for ${name}` : 'Your terminal report'} icon={Award}
        actions={terms.length > 0 && (
          <select className="p-select" value={active} onChange={(e) => setTerm(e.target.value)} aria-label="Term">
            {[...terms].reverse().map((t) => <option key={t}>{t}</option>)}
          </select>
        )}
      />
      {loading ? <Loading /> : !rows.length ? <Card><Empty icon={Award} title="No results published yet" /></Card> : (
        <>
          <div className="p-stats">
            <Stat icon={TrendingUp} color="blue" label="Overall average" value={`${avg}%`} />
            <Stat icon={Trophy} color="green" label="Best subject" value={lookups.subjectMap[best.subject_id]?.code} hint={`${best.total}% · ${best.grade}`} />
            <Stat icon={BookOpen} color="purple" label="Subjects" value={rows.length} />
            <Stat icon={Award} color="orange" label="A & B grades" value={rows.filter((r) => ['A', 'B'].includes(r.grade)).length} />
          </div>
          <Card title={`Terminal report · ${active}`} icon={FileText} pad={false}>
            <div className="p-table-scroll">
              <table className="p-table">
                <thead><tr><th>Subject</th><th>Class score (30)</th><th>Exam score (70)</th><th>Total (100)</th><th>Grade</th><th>Remarks</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td data-label="Subject"><strong>{lookups.subjectMap[r.subject_id]?.name}</strong></td>
                      <td data-label="Class score">{r.class_score}</td>
                      <td data-label="Exam score">{r.exam_score}</td>
                      <td data-label="Total"><div className="score-cell"><strong>{r.total}</strong><Progress value={r.total} color={gradeColor(r.total)} /></div></td>
                      <td data-label="Grade"><StatusBadge status={r.grade} /></td>
                      <td data-label="Remarks">{r.remarks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </>
  );
}
