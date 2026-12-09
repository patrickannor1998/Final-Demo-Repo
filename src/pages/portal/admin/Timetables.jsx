import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { Card, Loading, PageHeader } from '../../../components/portal/ui';
import { opt, usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { DAYS } from './helpers';
import { TimetableGrid } from '../common/Timetable';

export function TimetableAdmin() {
  const { lookups } = usePortal();
  const [classId, setClassId] = useState(lookups.classes[0]?.id);
  const [version, setVersion] = useState(0);
  const { data } = useApi(`/r/timetable?class_id=${classId}&v=${version}`);
  return (
    <>
      <PageHeader title="Academic timetables" subtitle="Build the weekly lesson timetable for each class." icon={CalendarDays}
        actions={<select className="p-select" value={classId} onChange={(e) => setClassId(Number(e.target.value))} aria-label="Class">{lookups.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>} />
      <Card title={`${lookups.classMap[classId]?.name} · weekly timetable`} icon={CalendarDays}>{data ? <TimetableGrid rows={data} /> : <Loading />}</Card>
      <CrudPanel
        key={classId}
        resource="timetable" header={false} createLabel="Lesson" params={{ class_id: classId }} defaults={{ class_id: classId, day: 'Monday', period: 1 }}
        onChanged={() => setVersion((v) => v + 1)} pageSize={10}
        filters={[{ name: 'day', label: 'Day', options: DAYS }]}
        fields={[
          { name: 'class_id', label: 'Class', type: 'select', required: true, options: (l) => opt(l.classes), table: false },
          { name: 'day', label: 'Day', type: 'select', required: true, options: DAYS },
          { name: 'period', label: 'Period', type: 'number', required: true, min: 1, max: 10 },
          { name: 'start_time', label: 'Starts', type: 'time', required: true },
          { name: 'end_time', label: 'Ends', type: 'time', required: true },
          { name: 'subject_id', label: 'Subject', type: 'select', required: true, options: (l) => opt(l.subjects) },
          { name: 'teacher_id', label: 'Teacher', type: 'select', options: (l) => opt(l.teachers) },
        ]}
      />
    </>
  );
}
