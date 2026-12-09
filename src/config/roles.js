import { BookUser, GraduationCap, ShieldCheck, Users } from 'lucide-react';

export const ROLES = {
  parent: {
    label: 'Parent Portal', short: 'Parent', icon: Users, color: 'blue', space: 'Family hub',
    headline: 'Stay close to your child’s learning',
    features: ['Homework, results and attendance at a glance', 'See what your child eats at school every day', 'Message teachers and get instant notifications'],
    idLabel: 'Username, phone or email', image: '/images/students.jpg', position: '50% 35%',
  },
  student: {
    label: 'Student Portal', short: 'Student', icon: GraduationCap, color: 'teal', space: 'My learning space',
    headline: 'Your learning, all in one place',
    features: ['Check your homework and submit assignments', 'See your timetable and exam dates', 'Track your results and attendance'],
    idLabel: 'Username or student ID', image: '/images/students.jpg', position: '20% 40%',
  },
  teacher: {
    label: 'Teacher Portal', short: 'Teacher', icon: BookUser, color: 'indigo', space: 'Classroom workspace',
    headline: 'Teach, track and connect',
    features: ['Publish class exercises and grade submissions', 'Mark attendance and record scores', 'Send announcements to your classes and parents'],
    idLabel: 'Username or staff email', image: '/images/school-building.jpg', position: '50% 50%',
  },
  admin: {
    label: 'School Admin', short: 'Admin', icon: ShieldCheck, color: 'navy', space: 'School command centre',
    headline: 'Run your whole school from one dashboard',
    features: ['Manage students, staff, classes and subjects', 'Publish notices, meals and timetables', 'Monitor admissions, attendance and performance'],
    idLabel: 'Admin username or email', image: '/images/school-building.jpg', position: '50% 30%',
  },
};

// Demo accounts (created by server/seed.js). Only offered on the login page in development builds.
export const DEMO_LOGINS = {
  parent: ['emmanuel.tetteh', 'Parent@2026'],
  student: ['adwoa.mensima', 'Student@2026'],
  teacher: ['kwame.mensah', 'Teacher@2026'],
  admin: ['admin', 'Admin@2026'],
};
