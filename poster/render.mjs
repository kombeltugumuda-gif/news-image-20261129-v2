// Renders poster/frontpage.html to entry.png at exactly 1024 x 1024.
// Authoring tool only (needs Chromium from the Playwright cache); the entry
// itself (main.ts) just copies entry.png.
//   node poster/render.mjs
// Drives Chrome over its DevTools protocol with Node's built-in WebSocket:
// no npm packages needed.
import { spawn } from 'node:child_process';
import { readdirSync, mkdtempSync, writeFileSync, statSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'entry.png');
const html = 'file://' + join(here, 'frontpage.html');

const cache = join(process.env.HOME, '.cache', 'ms-playwright');
const chrome = readdirSync(cache)
  .filter(d => d.startsWith('chromium-'))
  .flatMap(d => [join(cache, d, 'chrome-linux64', 'chrome'), join(cache, d, 'chrome-linux', 'chrome')])
  .find(p => { try { return statSync(p).isFile(); } catch { return false; } });
if (!chrome) throw new Error('no Chromium found under ~/.cache/ms-playwright');

const profile = mkdtempSync(join(tmpdir(), 'ni29v2-render-'));
const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run',
  '--hide-scrollbars', `--user-data-dir=${profile}`, '--remote-debugging-port=9225',
  '--remote-debugging-address=127.0.0.1', 'about:blank'], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitDebugger() {
  for (let i = 0; i < 75; i++) {
    try { const r = await fetch('http://127.0.0.1:9225/json/version'); if (r.ok) return; } catch {}
    await sleep(200);
  }
  throw new Error('chrome devtools did not come up');
}

let ws;
try {
  await waitDebugger();
  let target;
  try {
    target = await (await fetch('http://127.0.0.1:9225/json/new?about:blank', { method: 'PUT' })).json();
  } catch {
    target = await (await fetch('http://127.0.0.1:9225/json/new?about:blank')).json();
  }
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    else if (m.method) events.push(m.method);
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id; pending.set(i, m => (m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)));
    ws.send(JSON.stringify({ id: i, method, params }));
    setTimeout(() => { if (pending.has(i)) { pending.delete(i); rej(new Error('timeout ' + method)); } }, 20000);
  });
  const waitEvent = async (method, ms = 20000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { if (events.includes(method)) return; await sleep(100); }
    throw new Error('no event ' + method);
  };
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 1024, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: html });
  await waitEvent('Page.loadEventFired');
  await send('Runtime.evaluate', { expression: `document.fonts.ready.then(() => 'ready')`, awaitPromise: true });
  // Wait until every illustration image has loaded (or failed visibly).
  await send('Runtime.evaluate', { expression: `(async () => {
    for (let i = 0; i < 50; i++) {
      const imgs = [...document.images];
      if (imgs.length && imgs.every(im => im.complete)) return 'all-loaded';
      await new Promise(r => setTimeout(r, 200));
    }
    return 'images-not-ready: ' + [...document.images].filter(im => !im.complete).map(im => im.getAttribute('src')).join(',');
  })()`, awaitPromise: true, returnByValue: true }).then(r => {
    if (r.result.value !== 'all-loaded') throw new Error(r.result.value);
  });
  const ov = await send('Runtime.evaluate', { expression: `(() => {
    const bad = [];
    for (const el of document.querySelectorAll('.hero, .small, h1, .tl, .nums, .dc, .alsolist, .foot, .mapbox')) {
      const r = el.getBoundingClientRect();
      if (r.bottom > 1024.5 || r.right > 1024.5 || el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)
        bad.push(el.className + ': ' + el.textContent.trim().slice(0, 50));
    }
    return JSON.stringify({ bad, bodyH: document.body.scrollHeight });
  })()`, returnByValue: true });
  const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1024, height: 1024, scale: 1 } });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log('wrote', out, statSync(out).size, 'bytes;', ov.result.value);
  const parsed = JSON.parse(ov.result.value);
  if (parsed.bad.length) process.exit(1);
} finally {
  try { ws?.close(); } catch {}
  proc.kill('SIGKILL');
  rmSync(profile, { recursive: true, force: true });
}
