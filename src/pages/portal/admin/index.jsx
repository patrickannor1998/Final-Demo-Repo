import { Award, Bell, BookOpen, BookOpenCheck, CalendarCheck, CalendarDays, ClipboardList, Coffee, FileText, Globe, GraduationCap, Home, Image, Layers, Megaphone, MessageCircle, MessageSquare, School, Settings, TrendingUp, Trophy, UserCheck, UserCog, UserPlus, Users, Utensils } from 'lucide-react';
import { ActivitiesPanel } from './Activities';
import { AdmissionsPanel } from './Admissions';
import { AttendanceAdmin } from './Attendance';
import { BroadcastView } from './Broadcast';
import { ClassesPanel } from './Classes';
import { ExamsPanel } from './Exams';
import { FeedbackPanel } from './Feedback';
import { GalleryPanel } from './Gallery';
import { MealsPanel, MealTimetablePanel } from './Meals';
import { NoticesPanel } from './Notices';
import { AdminHome } from './Overview';
import { ParentsPanel } from './Parents';
import { PerformanceAdmin } from './Performance';
import { ProgrammesPanel } from './Programmes';
import { SettingsAdmin } from './Settings';
import { StudentsPanel } from './Students';
import { SubjectsPanel } from './Subjects';
import { TasksAdmin } from './Tasks';
import { AssignmentsPanel } from './TeacherAssignments';
import { TeachersPanel } from './Teachers';
import { TimetableAdmin } from './Timetables';
import { UsersPanel } from './Users';
import { WebsiteAdmin } from './Website';
import { MessagesView } from '../common/Messages';
import { NotificationsView } from '../common/Notifications';
import { Gradebook } from '../teacher/Gradebook';

export const adminSections = [
  { id: 'home', label: 'Overview', icon: Home, group: 'Overview', component: AdminHome },
  { id: 'performance', label: 'Performance', icon: TrendingUp, group: 'Overview', component: PerformanceAdmin, area: 'academics' },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck, group: 'Overview', component: AttendanceAdmin, area: 'attendance' },
  { id: 'students', label: 'Students', icon: GraduationCap, group: 'People', component: StudentsPanel, area: 'students' },
  { id: 'parents', label: 'Parents', icon: Users, group: 'People', component: ParentsPanel, area: 'students' },
  { id: 'teachers', label: 'Teachers', icon: UserCheck, group: 'People', component: TeachersPanel, area: 'staff' },
  { id: 'admissions', label: 'Admissions', icon: UserPlus, group: 'People', component: AdmissionsPanel, area: 'admissions' },
  { id: 'classes', label: 'Classes', icon: School, group: 'Academics', component: ClassesPanel, area: 'academics' },
  { id: 'subjects', label: 'Subjects', icon: BookOpen, group: 'Academics', component: SubjectsPanel, area: 'academics' },
  { id: 'assignments', label: 'Teacher assignments', icon: Layers, group: 'Academics', component: AssignmentsPanel, area: 'academics' },
  { id: 'programmes', label: 'Programmes', icon: BookOpenCheck, group: 'Academics', component: ProgrammesPanel, area: 'academics' },
  { id: 'timetable', label: 'Timetables', icon: CalendarDays, group: 'Academics', component: TimetableAdmin, area: 'academics' },
  { id: 'exams', label: 'Exam timetable', icon: CalendarCheck, group: 'Academics', component: ExamsPanel, area: 'academics' },
  { id: 'results', label: 'Exam results', icon: Award, group: 'Academics', component: Gradebook, area: 'academics' },
  { id: 'tasks', label: 'Assignments & exercises', icon: ClipboardList, group: 'Academics', component: TasksAdmin, area: 'academics' },
  { id: 'meal-timetable', label: 'Weekly meals', icon: Utensils, group: 'School life', component: MealTimetablePanel, area: 'meals' },
  { id: 'meals', label: 'Daily meals', icon: Coffee, group: 'School life', component: MealsPanel, area: 'meals' },
  { id: 'activities', label: 'Activities', icon: Trophy, group: 'School life', component: ActivitiesPanel, area: 'communication' },
  { id: 'notices', label: 'Notices', icon: Megaphone, group: 'School life', component: NoticesPanel, area: 'communication' },
  { id: 'gallery', label: 'Gallery', icon: Image, group: 'School life', component: GalleryPanel, area: 'website' },
  { id: 'feedback', label: 'Parent feedback', icon: MessageCircle, group: 'Communication', component: FeedbackPanel, area: ['communication', 'meals'] },
  { id: 'broadcast', label: 'Notifications', icon: Bell, group: 'Communication', component: BroadcastView, area: 'communication' },
  { id: 'messages', label: 'Messages', icon: MessageSquare, group: 'Communication', component: MessagesView },
  { id: 'notifications', label: 'My alerts', icon: FileText, group: 'Communication', component: NotificationsView },
  { id: 'website', label: 'Website content', icon: Globe, group: 'System', component: WebsiteAdmin, area: 'website' },
  { id: 'users', label: 'Users & permissions', icon: UserCog, group: 'System', component: UsersPanel, area: ['users', 'students', 'staff'] },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'System', component: SettingsAdmin, area: 'settings' },
];
