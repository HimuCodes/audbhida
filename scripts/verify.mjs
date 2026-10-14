import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
const tests = readdirSync('tests').filter(file => file.endsWith('.test.ts')).map(file => `tests/${file}`);
for (const args of [['node_modules/astro/astro.js', 'check'], ['--test', ...tests], ['node_modules/astro/astro.js', 'build'], ['scripts/verify-build.mjs']]) {
  const result = spawnSync(process.execPath, args, { stdio: 'inherit', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
