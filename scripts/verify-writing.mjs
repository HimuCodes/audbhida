import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const sourceRoot = path.resolve('local-sources/writing');
const inventory = readFileSync('docs/CONTENT_INVENTORY.md', 'utf8');
const originals = [...inventory.matchAll(/\| `(local-sources\/writing\/[^`]+)` \|[^\n]*\| `([a-f0-9]{64})` \|/g)]
  .map(([, file, hash]) => ({ file, hash }));
assert.equal(originals.length, 23, 'inventory records all 23 supplied originals');
assert.equal(new Set(originals.map(item => item.file)).size, 23, 'original paths are unique');
for (const { file } of originals) {
  const relative = path.relative(sourceRoot, path.resolve(file));
  assert.ok(relative && !relative.startsWith('..') && !path.isAbsolute(relative), 'original paths stay within local-sources/writing');
}

const ignored = spawnSync('git', ['check-ignore', '-z', '--stdin'], {
  input: originals.map(item => item.file).join('\0') + '\0', encoding: 'utf8',
});
assert.equal(ignored.status, 0, 'Git ignore check succeeds');
assert.deepEqual(new Set(ignored.stdout.split('\0').filter(Boolean)), new Set(originals.map(item => item.file)), 'all originals are Git-ignored');

const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);
const digest = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const originalHashes = new Set(originals.map(item => item.hash));
for (const webRoot of ['public', 'dist']) {
  assert.ok(!existsSync(path.join(webRoot, 'to be published as is')), `former writing folder is absent from ${webRoot}`);
  assert.ok(!existsSync(path.join(webRoot, 'local-sources')), `local source folder is absent from ${webRoot}`);
  for (const file of walk(webRoot)) {
    assert.ok(!originalHashes.has(digest(file)), `unpublished original is not served or built: ${file}`);
  }
}

if (existsSync(sourceRoot)) {
  assert.deepEqual(new Set(walk(sourceRoot).map(file => path.resolve(file))), new Set(originals.map(item => path.resolve(item.file))), 'local files match the complete inventory');
  for (const { file, hash } of originals) assert.equal(digest(file), hash, `original bytes preserved: ${file}`);
  console.log('Verified 23 Git-ignored writing originals; hashes match and no copies exist in public or dist.');
} else {
  console.log('Verified ignored writing paths and no public/build copies; local originals absent in this checkout.');
}
