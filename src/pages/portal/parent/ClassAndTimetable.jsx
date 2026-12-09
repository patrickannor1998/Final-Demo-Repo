import { CalendarDays } from 'lucide-react';
import { Card, Loading } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { ClassInfoView } from '../common/ClassInfo';
import { TimetableGrid } from '../common/Timetable';
import { first, NoChild } from './helpers';

export function ClassAndTimetable() {
  const { child } = usePortal();
  const { data } = useApi(child ? `/r/timetable?class_id=${child.class_id}` : null);
  if (!child) return <NoChild />;
  return (
    <>
      <ClassInfoView classId={child.class_id} title={`${first(child.name)}’s class & teachers`} />
      <Card title="Weekly class timetable" icon={CalendarDays}>{data ? <TimetableGrid rows={data} /> : <Loading />}</Card>
    </>
  );
}
