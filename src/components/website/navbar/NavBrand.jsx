import { Logo } from '../ui';
import { useSite } from '../../../services/site';

/** School logo and name; links to the home page. */
export default function NavBrand() {
  const { school } = useSite();
  return (
    <a href="/" className="brand" aria-label={`${school.name} home page`}>
      <Logo size={54} />
      <span className="brand__text">
        <strong>{school.name}</strong>
        <small>{school.tagline}</small>
      </span>
    </a>
  );
}
