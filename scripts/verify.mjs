import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
const tests = readdirSync('tests').filter(file => file.endsWith('.test.ts')).map(file => `tests/${file}`);
const started = performance.now();
const run = (name, args) => new Promise(resolve => {
  const start = performance.now();
  const child = spawn(process.execPath, args, { stdio: 'inherit', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });
  child.once('error', error => { console.error(error); resolve(1); });
  child.once('close', code => {
    console.log(`${name}: ${((performance.now() - start) / 1000).toFixed(2)}s`);
    resolve(code ?? 1);
  });
});
// Units only read sources/fixtures. Build waits for validation: Astro check
// and build both sync content/types and must not write .astro concurrently.
if(await run('Portable figure exports', ['scripts/prepare-project-figures.mjs']))process.exit(1);
const validation = await Promise.all([
  run('Astro/type validation', ['node_modules/astro/astro.js', 'check']),
  run('Unit tests', ['--test', ...tests]),
]);
for (const code of validation) if (code !== 0) process.exit(code);
for (const [name, args] of [
  ['Production build', ['node_modules/astro/astro.js', 'build']],
  ['Generated output integrity', ['scripts/verify-build.mjs']],
]) {
  const code = await run(name, args);
  if (code !== 0) process.exit(code);
}
console.log(`Required static gate: ${((performance.now() - started) / 1000).toFixed(2)}s`);
