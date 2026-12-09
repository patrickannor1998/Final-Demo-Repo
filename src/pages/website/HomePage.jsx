import { useCallback, useState } from 'react';
import About from '../../components/website/About';
import CTA from '../../components/website/CTA';
import Hero from '../../components/website/Hero';
import { VideoModal } from '../../components/website/Modals';
import Notices from '../../components/website/Notices';
import Programs from '../../components/website/Programs';
import Testimonials from '../../components/website/Testimonials';
import { sitePage } from '../../config/pages';
import WebsiteLayout from '../../layouts/WebsiteLayout';

/** The home page: hero, a short introduction, programmes, latest notices and what families say. */
export default function HomePage() {
  const [video, setVideo] = useState(false);
  const closeVideo = useCallback(() => setVideo(false), []);
  return (
    <WebsiteLayout page={sitePage('home')}>
      <Hero onVideo={() => setVideo(true)} />
      <About />
      <Programs />
      <Notices compact />
      <Testimonials />
      <CTA />
      {video && <VideoModal onClose={closeVideo} />}
    </WebsiteLayout>
  );
}
