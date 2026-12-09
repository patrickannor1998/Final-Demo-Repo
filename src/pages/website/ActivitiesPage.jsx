import { Activities } from '../../components/website/Gallery';
import CTA from '../../components/website/CTA';
import { sitePage } from '../../config/pages';
import WebsiteLayout from '../../layouts/WebsiteLayout';

export default function ActivitiesPage() {
  return (
    <WebsiteLayout page={sitePage('activities')}>
      <Activities />
      <CTA />
    </WebsiteLayout>
  );
}
