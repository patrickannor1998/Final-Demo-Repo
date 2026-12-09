import { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { Reveal, SectionHeading } from './ui';
import { postPublic, useSite } from '../../services/site';

export default function Contact() {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { school: SCHOOL } = useSite();
  const [form, setForm] = useState({ name: '', phone: '', email: '', message: '', website: '' });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await postPublic('contact', form);
      setSent(true);
      setForm({ name: '', phone: '', email: '', message: '', website: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="contact" className="section contact">
      <div className="container contact__grid">
        <Reveal className="contact__info">
          <SectionHeading
            eyebrow="Contact Us"
            title="We'd Love to"
            highlight="Hear From You"
            text="Visit our campus, call the front office or send us a message and we will respond within one working day."
          />
          <ul className="contact__list">
            <li><span className="icon-square tint-blue"><MapPin size={18} /></span><span><strong>Address</strong>{SCHOOL.address}</span></li>
            <li><span className="icon-square tint-teal"><Phone size={18} /></span><span><strong>Phone</strong>{SCHOOL.phone}</span></li>
            <li><span className="icon-square tint-orange"><Mail size={18} /></span><span><strong>Email</strong>{SCHOOL.email}</span></li>
            <li><span className="icon-square tint-purple"><Clock size={18} /></span><span><strong>Office Hours</strong>{SCHOOL.hours}</span></li>
          </ul>
        </Reveal>

        <Reveal className="contact__form-card" delay={120}>
          {sent ? (
            <div className="form-success">
              <CheckCircle2 size={48} />
              <h3>Message sent!</h3>
              <p>Thank you for reaching out. Our front office will get back to you shortly.</p>
              <button className="btn btn--soft" onClick={() => setSent(false)}>Send another message</button>
            </div>
          ) : (
            <form onSubmit={submit} className="form">
              <h3>Send us a message</h3>
              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="form__row">
                <label>Full name<input required value={form.name} onChange={set('name')} placeholder="e.g. Ama Mensah" /></label>
                <label>Phone<input required type="tel" value={form.phone} onChange={set('phone')} placeholder="024 000 0000" /></label>
              </div>
              <label>Email<input type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" /></label>
              <label>Message<textarea required maxLength={3000} rows={4} value={form.message} onChange={set('message')} placeholder="How can we help?" /></label>
              <input className="hp-field" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={form.website} onChange={set('website')} />
              <button type="submit" className="btn btn--primary btn--block" disabled={busy}>{busy ? 'Sending…' : 'Send Message'} <Send size={16} /></button>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}
