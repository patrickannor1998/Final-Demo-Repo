// Every address on the site. Each one is served as its own HTML document (see server/pages.js),
// so moving between website pages is a normal page load, not in-page scrolling.
// Plain data with no imports: the dev server, the build and the production server read it too.

/** Public website pages, in menu order. */
export const SITE_PAGES = [
  {
    key: 'home', path: '/', label: 'Home', title: '',
    description: 'McCarthy Hill School — a Ghanaian basic school connecting parents, teachers and students for a better learning experience.',
  },
  {
    key: 'about', path: '/about', label: 'About', title: 'About Us',
    banner: { eyebrow: 'About our school', title: 'About', highlight: 'Us', text: 'Our story, our values and the numbers behind a caring school community.' },
    description: 'Learn about McCarthy Hill School — our history, values, facilities and achievements.',
  },
  {
    key: 'academics', path: '/academics', label: 'Academics', title: 'Academics',
    banner: { eyebrow: 'Academic programmes', title: 'Our', highlight: 'Programmes', text: 'A complete basic-school journey, from the first day of Kindergarten to the BECE.' },
    description: 'Kindergarten, Primary and Junior High School programmes at McCarthy Hill School.',
  },
  {
    key: 'teachers', path: '/teachers', label: 'Teachers', title: 'Our Teachers',
    banner: { eyebrow: 'Meet our educators', title: 'Our', highlight: 'Teachers', text: 'Trained, caring teachers who bring patience and experience to every classroom.' },
    description: 'Meet the teachers and staff of McCarthy Hill School.',
  },
  {
    key: 'notices', path: '/notices', label: 'Notices', title: 'Notices & Announcements',
    banner: { eyebrow: 'Stay informed', title: 'Notices &', highlight: 'Announcements', text: 'Admissions, examinations, PTA meetings and everything else parents need to know.' },
    description: 'The latest notices and announcements from McCarthy Hill School.',
  },
  {
    key: 'activities', path: '/activities', label: 'Activities', title: 'Activities & Events',
    banner: { eyebrow: 'School life', title: 'Activities &', highlight: 'Events', text: 'Sports, culture, science and celebrations happening at McCarthy Hill School.' },
    description: 'Upcoming school activities and events at McCarthy Hill School.',
  },
  {
    key: 'gallery', path: '/gallery', label: 'Gallery', title: 'Gallery',
    banner: { eyebrow: 'Moments that inspire us', title: 'School', highlight: 'Gallery', text: 'Classrooms, sports days, cultural celebrations and everyday school life.' },
    description: 'Photos of life at McCarthy Hill School.',
  },
  {
    key: 'contact', path: '/contact', label: 'Contact', title: 'Contact Us',
    banner: { eyebrow: 'Get in touch', title: 'Contact', highlight: 'Us', text: 'Visit our campus, call the front office or send us a message.' },
    description: 'Contact McCarthy Hill School — address, phone numbers, email and office hours.',
  },
];

/** Areas with their own sub-pages, each served as one document (e.g. /portal/students uses the /portal page). */
export const APP_AREAS = [
  { path: '/admission', title: 'Apply for Admission', description: 'Apply online for admission to McCarthy Hill School, or check your application status.' },
  { path: '/login', title: 'Sign In', description: 'Sign in to the McCarthy Hill School parent, student, teacher or admin portal.' },
  { path: '/register', title: 'Create a Parent Account', description: 'Create your McCarthy Hill School parent account with the sign-up code from the school office.' },
  { path: '/portal', title: 'Portal', description: 'McCarthy Hill School school management portal.' },
  { path: '/privacy', title: 'Privacy Policy', description: 'How McCarthy Hill School collects, uses and protects personal information.' },
  { path: '/terms', title: 'Terms of Use', description: 'Terms for using the McCarthy Hill School website and portals.' },
];

export const SITE_NAME = 'McCarthy Hill School';
export const NOT_FOUND = { path: '/404', title: 'Page Not Found', description: 'This page could not be found.' };

/** The page or area an address belongs to, or null for an unknown address. */
export function documentFor(pathname) {
  const p = pathname.replace(/\/+$/, '') || '/';
  return SITE_PAGES.find((d) => d.path === p)
    || APP_AREAS.find((d) => p === d.path || p.startsWith(`${d.path}/`))
    || null;
}

/** Text for the browser tab. */
export const pageTitle = (title, name = SITE_NAME) => (title ? `${title} — ${name}` : `${name} — Learn • Connect • Grow`);

/** A website page by key (e.g. 'about'). */
export const sitePage = (key) => SITE_PAGES.find((p) => p.key === key);
