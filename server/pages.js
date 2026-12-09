// One HTML document per page. index.html is the template; each page gets its own <title> and
// description, so every address works on its own (bookmarks, sharing, search engines, refresh).
// Used by the dev server (vite.config.js), the build (writes dist/<page>/index.html) and server/index.js.
import { APP_AREAS, NOT_FOUND, SITE_PAGES, documentFor, pageTitle } from '../src/config/pages.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The template filled in for one page. */
export function renderPage(template, doc) {
  return template
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(pageTitle(doc.title))}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(doc.description)}$2`);
}

/** HTML and status code for an address (unknown addresses get the "page not found" page with 404). */
export function documentResponse(template, pathname) {
  const doc = documentFor(pathname);
  return { html: renderPage(template, doc || NOT_FOUND), status: doc ? 200 : 404 };
}

/** Every document the build writes: [file inside dist, page]. */
export const BUILD_DOCUMENTS = [
  ...SITE_PAGES.map((d) => [d.path === '/' ? 'index.html' : `${d.path.slice(1)}/index.html`, d]),
  ...APP_AREAS.map((d) => [`${d.path.slice(1)}/index.html`, d]),
  ['404.html', NOT_FOUND],
];

/** Which built file answers an address, or null for 404. */
export function builtFileFor(pathname) {
  const doc = documentFor(pathname);
  if (!doc) return null;
  return doc.path === '/' ? 'index.html' : `${doc.path.slice(1)}/index.html`;
}
