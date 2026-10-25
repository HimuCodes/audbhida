import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const origin = process.env.IA_BASE ?? 'http://127.0.0.1:4325';
const out = '.qa/music-box';
mkdirSync(out, { recursive: true });
const skill = process.env.ANATOMY_HOME ?? join(process.env.USERPROFILE, '.agents/skills/anatomy');
const { LINE_ENDS } = await import(pathToFileURL(join(skill, 'scripts/line-ends.mjs')));
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {});
const audits = [];

async function setup(page) {
  await page.goto(origin + '/lab/inside-audbhida/?seed=4C2A');
  await page.locator('[data-ia-run]').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('[data-ia-run]').disabled);
  return page.evaluate(async () => {
    window.dispatchEvent(new PageTransitionEvent('pagehide'));
    const [model, score, figure, dynamics] = await Promise.all([
      import('/src/lib/inside-audbhida/model.ts'), import('/src/lib/inside-audbhida/score.ts'),
      import('/src/lib/inside-audbhida/figure.ts'),
      import('/src/lib/inside-audbhida/kinetics.ts'),
    ]);
    const specimen = model.deriveSpecimen('4C2A'), drum = score.drumScore(specimen);
    const svg = document.querySelector('.ia-machine'), profile = svg.dataset.profile;
    const drawing = figure.bindFigure(svg, profile, drum);
    window.capturePose = time => {
      const garden = model.createSpecimenGarden(specimen), state = model.specimenState(specimen.seed);
      for (const entry of specimen.events) if (entry.at + model.WIND_SECONDS <= time) model.feedSpecimenEvent(garden, entry, state);
      const pose = dynamics.mechanicalPose(drum, time);
      drawing.draw(pose); drawing.ink(specimen, garden, Math.max(0, time - model.WIND_SECONDS), pose.progress, false, true);
      return svg.outerHTML;
    };
    let peak = { load: 0, time: 0, lane: 0 };
    for (let time = .45; time < specimen.duration + .45; time += .01) score.scorePose(drum, time).lanes.forEach((p, lane) => {
      if (p.load > peak.load) peak = { load: p.load, time, lane };
    });
    return { events: specimen.events.map(e => ({ index: e.index, at: e.at, layer: e.event.layer })), duration: specimen.duration, peak };
  });
}

async function lines(page, phase) {
  const audit = await page.evaluate(`(${LINE_ENDS})({select:'.ia-stage'})`);
  audits.push({ phase, ...audit });
  assert.equal(audit.problems.length, 0, phase + ': floating line ends');
}

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  const specimen = await setup(page), frames = [];
  for (const event of specimen.events) for(const offset of [-.035,0]) {
    const svg = await page.evaluate(time => window.capturePose(time), .45 + event.at + offset);
    frames.push({ label: `${event.index} · ${event.layer} · ${offset<0?'contact':'release'} · ${event.at.toFixed(3)}s`, svg });
  }
  for (const [phase, time] of [['lift', specimen.peak.time], ['release', .45 + specimen.events[4].at], ['complete', .45 + specimen.duration + 2.6]]) {
    await page.evaluate(time => window.capturePose(time), time);
    await lines(page, phase);
  }
  await page.locator('[data-ia-root]').screenshot({ path: out + '/complete-blue.png' });

  const sheet = await browser.newPage({ viewport: { width: 1800, height: 1800 } });
  await sheet.setContent(`<html><style>body{margin:0;padding:16px;background:#f7f7f2;color:#555b52;font:12px monospace}main{display:grid;grid-template-columns:repeat(6,1fr);gap:10px}figure{margin:0}img{width:100%;display:block}figcaption{padding:5px}</style><main>${frames.map(frame => `<figure><img src="data:image/svg+xml;base64,${Buffer.from(frame.svg).toString('base64')}"><figcaption>${frame.label}</figcaption></figure>`).join('')}</main></html>`);
  await sheet.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
  await sheet.screenshot({ path: out + '/all-event-contacts.png', fullPage: true });
  await sheet.close();

  const close = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 4 });
  await setup(close); await close.evaluate(time => window.capturePose(time), specimen.peak.time);
  for (const [name, selector, width, height] of [
    ['roller-contact-4x', `[data-part="reader-roller-${specimen.peak.lane}"]`, 160, 175],
    ['sound-ink-linkage-4x', `[data-part="joint-tail-${specimen.peak.lane}"]`, 180, 240],
    ['comb-4x',`[data-tine="${specimen.peak.lane}"]`,180,150],
    ['winding-4x','[data-part="winding-ratchet"]',160,180],
    ['paper-slot-4x','[data-part="slot-upper"]',240,200],
  ]) {
    // Empty face placeholders contribute (0,0) to a group's SVG bounds.
    // Measure the opaque end cap itself for a crop of the actual joint.
    if(name==='winding-4x')await close.evaluate(()=>window.capturePose(.15));
    else await close.evaluate(time=>window.capturePose(time),specimen.peak.time);
    const target=close.locator(selector.includes('data-tine')?selector:selector + ' [data-face="5"]');
    await target.evaluate(el=>el.scrollIntoView({block:'center',inline:'center'}));await close.waitForTimeout(350);
    const box = await target.boundingBox();
    await close.screenshot({ path: `${out}/${name}.png`, clip: { x: box.x - width / 2 + box.width / 2, y: box.y - 25, width, height } });
  }
  await close.close();
  await page.close();

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await setup(mobile); await mobile.evaluate(time => window.capturePose(time), specimen.peak.time);
  await lines(mobile, '390px lift');
  await mobile.evaluate(time => window.capturePose(time), .45 + specimen.duration + 2.6);
  await mobile.locator('[data-ia-root]').screenshot({ path: out + '/mobile-complete-blue.png' });
  await mobile.close();
  writeFileSync(out + '/contact-capture.json', JSON.stringify({ ...specimen, frames: frames.length, audits }, null, 2));
  console.log(JSON.stringify({ contacts: frames.length, peak: specimen.peak, audits: audits.map(a => ({ phase: a.phase, lines: a.lines, floating: a.problems.length })) }, null, 2));
} finally { await browser.close(); }
