// Runs the click-through tests (tests/preview-e2e.js) for all three roles in headless Chrome, with no manual steps.
// It serves this folder on a free local port, opens each role's preview (sample data, nothing is saved or sent to
// Supabase) and prints PASS/FAIL lines. Exit code 1 if any check fails.
//
//   npm run test:e2e                          all roles, today's date
//   npm run test:e2e -- owner member          only these roles
//   npm run test:e2e -- --today=2027-01-31    pretend it is that day (the sample data is dated relative to today)
//   npm run test:e2e -- --verbose             also list the passing checks
//
// Needs Chrome, Chromium or Brave. Set CHROME=/path/to/binary to choose one. Set CI=1 to add --no-sandbox.
import { createServer } from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const verbose = args.includes('--verbose');
const todayArg = (args.find((a) => a.startsWith('--today=')) || '').slice(8);
const roles = args.filter((a) => !a.startsWith('--'));
if (!roles.length) roles.push('owner', 'trainer', 'member');
for (const r of roles) if (!['owner', 'trainer', 'member'].includes(r)) { console.error('Unknown role: ' + r); process.exit(2); }
if (todayArg && !/^\d{4}-\d{2}-\d{2}$/.test(todayArg)) { console.error('Use --today=YYYY-MM-DD'); process.exit(2); }

// ---------- find a browser ----------
function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome', 'brave-browser', 'brave'];
  for (const n of names) { try { return execFileSync('which', [n], { encoding: 'utf8' }).trim(); } catch {} }
  for (const p of ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe']) if (existsSync(p)) return p;
  return null;
}
const chromeBin = findChrome();
if (!chromeBin) { console.error('No Chrome, Chromium or Brave found. Install one or set CHROME=/path/to/browser.'); process.exit(2); }

// ---------- static server for the project folder ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon' };
const server = createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const file = normalize(join(ROOT, p));
    if (!file.startsWith(ROOT) || /[\\/](\.git|node_modules|\.secrets)[\\/]/.test(file)) { res.writeHead(403).end(); return; }
    const body = await readFile(file);   // read first, so a missing file becomes a clean 404
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(body);
  } catch { res.writeHead(404).end('not found'); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const origin = 'http://127.0.0.1:' + server.address().port;

// ---------- start Chrome and talk to it over the DevTools protocol ----------
const profile = await mkdtemp(join(tmpdir(), 'fitcheq-e2e-'));
const chrome = spawn(chromeBin, ['--headless=new', '--disable-gpu', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--window-size=1280,900', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
  ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], detached: true });   // its own process group, so the helper processes can be stopped with it
let cleaned = false;
async function cleanup() {
  if (cleaned) return; cleaned = true;
  try { process.kill(-chrome.pid, 'SIGKILL'); } catch { try { chrome.kill('SIGKILL'); } catch {} }   // the whole group: Chrome starts many helper processes
  server.close(); await new Promise((r) => setTimeout(r, 300));
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
}
process.on('SIGINT', async () => { await cleanup(); process.exit(130); });

const wsUrl = await new Promise((ok, no) => {
  let buf = ''; const t = setTimeout(() => no(new Error('Chrome did not start')), 20000);
  chrome.stderr.on('data', (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); ok(m[1]); } });
  chrome.on('exit', (c) => no(new Error('Chrome exited early (code ' + c + '). Output: ' + buf.slice(-300))));
}).catch(async (e) => { console.error(e.message); await cleanup(); process.exit(2); });

class CDP {
  constructor(url) { this.id = 0; this.wait = new Map(); this.ws = new WebSocket(url); this.ready = new Promise((ok, no) => { this.ws.onopen = ok; this.ws.onerror = () => no(new Error('DevTools connection failed')); });
    this.ws.onmessage = (e) => { const m = JSON.parse(e.data); const w = m.id && this.wait.get(m.id); if (w) { this.wait.delete(m.id); m.error ? w.no(new Error(m.error.message)) : w.ok(m.result); } }; }
  send(method, params = {}, sessionId) { const id = ++this.id; return new Promise((ok, no) => { this.wait.set(id, { ok, no }); this.ws.send(JSON.stringify({ id, method, params, sessionId })); }); }
  close() { try { this.ws.close(); } catch {} }
}
const browser = new CDP(wsUrl); await browser.ready;

// a fixed clock, injected before the app's own scripts run
const clockScript = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `(() => { const R = Date, F = new R(${y}, ${m - 1}, ${d}, 9, 0, 0).getTime(); window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(F); } static now() { return F; } }; })();`; };

async function runRole(role) {
  const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => browser.send(m, p, sessionId);
  await s('Page.enable'); await s('Runtime.enable');
  if (todayArg) await s('Page.addScriptToEvaluateOnNewDocument', { source: clockScript(todayArg) });
  await s('Page.navigate', { url: `${origin}/#preview=${role}` });
  const evalJs = async (expression) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text); return r.result.value; };
  // wait until the role's first screen is drawn
  const ready = role === 'member' ? '.mscroll' : '.smain .kpis, .smain .shead';
  const t0 = Date.now();
  while (!(await evalJs(`!!document.querySelector(${JSON.stringify(ready)})`).catch(() => false))) { if (Date.now() - t0 > 20000) throw new Error('the app did not load in preview mode'); await new Promise((r) => setTimeout(r, 150)); }
  const out = await Promise.race([
    evalJs(`(async () => { await import('/tests/preview-e2e.js'); return JSON.stringify(await FQE2E(${JSON.stringify(role)})); })()`),
    new Promise((_, no) => setTimeout(() => no(new Error('timed out after 120 s')), 120000)),
  ]);
  await browser.send('Target.closeTarget', { targetId }).catch(() => {});
  return JSON.parse(out);
}

// ---------- run ----------
let failed = 0, passed = 0, broken = 0;
console.log(`Browser: ${chromeBin}\nApp:     ${origin} (sample data)${todayArg ? '\nClock:   ' + todayArg : ''}\n`);
for (const role of roles) {
  try {
    const r = await runRole(role);
    console.log(`== ${role}: ${r.passed} passed, ${r.failed} failed`);
    for (const line of r.results) if (verbose || line.startsWith('FAIL')) console.log('  ' + line);
    passed += r.passed; failed += r.failed;
  } catch (e) { console.log(`== ${role}: could not run (${e.message})`); broken++; }
}
console.log(`\n${passed} passed, ${failed} failed${broken ? ', ' + broken + ' role(s) could not run' : ''}`);
browser.close(); await cleanup();
process.exit(failed || broken ? 1 : 0);
