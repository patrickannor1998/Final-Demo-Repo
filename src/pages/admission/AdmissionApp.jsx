import { useEffect } from 'react';
import { ArrowLeft, ClipboardCheck, Search } from 'lucide-react';
import { Logo } from '../../components/website/ui';
import { telHref } from '../../lib/format';
import { navigate } from '../../lib/router';
import { ApplyPage } from './ApplyPage';
import { StatusPage } from './StatusPage';
import { useSite } from '../../services/site';
import '../../styles/admission.css';

export default function AdmissionApp({ path }) {
  const isStatus = path.startsWith('/admission/status');
  useEffect(() => { document.title = `${isStatus ? 'Application status' : 'Apply for admission'} — McCarthy Hill School`; }, [isStatus]);
  const { school } = useSite();
  return (
    <div className="adm">
      <header className="adm-top">
        <div className="adm-wrap adm-top__inner">
          <button className="adm-brand" onClick={() => navigate('/')} aria-label="McCarthy Hill School home">
            <Logo size={46} />
            <span><strong>McCarthy Hill School</strong><small>Admissions office</small></span>
          </button>
          <nav className="adm-top__nav">
            <button className={!isStatus ? 'is-active' : ''} onClick={() => navigate('/admission')}><ClipboardCheck size={16} /> <span>Apply</span></button>
            <button className={isStatus ? 'is-active' : ''} onClick={() => navigate('/admission/status')}><Search size={16} /> <span>Check status</span></button>
            <button onClick={() => navigate('/')}><ArrowLeft size={16} /> <span>Website</span></button>
          </nav>
        </div>
      </header>
      {isStatus ? <StatusPage /> : <ApplyPage />}
      <footer className="adm-foot">
        <div className="adm-wrap">
          <span>Questions about admission? Call <a href={telHref(school.phone)}>{school.phone}</a> or email <a href={`mailto:${school.email}`}>{school.email}</a>.</span>
          <span>© {new Date().getFullYear()} {school.name}</span>
        </div>
      </footer>
    </div>
  );
}
