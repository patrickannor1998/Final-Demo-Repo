import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Download } from 'lucide-react';
import { DataTable } from '../../../components/portal/DataTable';
import { FormModal } from '../../../components/portal/Form';
import { useToast } from '../../../components/portal/Toast';
import { Card, Empty, Loading, PageHeader, StatusBadge } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { fmtDateTime } from '../../../lib/format';
import { save } from '../../../services/api';

// ---------------- submissions ----------------
export function SubmissionsReview() {
  const { me, lookups } = usePortal();
  const toast = useToast();
  const isAdmin = me.user.role === 'admin';
  const { data: tasks } = useApi(isAdmin ? '/r/tasks' : `/r/tasks?teacher_id=${me.profile.id}`);
  const { data: subs, reload } = useApi('/r/submissions');
  const { data: students } = useApi('/r/students');
  const [taskId, setTaskId] = useState(() => sessionStorage.getItem('schooltrack_task') || '');
  const [status, setStatus] = useState('Submitted');
  const [grading, setGrading] = useState(null);
  useEffect(() => sessionStorage.removeItem('schooltrack_task'), []);

  const taskMap = Object.fromEntries((tasks || []).map((t) => [t.id, t]));
  const studentMap = Object.fromEntries((students || []).map((s) => [s.id, s]));
  const rows = (subs || []).filter((s) => taskMap[s.task_id] && (!taskId || s.task_id === Number(taskId)) && (!status || s.status === status));
  const task = taskId && taskMap[taskId];
  const missing = task ? (students || []).filter((s) => s.class_id === task.class_id && !(subs || []).some((x) => x.task_id === task.id && x.student_id === s.id)) : [];

  return (
    <>
      <PageHeader title="Review submissions" subtitle="Read your students' work, give a score and feedback." icon={ClipboardCheck} />
      <Card pad>
        {!tasks || !subs ? <Loading /> : (
          <DataTable
            rows={rows}
            onRowClick={setGrading}
            toolbar={(
              <>
                <select className="p-select" value={taskId} onChange={(e) => setTaskId(e.target.value)} aria-label="Task">
                  <option value="">All tasks</option>
                  {tasks.map((t) => <option key={t.id} value={t.id}>{lookups.classMap[t.class_id]?.name} · {t.title}</option>)}
                </select>
                <select className="p-select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
                  <option value="">Any status</option><option>Submitted</option><option>Graded</option>
                </select>
              </>
            )}
            empty={<Empty icon={CheckCircle2} title={status === 'Submitted' ? 'Nothing waiting to be marked' : 'No submissions'} />}
            columns={[
              { key: 'student', label: 'Student', render: (s) => <strong>{studentMap[s.student_id]?.name}</strong>, text: (s) => studentMap[s.student_id]?.name },
              { key: 'task', label: 'Task', render: (s) => taskMap[s.task_id]?.title, text: (s) => taskMap[s.task_id]?.title },
              { key: 'class', label: 'Class', render: (s) => lookups.classMap[taskMap[s.task_id]?.class_id]?.name },
              { key: 'submitted_at', label: 'Submitted', render: (s) => fmtDateTime(s.submitted_at) },
              { key: 'status', label: 'Status', render: (s) => <StatusBadge status={s.status} /> },
              { key: 'score', label: 'Score', render: (s) => (s.score != null ? `${s.score}/${taskMap[s.task_id]?.max_score}` : '—') },
              { key: 'act', label: '', render: (s) => <button className="p-btn p-btn--soft p-btn--xs">{s.status === 'Graded' ? 'Edit mark' : 'Mark'}</button> },
            ]}
          />
        )}
        {task && missing.length > 0 && (
          <p className="p-note"><strong>Not yet submitted ({missing.length}):</strong> {missing.map((s) => s.name).join(', ')}</p>
        )}
      </Card>
      {grading && (
        <FormModal
          title={`Mark: ${studentMap[grading.student_id]?.name}`}
          submitLabel="Save mark"
          initial={{ score: grading.score ?? '', feedback: grading.feedback || '' }}
          intro={(
            <div className="work-box">
              <small>{taskMap[grading.task_id]?.title} · submitted {fmtDateTime(grading.submitted_at)}</small>
              <p>{grading.content}</p>
              {grading.attachment && <a className="p-link" href={grading.attachment} download><Download size={14} /> Download attachment</a>}
            </div>
          )}
          fields={[
            { name: 'score', label: `Score (out of ${taskMap[grading.task_id]?.max_score})`, type: 'number', required: true, min: 0, max: taskMap[grading.task_id]?.max_score, step: 0.5 },
            { name: 'feedback', label: 'Feedback to student', type: 'textarea', full: true, placeholder: 'Well done! Remember to show your working.' },
          ]}
          onSubmit={async (v) => {
            await save('submissions', grading.id, { score: Number(v.score), feedback: v.feedback, status: 'Graded' });
            toast('Mark saved. The student and parent have been notified.');
            reload();
          }}
          onClose={() => setGrading(null)}
        />
      )}
    </>
  );
}
