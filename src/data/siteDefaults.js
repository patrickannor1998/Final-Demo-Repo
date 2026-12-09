// Central place for all site content. Edit text, images and contact details here.

export const SCHOOL = {
  name: 'McCarthy Hill School',
  tagline: 'Learn • Connect • Grow',
  location: 'East Legon, Accra — Ghana',
  phone: '+233 (0) 24 000 0000',
  phoneAlt: '+233 (0) 30 000 0000',
  email: 'info@schooltrack.edu.gh',
  address: 'P.O. Box 123, East Legon, Accra, Ghana',
  hours: 'Mon – Fri: 7:00 AM – 4:00 PM',
};

// Local photos shipped with the site
export const LOCAL = {
  logo: '/images/logo.jpg',
  students: '/images/students.jpg',
  heroStudents: '/images/hero-students.jpg',
  building: '/images/school-building.jpg',
  campus: '/images/about-campus.jpg',
  adwoa: '/images/student-adwoa.jpg',
  nana: '/images/student-nana.jpg',
};

// Remote stock photos. Every image falls back gracefully if it cannot load,
// so you can replace these with your own photos in /public/images at any time.
const u = (id, w = 900) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;

// Main menu. `key` matches a page in config/pages.js; every link opens its own page.
export const NAV_LINKS = [
  { key: 'home', label: 'Home', href: '/' },
  { key: 'about', label: 'About', href: '/about' },
  {
    key: 'academics',
    label: 'Academics',
    href: '/academics',
    children: [
      { label: 'Kindergarten', hint: 'KG 1 – KG 2', href: '/academics#kindergarten' },
      { label: 'Primary School', hint: 'Basic 1 – 6', href: '/academics#primary-school' },
      { label: 'Junior High School', hint: 'JHS 1 – 3', href: '/academics#junior-high-school' },
    ],
  },
  { key: 'teachers', label: 'Teachers', href: '/teachers' },
  { key: 'notices', label: 'Notices', href: '/notices' },
  { key: 'activities', label: 'Activities', href: '/activities' },
  { key: 'gallery', label: 'Gallery', href: '/gallery' },
  { key: 'contact', label: 'Contact', href: '/contact' },
];

export const LOGIN_ROLES = [
  { key: 'parent', label: 'Parent Login', desc: "Track your child's progress, fees & meals", color: 'blue' },
  { key: 'student', label: 'Student Login', desc: 'Assignments, results & timetable', color: 'teal' },
  { key: 'teacher', label: 'Teacher Login', desc: 'Classes, attendance & grading', color: 'orange' },
  { key: 'admin', label: 'School Admin Login', desc: 'Manage the whole school', color: 'purple' },
];

export const FEATURES = [
  { icon: 'BookOpen', color: 'blue', title: 'Academic Excellence', text: 'Quality education and academic development.', target: 'academics' },
  { icon: 'Users', color: 'teal', title: 'Experienced Teachers', text: 'Learn from dedicated and qualified educators.', target: 'teachers' },
  { icon: 'Trophy', color: 'orange', title: 'Student Activities', text: 'Stay updated on school events and activities.', target: 'activities' },
  { icon: 'HeartHandshake', color: 'purple', title: 'Parent Engagement', text: "Keep parents connected with their children's education.", target: 'contact' },
];

export const STATS = [
  { icon: 'CalendarDays', color: 'blue', value: 25, suffix: '+', label: 'Years of Excellence' },
  { icon: 'Users', color: 'teal', value: 1200, suffix: '+', label: 'Happy Students' },
  { icon: 'GraduationCap', color: 'indigo', value: 50, suffix: '+', label: 'Experienced Teachers' },
  { icon: 'TrendingUp', color: 'purple', value: 100, suffix: '%', label: 'Focus on Student Growth' },
];

export const PROGRAMMES = [
  {
    icon: 'Baby',
    color: 'blue',
    name: 'Kindergarten',
    levels: 'KG 1 – KG 2',
    age: 'Ages 4 – 6',
    image: u('1588075592446-265fd1e6e76f'),
    text: 'A warm, play-based start where little learners build early literacy, numeracy, creativity and social confidence.',
    points: ['Phonics & early reading', 'Play-based learning', 'Daily nutritious meals'],
  },
  {
    icon: 'BookOpen',
    color: 'teal',
    name: 'Primary School',
    levels: 'Basic 1 – Basic 6',
    age: 'Ages 6 – 12',
    image: u('1529390079861-591de354faf5'),
    text: 'A strong foundation in English, Mathematics, Science, Ghanaian Language and Creative Arts, following the GES curriculum.',
    points: ['GES standards-based curriculum', 'ICT & coding club', 'Weekly progress reports'],
  },
  {
    icon: 'GraduationCap',
    color: 'purple',
    name: 'Junior High School',
    levels: 'JHS 1 – JHS 3',
    age: 'Ages 12 – 15',
    image: u('1427504494785-3a9ca7044f45'),
    text: 'Focused preparation for the BECE with career guidance, practical science, leadership and character development.',
    points: ['BECE preparation & mock exams', 'Science & ICT labs', 'Career guidance'],
  },
];

export const TEACHERS = [
  { name: 'Mrs. Abena Owusu', role: 'Head Teacher', subject: 'Leadership & English', image: u('1531123897727-8f129e1688ce', 500) },
  { name: 'Mr. Kwame Mensah', role: 'JHS Coordinator', subject: 'Mathematics', image: u('1522529599102-193c0d76b5b6', 500) },
  { name: 'Ms. Efua Asante', role: 'Primary Lead', subject: 'Integrated Science', image: u('1611432579699-484f7990b127', 500) },
  { name: 'Mr. Yaw Boateng', role: 'Sports Master', subject: 'Physical Education', image: u('1506277886164-e25aa3f4ef7f', 500) },
];

export const NOTICE_CATEGORIES = ['All', 'Admission', 'Examination', 'PTA', 'Academic', 'Events'];

export const NOTICES = [
  {
    category: 'Admission',
    title: 'Admission Open for 2027/2028 Academic Year',
    date: '2026-12-02',
    text: 'Applications are now open for KG, Primary and JHS. Visit the admissions office or apply online through the parent portal.',
  },
  {
    category: 'Academic',
    title: 'Second Term Reopens on Tuesday, 6th January 2027',
    date: '2026-12-05',
    text: 'All pupils are expected to report by 7:30 AM in full school uniform. Fees and textbook lists are available on the portal.',
  },
  {
    category: 'Examination',
    title: 'JHS 3 BECE Mock Examination Timetable Released',
    date: '2026-11-28',
    text: 'The mock examination begins on 19th January 2027. Download the full timetable from the student portal.',
  },
  {
    category: 'PTA',
    title: 'PTA General Meeting — Saturday, 17th January',
    date: '2026-11-25',
    text: 'All parents and guardians are invited to the school assembly hall at 9:00 AM to discuss the second-term development plan.',
  },
  {
    category: 'Events',
    title: 'Independence Day Celebration & March Past',
    date: '2026-11-20',
    text: 'Pupils will take part in the 6th March parade, cultural drumming and poetry recitals. Rehearsals start in February.',
  },
  {
    category: 'Academic',
    title: 'School Feeding Menu Updated for Second Term',
    date: '2026-11-15',
    text: 'The new weekly menu includes jollof rice, waakye, banku & okro stew and fresh fruit. Parents can view daily meals on the app.',
  },
];

export const ACTIVITIES = [
  { day: '14', month: 'Jan', title: 'Inter-House Sports Festival', time: '8:00 AM – 3:00 PM', place: 'School Park', icon: 'Trophy', color: 'orange' },
  { day: '23', month: 'Jan', title: 'Science & Innovation Fair', time: '9:00 AM – 1:00 PM', place: 'Assembly Hall', icon: 'FlaskConical', color: 'teal' },
  { day: '06', month: 'Mar', title: 'Independence Day March Past', time: '7:30 AM', place: 'Community Park', icon: 'Flag', color: 'blue' },
  { day: '20', month: 'Mar', title: 'Cultural Day & Kente Show', time: '10:00 AM – 2:00 PM', place: 'School Grounds', icon: 'Music', color: 'purple' },
];

export const GALLERY_FILTERS = ['All', 'Classroom', 'Sports', 'Culture', 'Events'];

export const GALLERY = [
  { category: 'Classroom', title: 'Students learning together', image: u('1588072432836-e10032774350'), size: 'tall' },
  { category: 'Sports', title: 'Inter-house athletics', image: u('1461896836934-ffe607ba8211'), size: 'wide' },
  { category: 'Culture', title: 'Cultural day smiles', image: u('1488521787991-ed7bbaae773c') },
  { category: 'Classroom', title: 'Teacher guiding pupils', image: u('1577896851231-70ef18881754') },
  { category: 'Events', title: 'Graduation & prize-giving day', image: u('1627556704302-624286467c65'), size: 'wide' },
  { category: 'Sports', title: 'Football training', image: u('1517466787929-bc90951d0974') },
  { category: 'Classroom', title: 'Story time with our pupils', image: u('1542810634-71277d95dcbb'), size: 'wide' },
  { category: 'Events', title: 'Our proud students', image: LOCAL.students, size: 'tall' },
  { category: 'Culture', title: 'Music & drumming club', image: u('1511379938547-c1f69419868d') },
  { category: 'Classroom', title: 'Our modern library', image: u('1564981797816-1043664bf78d'), size: 'wide' },
];

export const TESTIMONIALS = [
  {
    name: 'Mr. Emmanuel Tetteh',
    role: 'Parent of KG & Primary pupils',
    image: u('1531384441138-2736e62e0919', 200),
    text: 'McCarthy Hill School keeps me informed every single day. I see my children’s assignments, results, PTA notices and even what they ate for lunch.',
    rating: 5,
  },
  {
    name: 'Adwoa Mensima',
    role: 'JHS 3 Student',
    image: LOCAL.adwoa,
    text: 'My teachers really care. The mock exams and extra classes gave me the confidence I needed for the BECE.',
    rating: 5,
  },
  {
    name: 'Nana Ama Boakye',
    role: 'JHS 2 Student',
    image: LOCAL.nana,
    text: 'I love the clubs and sports here. Checking my homework and timetable on the student portal makes school so easy.',
    rating: 5,
  },
];

export const FOOTER_LINKS = {
  quick: [
    { label: 'About Us', href: '/about' },
    { label: 'Our Teachers', href: '/teachers' },
    { label: 'Notices', href: '/notices' },
    { label: 'Gallery', href: '/gallery' },
    { label: 'Contact Us', href: '/contact' },
  ],
  programmes: [
    { label: 'Kindergarten', href: '/academics#kindergarten' },
    { label: 'Primary School', href: '/academics#primary-school' },
    { label: 'Junior High School', href: '/academics#junior-high-school' },
    { label: 'After-School Clubs', href: '/activities' },
    { label: 'School Feeding', href: '/academics' },
  ],
};
