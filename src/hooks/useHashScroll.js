import { useEffect } from 'react';
import { scrollToId } from '../components/website/ui';

/** On arrival with an address like /academics#primary-school, scroll to that part once it has loaded. */
export function useHashScroll() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return undefined;
    // stop the browser restoring an old scroll position over ours (e.g. on refresh)
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    const go = () => scrollToId(id);

    let tries = 0;
    const timer = setInterval(() => {
      if (document.getElementById(id) || ++tries > 20) {
        clearInterval(timer);
        go();
      }
    }, 100);
    // pictures above the target can push it down while they load; settle again when everything has loaded
    const onLoad = () => setTimeout(go, 50);
    if (document.readyState !== 'complete') window.addEventListener('load', onLoad, { once: true });
    return () => {
      clearInterval(timer);
      window.removeEventListener('load', onLoad);
    };
  }, []);
}
