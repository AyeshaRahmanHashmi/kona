// Cross-platform setup: installs both apps and creates backend/.env if missing.
import { execSync } from 'node:child_process';
import { existsSync, copyFileSync } from 'node:fs';

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 13)) {
  console.error(`Node 22.13 or newer is required (you have ${process.versions.node}).`);
  process.exit(1);
}
if (/[&^%!]/.test(process.cwd())) {
  console.warn('\nWarning: this folder path contains & ^ % or !, which breaks npm scripts on Windows.\nMove the project to a simple path such as C:\\nook and run setup again.\n');
}
for (const dir of ['backend', 'frontend']) {
  console.log(`\nInstalling ${dir}...`);
  execSync('npm install --no-audit --no-fund', { cwd: dir, stdio: 'inherit' });
}
if (!existsSync('backend/.env')) {
  copyFileSync('backend/.env.example', 'backend/.env');
  console.log('\nCreated backend/.env');
}
console.log('\nDone. Next: npm run seed, then npm run dev:backend and npm run dev:frontend (two terminals).');
