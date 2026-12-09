import { useState } from 'react';
import { Megaphone } from 'lucide-react';
import { Modal } from '../../../components/portal/Modal';
import { Badge, Card, Empty, Loading, PageHeader, Tabs } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { fmtDate } from '../../../lib/format';

// ---------------- notices / activities / resources ----------------
const NOTICE_COLOR = { Admission: 'blue', Examination: 'orange', PTA: 'teal', Academic: 'indigo', Events: 'purple', Class: 'green', General: 'gray' };

export function NoticeList({ rows, limit }) {
  const { lookups } = usePortal();
  const [open, setOpen] = useState(null);
  const list_ = limit ? rows.slice(0, limit) : rows;
  if (!list_.length) return <Empty icon={Megaphone} title="No notices yet" />;
  return (
    <>
      <ul className="notice-list">
        {list_.map((n) => (
          <li key={n.id}>
            <button onClick={() => setOpen(n)}>
              <div className="notice-list__top">
                <Badge color={NOTICE_COLOR[n.category] || 'gray'}>{n.category}</Badge>
                {n.class_id && <Badge color="green">{lookups.classMap[n.class_id]?.name}</Badge>}
                <small>{fmtDate(n.date)}</small>
              </div>
              <strong>{n.title}</strong>
              <span>{n.text}</span>
            </button>
          </li>
        ))}
      </ul>
      {open && (
        <Modal title={open.title} onClose={() => setOpen(null)}>
          <p className="muted"><Badge color={NOTICE_COLOR[open.category] || 'gray'}>{open.category}</Badge> · {fmtDate(open.date)} · {open.author_name || 'School Administration'}</p>
          <p className="p-pre">{open.text}</p>
        </Modal>
      )}
    </>
  );
}

export function NoticesView({ title = 'School notices' }) {
  const { data, loading } = useApi('/r/notices');
  const [cat, setCat] = useState('All');
  const cats = ['All', ...new Set((data || []).map((n) => n.category))];
  const rows = (data || []).filter((n) => n.published && (cat === 'All' || n.category === cat));
  return (
    <>
      <PageHeader title={title} subtitle="Announcements from the school and your class teachers." icon={Megaphone} />
      <Card pad>
        <Tabs tabs={cats} value={cat} onChange={setCat} />
        {loading ? <Loading /> : <NoticeList rows={rows} />}
      </Card>
    </>
  );
}
