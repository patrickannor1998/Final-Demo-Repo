import Notices from '../../components/website/Notices';
import { sitePage } from '../../config/pages';
import WebsiteLayout from '../../layouts/WebsiteLayout';

export default function NoticesPage() {
  return (
    <WebsiteLayout page={sitePage('notices')}>
      <Notices />
    </WebsiteLayout>
  );
}
