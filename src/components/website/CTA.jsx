import { ArrowRight, BellRing, ClipboardCheck, Phone, Utensils } from 'lucide-react';
import { Reveal } from './ui';
import { telHref } from '../../lib/format';
import { admissionHref, loginHref } from '../../lib/links';
import { useSite } from '../../services/site';

export default function CTA() {
  const { school: SCHOOL, content } = useSite();
  return (
    <section className="section cta-wrap">
      <Reveal className="container cta">
        <div className="cta__bokeh" aria-hidden="true">
          <span /><span /><span /><span />
        </div>
        <div className="cta__text">
          <span className="badge-pill">{content.admissions_label || 'Admissions 2027/2028 now open'}</span>
          <h2>{content.cta_heading || 'Give Your Child a Brighter Future with McCarthy Hill School'}</h2>
          <p>
            Register your child today and join a community where parents, teachers and students work
            together. Follow homework, results, attendance and daily meals — all in one place.
          </p>
          <div className="cta__actions">
            <a className="btn btn--white btn--lg" href={admissionHref()}>
              Register Your Child <ArrowRight size={18} />
            </a>
            <a className="btn btn--outline-light btn--lg" href={loginHref('parent')}>
              Parent Portal
            </a>
          </div>
          <a className="cta__phone" href={telHref(SCHOOL.phone)}>
            <Phone size={16} /> Questions? Call {SCHOOL.phone}
          </a>
        </div>
        <ul className="cta__perks">
          <li><span><ClipboardCheck size={20} /></span> Live results &amp; report cards</li>
          <li><span><BellRing size={20} /></span> Instant notices &amp; PTA alerts</li>
          <li><span><Utensils size={20} /></span> Daily school-meal updates</li>
        </ul>
      </Reveal>
    </section>
  );
}
