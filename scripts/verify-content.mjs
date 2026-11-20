import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const read = file => readFileSync(file, 'utf8');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(path.join(dir, entry.name)) : path.join(dir, entry.name));
const projects = ['cablescope','privacy-pi','slipper-zero','nirvanagni','lorapwn','ginti','pid-vision','selene','dirac','samsara','auralis','trace'];
const made = read('dist/made/index.html');
for (const id of projects) {
  assert.ok(existsSync(`dist/made/${id}/index.html`), `${id} builds`);
  if(id!=='auralis')assert.ok(made.includes(`href="/made/${id}/"`), `${id} is discoverable`);
}
const privateRepo = /(?:github\.com\/|githubusercontent\.com\/|api\.github\.com\/repos\/)HimuCodes\/(?:cablescope(?:-paper|_ppt)?|Nirvanagni|flame|Auralis|laf|trace)(?:[\/"'#?]|$)/i;
for (const file of walk('dist').filter(file => file.endsWith('.html') && !file.includes(path.sep + 'archive' + path.sep))) {
  assert.ok(!privateRepo.test(read(file)), `no private/substitute repository URL in ${file}`);
}
const home = read('dist/index.html');
assert.equal((home.match(/<article class="project /g) ?? []).length, 2, 'Home keeps two project artifacts');
// Check the actual built markup, including missing or duplicated sections.
const markers = ['class="home-intro"', 'class="home-poem"', 'class="home-made"', 'class="home-lab"', 'class="writing-interruption"', 'class="home-drawer"', 'class="about-fragment"'];
const positions = markers.map(marker => {
  const position = home.indexOf(marker);
  assert.notEqual(position, -1, `Home includes ${marker}`);
  assert.equal(home.lastIndexOf(marker), position, `Home includes ${marker} once`);
  return position;
});
for (let i=1;i<positions.length;i++) assert.ok(positions[i] > positions[i-1], 'Home keeps Hero, Poem, Made, Lab, Writing, Drawer, About in order');
assert.ok(home.includes('I’ve danced with chaos, befriended silence,\nAnd carved my name into the winds of creation.'),'Home preserves the exact Cosmic Day excerpt');
assert.ok(!home.includes('Trying to make a generative system repeat itself'),'Transmission is replaced on home');
assert.ok(home.includes('औद्भिद'), 'the signal-garden specimen names Audbhida in both scripts');
assert.ok(home.includes('life is just dreams turning into entropy'), 'the footer keeps its one line');

const media = JSON.parse(read('src/data/media-sources.json'));
assert.equal(media.filter(item => item.file.startsWith('public/songs/')).length, 5);
for (const item of media) {
  assert.equal(digest(readFileSync(item.file)), item.sha256, `source asset unchanged: ${item.file}`);
  const built = path.join('dist', item.file.slice('public/'.length));
  assert.equal(digest(readFileSync(built)), item.sha256, `delivery asset unchanged: ${built}`);
}
const sound = read('dist/sound/index.html');
assert.equal((sound.match(/src="\/songs\/[^" ]+\.mp3"/g) ?? []).length, 5);
assert.ok(!/\sautoplay(?:[\s=>]|$)/.test(sound), 'no autoplay in Sound');
assert.ok(!sound.includes('For now, a small generated sketch.'));
assert.ok(sound.includes('id="auralis"') && sound.includes('id="workbench-title"'));

const rss = read('dist/rss.xml');
const items = [...rss.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(match => match[1]);
assert.equal(items.length, 15, 'three dated notes/essay and twelve undated poems in RSS');
assert.equal(items.filter(item => item.includes('<pubDate>')).length, 3, 'only known dates are emitted');
for (const record of JSON.parse(read('src/data/writing-sources.json')).filter(item => item.kind === 'poem')) {
  const item = items.find(item => item.includes(`/notes/${record.id}/`));
  assert.ok(item && !item.includes('<pubDate>'), 'poem has no invented RSS date');
}
const baseline = JSON.parse(read('tests/fixtures/signal-v0.8.3.json'));
const previous = JSON.parse(read('tests/fixtures/signal-v0.9.5.json'));
const current = JSON.parse(read('tests/fixtures/signal-v0.9.6.json'));
const polish = JSON.parse(read('tests/fixtures/signal-mainline-polish.json'));
assert.equal(current.baselineCommit,baseline.commit);
assert.equal(current.previousFixture,'signal-v0.9.5.json');
const overrides={...previous.sources,...current.sources,...polish.sources};
for(const file of [...Object.keys(current.sources),...Object.keys(polish.sources)])assert.ok(file in baseline.sources,'only a named historical source can override its baseline');
for (const [file, expected] of Object.entries(baseline.sources)) {
  if(overrides[file])assert.ok(overrides[file].reason.length>30,'intentional change has a reviewable reason');
  assert.equal(digest(read(file).replaceAll('\r\n', '\n')), overrides[file]?.sha256??expected, `Signal source matches deliberate baseline: ${file}`);
}
for(const item of JSON.parse(read('src/data/font-sources.json'))){assert.equal(digest(readFileSync(item.file)),item.sha256);assert.equal(digest(readFileSync(path.join('dist',item.file.slice('public/'.length)))),item.sha256);assert.equal(readFileSync(item.file).length,item.bytes);assert.ok(existsSync(item.license));}
const profile = read('docs/identity/00A_CANONICAL_PROFILE_SOURCE_OF_TRUTH.md');
assert.equal(spawnSync('git', ['check-ignore', '--', '00A_CANONICAL_PROFILE_SOURCE_OF_TRUTH.md']).status, 0, 'raw supplied 00A stays Git-ignored and untracked');
assert.ok(!/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(profile), 'private contact addresses omitted');
assert.ok(!profile.includes('### Internal/full understanding') && !profile.includes('[SRC-STARTECH-STATS'), 'raw operational source sections omitted');
assert.ok(profile.includes('C — conflict') && profile.includes('Source precedence'), 'uncertainty and authority retained');
console.log('Verified twelve projects, media/font provenance, undated RSS, Home structure, repo-safe identity, and deliberate Signal baselines.');

// Public paper copies are explicit, local and hash-verified; private originals stay outside the build.
for(const paper of JSON.parse(read('src/data/papers.json'))){
  assert.match(paper.file,/^\/papers\/[a-z0-9-]+\.pdf$/);
  for(const file of ['public'+paper.file,'dist'+paper.file]){
    const bytes=readFileSync(file);assert.equal(bytes.length,paper.bytes);assert.equal(digest(bytes),paper.sha256);assert.equal(bytes.subarray(0,5).toString(),'%PDF-');
  }
  const html=read('dist/made/'+paper.project+'/index.html');assert.ok(html.includes(paper.file));assert.ok(html.includes(paper.kind));
}
