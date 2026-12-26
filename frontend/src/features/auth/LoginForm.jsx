import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import Field from '@/components/ui/Field';

export default function LoginForm() {
  const { login, register } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const loc = useLocation();
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const u = mode === 'login' ? await login(f.email, f.password) : await register(f.name, f.email, f.password);
      toast(`Welcome, ${u.name}`);
      nav(loc.state?.from || (u.role === 'admin' ? '/admin' : '/dashboard'), { replace: true });
    } catch (err) {
      toast(err.readable || err.message, 'err');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form card" onSubmit={submit}>
      <h2>{mode === 'login' ? 'Log in' : 'Create account'}</h2>
      {mode === 'signup' && <Field label="Name" value={f.name} onChange={set('name')} autoComplete="name" required />}
      <Field label="Email" type="email" value={f.email} onChange={set('email')} autoComplete="email" required />
      <Field
        label="Password" type="password" value={f.password} onChange={set('password')} required
        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
        hint={mode === 'signup' ? '8+ characters with a letter and a number' : undefined}
      />
      <div className="row">
        <button className="btn" disabled={busy}>{mode === 'login' ? 'Log in' : 'Sign up'}</button>
        <button type="button" className="btn ghost" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
          {mode === 'login' ? 'Need an account?' : 'Have an account?'}
        </button>
      </div>
      <p style={{ marginTop: 14 }}><Link to="/forgot-password">Forgot password?</Link></p>
    </form>
  );
}
