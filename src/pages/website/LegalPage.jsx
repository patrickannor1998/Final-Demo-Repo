// Privacy Policy and Terms of Use. The wording describes what this system actually stores and does;
// the school should review it with its own adviser before going live (see README → "Before real use").
import { FileText, ShieldCheck } from 'lucide-react';
import WebsiteLayout from '../../layouts/WebsiteLayout';
import { telHref } from '../../lib/format';
import { useSite } from '../../services/site';

const LAST_UPDATED = '9 December 2026';

function Privacy({ school }) {
  return (
    <>
      <p>
        This notice explains what information {school.name} keeps in its school management system — the public website,
        the online admission form and the parent, student, teacher and administrator portals — why we keep it and who can see it.
      </p>

      <h2>Information we keep</h2>
      <ul>
        <li><strong>Pupils:</strong> name, student number, class, date of birth, gender, house, photo, medical notes, attendance, homework and class exercise submissions, marks and termly results.</li>
        <li><strong>Parents and guardians:</strong> name, relationship to the pupil, phone numbers, email, home address and occupation.</li>
        <li><strong>Staff:</strong> name, contact details, qualifications, the classes and subjects they teach and their timetable.</li>
        <li><strong>Admission applications:</strong> the details on the form and the documents you upload (for example a birth certificate, previous school report, health record and passport photo).</li>
        <li><strong>Communication:</strong> messages between parents and teachers, feedback (including meal feedback), enquiries sent through the contact form, and email addresses given for the newsletter.</li>
        <li><strong>Accounts:</strong> username, a securely scrambled (hashed) form of the password — never the password itself — and the time of the last sign-in.</li>
      </ul>

      <h2>Why we keep it</h2>
      <p>
        To run the school day to day: teaching, recording attendance and results, planning meals, handling admissions, keeping
        parents informed about their child, and keeping children safe. We do not sell personal information or use it for advertising.
      </p>

      <h2>Who can see it</h2>
      <ul>
        <li>Parents see only their own children&apos;s records.</li>
        <li>Pupils see only their own records.</li>
        <li>Teachers see only the classes and pupils they are assigned to.</li>
        <li>Office staff see only the areas their administrator account is set up for (for example admissions or meals).</li>
      </ul>
      <p>These limits are enforced by the school&apos;s server on every request, not only by hiding menu items.</p>

      <h2>Keeping it safe</h2>
      <p>
        Passwords are stored only in hashed form. Sign-ins expire automatically, repeated wrong passwords are blocked for a while,
        and passwords set by the office must be changed at first sign-in. Use &quot;Sign out of all devices&quot; in your account menu if you
        think someone else has used your account.
      </p>

      <h2>Your browser</h2>
      <p>
        The portals keep your sign-in in your browser&apos;s storage — until you close the tab, or for up to 30 days if you tick
        &quot;Keep me signed in&quot;. An unfinished admission form is kept in the same browser tab so you do not lose your work.
        We do not use advertising or tracking cookies.
      </p>

      <h2>Other services the website uses</h2>
      <ul>
        <li>Fonts are loaded from Google Fonts, and some photographs from Unsplash; your browser contacts these services to display them.</li>
        <li>The school video, when available, is played from YouTube (privacy-enhanced mode) or Vimeo, and only after you press &quot;Watch Video&quot;.</li>
      </ul>

      <h2>How long we keep it</h2>
      <p>
        Records are kept while a pupil is at the school and afterwards only as long as the school needs them or the law requires.
        Admission documents are deleted together with the application.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask to see the information we hold about you or your child, ask us to correct it, or ask us to delete what we no
        longer need. Parents can update their own contact details in the portal under <em>My profile</em>. Under Ghana&apos;s
        Data Protection Act, 2012 (Act 843) you may also contact the Data Protection Commission.
      </p>
    </>
  );
}

function Terms({ school }) {
  return (
    <>
      <p>These terms apply to the {school.name} website and to the parent, student, teacher and administrator portals.</p>

      <h2>Accounts</h2>
      <ul>
        <li>Pupil, staff and administrator accounts are created by the school. Parents can create an account with a one-time sign-up code from the school office.</li>
        <li>Keep your password private and do not let anyone else use your account. Tell the school office straight away if you think your account has been misused.</li>
        <li>Each portal is for its own role: parents, pupils, teachers and staff each sign in on their own page.</li>
      </ul>

      <h2>Using the portals</h2>
      <ul>
        <li>Use messages and feedback respectfully and only for school matters.</li>
        <li>Do not try to reach records that are not yours or share another family&apos;s information.</li>
        <li>Homework you submit must be your own work. Upload only files you are allowed to share.</li>
      </ul>

      <h2>Information on the website</h2>
      <p>
        We keep notices, events, menus and timetables up to date, but they can change. If something matters — such as an exam date or
        a fee — please confirm it with the school office.
      </p>

      <h2>Suspending access</h2>
      <p>The school may disable an account that is misused, or when a pupil or member of staff leaves the school.</p>

      <h2>Changes</h2>
      <p>We may update these terms. The date at the top shows when they last changed.</p>
    </>
  );
}

export default function LegalPage({ page }) {
  const { school } = useSite();
  const privacy = page === 'privacy';
  const title = privacy ? 'Privacy Policy' : 'Terms of Use';
  const layoutPage = {
    key: page, label: title, title,
    banner: { eyebrow: 'Policies', title, text: privacy ? 'What we keep, why we keep it and who can see it.' : 'The rules for using our website and portals.' },
  };

  return (
    <WebsiteLayout page={layoutPage}>
      <div className="legal__main">
        <article className="legal__card">
          <span className="legal__icon">{privacy ? <ShieldCheck size={26} /> : <FileText size={26} />}</span>
          <p className="legal__date">Last updated {LAST_UPDATED}</p>
          {privacy ? <Privacy school={school} /> : <Terms school={school} />}
          <h2>Contact</h2>
          <p>
            {school.name}, {school.address}. Phone <a href={telHref(school.phone)}>{school.phone}</a>, email{' '}
            <a href={`mailto:${school.email}`}>{school.email}</a>.
          </p>
          <p className="legal__switch">
            {privacy
              ? <>See also our <a href="/terms">Terms of Use</a>.</>
              : <>See also our <a href="/privacy">Privacy Policy</a>.</>}
          </p>
        </article>
      </div>
    </WebsiteLayout>
  );
}
