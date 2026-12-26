import { useMemo } from 'react';
import { useFetch } from '@/hooks/useFetch';
import { rs, cap } from '@/lib/format';
import Reveal from '@/components/effects/Reveal';

export default function MenuList() {
  const { data, loading, error } = useFetch('/menu?limit=100&sort=category');
  const groups = useMemo(() => {
    const g = {};
    (data?.data || []).forEach((m) => { (g[m.category] ||= []).push(m); });
    return g;
  }, [data]);
  if (loading) return <p className="muted">Loading menu…</p>;
  if (error) return <p className="err">{error.message}</p>;
  return Object.entries(groups).map(([cat, items]) => (
    <section key={cat} style={{ marginBottom: 34 }}>
      <h3>{cap(cat)}</h3>
      <div className="grid">
        {items.map((m, i) => (
          <Reveal key={m.id} delay={i * 50} className="card tilt">
            <h3>{m.name}</h3>
            <div className="price">{rs(m.price)}</div>
          </Reveal>
        ))}
      </div>
    </section>
  ));
}
