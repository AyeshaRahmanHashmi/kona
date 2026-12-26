import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import Field from '@/components/ui/Field';

export default function ResetPassword() {
  const [q] = useSearchParams();
  const nav = useNavigate();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const go = (e) => {
    e.preventDefault();
    api.post('/auth/reset', { token: q.get('token'), password })
      .then((r) => { toast(r.message); nav('/login'); })
      .catch((err) => toast(err.readable || err.message, 'err'));
  };
  return (
    <div className="container page">
      <form className="form card" onSubmit={go}>
        <h2>Choose a new password</h2>
        <Field label="New password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} hint="8+ characters with a letter and a number" required />
        <button className="btn">Update password</button>
      </form>
    </div>
  );
}
