import { usePortal } from '../../../context/PortalContext';

export const mine = (render) => function StudentSection() {
  const { me } = usePortal();
  return render(me.profile || {});
};
