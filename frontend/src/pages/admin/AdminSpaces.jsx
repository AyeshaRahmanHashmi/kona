import AdminNav from '@/features/admin/AdminNav';
import ResourceManager from '@/features/admin/ResourceManager';
import { rs } from '@/lib/format';

export default function AdminSpaces() {
  return (
    <div className="container page">
      <AdminNav />
      <h2>Spaces & seats</h2>
      <ResourceManager
        title="Spaces" endpoint="/spaces"
        columns={[{ key: 'name', label: 'Name' }, { key: 'hourlyRate', label: 'Rate', render: (s) => rs(s.hourlyRate) }, { key: 'active', label: 'Active', render: (s) => (s.active ? 'Yes' : 'No') }]}
        fields={[
          { name: 'name', label: 'Name', required: true },
          { name: 'description', label: 'Description', type: 'textarea' },
          { name: 'hourlyRate', label: 'Hourly rate (Rs)', type: 'number', required: true },
          { name: 'active', label: 'Active', type: 'checkbox', default: true },
        ]}
      />
      <ResourceManager
        title="Seats" endpoint="/seats" query="sort=label"
        columns={[{ key: 'label', label: 'Label' }, { key: 'spaceId', label: 'Space id' }, { key: 'x', label: 'x' }, { key: 'y', label: 'y' }, { key: 'active', label: 'Active', render: (s) => (s.active ? 'Yes' : 'No') }]}
        fields={[
          { name: 'spaceId', label: 'Space id', type: 'number', required: true },
          { name: 'label', label: 'Label', required: true },
          { name: 'x', label: 'Map x (0-600)', type: 'number' },
          { name: 'y', label: 'Map y (0-350)', type: 'number' },
          { name: 'active', label: 'Active', type: 'checkbox', default: true },
        ]}
      />
    </div>
  );
}
