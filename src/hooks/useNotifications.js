import { useEffect } from 'react';
import { useApi } from './useApi';

// ---------------- notifications ----------------
/** The signed-in user's recent notifications, shaped for <ActivityFeed>. */
export function useNotificationFeed(limit = 8) {
  const { data, reload } = useApi(`/r/notifications?limit=${limit}`);
  useEffect(() => {
    window.addEventListener('schooltrack:notifications', reload);
    return () => window.removeEventListener('schooltrack:notifications', reload);
  }, [reload]);
  return data && data.map((n) => ({ id: n.id, kind: n.kind, title: n.title, text: n.message, time: n.created_at, link: n.link, unread: !n.is_read }));
}

/** Live count of unread notifications (dashboards). */
export function useUnread() {
  const { data, reload } = useApi('/r/notifications?is_read=0&limit=500');
  useEffect(() => {
    window.addEventListener('schooltrack:notifications', reload);
    return () => window.removeEventListener('schooltrack:notifications', reload);
  }, [reload]);
  return data ? data.length : '…';
}
