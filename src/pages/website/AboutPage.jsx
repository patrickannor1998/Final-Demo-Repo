import About from '../../components/website/About';
import Testimonials from '../../components/website/Testimonials';
import CTA from '../../components/website/CTA';
import { sitePage } from '../../config/pages';
import WebsiteLayout from '../../layouts/WebsiteLayout';

export default function AboutPage() {
  return (
    <WebsiteLayout page={sitePage('about')}>
      <About />
      <Testimonials />
      <CTA />
    </WebsiteLayout>
  );
}
