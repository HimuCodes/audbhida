import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
const origin = process.env.INK_INTEGRATION_ORIGIN || 'http://127.0.0.1:4355';
const env = { ...process.env, INK_INTEGRATION_ORIGIN: origin, ASTRO_TELEMETRY_DISABLED: '1' };
let server, diagnostic = '';
async function run(file) {
  const child = spawn(process.execPath, [file], { stdio: 'inherit', env });
  return new Promise((resolve, reject) => { child.once('error', reject); child.once('exit', code => code === 0 ? resolve() : reject(new Error(file + ' exited ' + code))); });
}
try {
  if (!process.env.INK_INTEGRATION_ORIGIN) {
    server = spawn(process.execPath, ['node_modules/astro/astro.js', 'dev', '--host', '127.0.0.1', '--port', '4355'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    const collect = chunk => { diagnostic = (diagnostic + chunk).slice(-6000); };
    server.stdout.on('data', collect); server.stderr.on('data', collect);
    let ready = false;
    for (let attempt = 0; attempt < 150; attempt++) {
      try { if ((await fetch(origin)).ok) { ready = true; break; } } catch {}
      if (server.exitCode !== null) break;
      await delay(200);
    }
    if (!ready) throw new Error('Ink verification server did not start. ' + diagnostic);
  }
  await run('scripts/verify-ink-integration.mjs');
  await run('scripts/verify-audbhida-preservation.mjs');
  await run('scripts/verify-flower-legibility.mjs');
} finally { server?.kill(); }
