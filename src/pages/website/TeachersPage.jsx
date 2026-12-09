import Teachers from '../../components/website/Teachers';
import CTA from '../../components/website/CTA';
import { sitePage } from '../../config/pages';
import WebsiteLayout from '../../layouts/WebsiteLayout';

export default function TeachersPage() {
  return (
    <WebsiteLayout page={sitePage('teachers')}>
      <Teachers />
      <CTA />
    </WebsiteLayout>
  );
}
