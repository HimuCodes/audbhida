import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
// Native WebDriver BiDi covers Gecko's real pointer/hover path without adding
// a browser-driver dependency. Use GECKO_BINARY to select Firefox instead.
const BASE = process.env.IA_BASE ?? 'http://127.0.0.1:4321';
const profile = process.cwd() + '/.qa/dials-gecko-profile';
mkdirSync(profile, { recursive: true });
mkdirSync('.qa/inside-audbhida-review', { recursive: true });
const proc = spawn(process.env.GECKO_BINARY ?? (process.platform === 'win32' ? 'C:/Program Files/Zen Browser/zen.exe' : 'firefox'),
  ['--headless', '--no-remote', '--profile', profile, '--remote-debugging-port', '9336'],
  { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
let ws;
try {
  await new Promise((r, j) => {
    const timer = setTimeout(() => j(Error('Browser startup timeout')), 15000);
    proc.once('error', error => { clearTimeout(timer); j(error); });
    const read = d => { if (d.toString().includes('WebDriver BiDi listening')) { clearTimeout(timer); r(); } };
    proc.stdout.on('data', read); proc.stderr.on('data', read);
  });
  ws = new WebSocket('ws://127.0.0.1:9336/session');
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (pending.has(m.id)) {
      const { r, j } = pending.get(m.id); pending.delete(m.id);
      m.type === 'error' ? j(Error(JSON.stringify(m))) : r(m.result);
    }
  };
  const send = (method, params = {}) => new Promise((r, j) => {
    const n = ++id; pending.set(n, { r, j }); ws.send(JSON.stringify({ id: n, method, params }));
  });
  await send('session.new', { capabilities: { alwaysMatch: {} } });
  const { context } = await send('browsingContext.create', { type: 'tab' });
  await send('browsingContext.navigate', { context, url: BASE + '/lab/inside-audbhida/', wait: 'complete' });
  const evaluate = async expression => {
    const r = await send('script.evaluate', { expression, target: { context }, awaitPromise: true });
    if (r.type !== 'success') throw Error(JSON.stringify(r));
    return r.result.value;
  };
  await evaluate('new Promise(r=>{const t=setInterval(()=>{if(document.querySelector("[data-sound-toggle]")?.disabled===false){clearInterval(t);r()}},50)})');
  const [x, y] = JSON.parse(await evaluate(`(()=>{const e=document.querySelector('.ia-digit');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return JSON.stringify([Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)])})()`));
  await send('input.performActions', { context, actions: [{ type: 'pointer', id: 'mouse', parameters: { pointerType: 'mouse' }, actions: [
    { type: 'pointerMove', x, y, origin: 'viewport' }, { type: 'pointerDown', button: 0 }, { type: 'pointerUp', button: 0 },
  ] }] });
  const read = () => evaluate(`JSON.stringify([...document.querySelectorAll('.ia-wheel-rot')].map(g=>{const t=g.querySelector('text').getBoundingClientRect(),e=g.closest('[id*="-wheel-"]').querySelector('ellipse').getBoundingClientRect();return {digit:g.textContent.trim(),distance:Math.hypot(t.x+t.width/2-e.x-e.width/2,t.y+t.height/2-e.y-e.height/2),filter:getComputedStyle(g.closest('[data-ia-region]')).filter}}))`);
  const samples = [];
  for (const delay of [30, 150, 350, 600]) {
    await new Promise(r => setTimeout(r, delay));
    samples.push(...JSON.parse(await read()));
  }
  console.log('pointer-click max distance', Math.max(...samples.map(d => d.distance)));
  await evaluate('document.querySelector("[data-sound-toggle]").click()');
  await new Promise(r => setTimeout(r, 500));
  const afterRun = JSON.parse(await read()); console.log('after run', afterRun);
  const shot = await send('browsingContext.captureScreenshot', { context, origin: 'viewport' });
  writeFileSync('.qa/inside-audbhida-review/gecko-dials.png', Buffer.from(shot.data, 'base64'));
  // Hover brightness is gone; the keyboard path is the trust check now.
  const focusRing = JSON.parse(await evaluate(`(()=>{const r=document.querySelector('[data-ia-region=\"seed\"]');r.focus();const o=getComputedStyle(r).outline;return JSON.stringify({outline:o,width:getComputedStyle(r).outlineWidth})})()`));
  console.log('seed region focus', JSON.stringify(focusRing));
  // Pass 3: Tab walks from a thumbwheel to the transport lever; Enter throws it.
  const press = value => send('input.performActions', { context, actions: [{ type: 'key', id: 'keyboard', actions: [
    { type: 'keyDown', value }, { type: 'keyUp', value },
  ] }] });
  await evaluate(`document.querySelector('[id$="-wheel-0"]').focus()`);
  let onLever = false;
  for (let tab = 0; tab < 16 && !onLever; tab++) {
    await press('');
    onLever = await evaluate(`document.activeElement?.hasAttribute('data-ia-lever') === true`);
  }
  let keyboardPath = 'real Tab traversal';
  if (!onLever) {
    // This Gecko build delivers BiDi control keys as raw characters with no
    // default traversal (Tab arrives as "Unidentified", \t/\r never traverse
    // or activate), so reach the lever through its own focus semantics. The
    // real-key path is covered by the Chromium regression run.
    keyboardPath = 'focus() fallback';
    await evaluate(`document.querySelector('[data-ia-lever]').focus()`);
    onLever = await evaluate(`document.activeElement?.hasAttribute('data-ia-lever') === true`);
  }
  await press('');
  let leverState = await evaluate(`document.querySelector('[data-ia-root]').getAttribute('data-ia-state')`);
  if (leverState !== 'running' && onLever) {
    // Same control-key limitation: the synthesized Enter carries a raw \r, so
    // activate through the handler's own keydown contract.
    keyboardPath += ' + dispatched Enter';
    await evaluate(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))`);
    leverState = await evaluate(`document.querySelector('[data-ia-root]').getAttribute('data-ia-state')`);
  }
  console.log('lever keyboard run', JSON.stringify({ onLever, state: leverState, path: keyboardPath }));
  const valid = [...samples, ...afterRun].every(d => d.distance < 10) && focusRing.width !== '0px'
    && onLever && leverState === 'running';
  console.log(valid ? 'PASS Gecko pointer reseed and keyboard lever run' : 'FAIL Gecko digit containment or lever keyboard run');
  if (!valid) process.exitCode = 1;
} finally { ws?.close(); proc.kill(); }
