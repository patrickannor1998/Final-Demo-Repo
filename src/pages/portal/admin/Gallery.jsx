import { Image } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';

export function GalleryPanel() {
  return (
    <CrudPanel
      resource="gallery" title="Photo gallery" subtitle="Photos shown in the website gallery." icon={Image} createLabel="Photo"
      fields={[
        { name: 'image', label: 'Photo', type: 'image', required: true, full: true },
        { name: 'title', label: 'Caption', required: true },
        { name: 'category', label: 'Category', type: 'select', options: ['Classroom', 'Sports', 'Culture', 'Events'] },
        { name: 'size', label: 'Tile shape', type: 'select', emptyLabel: 'Standard', options: [{ value: 'wide', label: 'Wide' }, { value: 'tall', label: 'Tall' }] },
      ]}
    />
  );
}
