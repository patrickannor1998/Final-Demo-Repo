import { Award, Bell, CalendarCheck, CalendarDays, FileText, Home, Library, Megaphone, NotebookPen, School, Shapes, Trophy, UserCircle2 } from 'lucide-react';
import { ActivitiesView } from '../common/Activities';
import { AttendanceView } from '../common/Attendance';
import { ClassInfoView } from '../common/ClassInfo';
import { ExamsView } from '../common/Exams';
import { NoticesView } from '../common/Notices';
import { NotificationsView } from '../common/Notifications';
import { ProfileView } from '../common/Profile';
import { ResourcesView } from '../common/Resources';
import { ResultsView } from '../common/Results';
import { TasksView } from '../common/Tasks';
import { TimetableView } from '../common/Timetable';
import { StudentHome } from './Dashboard';
import { SubjectsView } from './Subjects';
import { mine } from './helpers';

export const studentSections = [
  { id: 'home', label: 'Home', icon: Home, group: 'My school', component: StudentHome },
  { id: 'class', label: 'My class', icon: School, group: 'My school', component: mine((p) => <ClassInfoView classId={p.class_id} title="My class & teachers" />) },
  { id: 'subjects', label: 'My subjects', icon: Shapes, group: 'My school', component: SubjectsView },
  { id: 'timetable', label: 'Timetable', icon: CalendarDays, group: 'My school', component: mine((p) => <TimetableView classId={p.class_id} title="My weekly timetable" />) },
  { id: 'exercises', label: 'Class exercises', icon: FileText, group: 'My work', component: mine((p) => <TasksView studentId={p.id} classId={p.class_id} types={['Class Exercise']} title="Class exercises" subtitle="Exercises from your lessons" icon={FileText} canSubmit />) },
  { id: 'homework', label: 'Homework', icon: NotebookPen, group: 'My work', component: mine((p) => <TasksView studentId={p.id} classId={p.class_id} types={['Homework', 'Assignment']} title="Homework & assignments" subtitle="Open a task, write your answer and press Submit." icon={NotebookPen} canSubmit />) },
  { id: 'resources', label: 'Resources', icon: Library, group: 'My work', component: mine((p) => <ResourcesView classId={p.class_id} />) },
  { id: 'exams', label: 'Exam timetable', icon: CalendarCheck, group: 'Exams', component: mine((p) => <ExamsView classId={p.class_id} />) },
  { id: 'results', label: 'My results', icon: Award, group: 'Exams', component: mine((p) => <ResultsView studentId={p.id} />) },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck, group: 'Exams', component: mine((p) => <AttendanceView studentId={p.id} />) },
  { id: 'notices', label: 'Notices', icon: Megaphone, group: 'School news', component: NoticesView },
  { id: 'activities', label: 'Activities', icon: Trophy, group: 'School news', component: ActivitiesView },
  { id: 'notifications', label: 'Notifications', icon: Bell, group: 'School news', component: NotificationsView },
  { id: 'profile', label: 'My profile', icon: UserCircle2, group: 'Me', component: ProfileView },
];
