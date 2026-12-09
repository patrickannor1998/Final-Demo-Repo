import Contact from '../../components/website/Contact';
import { sitePage } from '../../config/pages';
import WebsiteLayout from '../../layouts/WebsiteLayout';

export default function ContactPage() {
  return (
    <WebsiteLayout page={sitePage('contact')}>
      <Contact />
    </WebsiteLayout>
  );
}
