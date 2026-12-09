// Moving between addresses.
// Website pages, sign-in, registration, admission and the portal are separate HTML documents, so going
// from one to another is a normal page load. Only inside the portal, sign-in and admission areas
// (e.g. /portal/students → /portal/results) does the page change without reloading.
const IN_PAGE_AREAS = new Set(['portal', 'login', 'admission']);
const areaOf = (path) => path.split(/[?#]/)[0].split('/')[1] || '';

export function navigate(path, { replace = false } = {}) {
  const here = window.location.pathname;
  if (path === here) return;
  const area = areaOf(path);
  if (area !== areaOf(here) || !IN_PAGE_AREAS.has(area)) {
    window.location[replace ? 'replace' : 'assign'](path);
    return;
  }
  window.history[replace ? 'replaceState' : 'pushState']({}, '', path);
  window.dispatchEvent(new Event('popstate'));
  window.scrollTo(0, 0);
}
