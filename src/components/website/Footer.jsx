import { useState } from 'react';
import { ArrowRight, ArrowUp, CheckCircle2, ChevronRight, Facebook, Instagram, Mail, MapPin, MessageCircle, Phone, Twitter, Youtube } from 'lucide-react';
import { Logo } from './ui';
import { FOOTER_LINKS, LOGIN_ROLES } from '../../data/siteDefaults';
import { telHref } from '../../lib/format';
import { admissionHref, loginHref } from '../../lib/links';
import { postPublic, useSite } from '../../services/site';

function Newsletter() {
  const [email, setEmail] = useState('');
  const [trap, setTrap] = useState('');
  const [state, setState] = useState({ done: false, busy: false, error: '' });
  if (state.done) return <p className="newsletter__done"><CheckCircle2 size={16} /> Subscribed — thank you!</p>;
  const submit = async (e) => {
    e.preventDefault();
    setState({ done: false, busy: true, error: '' });
    try {
      await postPublic('subscribe', { email, website: trap });
      setState({ done: true, busy: false, error: '' });
    } catch (err) {
      setState({ done: false, busy: false, error: err.message });
    }
  };
  return (
    <>
      <form className="newsletter" onSubmit={submit}>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email for updates" aria-label="Email for newsletter" />
        <input className="hp-field" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={trap} onChange={(e) => setTrap(e.target.value)} />
        <button type="submit" aria-label="Subscribe" disabled={state.busy}><ArrowRight size={16} /></button>
      </form>
      {state.error && <p className="newsletter__error" role="alert">{state.error}</p>}
    </>
  );
}

const SOCIALS = [
  ['facebook', 'Facebook', Facebook], ['instagram', 'Instagram', Instagram], ['x', 'X / Twitter', Twitter],
  ['youtube', 'YouTube', Youtube], ['whatsapp', 'WhatsApp', MessageCircle],
];

export default function Footer() {
  const { school: SCHOOL } = useSite();

  return (
    <footer className="footer">
      <div className="footer__glow" aria-hidden="true" />
      <div className="container footer__grid">
        <div className="footer__brand">
          <div className="brand">
            <Logo size={56} />
            <span className="brand__text">
              <strong>{SCHOOL.name}</strong>
              <small>{SCHOOL.tagline}</small>
            </span>
          </div>
          <p>
            McCarthy Hill School is a modern Ghanaian basic school and learning platform that connects parents,
            teachers and students for a better, more transparent education experience.
          </p>
          {Object.keys(SCHOOL.socials || {}).length > 0 && (
            <div className="socials">
              {SOCIALS.filter(([k]) => SCHOOL.socials[k]).map(([k, label, I]) => (
                <a key={k} href={SCHOOL.socials[k]} target="_blank" rel="noopener noreferrer" aria-label={`${SCHOOL.name} on ${label}`}><I size={18} /></a>
              ))}
            </div>
          )}
        </div>

        <div>
          <h4>Quick Links</h4>
          <ul className="footer__links">
            {FOOTER_LINKS.quick.map((l) => (
              <li key={l.label}><a href={l.href}><ChevronRight size={14} /> {l.label}</a></li>
            ))}
            <li><a href={admissionHref()}><ChevronRight size={14} /> Apply for admission</a></li>
            <li><a href="/admission/status"><ChevronRight size={14} /> Check application status</a></li>
          </ul>
        </div>

        <div>
          <h4>Academic Programmes</h4>
          <ul className="footer__links">
            {FOOTER_LINKS.programmes.map((p) => (
              <li key={p.label}><a href={p.href}><ChevronRight size={14} /> {p.label}</a></li>
            ))}
          </ul>
        </div>

        <div>
          <h4>Portals</h4>
          <ul className="footer__links">
            {LOGIN_ROLES.map((r) => (
              <li key={r.key}>
                <a href={loginHref(r.key)}><ChevronRight size={14} /> {r.label.replace(' Login', ' Portal')}</a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4>Contact Info</h4>
          <ul className="footer__contact">
            <li><MapPin size={16} /> {SCHOOL.address}</li>
            <li><Phone size={16} /> <a href={telHref(SCHOOL.phone)}>{SCHOOL.phone}</a></li>
            <li><Phone size={16} /> <a href={telHref(SCHOOL.phoneAlt)}>{SCHOOL.phoneAlt}</a></li>
            <li><Mail size={16} /> <a href={`mailto:${SCHOOL.email}`}>{SCHOOL.email}</a></li>
          </ul>
          <Newsletter />
        </div>
      </div>

      <div className="container footer__bottom">
        <span>© {new Date().getFullYear()} {SCHOOL.name}. All rights reserved.</span>
        <span className="footer__bottom-links">
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms of Use</a>
          <button className="to-top" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <ArrowUp size={16} />
          </button>
        </span>
      </div>
    </footer>
  );
}
