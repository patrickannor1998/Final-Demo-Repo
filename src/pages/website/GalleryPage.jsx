import Gallery from '../../components/website/Gallery';
import { sitePage } from '../../config/pages';
import WebsiteLayout from '../../layouts/WebsiteLayout';

export default function GalleryPage() {
  return (
    <WebsiteLayout page={sitePage('gallery')}>
      <Gallery />
    </WebsiteLayout>
  );
}
