import AdminNav from '@/features/admin/AdminNav';
import ResourceManager from '@/features/admin/ResourceManager';
import { dateTime, rs } from '@/lib/format';

export default function AdminContent() {
  return (
    <div className="container page">
      <AdminNav />
      <h2>Content</h2>
      <ResourceManager
        title="Menu" endpoint="/menu" query="sort=category"
        columns={[{ key: 'name', label: 'Name' }, { key: 'category', label: 'Category' }, { key: 'price', label: 'Price', render: (m) => rs(m.price) }, { key: 'available', label: 'Available', render: (m) => (m.available ? 'Yes' : 'No') }]}
        fields={[
          { name: 'name', label: 'Name', required: true }, { name: 'category', label: 'Category' },
          { name: 'price', label: 'Price (Rs)', type: 'number', required: true }, { name: 'available', label: 'Available', type: 'checkbox', default: true },
        ]}
      />
      <ResourceManager
        title="Membership plans" endpoint="/plans"
        columns={[{ key: 'name', label: 'Name' }, { key: 'priceMonthly', label: 'Monthly', render: (p) => rs(p.priceMonthly) }, { key: 'hoursIncluded', label: 'Hours' }]}
        fields={[
          { name: 'name', label: 'Name', required: true }, { name: 'priceMonthly', label: 'Monthly price (Rs)', type: 'number', required: true },
          { name: 'hoursIncluded', label: 'Hours included', type: 'number' }, { name: 'description', label: 'Description', type: 'textarea' },
        ]}
      />
      <ResourceManager
        title="Events" endpoint="/events" query="sort=startsAt"
        columns={[{ key: 'title', label: 'Title' }, { key: 'startsAt', label: 'Starts', render: (e) => dateTime(e.startsAt) }, { key: 'capacity', label: 'Capacity' }]}
        fields={[
          { name: 'title', label: 'Title', required: true }, { name: 'startsAt', label: 'Starts at', type: 'datetime', required: true },
          { name: 'capacity', label: 'Capacity', type: 'number' }, { name: 'location', label: 'Location' }, { name: 'description', label: 'Description', type: 'textarea' },
        ]}
      />
      <ResourceManager
        title="Blog posts" endpoint="/posts" query="sort=id&order=desc"
        columns={[{ key: 'title', label: 'Title' }, { key: 'slug', label: 'Slug' }, { key: 'published', label: 'Published', render: (p) => (p.published ? 'Yes' : 'Draft') }]}
        fields={[
          { name: 'title', label: 'Title', required: true }, { name: 'slug', label: 'Slug (a-z, 0-9, dashes)', required: true },
          { name: 'body', label: 'Body', type: 'textarea' }, { name: 'published', label: 'Published', type: 'checkbox' },
        ]}
      />
      <ResourceManager
        title="Contact messages" endpoint="/admin/messages" canCreate={false}
        columns={[{ key: 'name', label: 'From' }, { key: 'email', label: 'Email' }, { key: 'body', label: 'Message' }, { key: 'status', label: 'Status' }]}
        fields={[{ name: 'status', label: 'Status', type: 'select', options: ['new', 'read', 'archived'], required: true }]}
      />
    </div>
  );
}
