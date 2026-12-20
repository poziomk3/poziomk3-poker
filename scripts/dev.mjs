// One command for local development: the Worker (wrangler, :8787) and the web app (Vite, :5173).
// Usage: npm run dev     Stop with Ctrl+C (both servers are stopped).
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const vars = new URL('../apps/worker/.dev.vars', import.meta.url);
if (!existsSync(vars)) {
  // Local only and gitignored. DEV_LOGIN=1 enables the fake Google login below.
  writeFileSync(vars, `SESSION_SECRET=${randomBytes(32).toString('hex')}\nDEV_LOGIN=1\n`);
  console.log('Created apps/worker/.dev.vars (local secrets, not committed).');
}

// With a D1 database bound, local development uses a SQLite file under apps/worker/.wrangler. Bring it up to date.
const worker = new URL('../apps/worker/', import.meta.url);
if (readFileSync(new URL('wrangler.jsonc', worker), 'utf8').includes('d1_databases')) {
  spawnSync('npx wrangler d1 migrations apply DB --local', {
    cwd: worker,
    shell: true,
    input: 'y\n', // answers the "continue?" question, which is only about a local file
    stdio: ['pipe', 'inherit', 'inherit'],
  });
}

let stopping = false;
const procs = [];
function stop() {
  if (stopping) return;
  stopping = true;
  for (const p of procs) {
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(p.pid), '/T', '/F'], { stdio: 'ignore' });
    else p.kill('SIGTERM');
  }
  process.exit(0);
}

for (const [name, cmd] of [
  ['worker', 'npm run dev -w @poker/worker'],
  ['web   ', 'npm run dev -w @poker/web'],
]) {
  const p = spawn(cmd, { shell: true, stdio: ['ignore', 'pipe', 'pipe'] });
  const print = (d) =>
    String(d)
      .split(/\r?\n/)
      .filter((l) => l.trim())
      .forEach((l) => console.log(`[${name}] ${l}`));
  p.stdout.on('data', print);
  p.stderr.on('data', print);
  p.on('exit', (code) => {
    if (!stopping) console.log(`[${name}] stopped (exit ${code}); shutting down.`);
    stop();
  });
  procs.push(p);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

setTimeout(() => {
  console.log(`
  ----------------------------------------------------------------
  p3poker is running locally. Edits to apps/web reload instantly.

  1. Open          http://localhost:5173
  2. Fake Google   http://localhost:5173/api/dev/login?name=Alice
     (creating a table needs a login; this fakes one, local only)
  3. More players  open the table link in a private window or another
     browser and join as a guest (each browser is its own player)

  Stop with Ctrl+C.
  ----------------------------------------------------------------`);
}, 4000);
