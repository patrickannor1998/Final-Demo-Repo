import { Bell, CheckCheck } from 'lucide-react';
import { Card, Empty, Loading, PageHeader } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { timeAgo } from '../../../lib/format';
import { api, save } from '../../../services/api';

export function NotificationsView() {
  const { go } = usePortal();
  const { data, loading, reload } = useApi('/r/notifications?limit=200');
  const refresh = () => { reload(); window.dispatchEvent(new Event('schooltrack:notifications')); };
  return (
    <>
      <PageHeader title="Notifications" subtitle="Alerts about new homework, results, meals, notices and messages." icon={Bell}
        actions={<button className="p-btn p-btn--soft" onClick={async () => { await api('/notifications/read-all', { method: 'POST' }); refresh(); }}><CheckCheck size={16} /> Mark all as read</button>} />
      <Card pad={false}>
        {loading ? <Loading /> : !(data || []).length ? <Empty icon={Bell} title="No notifications" /> : (
          <ul className="notif-list">
            {data.map((n) => (
              <li key={n.id} className={n.is_read ? '' : 'is-unread'}>
                <span className={`nb__dot nb__dot--${n.kind}`} />
                <div>
                  <strong>{n.title}</strong>
                  {n.message && <p>{n.message}</p>}
                  <small>{timeAgo(n.created_at)}</small>
                </div>
                <div className="notif-list__actions">
                  {!n.is_read && <button className="p-link" onClick={async () => { await save('notifications', n.id, { is_read: 1 }); refresh(); }}>Mark read</button>}
                  {n.link && <button className="p-btn p-btn--soft p-btn--sm" onClick={async () => { if (!n.is_read) await save('notifications', n.id, { is_read: 1 }); go(n.link); }}>Open</button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
