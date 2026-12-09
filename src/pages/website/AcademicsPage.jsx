import Programs from '../../components/website/Programs';
import CTA from '../../components/website/CTA';
import { sitePage } from '../../config/pages';
import WebsiteLayout from '../../layouts/WebsiteLayout';

export default function AcademicsPage() {
  return (
    <WebsiteLayout page={sitePage('academics')}>
      <Programs />
      <CTA />
    </WebsiteLayout>
  );
}
