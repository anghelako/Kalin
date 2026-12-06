// Run: node scripts/load-test-brief.mjs
// Open the printed local URL, sign in with a sample account, then return to /__load-test.
// Read-only, bounded test: 1, 20, then 200 concurrent brief loads using ONE account.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const config = await readFile(resolve(root, 'js/supabase.js'), 'utf8');
const backend = config.match(/const SUPABASE_URL = '([^']+)'/)[1];
const apiKey = config.match(/const SUPABASE_KEY = '([^']+)'/)[1];
const storageKey = `sb-${new URL(backend).hostname.split('.')[0]}-auth-token`;
const nonce = randomBytes(24).toString('hex');
const origin = 'http://127.0.0.1:4177';
let running = false;
const percentile = (values, fraction) => values.length
  ? Math.round([...values].sort((a, b) => a - b)[Math.ceil(values.length * fraction) - 1]) : null;

async function run(token) {
  const headers = { apikey: apiKey, Authorization: `Bearer ${token}` };
  async function get(path, params = {}, extra = {}) {
    const url = new URL(path, backend);
    url.search = new URLSearchParams(params).toString();
    const response = await fetch(url, { headers: { ...headers, ...extra }, signal: AbortSignal.timeout(20000) });
    if (!response.ok) { await response.body?.cancel(); throw Error(`HTTP ${response.status}`); }
    const body = await response.text();
    return { rows: JSON.parse(body), bytes: Buffer.byteLength(body) };
  }
  const { rows: user } = await get('/auth/v1/user');
  const { rows: members } = await get('/rest/v1/circle_members', {
    select: 'circle_id,role,circles!inner(is_active)', user_id: `eq.${user.id}`, 'circles.is_active': 'eq.true'
  });
  const ids = members.map(row => row.circle_id);
  const owners = members.filter(row => row.role === 'owner').map(row => row.circle_id);
  if (!ids.length) throw Error('Test account needs at least one active circle with sample data.');
  const dateParts = Object.fromEntries(new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts().map(part => [part.type, part.value]));
  const today = `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
  const addDays = offset => new Date(Date.parse(today + 'T00:00:00Z') + offset * 86400000).toISOString().slice(0, 10);
  const queries = [
    ['pharmacy_items', 'id,circle_id,name,stock,low_stock_threshold,expires_on,is_active', {}],
    ['medication_schedules', 'id,circle_id,item_id,frequency,days_of_week,interval_days,times,start_date,end_date,is_active', { is_active: 'eq.true', start_date: `lte.${today}`, or: `(end_date.is.null,end_date.gte.${today})` }],
    ['medication_doses', 'id,circle_id,schedule_id,slot_date,slot_time', { status: 'eq.taken', slot_date: `eq.${today}` }],
    ['circle_tasks', 'id,circle_id,title,due_date,is_done,frequency,days_of_week,interval_days,times,end_date', { due_date: `lte.${today}`, or: `(due_date.eq.${today},and(frequency.eq.once,is_done.eq.false),and(frequency.neq.once,or(end_date.is.null,end_date.gte.${today})))` }],
    ['shifts', 'id,circle_id,shift_date,starts_at,ends_at,assigned_to,assigned_name,profiles:assigned_to(full_name)', { and: `(shift_date.gte.${addDays(-1)},shift_date.lte.${addDays(6)})` }],
    ...(owners.length ? [['circle_join_requests', 'id,circle_id,user_id,circle_name,requester_name,requester_email,created_at', { status: 'eq.pending', user_id: `neq.${user.id}` }, owners]] : [])
  ];
  const phases = [];
  for (const concurrency of [1, 20, 200]) {
    const requestTimes = [], viewerTimes = [], statuses = {};
    let requests = 0, errors = 0, failedViewers = 0, bytes = 0, rowCount = 0;
    const started = performance.now();
    await Promise.all(Array.from({ length: concurrency }, async () => {
      const viewerStart = performance.now();
      let failed = false;
      await Promise.all(queries.map(async ([table, select, filters, circles = ids]) => {
        for (let offset = 0; ; offset += 200) {
          const start = performance.now();
          requests++;
          try {
            const result = await get(`/rest/v1/${table}`, {
              select, circle_id: `in.(${circles.join(',')})`, ...filters, order: 'id.asc', offset, limit: 200
            });
            bytes += result.bytes;
            rowCount += result.rows.length;
            if (result.rows.length < 200) break;
            if (offset >= 19800) throw Error('Pagination safety limit');
          } catch (error) {
            errors++; failed = true;
            const message = error.name === 'TimeoutError' ? 'timeout' : /^HTTP \d+$/.test(error.message) ? error.message : 'request error';
            statuses[message] = (statuses[message] || 0) + 1;
            break;
          } finally { requestTimes.push(performance.now() - start); }
        }
      }));
      if (failed) failedViewers++;
      viewerTimes.push(performance.now() - viewerStart);
    }));
    phases.push({ concurrency, durationMs: Math.round(performance.now() - started), requests,
      errors, failedViewers, statuses, rowCount, bytes,
      briefP50Ms: percentile(viewerTimes, .5), briefP95Ms: percentile(viewerTimes, .95),
      briefMaxMs: Math.round(Math.max(...viewerTimes)), requestP95Ms: percentile(requestTimes, .95) });
    console.log(JSON.stringify(phases.at(-1)));
    if (errors) break; // Stop ramping when the backend starts failing.
  }
  const report = { generatedAt: new Date().toISOString(), backend: new URL(backend).hostname,
    scope: 'Read-only brief API workload; one authenticated account, not 200 distinct identities or rendered browsers.',
    activeCircles: ids.length, queriesPerViewerBeforePagination: queries.length, phases };
  await mkdir(resolve(root, 'output'), { recursive: true });
  await writeFile(resolve(root, 'output/brief-load-test.json'), JSON.stringify(report, null, 2) + '\n');
  return report;
}

const html = `<!doctype html><meta charset="utf-8"><title>KALIN brief load test</title>
<style>body{font:17px system-ui;max-width:900px;margin:45px auto;padding:20px}button,a{font:inherit}pre{white-space:pre-wrap;background:#eee;padding:20px}</style>
<h1>200-viewer brief test</h1><p>Sign in with a sample account in this tab, then return to this address. Passwords and session tokens are never saved by this test server.</p>
<p><a href="/login.html">Sign in to KALIN</a></p><p>Read-only phases: 1, 20, 200 simultaneous brief loads. Uses one account. Stops ramping on errors. Does not test login bursts, writes, full-page rendering, or 200 different access policies.</p>
<button id="start">Run read-only test</button><pre id="result">Ready</pre>
<script>
document.querySelector('#start').onclick=async()=>{
 const out=document.querySelector('#result'),button=document.querySelector('#start');
 try {
  const session=JSON.parse(sessionStorage.getItem(${JSON.stringify(storageKey)})||localStorage.getItem(${JSON.stringify(storageKey)})||'null');
  if(!session?.access_token)throw Error('Sign in first, then return to '+location.href+' in this same tab.');
  button.disabled=true;out.textContent='Running 1, 20, then 200 simultaneous brief loads…';
  const response=await fetch('/__run',{method:'POST',headers:{'Content-Type':'application/json','X-Test-Nonce':${JSON.stringify(nonce)}},body:JSON.stringify({token:session.access_token})});
  const result=await response.json();out.textContent=JSON.stringify(result,null,2);
 }catch(error){out.textContent=error.message;}finally{button.disabled=false;}
};</script>`;

createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.headers.host !== '127.0.0.1:4177') { res.writeHead(403).end(); return; }
  const path = new URL(req.url, origin).pathname;
  if (path === '/__run' && req.method === 'POST') {
    if (req.headers.origin !== origin || req.headers['x-test-nonce'] !== nonce) { res.writeHead(403).end(); return; }
    if (running) { res.writeHead(409).end(); return; }
    running = true;
    try {
      let body = '';
      for await (const chunk of req) { body += chunk; if (body.length > 16384) throw Error('Request too large'); }
      const { token } = JSON.parse(body);
      if (typeof token !== 'string' || !token) throw Error('Missing test session');
      const report = await run(token);
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(report));
    } catch (error) {
      res.writeHead(400, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: error.message }));
    } finally { running = false; }
    return;
  }
  if (req.method !== 'GET') { res.writeHead(405).end(); return; }
  if (path === '/__load-test') { res.writeHead(200, { 'Content-Type': 'text/html' }).end(html); return; }
  // Serve only frontend files. Never expose .git, output, environment files, or server scripts.
  const file = resolve(root, '.' + decodeURIComponent(path === '/' ? '/index.html' : path));
  if (!file.startsWith(root + sep) || !/^\/(?:[\w-]+\.html|(?:js|css|images)\/[\w/.-]+)$/.test(path) || path.split('/').some(part => part.startsWith('.'))) {
    res.writeHead(404).end(); return;
  }
  try {
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' }).end(await readFile(file));
  } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
}).listen(4177, '127.0.0.1', () => console.log(`Open ${origin}/__load-test — Ctrl+C stops the local server.`));
