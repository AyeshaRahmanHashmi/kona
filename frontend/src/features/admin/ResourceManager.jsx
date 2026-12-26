import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { fromLocalInput, toLocalInput } from '@/lib/format';
import DataTable from '@/components/ui/DataTable';
import Pager from '@/components/ui/Pager';
import Field from '@/components/ui/Field';

/**
 * Generic admin screen for any backend resource: list + create + edit + delete.
 *   <ResourceManager title="Menu" endpoint="/menu"
 *     columns={[{ key: 'name', label: 'Name' }]}
 *     fields={[{ name: 'name', label: 'Name', required: true }, { name: 'price', label: 'Price', type: 'number' }]} />
 * Field types: text (default), number, textarea, checkbox, select (options: ['a','b']), datetime, password (createOnly).
 * Options: canCreate, canDelete, canEdit (all default true).
 */
export default function ResourceManager({ title, endpoint, columns, fields, canCreate = true, canEdit = true, canDelete = true, query = '' }) {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // null | 'new' | row
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.get(`${endpoint}?page=${page}&limit=10${query ? `&${query}` : ''}`)
      .then((r) => { setRows(r.data); setMeta(r.meta); })
      .catch((e) => toast(e.message, 'err'));
  }, [endpoint, page, query, toast]);
  useEffect(load, [load]);

  const open = (row) => {
    const values = {};
    fields.forEach((f) => {
      const v = row ? row[f.name] : f.default;
      values[f.name] = f.type === 'datetime' && v ? toLocalInput(v) : f.type === 'checkbox' ? !!v : (v ?? '');
    });
    setForm(values);
    setEditing(row || 'new');
  };

  const submit = async (e) => {
    e.preventDefault();
    const isNew = editing === 'new';
    const body = {};
    for (const f of fields) {
      if (f.createOnly && !isNew) continue;
      let v = form[f.name];
      if (f.type === 'number') v = v === '' ? undefined : Number(v);
      else if (f.type === 'datetime') v = v ? fromLocalInput(v) : undefined;
      else if (f.type !== 'checkbox' && v === '') v = undefined;
      if (v !== undefined) body[f.name] = v;
    }
    setBusy(true);
    try {
      if (isNew) await api.post(endpoint, body); else await api.patch(`${endpoint}/${editing.id}`, body);
      toast(isNew ? 'Created' : 'Saved');
      setEditing(null);
      load();
    } catch (err) {
      toast(err.readable || err.message, 'err');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm('Delete this record? This cannot be undone.')) return;
    try { await api.delete(`${endpoint}/${row.id}`); toast('Deleted'); load(); } catch (err) { toast(err.message, 'err'); }
  };

  const visible = fields.filter((f) => !(f.createOnly && editing !== 'new'));
  return (
    <section>
      <div className="toolbar">
        <h3 style={{ margin: 0 }}>{title}</h3>
        {canCreate && <button className="btn sm" onClick={() => open(null)}>+ Add</button>}
      </div>
      {editing && (
        <form className="resource-form" onSubmit={submit}>
          <div className="fields">
            {visible.map((f) => {
              const common = { label: f.label, required: f.required && editing === 'new' };
              if (f.type === 'checkbox') {
                return <label key={f.name} className="field"><input type="checkbox" checked={!!form[f.name]} onChange={(e) => setForm({ ...form, [f.name]: e.target.checked })} /> {f.label}</label>;
              }
              if (f.type === 'select') {
                return <Field key={f.name} as="select" {...common} value={form[f.name]} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}>
                  {!f.required && <option value="">—</option>}
                  {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
                </Field>;
              }
              if (f.type === 'textarea') {
                return <Field key={f.name} as="textarea" rows={3} {...common} value={form[f.name]} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />;
              }
              return <Field key={f.name} type={f.type === 'datetime' ? 'datetime-local' : f.type || 'text'} {...common} value={form[f.name]} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />;
            })}
          </div>
          <div className="row">
            <button className="btn" disabled={busy}>{editing === 'new' ? 'Create' : 'Save changes'}</button>
            <button type="button" className="btn ghost" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}
      <DataTable
        columns={columns}
        rows={rows}
        actions={(row) => (
          <>
            {canEdit && <button className="btn ghost sm" onClick={() => open(row)}>Edit</button>}
            {canDelete && <button className="btn ghost sm" onClick={() => remove(row)}>Delete</button>}
          </>
        )}
      />
      <Pager meta={meta} page={page} onPage={setPage} />
    </section>
  );
}
