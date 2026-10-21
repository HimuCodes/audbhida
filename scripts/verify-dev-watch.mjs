// Exercise Vite's real watcher with a deterministically locked evidence file.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire, syncBuiltinESMExports } from 'node:module';
import { pathToFileURL } from 'node:url';

const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'himu-dev-watch-'));
const sourceFile = path.join(fixture, 'src', 'probe.ts');
const artifact = path.join(fixture, '.verification', 'v096', 'artwork.png');
fs.mkdirSync(path.dirname(sourceFile), { recursive: true });
fs.mkdirSync(path.dirname(artifact), { recursive: true });
fs.writeFileSync(sourceFile, 'export const value = 1;\n');
fs.writeFileSync(artifact, 'verification fixture');
const originalWatch = fs.watch;
const errors = [];
let lockedAttempts = 0, server;
const observeRejection = error => errors.push(error);
process.on('unhandledRejection', observeRejection);
fs.watch = function(filename, ...args) {
  if (String(filename).replaceAll('\\', '/').endsWith('/.verification/v096/artwork.png')) {
    lockedAttempts++;
    throw Object.assign(new Error('EBUSY: resource busy or locked, watch artwork.png'), { code: 'EBUSY' });
  }
  return originalWatch.call(this, filename, ...args);
};
syncBuiltinESMExports();
try {
  const config = (await import('../astro.config.mjs')).default;
  const require = createRequire(fs.realpathSync(new URL('../node_modules/astro/package.json', import.meta.url)));
  const { createServer } = await import(pathToFileURL(require.resolve('vite')).href);
  server = await createServer({
    root: fixture, configFile: false, publicDir: false, envDir: false,
    cacheDir: path.join(fixture, '.cache'), appType: 'custom', logLevel: 'silent',
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { ...config.vite?.server, middlewareMode: true, hmr: false },
  });
  server.watcher.on('error', error => errors.push(error));
  await new Promise(resolve => server.watcher.once('ready', resolve));
  let sourceChanged = false;
  server.watcher.on('change', file => { if (path.resolve(file) === sourceFile) sourceChanged = true; });
  fs.writeFileSync(sourceFile, 'export const value = 2;\n');
  for (let attempt = 0; attempt < 20 && !sourceChanged; attempt++)
    await new Promise(resolve => setTimeout(resolve, 50));
  const watched = server.watcher.getWatched();
  const artifactWatched = Object.keys(watched).some(dir => dir.replaceAll('\\', '/').includes('/.verification'));
  console.log(JSON.stringify({ lockedAttempts, watcherErrors: errors.map(error => error.code || error.message), artifactWatched, sourceChanged }));
  assert.equal(lockedAttempts, 0, 'generated evidence must never reach fs.watch, even when Windows locks the PNG');
  assert.equal(errors.length, 0, 'a locked verification file must not poison the dev server');
  assert.equal(artifactWatched, false, 'verification directories must remain outside the actual watcher');
  assert.equal(sourceChanged, true, 'source hot reload must remain active');
  console.log('PASS: locked verification PNG ignored; real source change still observed.');
} finally {
  await server?.close();
  fs.watch = originalWatch; syncBuiltinESMExports();
  process.removeListener('unhandledRejection', observeRejection);
  const resolved = path.resolve(fixture), tempRoot = path.resolve(os.tmpdir()) + path.sep;
  assert.ok(resolved.startsWith(tempRoot) && path.basename(resolved).startsWith('himu-dev-watch-'));
  fs.rmSync(resolved, { recursive: true, force: true });
}
