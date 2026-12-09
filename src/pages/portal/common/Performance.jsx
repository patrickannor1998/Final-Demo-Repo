import { Award, BookOpen, TrendingUp, Trophy } from 'lucide-react';
import { Badge, Bars, Card, Empty, Loading, PageHeader, Stat } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { useResults } from '../../../hooks/useResults';
import { average, gradeColor, termKey } from '../../../lib/academics';

export function PerformanceView({ studentId, classId, name }) {
  const { lookups } = usePortal();
  const { data, loading, terms } = useResults(studentId);
  const { data: subs } = useApi(studentId ? `/r/submissions?student_id=${studentId}` : null);
  const { data: tasks } = useApi(classId ? `/r/tasks?class_id=${classId}` : null);
  if (loading) return <Loading />;
  const latest = terms[terms.length - 1];
  const prev = terms[terms.length - 2];
  const latestRows = data.filter((r) => termKey(r) === latest);
  const avgFor = (t) => average(data.filter((r) => termKey(r) === t).map((r) => r.total));
  const sorted = [...latestRows].sort((a, b) => b.total - a.total);
  const maxOf = Object.fromEntries((tasks || []).map((t) => [t.id, t.max_score || 10]));
  const graded = (subs || []).filter((s) => s.status === 'Graded' && s.score != null);
  const trend = prev ? Math.round((avgFor(latest) - avgFor(prev)) * 10) / 10 : null;

  return (
    <>
      <PageHeader title="Academic performance" subtitle={name ? `How ${name.split(' ')[0]} is doing` : 'How you are doing'} icon={TrendingUp} />
      {!data.length ? <Card><Empty icon={TrendingUp} title="No performance data yet" /></Card> : (
        <>
          <div className="p-stats">
            <Stat icon={TrendingUp} color="blue" label={`Average · ${latest}`} value={`${avgFor(latest)}%`} hint={trend !== null ? `${trend >= 0 ? '▲' : '▼'} ${Math.abs(trend)} vs last term` : ''} />
            <Stat icon={Trophy} color="green" label="Strongest subject" value={lookups.subjectMap[sorted[0]?.subject_id]?.code} hint={`${sorted[0]?.total}%`} />
            <Stat icon={BookOpen} color="orange" label="Needs attention" value={lookups.subjectMap[sorted[sorted.length - 1]?.subject_id]?.code} hint={`${sorted[sorted.length - 1]?.total}%`} />
            <Stat icon={Award} color="purple" label="Homework average" value={graded.length ? `${Math.round(average(graded.map((g) => (g.score / (maxOf[g.task_id] || 10)) * 100)))}%` : '—'} hint={`${graded.length} graded tasks`} />
          </div>
          <div className="p-grid p-grid--2">
            <Card title={`Scores by subject · ${latest}`} icon={BookOpen}>
              <Bars data={latestRows.map((r) => ({ label: lookups.subjectMap[r.subject_id]?.code, value: r.total, color: gradeColor(r.total) }))} />
            </Card>
            <Card title="Average by term" icon={TrendingUp}>
              <Bars data={terms.map((t) => ({ label: t.replace(' Term', '').replace(/ (\d{4})\/(\d{2})(\d{2})/, ' $3'), value: avgFor(t), color: 'blue' }))} />
            </Card>
          </div>
          <Card title="Subject progress" icon={TrendingUp} pad={false}>
            <div className="p-table-scroll">
              <table className="p-table">
                <thead><tr><th>Subject</th>{terms.map((t) => <th key={t}>{t}</th>)}<th>Change</th></tr></thead>
                <tbody>
                  {latestRows.map((r) => {
                    const vals = terms.map((t) => data.find((x) => x.subject_id === r.subject_id && termKey(x) === t)?.total);
                    const ch = vals.length > 1 && vals[vals.length - 2] != null ? Math.round((vals[vals.length - 1] - vals[vals.length - 2]) * 10) / 10 : null;
                    return (
                      <tr key={r.subject_id}>
                        <td data-label="Subject"><strong>{lookups.subjectMap[r.subject_id]?.name}</strong></td>
                        {vals.map((v, i) => <td key={terms[i]} data-label={terms[i]}>{v ?? '—'}</td>)}
                        <td data-label="Change">{ch === null ? '—' : <Badge color={ch >= 0 ? 'green' : 'red'}>{ch >= 0 ? '▲' : '▼'} {Math.abs(ch)}</Badge>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </>
  );
}
