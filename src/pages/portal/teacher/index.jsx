import { Bell, CalendarCheck, CalendarDays, ClipboardCheck, ClipboardList, FileSpreadsheet, Home, Library, Megaphone, MessageSquare, NotebookPen, School, UserCircle2, Users } from 'lucide-react';
import { usePortal } from '../../../context/PortalContext';
import { MessagesView } from '../common/Messages';
import { NoticesView } from '../common/Notices';
import { NotificationsView } from '../common/Notifications';
import { ProfileView } from '../common/Profile';
import { TimetableView } from '../common/Timetable';
import { AnnouncementsPanel } from './Announcements';
import { AttendanceRegister } from './Attendance';
import { ClassesView, StudentsList } from './Classes';
import { TeacherHome } from './Dashboard';
import { Gradebook } from './Gradebook';
import { ResourcesPanel } from './Resources';
import { SubmissionsReview } from './Submissions';
import { TasksPanel } from './Tasks';

export const teacherSections = [
  { id: 'home', label: 'Dashboard', icon: Home, group: 'Overview', component: TeacherHome },
  { id: 'classes', label: 'Classes & subjects', icon: School, group: 'Overview', component: ClassesView },
  { id: 'students', label: 'My students', icon: Users, group: 'Overview', component: () => <StudentsList /> },
  { id: 'timetable', label: 'Teaching timetable', icon: CalendarDays, group: 'Overview', component: () => { const { me } = usePortal(); return <TimetableView teacherId={me.profile.id} title="My teaching timetable" />; } },
  { id: 'tasks', label: 'Exercises & assignments', icon: NotebookPen, group: 'Teaching', component: TasksPanel },
  { id: 'submissions', label: 'Review submissions', icon: ClipboardCheck, group: 'Teaching', component: SubmissionsReview },
  { id: 'gradebook', label: 'Scores & results', icon: FileSpreadsheet, group: 'Teaching', component: Gradebook },
  { id: 'attendance', label: 'Mark attendance', icon: CalendarCheck, group: 'Teaching', component: AttendanceRegister },
  { id: 'resources', label: 'Learning resources', icon: Library, group: 'Teaching', component: ResourcesPanel },
  { id: 'announcements', label: 'Class announcements', icon: Megaphone, group: 'Communication', component: AnnouncementsPanel },
  { id: 'messages', label: 'Parent messages', icon: MessageSquare, group: 'Communication', component: () => <MessagesView subtitle="Communicate privately with parents of your students and the school office." /> },
  { id: 'notices', label: 'School notices', icon: ClipboardList, group: 'Communication', component: NoticesView },
  { id: 'notifications', label: 'Notifications', icon: Bell, group: 'Communication', component: NotificationsView },
  { id: 'profile', label: 'My profile', icon: UserCircle2, group: 'Account', component: ProfileView },
];
