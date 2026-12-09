import { useMemo, useState } from 'react';
import { Award, CalendarDays, CheckCircle2, Clock, FileText, Send, TrendingUp } from 'lucide-react';
import { Modal } from '../../../components/portal/Modal';
import { useToast } from '../../../components/portal/Toast';
import { Badge, Card, Empty, ErrorNote, Loading, PageHeader, Stat, StatusBadge, Tabs } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { average, taskStatus } from '../../../lib/academics';
import { fmtDate, fmtDateTime } from '../../../lib/format';
import { create, save } from '../../../services/api';

// ---------------- tasks (exercises / homework) ----------------
export function TasksView({ studentId, classId, types, title, subtitle, icon = FileText, canSubmit }) {
  const { lookups } = usePortal();
  const toast = useToast();
  const { data: tasks, loading } = useApi(classId ? `/r/tasks?class_id=${classId}` : null);
  const { data: subs, reload } = useApi(studentId ? `/r/submissions?student_id=${studentId}` : null);
  const [tab, setTab] = useState('To do');
  const [open, setOpen] = useState(null);

  const rows = useMemo(() => {
    const subMap = Object.fromEntries((subs || []).map((s) => [s.task_id, s]));
    return (tasks || []).filter((t) => types.includes(t.type)).map((t) => ({ ...t, sub: subMap[t.id], status: taskStatus(t, subMap[t.id]) }));
  }, [tasks, subs, types]);

  const groups = {
    'To do': rows.filter((r) => r.status === 'Pending' || r.status === 'Overdue'),
    Submitted: rows.filter((r) => r.status === 'Submitted'),
    Graded: rows.filter((r) => r.status === 'Graded'),
    All: rows,
  };
  const shown = groups[tab];

  return (
    <>
      <PageHeader title={title} subtitle={subtitle} icon={icon} />
      <div className="p-stats">
        <Stat icon={Clock} color="orange" label="To do" value={groups['To do'].length} onClick={() => setTab('To do')} />
        <Stat icon={Send} color="blue" label="Submitted" value={groups.Submitted.length} onClick={() => setTab('Submitted')} />
        <Stat icon={Award} color="green" label="Graded" value={groups.Graded.length} onClick={() => setTab('Graded')} />
        <Stat icon={TrendingUp} color="purple" label="Average score" value={(() => { const g = groups.Graded.map((r) => (r.sub.score / r.max_score) * 100); return g.length ? `${Math.round(average(g))}%` : '—'; })()} />
      </div>
      <Card pad>
        <Tabs tabs={Object.keys(groups).map((k) => ({ value: k, label: `${k} (${groups[k].length})` }))} value={tab} onChange={setTab} />
        {loading ? <Loading /> : shown.length === 0 ? <Empty icon={CheckCircle2} title={tab === 'To do' ? 'All caught up!' : 'Nothing here'} text={tab === 'To do' ? 'There is no outstanding work right now.' : undefined} /> : (
          <ul className="task-list">
            {shown.map((t) => {
              const s = lookups.subjectMap[t.subject_id];
              return (
                <li key={t.id} className={`task task--${t.status.toLowerCase()}`}>
                  <span className={`task__subject bg-${s?.color}`}>{s?.code}</span>
                  <div className="task__body">
                    <div className="task__top"><Badge color="gray">{t.type}</Badge> <StatusBadge status={t.status} /></div>
                    <strong>{t.title}</strong>
                    <small>{s?.name} · {lookups.teacherMap[t.teacher_id]?.name} · {t.due_date ? `Due ${fmtDate(t.due_date)}` : 'No due date'}</small>
                    {t.status === 'Graded' && (
                      <div className="task__grade"><strong>{t.sub.score}/{t.max_score}</strong>{t.sub.feedback && <span>“{t.sub.feedback}”</span>}</div>
                    )}
                  </div>
                  <button className="p-btn p-btn--soft p-btn--sm" onClick={() => setOpen(t)}>
                    {canSubmit && (t.status === 'Pending' || t.status === 'Overdue') ? 'Open & submit' : 'View'}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      {open && (
        <TaskModal
          task={open}
          canSubmit={canSubmit && open.status !== 'Graded'}
          onClose={() => setOpen(null)}
          onSubmit={async (content, attachment) => {
            if (open.sub) await save('submissions', open.sub.id, { task_id: open.id, content, attachment });
            else await create('submissions', { task_id: open.id, content, attachment });
            toast('Your work has been submitted. Well done!');
            reload();
            setOpen(null);
          }}
        />
      )}
    </>
  );
}

function TaskModal({ task, canSubmit, onClose, onSubmit }) {
  const { lookups } = usePortal();
  const [content, setContent] = useState(task.sub?.content || '');
  const [attachment, setAttachment] = useState(task.sub?.attachment || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const s = lookups.subjectMap[task.subject_id];
  return (
    <Modal title={task.title} onClose={onClose} wide>
      <div className="task-detail">
        <div className="task-detail__meta">
          <Badge color={s?.color}>{s?.name}</Badge> <Badge color="gray">{task.type}</Badge> <StatusBadge status={task.status} />
          <span><CalendarDays size={14} /> {task.due_date ? `Due ${fmtDate(task.due_date)}` : 'No due date'}</span>
          <span><Award size={14} /> Marked out of {task.max_score}</span>
        </div>
        <h4>Instructions</h4>
        <p className="task-detail__text">{task.instructions || 'No extra instructions.'}</p>
        {task.sub && (
          <div className="task-detail__sub">
            <h4>Submitted work <small>{fmtDateTime(task.sub.submitted_at)}</small></h4>
            <p>{task.sub.content}</p>
            {task.sub.attachment && <a href={task.sub.attachment} download className="p-link"><FileText size={14} /> Attachment</a>}
            {task.sub.status === 'Graded' && <p className="task__grade"><strong>Score: {task.sub.score}/{task.max_score}</strong> {task.sub.feedback}</p>}
          </div>
        )}
        {canSubmit && (
          <form className="p-form" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setError(''); try { await onSubmit(content, attachment); } catch (err) { setError(err.message); } finally { setBusy(false); } }}>
            <ErrorNote error={error} />
            <label className="p-field is-full">
              <span>{task.sub ? 'Update your answer' : 'Your answer'} <em>*</em></span>
              <textarea rows={6} required value={content} onChange={(e) => setContent(e.target.value)} placeholder="Type your answer here…" />
            </label>
            <label className="p-field is-full">
              <span>Attach a file (photo, PDF, Word, PowerPoint, Excel or text — max 2 MB)</span>
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,.pdf,.doc,.docx,.pptx,.xlsx,.txt" onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (f.size > 2e6) { setError('Please choose a file smaller than 2 MB.'); return; }
                const r = new FileReader();
                r.onload = () => setAttachment(r.result);
                r.readAsDataURL(f);
              }} />
            </label>
            <div className="p-form__actions">
              <button type="button" className="p-btn p-btn--ghost" onClick={onClose}>Cancel</button>
              <button className="p-btn p-btn--primary" disabled={busy}><Send size={16} /> {task.sub ? 'Resubmit' : 'Submit work'}</button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
