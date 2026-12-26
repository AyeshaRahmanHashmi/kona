import { useState } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import PageHead from '@/components/ui/PageHead';
import Field from '@/components/ui/Field';

export default function Contact() {
  const toast = useToast();
  const [f, setF] = useState({ name: '', email: '', body: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await api.post('/contact', f); toast('Message sent. We will reply within a day.'); setF({ name: '', email: '', body: '' }); }
    catch (err) { toast(err.readable || err.message, 'err'); }
    finally { setBusy(false); }
  };
  return (
    <div className="container page">
      <PageHead title="Contact" lead="Questions, feedback or a group booking? Write to us." />
      <form className="form" onSubmit={send}>
        <Field label="Name" value={f.name} onChange={set('name')} required />
        <Field label="Email" type="email" value={f.email} onChange={set('email')} required />
        <Field as="textarea" rows={5} label="Message" value={f.body} onChange={set('body')} required />
        <button className="btn" disabled={busy}>Send message</button>
      </form>
    </div>
  );
}
