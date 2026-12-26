import { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useTheme } from '@/context/ThemeContext';
import Field from '@/components/ui/Field';
import MemberNav from './MemberNav';

export default function Profile() {
  const { user, logout, reloadUser } = useAuth();
  const { theme, toggle } = useTheme();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });

  const saveName = (e) => {
    e.preventDefault();
    api.patch('/auth/me', { name }).then(() => { toast('Changes saved'); reloadUser(); }).catch((err) => toast(err.readable || err.message, 'err'));
  };
  const changePw = (e) => {
    e.preventDefault();
    api.post('/auth/change-password', pw).then(() => { toast('Password changed'); setPw({ currentPassword: '', newPassword: '' }); }).catch((err) => toast(err.readable || err.message, 'err'));
  };

  return (
    <div className="container page">
      <MemberNav />
      <h2>Profile & settings</h2>
      <div className="grid" style={{ alignItems: 'start' }}>
        <form className="card" onSubmit={saveName}>
          <h3>Profile</h3>
          <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Field label="Email" value={user.email} disabled />
          <button className="btn">Save changes</button>
        </form>
        <form className="card" onSubmit={changePw}>
          <h3>Change password</h3>
          <Field label="Current password" type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
          <Field label="New password" type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} hint="8+ characters with a letter and a number" required />
          <button className="btn">Update password</button>
        </form>
        <div className="card">
          <h3>Appearance</h3>
          <p className="muted">Currently {theme} mode.</p>
          <button className="btn ghost" onClick={toggle}>Switch to {theme === 'dark' ? 'light' : 'dark'}</button>
          <hr style={{ border: 0, borderTop: '1px solid var(--line)', margin: '18px 0' }} />
          <button className="btn danger" onClick={logout}>Log out</button>
        </div>
      </div>
    </div>
  );
}
