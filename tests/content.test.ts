import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectSchema, noteSchema, soundSchema, drawerSchema } from '../src/data/content-schemas.ts';

test('a project can carry evidence without requiring an interactive artifact', () => {
  const project = { title: 'A research project', description: 'A source-backed summary.', overview: ['How the mechanism works.'], status: 'prototype', type: 'research', doi: '10.1109/GCWOT63882.2024.10805625', links: [{ label: 'paper', href: 'https://doi.org/10.1109/GCWOT63882.2024.10805625' }] };
  assert.equal(projectSchema.parse(project).year, undefined);
  assert.equal(projectSchema.parse(project).artifact, undefined);
  assert.equal(projectSchema.safeParse({ ...project, artifact: 'unregistered' }).success, false);
  assert.equal(projectSchema.safeParse({ ...project, links: [{ label: 'source', href: 'javascript:alert(1)' }] }).success, false);
  assert.equal(projectSchema.safeParse({ ...project, doi: 'published in IEEE' }).success, false);
});

test('a poem needs no invented date or summary', () => {
  const poem = noteSchema.parse({ title: 'An undated poem', kind: 'poem' });
  assert.equal(poem.date, undefined);
  assert.equal(poem.description, undefined);
  assert.equal(noteSchema.safeParse({ ...poem, date: '2025-02-29' }).success, false);
  assert.equal(noteSchema.safeParse({ ...poem, date: '2024-02-29' }).success, true);
});

test('releases and sketches do not require a generated seed', () => {
  const metadata = { title: 'A sound', description: 'A recording.' };
  for (const kind of ['release', 'track', 'sketch', 'recording']) {
    assert.equal(soundSchema.safeParse({ ...metadata, kind, year: 2025, preview: '/audio/example.mp3' }).success, true);
  }
  assert.equal(soundSchema.safeParse({ ...metadata, kind: 'generated' }).success, false);
  assert.equal(soundSchema.parse({ ...metadata, seed: '73F2' }).kind, 'generated');
  assert.equal(soundSchema.safeParse({ ...metadata, kind: 'release', preview: '//another-host/clip.mp3' }).success, false);
});

test('Drawer accepts undated files and still requires image descriptions', () => {
  const item = { title: 'Kept file', href: '/archive/example.txt', description: 'A real artifact.' };
  assert.equal(drawerSchema.parse(item).date, undefined);
  assert.equal(drawerSchema.safeParse({ ...item, kind: 'image' }).success, false);
  assert.equal(drawerSchema.safeParse({ ...item, kind: 'image', alt: '  ' }).success, false);
  assert.equal(drawerSchema.safeParse({ ...item, kind: 'image', alt: 'A bench by a wall.' }).success, true);
});
