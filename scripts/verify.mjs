import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
const tests = readdirSync('tests').filter(file => file.endsWith('.test.ts')).map(file => `tests/${file}`);
const started = performance.now();
for (const [name, args] of [
  ['Astro/type validation', ['node_modules/astro/astro.js', 'check']],
  ['Unit tests', ['--test', ...tests]],
  ['Production build', ['node_modules/astro/astro.js', 'build']],
  ['Generated output integrity', ['scripts/verify-build.mjs']],
]) {
  const start = performance.now();
  const result = spawnSync(process.execPath, args, { stdio: 'inherit', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
  console.log(`${name}: ${((performance.now() - start) / 1000).toFixed(2)}s`);
}
console.log(`Required static gate: ${((performance.now() - started) / 1000).toFixed(2)}s`);
