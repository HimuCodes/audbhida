#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { lstat, readFile, realpath, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const verificationRoot = path.join(workspace, '.verification');
const manifestPath = path.join(verificationRoot, 'cleanup', 'approved.json');
const ledgerPath = path.join(verificationRoot, 'cleanup', 'ledger.jsonl');
const retentionSummary = path.join(workspace, 'docs', 'REPOSITORY_CLEANUP.md');
const apply = process.argv.includes('--apply');
const verbose = process.argv.includes('--verbose');

function fail(message) {
  console.error(`cleanup-verification: ${message}`);
  process.exitCode = 1;
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function validateRelativePath(value) {
  if (typeof value !== 'string' || value.length === 0 || value.includes(String.fromCharCode(0))) throw new Error('manifest path must be a non-empty relative path');
  if (path.isAbsolute(value) || /^[a-zA-Z]:/.test(value) || value.startsWith('\\')) throw new Error(`absolute path is not allowed: ${value}`);
  const segments = value.replaceAll('\\', '/').split('/');
  if (segments.some(segment => !segment || segment === '.' || segment === '..')) throw new Error(`path traversal or empty segment is not allowed: ${value}`);
  const normalized = segments.join(path.sep);
  if (normalized !== value && value.includes('/') && path.sep === '/') throw new Error(`path separators must be normalized: ${value}`);
  return normalized;
}

async function checkedFile(relativePath) {
  const candidate = path.resolve(verificationRoot, relativePath);
  if (!candidate.startsWith(`${verificationRoot}${path.sep}`)) throw new Error(`path escapes .verification: ${relativePath}`);
  const rootInfo = await lstat(verificationRoot);
  if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) throw new Error('.verification must be a real directory, not a symlink');
  const relParts = path.relative(verificationRoot, candidate).split(path.sep);
  let cursor = verificationRoot;
  for (let i = 0; i < relParts.length; i++) {
    cursor = path.join(cursor, relParts[i]);
    const info = await lstat(cursor);
    if (info.isSymbolicLink()) throw new Error(`symlink traversal is forbidden: ${path.relative(verificationRoot, cursor)}`);
    if (i < relParts.length - 1 && !info.isDirectory()) throw new Error(`path component is not a directory: ${path.relative(verificationRoot, cursor)}`);
    if (i === relParts.length - 1 && !info.isFile()) throw new Error(`only regular files may be removed: ${relativePath}`);
  }
  const resolved = await realpath(candidate);
  const resolvedRoot = await realpath(verificationRoot);
  if (!resolved.startsWith(`${resolvedRoot}${path.sep}`)) throw new Error(`resolved path escapes .verification: ${relativePath}`);
  // Source snapshots are retained. Generated build output within them may be listed explicitly.
  const slashPath = relativePath.replaceAll('\\', '/');
  const isBuildOutput = /^(baseline-source|stage1-source)\/dist\//.test(slashPath);
  const mediaFile = /\.(?:png|jpe?g|webp|webm|mp4)$/i.test(slashPath);
  if (!isBuildOutput && !mediaFile) throw new Error(`only media files or known generated dist files may be removed: ${relativePath}`);
  if (/\b(?:private|raw|originals?)\b/i.test(slashPath)) throw new Error(`private/raw/original material is protected: ${relativePath}`);
  return candidate;
}

try {
  const summaryInfo = await lstat(retentionSummary);
  if (!summaryInfo.isFile() || summaryInfo.isSymbolicLink()) throw new Error('retention summary is missing or not a regular file');
  const cleanupDirectoryInfo = await lstat(path.dirname(manifestPath));
  if (!cleanupDirectoryInfo.isDirectory() || cleanupDirectoryInfo.isSymbolicLink()) throw new Error('cleanup manifest directory must be a real directory');
  const manifestInfo = await lstat(manifestPath);
  if (!manifestInfo.isFile() || manifestInfo.isSymbolicLink()) throw new Error('approved.json must be a regular file, not a symlink');
  const rawManifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  if (!rawManifest || !Array.isArray(rawManifest.files) || rawManifest.files.length === 0) throw new Error('approved.json must contain a non-empty files array');
  const seen = new Set();
  const approved = [];
  for (const entry of rawManifest.files) {
    if (!entry || typeof entry !== 'object') throw new Error('each manifest entry must be an object');
    const relativePath = validateRelativePath(entry.path);
    if (seen.has(relativePath)) throw new Error(`duplicate manifest path: ${relativePath}`);
    seen.add(relativePath);
    if (!/^[a-f0-9]{64}$/i.test(entry.sha256 ?? '')) throw new Error(`missing or invalid sha256 for ${relativePath}`);
    if (!Number.isSafeInteger(entry.bytes) || entry.bytes < 0) throw new Error(`missing or invalid bytes for ${relativePath}`);
    if (typeof entry.reason !== 'string' || !entry.reason.trim() || typeof entry.reproduction !== 'string' || !entry.reproduction.trim()) throw new Error(`reason and reproduction are required for ${relativePath}`);
    const filePath = await checkedFile(relativePath);
    const content = await readFile(filePath);
    const actualHash = sha256(content);
    if (content.byteLength !== entry.bytes || actualHash !== entry.sha256.toLowerCase()) throw new Error(`file changed since approval: ${relativePath}`);
    approved.push({ path: relativePath, sha256: actualHash, bytes: content.byteLength, reason: entry.reason.trim(), reproduction: entry.reproduction.trim(), ...(typeof entry.retain === 'string' ? { retain: entry.retain } : {}), filePath });
  }

  if (!apply) {
    console.log(`Dry run: ${approved.length} exact file(s) approved; no files removed.`);
    if (verbose) for (const item of approved) console.log(`${item.bytes}\t${item.sha256}\t${item.path}`);
    console.log('Pass --apply to write the cleanup ledger and remove these exact files.');
  } else {
    const ledgerInfo = await lstat(path.dirname(ledgerPath)).catch(() => null);
    if (!ledgerInfo || ledgerInfo.isSymbolicLink() || !ledgerInfo.isDirectory()) throw new Error('cleanup ledger directory must already exist as a real directory');
    const newline = String.fromCharCode(10);
    const ledgerRows = approved.map(item => JSON.stringify({ ...item, filePath: undefined, approvedAt: new Date().toISOString() })).join(newline) + newline;
    await writeFile(ledgerPath, ledgerRows, { flag: 'wx' });
    for (const item of approved) {
      // Recheck path confinement and symlink status immediately before unlink.
      const checkedPath = await checkedFile(item.path);
      if (checkedPath !== item.filePath) throw new Error(`resolved path changed after ledger creation: ${item.path}`);
      const content = await readFile(item.filePath);
      if (content.byteLength !== item.bytes || sha256(content) !== item.sha256) throw new Error(`file changed after ledger creation; stopped before removing ${item.path}`);
      await unlink(item.filePath);
    }
    console.log(`Removed ${approved.length} approved file(s); ledger: ${path.relative(workspace, ledgerPath)}`);
  }
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}
