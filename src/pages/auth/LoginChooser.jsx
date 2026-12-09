import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Logo } from '../../components/website/ui';
import { ROLES } from '../../config/roles';
import { navigate } from '../../lib/router';
import '../../styles/portal.css';

export function LoginChooser() {
  return (
    <div className="login-chooser">
      <div className="login-chooser__inner">
        <a href="/" className="login-back" onClick={(e) => { e.preventDefault(); navigate('/'); }}><ArrowLeft size={16} /> Back to website</a>
        <Logo size={72} />
        <h1>Sign in to McCarthy Hill School</h1>
        <p>Choose your portal to continue.</p>
        <div className="login-chooser__grid">
          {Object.entries(ROLES).map(([key, r]) => (
            <button key={key} className={`role-tile role-tile--${r.color}`} onClick={() => navigate(`/login/${key}`)}>
              <span className="role-tile__icon"><r.icon size={26} /></span>
              <strong>{r.label}</strong>
              <small>{r.headline}</small>
              <ArrowRight size={18} className="role-tile__arrow" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
