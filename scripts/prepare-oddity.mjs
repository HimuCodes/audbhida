import ffmpeg from 'ffmpeg-static';
import { spawn } from 'node:child_process';
import { readFile, mkdir, writeFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { sampleCatalog } from '../src/lib/signal/samples.ts';
const sourceRoot = path.resolve(process.argv[2] || 'audbhida');
await mkdir('public/audio/oddity', { recursive: true });
const sha = buffer => createHash('sha256').update(buffer).digest('hex');
function duration(wav) {
  let position = 12, rate = 0, align = 0, bytes = 0;
  while (position + 8 <= wav.length) {
    const size = wav.readUInt32LE(position + 4), tag = wav.toString('ascii', position, position + 4);
    if (tag === 'fmt ') { rate = wav.readUInt32LE(position + 12); align = wav.readUInt16LE(position + 20); }
    if (tag === 'data') bytes = size;
    position += size + 8 + size % 2;
  }
  if (!rate || !align || !bytes) throw new Error('Invalid WAV metadata');
  return bytes / align / rate;
}
const samples = await Promise.all(sampleCatalog.map(async sample => {
  const source = path.join(sourceRoot, sample.source), output = path.join('public', sample.file);
  const original = await readFile(source), seconds = duration(original);
  await new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, ['-hide_banner','-loglevel','error','-y','-i',source,'-map_metadata','-1','-c:a','libmp3lame','-b:a','96k','-ar','44100',output], { stdio:['ignore','ignore','pipe'] });
    let error = ''; child.stderr.on('data', data => error += data); child.on('error', reject);
    child.on('exit', code => code === 0 ? resolve() : reject(new Error(error)));
  });
  const encoded = await readFile(output);
  return { id:sample.id, title:sample.title, source:sample.source, file:sample.file, kind:sample.kind,
    seconds:Number(seconds.toFixed(5)), bytes:(await stat(output)).size, sourceSha256:sha(original), sha256:sha(encoded) };
}));
await writeFile('public/audio/oddity/sources.json', JSON.stringify({ credit:'Oddity sounds supplied by Himu, who confirmed these are his created sounds and permitted their use on the website.', processing:'Complete duration and stereo image; delivery encoding only, 96 kbps MP3 at 44.1 kHz. No temporal excerpts or granular slicing.', samples }, null, 2) + '\n');
console.log(`Prepared ${samples.length} complete sounds: ${samples.reduce((sum, sample) => sum + sample.bytes, 0).toLocaleString()} bytes.`);
