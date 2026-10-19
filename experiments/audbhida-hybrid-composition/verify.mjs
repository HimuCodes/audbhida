import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.HYBRID_ORIGIN ?? 'http://127.0.0.1:4399';
const out = new URL('./review/composition-v2/checks.json', import.meta.url);
const baselinePath = new URL('../baseline/source-sha256.json', out);
const baseline = JSON.parse(await readFile(baselinePath, 'utf8'));
const hash = value => createHash('sha256').update(value).digest('hex');
const report = { runAt: new Date().toISOString(), origin, checks: {}, details: {} };
const externalRequests = [];
const browserPath = process.env.BROWSER_PATH || (process.platform === 'win32' ? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe' : undefined);
let browser;

function check(name, pass, details = {}) {
  report.checks[name] = { pass: Boolean(pass), ...details };
}

async function createContext(options = {}) {
  const next = await browser.newContext(options);
  await next.route('**/*', async route => {
    const url = route.request().url();
    if (!url.startsWith(`${origin}/`)) { externalRequests.push(url); await route.abort(); return; }
    await route.continue();
  });
  await next.addInitScript(() => {
    window.__rafCount = 0;
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => { window.__rafCount++; return request(callback); };
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      window.__canvasContextTypes ??= [];
      window.__canvasContextTypes.push(type);
      return getContext.call(this, type, ...args);
    };
  });
  return next;
}

try {
  browser = await chromium.launch({ headless: true, ...(browserPath ? { executablePath: browserPath } : {}) });
  const context = await createContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });

  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  const response = await page.goto(`${origin}/?seed=73F2`, { waitUntil: 'domcontentloaded' });
  assert.equal(response?.status(), 200);
  await page.locator('.enhanced canvas').waitFor({ state: 'visible' });
  await page.waitForTimeout(250);
  const seedList = await page.evaluate(() => window.hybridStudy.seeds);
  assert.deepEqual(seedList, ['73F2', 'A104', 'C8E3', '19BD', 'E621', '4F09']);
  const seedFrames = {}, geometryBySeed = {};
  for (const seed of seedList) {
    const captured = await page.evaluate(async seedValue => {
      const { pointOn, createComposition } = await import(new URL('composition.js', location.href).href);
      const { COLORWAY_IDS } = await import(new URL('colorways.js', location.href).href);
      window.hybridStudy.select(seedValue);
      window.hybridStudy.renderAtWidth(1200);
      const scene = window.hybridStudy.scene, branches = new Map(scene.branches.map(branch => [branch.id, branch]));
      let wrongAttachment = 0, maxAttachmentError = 0, missingParent = 0, wrongDepth = 0;
      for (const leaf of scene.leaves) {
        const branch = branches.get(leaf.branch);
        if (!branch) { wrongAttachment++; continue; }
        const point = pointOn(branch, leaf.at), error = Math.hypot(point.x - leaf.x, point.y - leaf.y);
        maxAttachmentError = Math.max(maxAttachmentError, error);
        if (error > 1e-8) wrongAttachment++;
        if (leaf.depth !== branch.depth || leaf.group !== branch.group) wrongDepth++;
      }
      for (const branch of scene.branches) if (branch.parent && !branches.has(branch.parent)) missingParent++;
      const depthCounts = Object.fromEntries([0, 1, 2].map(depth => [depth, {
        branches: scene.branches.filter(branch => branch.depth === depth).length,
        leaves: scene.leaves.filter(leaf => leaf.depth === depth).length,
      }]));
      const c1 = { joints: 0, angularBreaks: 0, maxAngleRadians: 0, maxVectorDelta: 0 };
      for (const branch of scene.branches) for (let i = 1; i < branch.curves.length; i++) {
        const previous = branch.curves[i - 1], next = branch.curves[i];
        const a = [previous[3][0] - previous[2][0], previous[3][1] - previous[2][1]];
        const b = [next[1][0] - next[0][0], next[1][1] - next[0][1]];
        const la = Math.hypot(...a), lb = Math.hypot(...b);
        const angle = Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / Math.max(la * lb, 1e-12))));
        c1.joints++;
        c1.maxAngleRadians = Math.max(c1.maxAngleRadians, angle);
        c1.maxVectorDelta = Math.max(c1.maxVectorDelta, Math.hypot(a[0] - b[0], a[1] - b[1]));
        if (angle > .01) c1.angularBreaks++;
      }
      const topology = candidate => {
        const { colorway, palette, background, ...structure } = candidate;
        structure.leaves = candidate.leaves.map(({ accent, ...leaf }) => leaf);
        return JSON.stringify(structure);
      };
      const colorwayStructures = COLORWAY_IDS.map(id => topology(createComposition(seedValue, id)));
      return {
        frame: document.querySelector('canvas').toDataURL('image/png'),
        state: window.hybridStudy.state,
        depthCounts,
        attachment: { wrongAttachment, maxAttachmentError, wrongDepth, missingParent },
        c1,
        colorwayTopologySame: new Set(colorwayStructures).size === 1,
        colorwayIds: COLORWAY_IDS,
      };
    }, seed);
    seedFrames[seed] = hash(Buffer.from(captured.frame.slice(captured.frame.indexOf(',') + 1), 'base64'));
    geometryBySeed[seed] = {
      state: captured.state, depthCounts: captured.depthCounts, attachment: captured.attachment,
      c1: captured.c1, colorwayTopologySame: captured.colorwayTopologySame, colorwayIds: captured.colorwayIds,
    };
  }
  check('six distinct seeded layouts', new Set(Object.values(seedFrames)).size === 6, { hashes: seedFrames });
  const allSeedGeometry = Object.values(geometryBySeed);
  check('three depth groups and population caps across all six seeds', allSeedGeometry.every(({ state, depthCounts }) => state.depthBands === 3 && state.leaves <= 1100 && state.branches <= 230 &&
    [0, 1, 2].every(depth => depthCounts[depth].leaves > 0 && depthCounts[depth].branches > 0)), geometryBySeed);
  check('leaf roots match declared branch points across all six seeds', allSeedGeometry.every(({ attachment }) => attachment.wrongAttachment === 0 && attachment.wrongDepth === 0 && attachment.missingParent === 0),
    Object.fromEntries(Object.entries(geometryBySeed).map(([seed, { attachment }]) => [seed, attachment])));
  check('joined root curves are C1-continuous across all six seeds', allSeedGeometry.every(({ c1 }) => c1.angularBreaks === 0 && c1.maxVectorDelta < 1e-6),
    Object.fromEntries(Object.entries(geometryBySeed).map(([seed, { c1 }]) => [seed, c1])));
  check('all colorways preserve topology for all six seeds', allSeedGeometry.every(({ colorwayTopologySame, colorwayIds }) => colorwayTopologySame &&
    JSON.stringify(colorwayIds) === JSON.stringify(['daylight', 'amber', 'blush', 'azure'])), {
    colorwayIds: allSeedGeometry[0]?.colorwayIds,
    sameTopology: Object.fromEntries(Object.entries(geometryBySeed).map(([seed, value]) => [seed, value.colorwayTopologySame])),
  });

  const colorwayFrames = {}, colorwayStates = {};
  for (const colorway of ['daylight', 'amber', 'blush', 'azure']) {
    const captured = await page.evaluate(id => {
      window.hybridStudy.select('73F2');
      window.hybridStudy.setColorway(id);
      window.hybridStudy.renderAtWidth(1200);
      return {
        frame: document.querySelector('canvas').toDataURL('image/png'),
        state: window.hybridStudy.state,
        query: Object.fromEntries(new URL(location.href).searchParams),
        current: document.querySelector(`[data-colorway="${id}"]`)?.getAttribute('aria-current'),
      };
    }, colorway);
    colorwayFrames[colorway] = hash(Buffer.from(captured.frame.slice(captured.frame.indexOf(',') + 1), 'base64'));
    colorwayStates[colorway] = { ...captured.state, query: captured.query, current: captured.current };
  }
  check('four colorways render distinct pixel palettes', new Set(Object.values(colorwayFrames)).size === 4, colorwayFrames);
  check('colorway control keeps the seed and updates URL and selection', Object.entries(colorwayStates).every(([id, state]) =>
    state.seed === '73F2' && state.colorway === id && state.query.seed === '73F2' && state.query.colorway === id && state.current === 'true'), colorwayStates);

  const replay = await page.evaluate(async seeds => {
    const { pointOn } = await import(new URL('composition.js', location.href).href);
    const target = seeds[0];
    window.hybridStudy.select(target);
    const capture = () => { window.hybridStudy.renderAtWidth(1200); return document.querySelector('canvas').toDataURL('image/png'); };
    const first = capture();
    for (const seed of seeds.slice(1)) window.hybridStudy.select(seed);
    window.hybridStudy.select(target);
    const second = capture();
    const scene = window.hybridStudy.scene;
    const branches = new Map(scene.branches.map(branch => [branch.id, branch]));
    let wrongAttachment = 0, maxAttachmentError = 0, missingParent = 0, wrongDepth = 0;
    for (const leaf of scene.leaves) {
      const branch = branches.get(leaf.branch);
      if (!branch) { wrongAttachment++; continue; }
      const p = pointOn(branch, leaf.at), error = Math.hypot(p.x - leaf.x, p.y - leaf.y);
      maxAttachmentError = Math.max(maxAttachmentError, error);
      if (error > 1e-8) wrongAttachment++;
      if (leaf.depth !== branch.depth || leaf.group !== branch.group) wrongDepth++;
    }
    for (const branch of scene.branches) if (branch.parent && !branches.has(branch.parent)) missingParent++;
    const depthCounts = Object.fromEntries([0, 1, 2].map(depth => [depth, {
      branches: scene.branches.filter(branch => branch.depth === depth).length,
      leaves: scene.leaves.filter(leaf => leaf.depth === depth).length,
    }]));
    let c1 = { joints: 0, angularBreaks: 0, maxAngleRadians: 0, maxVectorDelta: 0 };
    for (const branch of scene.branches) for (let i = 1; i < branch.curves.length; i++) {
      const previous = branch.curves[i - 1], next = branch.curves[i];
      const a = [previous[3][0] - previous[2][0], previous[3][1] - previous[2][1]];
      const b = [next[1][0] - next[0][0], next[1][1] - next[0][1]];
      const la = Math.hypot(...a), lb = Math.hypot(...b);
      const angle = Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / Math.max(la * lb, 1e-12))));
      c1.joints++;
      c1.maxAngleRadians = Math.max(c1.maxAngleRadians, angle);
      c1.maxVectorDelta = Math.max(c1.maxVectorDelta, Math.hypot(a[0] - b[0], a[1] - b[1]));
      if (angle > .01) c1.angularBreaks++;
    }
    return {
      pixelIdentical: first === second,
      state: window.hybridStudy.state,
      depthCounts,
      attachment: { wrongAttachment, maxAttachmentError, wrongDepth, missingParent },
      c1,
      frame: first,
    };
  }, seedList);
  check('same seed is pixel-identical after seed switching', replay.pixelIdentical, { seed: seedList[0] });

  const canonical = await page.evaluate(() => {
    window.hybridStudy.select('73F2');
    window.hybridStudy.setColorway('daylight');
    window.hybridStudy.renderAtWidth(1200);
    const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d');
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const flatColor = window.hybridStudy.scene.background;
    const background = flatColor.match(/[\da-f]{2}/gi).map(channel => parseInt(channel, 16)); let matter = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (Math.max(Math.abs(data[i] - background[0]), Math.abs(data[i + 1] - background[1]), Math.abs(data[i + 2] - background[2])) > 8) matter++;
    }
    return { width: canvas.width, height: canvas.height, matterPixelRatio: matter / (canvas.width * canvas.height), flatColor };
  });
  report.details.matterCoverage = canonical;
  const canonicalDimensions = await page.evaluate(() => ({ width: document.querySelector('canvas').width, height: document.querySelector('canvas').height, posterWidth: document.querySelector('figure img').naturalWidth, posterHeight: document.querySelector('figure img').naturalHeight }));
  check('main canonical artwork and poster are 1200×900', canonicalDimensions.width === 1200 && canonicalDimensions.height === 900 && canonicalDimensions.posterWidth === 1200 && canonicalDimensions.posterHeight === 900, canonicalDimensions);
  check('static composition reports no sound or WebGL', replay.state.static && replay.state.sound === false && replay.state.webgl === false, replay.state);
  const stableBefore = await page.evaluate(() => ({ renders: window.hybridStudy.state.renders, pixels: document.querySelector('canvas').toDataURL() }));
  const rafBefore = await page.evaluate(() => window.__rafCount ?? 0);
  await page.waitForTimeout(1200);
  const stableAfter = await page.evaluate(() => ({ renders: window.hybridStudy.state.renders, pixels: document.querySelector('canvas').toDataURL(), rafCount: window.__rafCount ?? 0 }));
  check('held still does not render or schedule animation frames', stableBefore.renders === stableAfter.renders && stableBefore.pixels === stableAfter.pixels && stableAfter.rafCount === rafBefore, {
    rendersBefore: stableBefore.renders, rendersAfter: stableAfter.renders, rafBefore, rafAfter: stableAfter.rafCount,
  });

  await page.locator('#seed').fill('a104');
  await page.locator('#seed').press('Enter');
  await page.waitForFunction(() => window.hybridStudy.state.seed === 'A104');
  const canonicalLowercase = await page.evaluate(() => ({ seed: window.hybridStudy.state.seed, query: new URL(location.href).searchParams.get('seed') }));
  check('keyboard form canonicalizes lowercase valid seed', canonicalLowercase.seed === 'A104' && canonicalLowercase.query === 'A104', canonicalLowercase);
  await page.getByRole('link', { name: 'C8E3' }).press('Enter');
  await page.waitForFunction(() => window.hybridStudy.state.seed === 'C8E3');
  const linkState = await page.evaluate(() => ({ seed: window.hybridStudy.state.seed, current: document.querySelector('[data-review-seed="C8E3"]').getAttribute('aria-current') }));
  check('keyboard seed link selects and marks current seed', linkState.seed === 'C8E3' && linkState.current === 'true', linkState);
  await page.locator('#seed').fill('ZZZZ');
  const invalidForm = await page.evaluate(() => ({ valid: document.querySelector('#seed').checkValidity(), currentSeed: window.hybridStudy.state.seed, urlSeed: new URL(location.href).searchParams.get('seed') }));
  await page.locator('#seed').press('Enter');
  check('invalid keyboard seed stays safe', !invalidForm.valid && invalidForm.currentSeed === 'C8E3' &&
    await page.evaluate(() => window.hybridStudy.state.seed === 'C8E3'), invalidForm);
  await page.goto(`${origin}/?seed=NOTHEX`, { waitUntil: 'domcontentloaded' });
  await page.locator('.enhanced canvas').waitFor({ state: 'visible' });
  const invalidQuery = await page.evaluate(() => ({ seed: window.hybridStudy.state.seed, status: document.querySelector('[data-status]').textContent }));
  check('invalid URL seed falls back to canonical seed', invalidQuery.seed === '73F2' && invalidQuery.status.includes('73F2'), invalidQuery);
  await page.goto(`${origin}/?seed=0A44&colorway=not-a-colorway`, { waitUntil: 'domcontentloaded' });
  await page.locator('.enhanced canvas').waitFor({ state: 'visible' });
  const invalidColorway = await page.evaluate(() => ({
    seed: window.hybridStudy.state.seed, colorway: window.hybridStudy.state.colorway,
    background: window.hybridStudy.scene.background, status: document.querySelector('[data-status]').textContent,
  }));
  check('invalid initial colorway safely falls back to daylight', invalidColorway.seed === '0A44' && invalidColorway.colorway === 'daylight' && invalidColorway.status.includes('Clear light'), invalidColorway);

  await page.goto(`${origin}/?seed=A104&colorway=amber`, { waitUntil: 'domcontentloaded' });
  await page.locator('.enhanced canvas').waitFor({ state: 'visible' });
  await page.locator('[data-colorway="blush"]').press('Enter');
  await page.waitForFunction(() => window.hybridStudy.state.seed === 'A104' && window.hybridStudy.state.colorway === 'blush');
  const keyboardColorway = await page.evaluate(() => ({
    seed: window.hybridStudy.state.seed, colorway: window.hybridStudy.state.colorway,
    query: Object.fromEntries(new URL(location.href).searchParams),
    current: document.querySelector('[data-colorway="blush"]')?.getAttribute('aria-current'),
  }));
  check('keyboard colorway change keeps seed and canonical query', keyboardColorway.seed === 'A104' && keyboardColorway.colorway === 'blush' &&
    keyboardColorway.query.seed === 'A104' && keyboardColorway.query.colorway === 'blush' && keyboardColorway.current === 'true', keyboardColorway);
  await page.locator('[data-review-seed="E621"]').press('Enter');
  await page.waitForFunction(() => window.hybridStudy.state.seed === 'E621' && window.hybridStudy.state.colorway === 'blush');
  const seedKeepsColorway = await page.evaluate(() => ({
    seed: window.hybridStudy.state.seed, colorway: window.hybridStudy.state.colorway,
    query: Object.fromEntries(new URL(location.href).searchParams),
  }));
  check('keyboard seed change preserves selected colorway', seedKeepsColorway.seed === 'E621' && seedKeepsColorway.colorway === 'blush' &&
    seedKeepsColorway.query.seed === 'E621' && seedKeepsColorway.query.colorway === 'blush', seedKeepsColorway);
  await page.locator('#seed').fill('a104');
  await page.locator('#seed').press('Enter');
  await page.waitForFunction(() => window.hybridStudy.state.seed === 'A104' && window.hybridStudy.state.colorway === 'blush');
  const formKeepsColorway = await page.evaluate(() => ({
    seed: window.hybridStudy.state.seed, colorway: window.hybridStudy.state.colorway,
    query: Object.fromEntries(new URL(location.href).searchParams),
  }));
  check('keyboard seed form preserves selected colorway', formKeepsColorway.seed === 'A104' && formKeepsColorway.colorway === 'blush' &&
    formKeepsColorway.query.seed === 'A104' && formKeepsColorway.query.colorway === 'blush', formKeepsColorway);

  const mobileContext = await createContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const mobile = await mobileContext.newPage();
  const mobileResponse = await mobile.goto(`${origin}/?seed=73F2`, { waitUntil: 'domcontentloaded' });
  await mobile.locator('.enhanced canvas').waitFor({ state: 'visible' });
  const mobileState = await mobile.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth, bodyWidth: document.body.scrollWidth }));
  check('mobile layout has no horizontal overflow', mobileResponse?.status() === 200 && mobileState.documentWidth <= mobileState.width && mobileState.bodyWidth <= mobileState.width, mobileState);

  const comparisonContext = await createContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  const comparisonPage = await comparisonContext.newPage();
  const comparisonErrors = [];
  comparisonPage.on('pageerror', error => comparisonErrors.push(error.message));
  const comparisonResponse = await comparisonPage.goto(`${origin}/compare.html?seed=73F2`, { waitUntil: 'domcontentloaded' });
  await comparisonPage.waitForFunction(() => window.hybridComparison && document.querySelectorAll('figure.enhanced').length === 4);
  const comparison = await comparisonPage.evaluate(async () => {
    const topology = candidate => {
      const { colorway, palette, background, ...structure } = candidate;
      structure.leaves = candidate.leaves.map(({ accent, ...leaf }) => leaf);
      return JSON.stringify(structure);
    };
    const scenes = window.hybridComparison.scenes;
    const posters = await Promise.all([...document.querySelectorAll('figure img')].map(async image => {
      await image.decode().catch(() => {});
      return {
        src: new URL(image.getAttribute('src'), location.href).pathname.split('/').at(-1),
        width: image.naturalWidth, height: image.naturalHeight, alt: image.alt,
      };
    }));
    return {
      seed: window.hybridComparison.seed, static: window.hybridComparison.static,
      colors: scenes.map(scene => scene.colorway), backgrounds: scenes.map(scene => scene.background),
      paletteFingerprints: scenes.map(scene => JSON.stringify(scene.palette)),
      geometryFingerprints: scenes.map(topology),
      canvases: [...document.querySelectorAll('figure canvas')].map(canvas => canvas.toDataURL('image/png')),
      contextTypes: window.__canvasContextTypes ?? [], posters,
    };
  });
  const comparisonHashes = comparison.canvases.map(data => hash(Buffer.from(data.slice(data.indexOf(',') + 1), 'base64')));
  const sameComparisonGeometry = new Set(comparison.geometryFingerprints).size === 1;
  check('comparison mounts four same-seed scenes with shared geometry and distinct palettes', comparisonResponse?.status() === 200 && comparison.seed === '73F2' && comparison.static === true &&
    JSON.stringify(comparison.colors) === JSON.stringify(['daylight', 'amber', 'blush', 'azure']) && sameComparisonGeometry &&
    new Set(comparison.paletteFingerprints).size === 4 && new Set(comparisonHashes).size === 4 && comparison.posters.every((poster, index) =>
      poster.src === `poster-${comparison.colors[index]}.png` && poster.width === 1200 && poster.height === 900), {
    seed: comparison.seed, static: comparison.static, colors: comparison.colors, backgrounds: comparison.backgrounds,
    topologySame: sameComparisonGeometry, paletteCount: new Set(comparison.paletteFingerprints).size,
    pixelHashes: comparisonHashes, posters: comparison.posters,
  });
  check('comparison page has no runtime errors', comparisonErrors.length === 0, { errors: comparisonErrors });

  const comparisonMobileContext = await createContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const comparisonMobile = await comparisonMobileContext.newPage();
  const comparisonMobileResponse = await comparisonMobile.goto(`${origin}/compare.html?seed=4F09`, { waitUntil: 'domcontentloaded' });
  await comparisonMobile.waitForFunction(() => window.hybridComparison && document.querySelectorAll('figure.enhanced').length === 4);
  const comparisonMobileState = await comparisonMobile.evaluate(() => ({
    width: innerWidth, documentWidth: document.documentElement.scrollWidth, bodyWidth: document.body.scrollWidth,
    figures: document.querySelectorAll('figure').length, mounted: document.querySelectorAll('figure.enhanced canvas').length,
    seeds: window.hybridComparison.scenes.map(scene => scene.seed),
  }));
  check('comparison mobile has four mounted scenes without horizontal overflow', comparisonMobileResponse?.status() === 200 && comparisonMobileState.width === 390 &&
    comparisonMobileState.documentWidth <= 390 && comparisonMobileState.bodyWidth <= 390 && comparisonMobileState.figures === 4 && comparisonMobileState.mounted === 4 &&
    comparisonMobileState.seeds.every(seed => seed === '4F09'), comparisonMobileState);

  const comparisonNoJsContext = await createContext({ viewport: { width: 1440, height: 1000 }, javaScriptEnabled: false });
  const comparisonNoJs = await comparisonNoJsContext.newPage();
  await comparisonNoJs.goto(`${origin}/compare.html?seed=19BD`, { waitUntil: 'domcontentloaded' });
  const comparisonFallback = await comparisonNoJs.evaluate(async () => {
    const figures = [...document.querySelectorAll('figure')];
    const posters = await Promise.all(figures.map(async figure => {
      const image = figure.querySelector('img');
      await image.decode().catch(() => {});
      return {
        src: new URL(image.getAttribute('src'), location.href).pathname.split('/').at(-1),
        width: image.naturalWidth, height: image.naturalHeight,
        visible: getComputedStyle(image).visibility !== 'hidden' && getComputedStyle(image).display !== 'none',
        alt: image.alt, enhanced: figure.classList.contains('enhanced'),
      };
    }));
    return { figures: figures.length, posters, noScriptCopy: document.querySelector('noscript')?.textContent.trim() ?? '' };
  });
  check('comparison no-JavaScript fallback shows four named 1200×900 stills', comparisonFallback.figures === 4 && comparisonFallback.posters.length === 4 &&
    comparisonFallback.posters.every((poster, index) => poster.src === `poster-${['daylight', 'amber', 'blush', 'azure'][index]}.png` &&
      poster.width === 1200 && poster.height === 900 && poster.visible && !poster.enhanced && Boolean(poster.alt)) && comparisonFallback.noScriptCopy.includes('Canonical stills'), comparisonFallback);

  const stillContext = await createContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const stillPage = await stillContext.newPage();
  await stillPage.goto(`${origin}/?seed=73F2`, { waitUntil: 'domcontentloaded' });
  await stillPage.locator('.enhanced canvas').waitFor({ state: 'visible' });
  const reducedFrame = await stillPage.evaluate(() => { window.hybridStudy.renderAtWidth(1200); return document.querySelector('canvas').toDataURL(); });
  const standardFrame = await page.evaluate(() => { window.hybridStudy.select('73F2'); window.hybridStudy.setColorway('daylight'); window.hybridStudy.renderAtWidth(1200); return document.querySelector('canvas').toDataURL(); });
  check('reduced-motion mode retains canonical still', reducedFrame === standardFrame);

  const noJsContext = await createContext({ viewport: { width: 1440, height: 1000 }, javaScriptEnabled: false });
  const noJs = await noJsContext.newPage();
  await noJs.goto(`${origin}/?seed=73F2`, { waitUntil: 'domcontentloaded' });
  const poster = await noJs.locator('figure img').evaluate(async image => {
    await image.decode().catch(() => {});
    const style = getComputedStyle(image), figure = document.querySelector('figure');
    return { naturalWidth: image.naturalWidth, visible: style.visibility !== 'hidden' && style.display !== 'none', visibility: style.visibility, display: style.display, figureClass: figure.className, accessibleDescription: figure.getAttribute('aria-label'), hasNoScriptCopy: Boolean(document.querySelector('noscript')?.textContent.includes('canonical still')) };
  });
  check('no-JavaScript route presents useful canonical poster', poster.naturalWidth === 1200 && poster.visible && Boolean(poster.accessibleDescription) && poster.hasNoScriptCopy, poster);

  const noCanvasContext = await createContext({ viewport: { width: 1440, height: 1000 } });
  const noCanvas = await noCanvasContext.newPage();
  const noCanvasErrors = [];
  noCanvas.on('pageerror', error => noCanvasErrors.push(error.message));
  await noCanvas.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) { return type === '2d' ? null : getContext.call(this, type, ...args); };
  });
  await noCanvas.goto(`${origin}/?seed=73F2`, { waitUntil: 'domcontentloaded' });
  await noCanvas.waitForTimeout(250);
  const fallback = await noCanvas.evaluate(() => ({ enhanced: document.querySelector('figure').classList.contains('enhanced'), posterVisible: getComputedStyle(document.querySelector('figure img')).visibility !== 'hidden', canvasVisible: getComputedStyle(document.querySelector('canvas')).visibility !== 'hidden' }));
  check('missing Canvas2D keeps poster visible without fatal errors', !fallback.enhanced && fallback.posterVisible && !fallback.canvasVisible && noCanvasErrors.length === 0, { ...fallback, errors: noCanvasErrors });

  const assets = await page.evaluate(() => ({ audioElements: document.querySelectorAll('audio,video').length, state: window.hybridStudy.state, contextTypes: window.__canvasContextTypes ?? [] }));
  const webglCalls = [...assets.contextTypes, ...comparison.contextTypes].filter(type => /webgl|gpu/i.test(type));
  check('no external audio, requests, or WebGL', externalRequests.length === 0 && assets.audioElements === 0 && webglCalls.length === 0, {
    externalRequests, audioElements: assets.audioElements, webglCalls,
  });

  let unchanged = 0, changed = [];
  for (const [file, expected] of Object.entries(baseline.files)) {
    const bytes = await readFile(new URL(`../../${file}`, import.meta.url));
    if (hash(bytes) === expected) unchanged++; else changed.push(file);
  }
  check('all 200 baseline sources remain unchanged', unchanged === 200 && changed.length === 0, { unchanged, expected: 200, changed });
  check('no page errors during interactive checks', pageErrors.length === 0, { errors: pageErrors });
  report.details.seedPixelHashes = seedFrames;
  report.details.c1Continuity = replay.c1;
  report.details.pageErrors = pageErrors;
  report.details.baselineCommit = baseline.gitHead;
  report.details.baselineSources = { count: Object.keys(baseline.files).length, unchanged };
  report.result = Object.values(report.checks).every(result => result.pass) ? 'passed' : 'failed';
} catch (error) {
  report.result = 'failed';
  report.error = error?.stack ?? String(error);
} finally {
  await browser?.close();
  await mkdir(new URL('.', out), { recursive: true });
  await writeFile(out, JSON.stringify(report, null, 2) + '\n');
}

console.log(JSON.stringify(report, null, 2));
if (report.result !== 'passed') process.exitCode = 1;
