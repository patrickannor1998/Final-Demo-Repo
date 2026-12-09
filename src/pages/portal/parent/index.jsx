import { Award, Bell, BookOpen, CalendarCheck, FileText, Home, Megaphone, MessageCircle, MessageSquare, NotebookPen, School, TrendingUp, Trophy, UserCircle2, Users, Utensils } from 'lucide-react';
import { ActivitiesView } from '../common/Activities';
import { AttendanceView } from '../common/Attendance';
import { MealsView } from '../common/Meals';
import { MessagesView } from '../common/Messages';
import { NoticesView } from '../common/Notices';
import { NotificationsView } from '../common/Notifications';
import { PerformanceView } from '../common/Performance';
import { ProfileView } from '../common/Profile';
import { SchoolInfoView } from '../common/SchoolInfo';
import { ChildTasks } from './ChildTasks';
import { ChildrenView } from './Children';
import { ClassAndTimetable } from './ClassAndTimetable';
import { ParentHome } from './Dashboard';
import { FeedbackView } from './Feedback';
import { ResultsAndExams } from './ResultsAndExams';
import { first, withChild } from './helpers';

export const parentSections = [
  { id: 'home', label: 'Dashboard', icon: Home, group: 'Overview', component: ParentHome },
  { id: 'children', label: 'My children', icon: Users, group: 'Overview', component: ChildrenView },
  { id: 'class', label: 'Class & teacher', icon: School, group: 'Overview', component: ClassAndTimetable },
  { id: 'exercises', label: 'Class exercises', icon: FileText, group: 'Learning', component: ChildTasks(['Class Exercise'], 'Daily class exercises', FileText, (c) => `Exercises given in class to ${first(c.name)}`) },
  { id: 'homework', label: 'Homework & assignments', icon: NotebookPen, group: 'Learning', component: ChildTasks(['Homework', 'Assignment'], 'Homework & assignments', NotebookPen, (c) => `Work set for ${first(c.name)} to complete`) },
  { id: 'performance', label: 'Academic performance', icon: TrendingUp, group: 'Learning', component: withChild((c) => <PerformanceView studentId={c.id} classId={c.class_id} name={c.name} />) },
  { id: 'results', label: 'Exam results', icon: Award, group: 'Learning', component: ResultsAndExams },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck, group: 'Learning', component: withChild((c) => <AttendanceView studentId={c.id} name={c.name} />) },
  { id: 'meals', label: 'School meals', icon: Utensils, group: 'School life', component: () => <MealsView canFeedback /> },
  { id: 'activities', label: 'Activities', icon: Trophy, group: 'School life', component: ActivitiesView },
  { id: 'notices', label: 'Announcements', icon: Megaphone, group: 'School life', component: NoticesView },
  { id: 'school', label: 'School information', icon: BookOpen, group: 'School life', component: SchoolInfoView },
  { id: 'notifications', label: 'Notifications', icon: Bell, group: 'Communication', component: NotificationsView },
  { id: 'messages', label: 'Messages', icon: MessageSquare, group: 'Communication', component: () => <MessagesView subtitle="Talk privately with your child’s teachers and the school office." /> },
  { id: 'feedback', label: 'Feedback', icon: MessageCircle, group: 'Communication', component: FeedbackView },
  { id: 'profile', label: 'My profile', icon: UserCircle2, group: 'Account', component: ProfileView },
];
