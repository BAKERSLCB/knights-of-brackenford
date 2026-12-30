// scripts/e2e-webkit/common.mjs — the served build and the phone that the browser walks share.
import { spawn } from 'node:child_process';
import { join } from 'node:path';

export const OUT_ROOT = process.env.E2E_OUT ?? 'e2e-output';
const PORT = Number(process.env.E2E_PORT ?? 4198);
/** Where the game is served: this build, or E2E_URL for one that is already up. */
export const BASE = process.env.E2E_URL ?? `http://localhost:${PORT}/`;
export const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
/** A phone with no notch and no home bar. */
export const NO_INSETS = { l: 0, t: 0, r: 0, b: 0 };
export const log = (...a) => console.log(...a);

let server = null;
/** A production build, served by `vite preview`. */
export async function startServer() {
  if (process.env.E2E_URL) return;
  const dist = join(OUT_ROOT, 'dist-webkit');
  log('building…');
  await new Promise((res, rej) => {
    const build = spawn('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'warn'], { stdio: 'inherit' });
    build.on('exit', (code) => (code === 0 ? res() : rej(new Error(`vite build failed (${code})`))));
  });
  server = spawn('npx', ['vite', 'preview', '--outDir', dist, '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
  for (let i = 0; i < 60; i++) {
    // --strictPort: a taken port makes preview exit; don't test whatever else answers there.
    if (server.exitCode !== null) throw new Error(`vite preview exited (${server.exitCode}); is port ${PORT} taken? Set E2E_PORT.`);
    try {
      if ((await fetch(BASE)).ok) return;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('preview server did not start');
}
export function stopServer() {
  if (server) try { process.kill(-server.pid); } catch { /* gone */ }
  server = null;
}
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { stopServer(); process.exit(130); });
