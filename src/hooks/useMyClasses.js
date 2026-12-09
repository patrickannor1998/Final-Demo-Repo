import { usePortal } from '../context/PortalContext';

/** Classes the signed-in user may work with (teacher: assigned; admin: all). */
export function useMyClasses() {
  const { me, lookups } = usePortal();
  return me.user.role === 'admin' ? lookups.classes : lookups.classes.filter((c) => me.classIds.includes(c.id));
}
