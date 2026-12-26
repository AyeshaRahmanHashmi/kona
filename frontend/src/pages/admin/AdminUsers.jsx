import AdminNav from '@/features/admin/AdminNav';
import ResourceManager from '@/features/admin/ResourceManager';

export default function AdminUsers() {
  return (
    <div className="container page">
      <AdminNav />
      <h2>Users</h2>
      <ResourceManager
        title="Accounts" endpoint="/users"
        columns={[
          { key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'role', label: 'Role' },
          { key: 'status', label: 'Status', render: (u) => <span className={`badge ${u.status}`}>{u.status}</span> }, { key: 'points', label: 'Points' },
        ]}
        fields={[
          { name: 'name', label: 'Name', required: true },
          { name: 'email', label: 'Email', type: 'email', required: true, createOnly: true },
          { name: 'password', label: 'Password', type: 'password', required: true, createOnly: true },
          { name: 'role', label: 'Role', type: 'select', options: ['member', 'admin'], required: true, default: 'member' },
          { name: 'status', label: 'Status', type: 'select', options: ['active', 'suspended'], required: true, default: 'active' },
        ]}
      />
    </div>
  );
}
