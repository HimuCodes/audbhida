import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { compareNotes } from '../src/lib/notes.ts';

const records = JSON.parse(readFileSync('src/data/writing-sources.json', 'utf8')) as Array<{ id: string; kind: string; file: string; source: string; bodySha256: string }>;
test('published writing preserves the exact original body bytes', () => {
  assert.equal(records.filter(record => record.kind === 'poem').length, 12);
  for (const record of records) {
    const file = readFileSync(record.file);
    const header = file.toString('utf8').match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/);
    assert.ok(header);
    const body = file.subarray(Buffer.byteLength(header[0]));
    assert.equal(createHash('sha256').update(body).digest('hex'), record.bodySha256, record.id);
    if (record.kind === 'poem') {
      assert.ok(!/^date:/m.test(header[0]), 'undated poetry stays undated');
      if (existsSync(record.source)) assert.deepEqual(body, readFileSync(record.source), 'local original remains unchanged');
    }
  }
});
test('ambiguous forms stay unpublished and the approved display title is separate from its filename', () => {
  assert.ok(!records.some(record => /whole-new-dimension|the-most-human-thing/.test(record.id)));
  assert.equal(records.find(record => record.id === 'youre-okay-take-your-time')?.source, 'local-sources/writing/most imp ones/You_re okay, take your time..md');
  assert.match(readFileSync('src/content/notes/youre-okay-take-your-time.md', 'utf8'), /^---\r?\ntitle: "You're okay, take your time\."\r?\n/);
  assert.ok(!records.some(record => /do-not-go-gentle/.test(record.id)));
});
test('dated writing sorts first and undated writing has stable title order', () => {
  const notes = [{ data: { title: 'Z poem' } }, { data: { title: 'old essay', date: '2025-08-31' } }, { data: { title: 'A poem' } }, { data: { title: 'new note', date: '2026-10-09' } }];
  assert.deepEqual(notes.sort(compareNotes).map(note => note.data.title), ['new note', 'old essay', 'A poem', 'Z poem']);
});
