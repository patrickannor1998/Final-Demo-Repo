# McCarthy Hill School — School Website & Management Platform

React + Vite website and four role-based portals (Parent, Student, Teacher, School Admin) for
McCarthy Hill School, a Ghanaian basic school (KG – JHS). The backend is a small Express API with a
SQLite database (Node's built-in `node:sqlite`, so there is nothing extra to install).

Requires **Node.js 22.13 or newer** (for the built-in `node:sqlite` module).

## Run it

```powershell
npm install
npm run dev        # website + portals + API on http://localhost:5173
```

```powershell
npm run build      # production build in /dist
npm start          # serves /dist and the API on http://localhost:4000 (set PORT to change)
```

```powershell
npm run reset-db   # delete the database; it is re-created with demo data on next start
```

The database lives in `server/data/schooltrack.db` (set `SCHOOLTRACK_DB` to put it elsewhere).
On first start it is filled with a realistic demo school: 11 classes, 66 pupils, 14 teachers,
timetables, meals, homework, results, attendance, notices and messages.

## The portals

| Address | Who | Highlights |
| --- | --- | --- |
| `/login` | Everyone | Choose a portal |
| `/login/parent` | Parents | Children's profiles (switch between children), class & teacher, daily meals + weekly menu + meal feedback, class exercises, homework, performance charts, results & exam timetable, attendance, activities, notices, notifications, messages with teachers, feedback |
| `/login/student` | Pupils | Colourful home, class & subjects, timetable, exercises, homework **with online submission**, exam timetable, results, attendance, notices, activities, learning resources |
| `/login/teacher` | Teachers | Assigned classes & subjects only, student lists, create/publish exercises & homework, review and mark submissions, gradebook (30% class / 70% exam, auto grades, spreadsheet import), daily register, class announcements, resources, teaching timetable, parent messages |
| `/login/admin` | School admin | Overview dashboard, full create/edit/view/delete for students, parents, teachers, classes, subjects, teacher assignments, programmes, timetables, exams, results, tasks, weekly & daily meals, activities, notices, gallery, admissions, feedback (with replies); performance & attendance monitoring; notification broadcasts; website content; user accounts & passwords; settings |

Each role signs in on its own page; an account cannot sign in through another role's page.
Notifications are created automatically (new homework, results, absences, meals, notices,
messages, feedback replies…) and appear in the bell at the top of every portal.

**Demo accounts** (development only) are listed at the top of `server/seed.js`. In `npm run dev`
the login page also shows a "Fill in the demo account" button; it is not included in production builds.

## Security

- **Secrets:** copy `.env.example` to `.env` and set `JWT_SECRET` to a long random value
  (at least 32 characters; the server refuses to start in production without one). `.env` is
  git-ignored.
- **Passwords** are hashed with bcrypt (cost 12, `BCRYPT_ROUNDS`). Older scrypt hashes still work
  and are upgraded the next time that person signs in. Rules: 8+ characters with a letter and a
  number, not a common password, and not containing the person's name or username.
- **Sign-in** returns a signed JWT (12 hours, or 30 days with "Keep me signed in"). Every request
  re-checks the account on the server, so disabling an account, changing a password, "Sign out"
  and "Sign out of all devices" take effect at once.
- Repeated failed sign-ins, registrations and password changes are limited per account and address.
- **Accounts:** pupils, teachers and admins are created by the school. A password set by an admin
  is temporary: the person must choose their own before they can use the portal. Parents can
  register at `/register` with a one-time sign-up code from the school office (*Parents* →
  "Sign-up code", valid 14 days) plus the phone number the school has for them.
- **Admin areas:** an admin account can be limited to areas (meals, admissions, attendance…).
  Only full administrators can create or change admin accounts, and the last full administrator
  cannot be removed or demoted.
- Every API request is checked on the server: teachers only reach their assigned classes and
  students, parents only their own children, students only their own records, and admins only
  their areas. Hiding a menu item is never the only protection.
- **Before real use:** run `npm run reset-db` only if you want demo data, then sign in as admin and
  change the admin password, create real accounts under *Users & permissions*, and delete or
  disable the demo accounts. All demo teachers, parents and students share one password each.
- Serve the production site over HTTPS.

## Where to edit things

| What | Where |
| --- | --- |
| Website text, contact details, video, social links, programmes, gallery, teachers shown on the site | Admin portal → *Website content* (falls back to `src/data/siteDefaults.js` if the API is unavailable) |
| Notices and activities on the website | Admin portal → *Notices* (audience "Everyone") and *Activities* |
| Newsletter sign-ups | Admin portal → *Website content* → *Newsletter* (copy or download as CSV) |
| Testimonials, navigation, footer links | `src/data/siteDefaults.js` |
| Colours, fonts, spacing | `src/styles/global.css` (website), `src/styles/portal.css` (portals), `src/styles/admission.css` |
| Privacy Policy and Terms of Use | `src/pages/website/LegalPage.jsx` |
| Logo & local photos | `public/images/` |
| API, validation, permissions, notifications | `server/api.js`, `server/validation.js`, `server/access.js`, `server/notify.js` |

## Front-end folders

```
src/
  main.jsx, App.jsx        entry point and the top-level router (each area is loaded on demand)
  pages/
    website/               one file per page: Home, About, Academics, Teachers, Notices, Activities,
                           Gallery, Contact, LegalPage (privacy & terms), NotFound
    auth/                  LoginChooser, LoginPage, RegisterPage
    admission/             AdmissionApp, ApplyPage, StatusPage
    portal/                PortalApp (chooses a role's sections)
      admin/ teacher/ parent/ student/   one file per menu section; index.jsx lists the menu
      common/              sections shared by several roles (timetable, results, messages, …)
  layouts/                 WebsiteLayout (navbar, page banner, footer), PortalLayout (sidebar, top bar)
  components/
    website/               hero, footer, contact form, page banner and the other website sections
      navbar/              Navbar, NavBrand, NavLinks, NavDropdown, LoginMenu, MobileMenu
    portal/                cards, tables, forms, dialogs, toasts, charts, search, CRUD panel
  hooks/                   useApi, usePath, useResults, useNotifications, useMyClasses, useWidth
  services/                api.js (calls to the API, sign-in token), site.js (public website content)
  context/                 PortalContext (signed-in user, school settings)
  config/                  pages.js (every page's address, title and description), roles.js (portal roles)
  lib/                     small helpers: router, dates/phone formatting, grades, passwords, video links
  data/siteDefaults.js     default website content used before the API answers
  styles/                  global.css, portal.css, admission.css
```

## Pages, not a single-page app

Every page of the website has its own address and is delivered as its own HTML document with its own
title and description (`/`, `/about`, `/academics`, `/teachers`, `/notices`, `/activities`, `/gallery`,
`/contact`, `/privacy`, `/terms`). Menu links are ordinary links, so each click loads that page.
Unknown addresses get a "page not found" page with a real 404 status.

The list of pages lives in `src/config/pages.js`. `server/pages.js` fills in `index.html` for each one:
the dev server does this on request, and `npm run build` writes `dist/<page>/index.html` for every page,
so the built site also works on a plain static host. The sign-in pages, the admission form and the
portals are each one document; inside the portal, moving between sections doesn't reload the page.

## External services

No external service is needed to run the system. These are the integration points:

| Service | Used for | How to set it up |
| --- | --- | --- |
| YouTube or Vimeo (or a direct `.mp4` link) | The "Watch Video" button on the home page | Paste the video link in *Website content*. The button stays hidden until a playable link is saved. YouTube plays in its privacy-enhanced (no-cookie) mode. |
| Facebook, Instagram, X, YouTube, WhatsApp | Footer social icons | Paste the page links in *Website content*; icons without a link are not shown. |
| A mailing service (e.g. Mailchimp, Brevo) | Sending newsletters | Not built in, since sending bulk email needs an account with such a service. Download the subscriber list as CSV and import it there. |
| Google Fonts, Unsplash | Fonts and some stock photos | Loaded by the browser; replace with local files in `public/` if you prefer. |

The contact and newsletter forms have a hidden spam-trap field and are limited to 5 submissions per
10 minutes from one address. Password resets are done by the school office (see *Security*), so no
email service is needed for sign-in either.

The website's admission and contact forms save to the database and appear in the admin portal
under *Admissions* and *Parent feedback*.
