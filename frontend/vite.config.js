import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'src');

// '@' means /src, so you can write: import Button from '@/components/ui/Button'
// /api is proxied to the backend in development, so cookies and CORS just work.
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': src } },
  server: { port: 5173, proxy: { '/api': 'http://localhost:4000' } },
});
