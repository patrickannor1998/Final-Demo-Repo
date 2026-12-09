import { BookOpen, ExternalLink, FileText } from 'lucide-react';
import { Badge, Card, Empty, Loading, PageHeader } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';

export function ResourcesView({ classId }) {
  const { lookups } = usePortal();
  const { data, loading } = useApi(classId ? `/r/resources?class_id=${classId}` : null);
  return (
    <>
      <PageHeader title="Learning resources" subtitle="Notes, links and materials shared by your teachers." icon={BookOpen} />
      {loading ? <Loading /> : !(data || []).length ? <Card><Empty icon={BookOpen} title="No resources yet" /></Card> : (
        <div className="resource-grid">
          {data.map((r) => {
            const s = lookups.subjectMap[r.subject_id];
            return (
              <article key={r.id} className={`resource resource--${s?.color || 'blue'}`}>
                <span className={`resource__icon bg-${s?.color || 'blue'}`}>{r.type === 'Link' ? <ExternalLink size={20} /> : <FileText size={20} />}</span>
                <Badge color={s?.color}>{s?.name}</Badge>
                <h3>{r.title}</h3>
                <p>{r.description}</p>
                {r.url ? <a className="p-btn p-btn--soft p-btn--sm" href={r.url} target="_blank" rel="noreferrer">Open <ExternalLink size={14} /></a> : <Badge color="gray">{r.type}</Badge>}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
