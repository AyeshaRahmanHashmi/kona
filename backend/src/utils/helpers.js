import { z } from 'zod';

export const snake = (k) => k.replace(/[A-Z]/g, (m) => '_' + m.toLowerCase());
export const camel = (k) => k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());

/** DB row (snake_case) -> API object (camelCase). `bools` are 0/1 columns exposed as booleans. */
export function toApi(row, bools = []) {
  if (!row) return row;
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    const c = camel(k);
    out[c] = bools.includes(c) ? !!v : v;
  }
  return out;
}

export const pageQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const pageOf = (q) => {
  const { page, limit } = pageQuery.parse(q);
  return { page, limit, offset: (page - 1) * limit };
};

export const idParam = z.object({ id: z.coerce.number().int().positive() });
export const nowIso = () => new Date().toISOString();
