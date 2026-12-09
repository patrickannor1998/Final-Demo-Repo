import { Users } from 'lucide-react';
import { Avatar, Badge, Card, Empty } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';

export const first = (name = '') => name.split(' ')[0];

export function NoChild() {
  return <Card><Empty icon={Users} title="No children linked to your account" text="Please contact the school office to link your child to your parent account." /></Card>;
}

export function ChildBanner() {
  const { child, lookups } = usePortal();
  if (!child) return null;
  const cls = lookups.classMap[child.class_id];
  return (
    <div className="child-banner">
      <Avatar name={child.name} src={child.photo} size={44} color="blue" />
      <span><small>Viewing</small><strong>{child.name}</strong></span>
      <Badge color="blue">{cls?.name}</Badge>
    </div>
  );
}

// ---------------- wrappers bound to the selected child ----------------
export const withChild = (render) => function ChildSection() {
  const { child } = usePortal();
  if (!child) return <NoChild />;
  return <>{render(child)}</>;
};
