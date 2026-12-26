import { useState } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import Field from '@/components/ui/Field';

export default function ForgotPassword() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const send = (e) => {
    e.preventDefault();
    api.post('/auth/forgot', { email }).then((r) => toast(r.message)).catch((err) => toast(err.readable || err.message, 'err'));
  };
  return (
    <div className="container page">
      <form className="form card" onSubmit={send}>
        <h2>Forgot password</h2>
        <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <button className="btn">Send reset link</button>
      </form>
    </div>
  );
}
