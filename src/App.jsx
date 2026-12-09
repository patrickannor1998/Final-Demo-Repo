import { lazy, Suspense } from 'react';
import { usePath } from './hooks/usePath';

// Every website page is its own HTML document (see config/pages.js and server/pages.js).
// This file picks the page for the current address; each page's code is loaded only on that page.
const WEBSITE = {
  '/': lazy(() => import('./pages/website/HomePage')),
  '/about': lazy(() => import('./pages/website/AboutPage')),
  '/academics': lazy(() => import('./pages/website/AcademicsPage')),
  '/teachers': lazy(() => import('./pages/website/TeachersPage')),
  '/notices': lazy(() => import('./pages/website/NoticesPage')),
  '/activities': lazy(() => import('./pages/website/ActivitiesPage')),
  '/gallery': lazy(() => import('./pages/website/GalleryPage')),
  '/contact': lazy(() => import('./pages/website/ContactPage')),
};
const LegalPage = lazy(() => import('./pages/website/LegalPage'));
const NotFoundPage = lazy(() => import('./pages/website/NotFoundPage'));

// Areas with their own sub-pages (the portal, sign-in and admission).
const PortalApp = lazy(() => import('./pages/portal/PortalApp'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const LoginChooser = lazy(() => import('./pages/auth/LoginChooser').then((m) => ({ default: m.LoginChooser })));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const AdmissionApp = lazy(() => import('./pages/admission/AdmissionApp'));

const ROLE_KEYS = ['parent', 'student', 'teacher', 'admin'];

const Boot = () => <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: '#64708f' }}>Loading…</div>;

function pageFor(rawPath) {
  const path = rawPath.replace(/\/+$/, '') || '/';
  const Website = WEBSITE[path];
  if (Website) return <Website />;
  if (path === '/privacy' || path === '/terms') return <LegalPage page={path.slice(1)} />;
  if (path === '/login') return <LoginChooser />;
  if (path.startsWith('/login/')) {
    const role = path.split('/')[2];
    return ROLE_KEYS.includes(role) ? <LoginPage role={role} /> : <LoginChooser />;
  }
  if (path === '/register') return <RegisterPage />;
  if (path === '/portal' || path.startsWith('/portal/')) return <PortalApp path={path} />;
  if (path === '/admission' || path.startsWith('/admission/')) return <AdmissionApp path={path} />;
  return <NotFoundPage />;
}

export default function App() {
  const path = usePath();
  return <Suspense fallback={<Boot />}>{pageFor(path)}</Suspense>;
}
