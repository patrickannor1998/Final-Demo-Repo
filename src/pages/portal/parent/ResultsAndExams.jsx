import { useState } from 'react';
import { Tabs } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { ExamsView } from '../common/Exams';
import { ResultsView } from '../common/Results';
import { NoChild } from './helpers';

export function ResultsAndExams() {
  const { child } = usePortal();
  const [tab, setTab] = useState('Results');
  if (!child) return <NoChild />;
  return (
    <>
      <div className="p-tabs-top"><Tabs tabs={['Results', 'Exam timetable']} value={tab} onChange={setTab} /></div>
      {tab === 'Results' ? <ResultsView studentId={child.id} name={child.name} /> : <ExamsView classId={child.class_id} />}
    </>
  );
}
