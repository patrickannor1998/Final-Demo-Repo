import { CalendarCheck } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { opt } from '../../../context/PortalContext';
import { TERMS } from './helpers';

export function ExamsPanel() {
  return (
    <CrudPanel
      resource="exams" title="Examination timetable" subtitle="Schedule examinations. Students and parents see the timetable for their class." icon={CalendarCheck} createLabel="Exam paper"
      filters={[{ name: 'class_id', label: 'Class', options: (l) => opt(l.classes) }, { name: 'term', label: 'Term', options: TERMS }]}
      defaults={{ term: 'First Term', start_time: '09:00', end_time: '10:30' }}
      fields={[
        { name: 'title', label: 'Examination', required: true, placeholder: 'End of First Term Examination' },
        { name: 'class_id', label: 'Class', type: 'select', required: true, options: (l) => opt(l.classes) },
        { name: 'subject_id', label: 'Subject', type: 'select', required: true, options: (l) => opt(l.subjects) },
        { name: 'term', label: 'Term', type: 'select', options: TERMS, table: false },
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'start_time', label: 'Starts', type: 'time' },
        { name: 'end_time', label: 'Ends', type: 'time', table: false },
        { name: 'venue', label: 'Venue' },
      ]}
    />
  );
}
