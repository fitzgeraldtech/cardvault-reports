// Shared trip server: static app + REST API + live sync (SSE) + provider-agnostic AI proxy.
// Zero required dependencies (Node 18+). Optional: `npm i @anthropic-ai/sdk` for the Anthropic provider.
//
// Environment:
//   PORT=8787  DATA_DIR=./trip-data  STATIC_DIR=../dist
//   TRIP_TOKENS="owner:Alex:s3cret,editor:Sam:abc123,viewer:Grandma:view42"   (role:name:token, comma-separated)
//      — when unset the server runs in open mode (anyone who can reach it is owner). Don't expose open mode publicly.
//   AI_PROVIDER=anthropic|openai-compatible   AI_MODEL=claude-opus-5-5
//   ANTHROPIC_API_KEY=...            (anthropic)       OPENAI_API_KEY=...  AI_BASE_URL=https://api.openai.com/v1  (openai-compatible)
//   NREL_API_KEY=...                 (DOE AFDC charging data refresh)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import vm from 'node:vm';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = +process.env.PORT || 8787;
const DATA = path.resolve(process.env.DATA_DIR || path.join(here, '..', 'trip-data'));
const STATIC = path.resolve(process.env.STATIC_DIR || path.join(here, '..', 'dist'));
fs.mkdirSync(DATA, { recursive: true });

// Load the shared core (validation, routing, context pack) into this process.
const ctx = { console, Intl, Date, Math, JSON, setTimeout, clearTimeout };
ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['routing.js', 'core.js']) vm.runInContext(fs.readFileSync(path.join(here, '..', 'src', 'js', f), 'utf8'), ctx, { filename: f });
const TP = ctx.TP;
const roadsFile = path.join(STATIC, 'data', 'roads.json');
if (fs.existsSync(roadsFile)) ctx.TPRouting.load(JSON.parse(fs.readFileSync(roadsFile, 'utf8')));

// ------------------------------------------------------------------ persistence
const file = n => path.join(DATA, n);
const readJson = (n, d) => { try { return JSON.parse(fs.readFileSync(file(n), 'utf8')); } catch { return d; } };
const writeJson = (n, v) => { const tmp = file(n + '.tmp'); fs.writeFileSync(tmp, JSON.stringify(v)); fs.renameSync(tmp, file(n)); };
let db = readJson('entities.json', { entities: {} }); // key "coll/id" -> {v, rev, at, by}
let historyLog = readJson('history.json', []);
let proposals = readJson('proposals.json', {});
let comments = readJson('comments.json', {});
const stateFromDb = () => { const s = TP.emptyState(); for (const [k, e] of Object.entries(db.entities)) { const [c, id] = k.split('/'); if (s[c]) s[c][id] = e.v; } return s; };
const revsFromDb = () => Object.fromEntries(Object.entries(db.entities).map(([k, e]) => [k, e.rev]));
function persist() { writeJson('entities.json', db); writeJson('history.json', historyLog.slice(0, 3000)); }

// ------------------------------------------------------------------ auth
const tokens = (process.env.TRIP_TOKENS || '').split(',').map(s => s.trim()).filter(Boolean).map(s => { const p = s.split(':'); return p.length === 2 ? { role: p[0], name: p[0], token: p[1] } : { role: p[0], name: p[1], token: p[2] }; });
const OPEN = tokens.length === 0;
function auth(req, url) {
  if (OPEN) return { role: 'owner', id: 'open', name: 'Owner' };
  const h = req.headers.authorization || ''; const t = h.startsWith('Bearer ') ? h.slice(7) : url.searchParams.get('key') || '';
  const m = tokens.find(x => x.token && crypto.timingSafeEqual(Buffer.from(x.token.padEnd(64)), Buffer.from(t.padEnd(64))));
  return m ? { role: m.role, id: crypto.createHash('sha256').update(m.token).digest('hex').slice(0, 12), name: m.name } : null;
}
const canEdit = u => u && (u.role === 'owner' || u.role === 'editor');

// ------------------------------------------------------------------ live sync (SSE)
const clients = new Set();
function broadcast(event, data) { const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`; for (const c of clients) c.write(msg); }
setInterval(() => { for (const c of clients) c.write(': ping\n\n'); }, 25000);

// ------------------------------------------------------------------ change application (shared by UI and external AI)
function applyChange(change, base, user) {
  const state = stateFromDb(); const keys = TP.touched(change.ops);
  const conflicts = keys.filter(k => (db.entities[k]?.rev || 0) !== (base?.[k] ?? db.entities[k]?.rev ?? 0));
  if (conflicts.length) return { status: 409, body: { conflicts } };
  const v = TP.validateOps(state, change.ops);
  if (!v.ok) return { status: 400, body: { error: 'Validation failed', errors: v.errors } };
  const next = v.next; const revs = {}; const entities = {}; const at = new Date().toISOString();
  for (const k of keys) {
    const [c, id] = k.split('/'); const val = next[c][id];
    if (val === undefined) { delete db.entities[k]; revs[k] = 0; entities[k] = { v: null, rev: 0 }; }
    else { const rev = (db.entities[k]?.rev || 0) + 1; db.entities[k] = { v: val, rev, at, by: user.id }; revs[k] = rev; entities[k] = { v: val, rev }; }
  }
  const rec = { ...change, by: { ...(change.by || {}), id: change.by?.kind === 'ai' || change.by?.kind === 'import' ? undefined : user.id, name: change.by?.kind === 'ai' ? undefined : user.name, kind: change.by?.kind || 'user', requestedBy: user.id }, at: change.at || at };
  historyLog.unshift(rec); persist(); broadcast('change', { change: rec, entities });
  return { status: 200, body: { ok: true, revs, warnings: v.warnings } };
}
function importState(state, reason, user) {
  const ops = [];
  for (const c of TP.enums.colls) for (const [id, v] of Object.entries(state[c] || {})) ops.push({ t: 'put', c, id, v });
  db = { entities: {} };
  const res = applyChange({ id: 'chg_' + crypto.randomUUID().slice(0, 8), reason, ops, inverse: [], summary: [`${ops.length} entities loaded`], approval: 'manual' }, null, user);
  historyLog[0] && (historyLog[0].truncated = true, historyLog[0].ops = [], persist());
  return res;
}

// ------------------------------------------------------------------ AI providers
const AI = { provider: process.env.AI_PROVIDER || (process.env.ANTHROPIC_API_KEY ? 'anthropic' : process.env.OPENAI_API_KEY ? 'openai-compatible' : ''), model: process.env.AI_MODEL || '' };
let anthropic = null;
async function aiComplete(messages) {
  if (AI.provider === 'anthropic') {
    if (!anthropic) {
      let Anthropic; try { ({ default: Anthropic } = await import('@anthropic-ai/sdk')); } catch { throw new Error('Install the Anthropic SDK: npm i @anthropic-ai/sdk'); }
      anthropic = new Anthropic();
    }
    // Long context in, JSON out: stream and collect the final message. Server-side fallbacks handle policy declines.
    const stream = anthropic.beta.messages.stream({
      model: AI.model || 'claude-opus-5-5', max_tokens: 32000,
      output_config: { effort: 'high' },
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      messages,
    });
    const msg = await stream.finalMessage();
    if (msg.stop_reason === 'refusal') throw new Error('The model declined this request.');
    return msg.content.filter(b => b.type === 'text').map(b => b.text).join('');
  }
  if (AI.provider === 'openai-compatible') {
    const base = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
    const r = await fetch(base + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (process.env.OPENAI_API_KEY || '') }, body: JSON.stringify({ model: AI.model, messages }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.statusText);
    return j.choices?.[0]?.message?.content || '';
  }
  throw new Error('No AI provider configured on the server (set AI_PROVIDER and its API key).');
}

// ------------------------------------------------------------------ AFDC (DOE) charging refresh
async function afdcNearRoute() {
  const key = process.env.NREL_API_KEY; if (!key) throw new Error('Set NREL_API_KEY on the server (free at developer.nrel.gov).');
  const s = stateFromDb(); const pts = TP.sortedDays(s).flatMap(d => TP.planDay(s, d.id).coords);
  const step = Math.max(1, Math.floor(pts.length / 400)); const line = pts.filter((_, i) => i % step === 0).map(([la, lo]) => `${lo.toFixed(4)} ${la.toFixed(4)}`).join(', ');
  const body = new URLSearchParams({ api_key: key, route: `LINESTRING(${line})`, distance: String(s.trip.settings.routeCorridorMi || 12), fuel_type: 'ELEC', status: 'E', limit: 'all' });
  const r = await fetch('https://developer.nrel.gov/api/alt-fuel-stations/v1/nearby-route.json', { method: 'POST', body });
  const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.statusText); return j;
}

// ------------------------------------------------------------------ HTTP
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const send = (res, status, body, type = 'application/json') => { res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(type === 'application/json' ? JSON.stringify(body) : body); };
const readBody = req => new Promise((ok, bad) => { let n = 0; const ch = []; req.on('data', c => { n += c.length; if (n > 8e6) { bad(new Error('Body too large')); req.destroy(); } else ch.push(c); }); req.on('end', () => { try { ok(ch.length ? JSON.parse(Buffer.concat(ch).toString('utf8')) : {}); } catch (e) { bad(e); } }); });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname.startsWith('/api/')) {
      if (url.pathname === '/api/health') return send(res, 200, { ok: true, open: OPEN });
      const user = auth(req, url); if (!user) return send(res, 401, { error: 'Missing or invalid access key. Open the link you were given (it ends in ?key=…).' });
      const p = url.pathname, M = req.method;
      if (p === '/api/state' && M === 'GET') return send(res, 200, { state: stateFromDb(), revs: revsFromDb(), empty: !Object.keys(db.entities).length, role: user.role, user: { id: user.id, name: user.name } });
      if (p === '/api/history' && M === 'GET') return send(res, 200, { items: historyLog.slice(0, +url.searchParams.get('limit') || 300) });
      if (p === '/api/proposals' && M === 'GET') return send(res, 200, { items: proposals });
      if (p === '/api/comments' && M === 'GET') return send(res, 200, { items: comments });
      if (p === '/api/events' && M === 'GET') { res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' }); res.write(': hi\n\n'); clients.add(res); req.on('close', () => clients.delete(res)); return; }
      if (p === '/api/export' && M === 'GET') return send(res, 200, TP.toExport(stateFromDb()));
      if (p === '/api/context' && M === 'GET') return send(res, 200, { instructions: TP.ai.instructions, data: TP.ai.contextPack(stateFromDb(), historyLog) });
      if (p === '/api/ai/status') return send(res, 200, { configured: !!AI.provider, provider: AI.provider || null });
      if (M === 'POST' && p === '/api/comments') { const c = await readBody(req); if (typeof c.text !== 'string' || !c.text.trim() || c.text.length > 4000) return send(res, 400, { error: 'Bad comment' }); const rec = { id: String(c.id || crypto.randomUUID()).slice(0, 64), target: String(c.target).slice(0, 140), text: c.text, at: new Date().toISOString(), by: { id: user.id, name: user.name, kind: 'user' } }; comments[rec.id] = rec; writeJson('comments.json', comments); broadcast('comment', rec); return send(res, 200, { ok: true }); }
      if (!canEdit(user)) return send(res, 403, { error: 'View-only access' });
      if (M === 'POST' && p === '/api/changes') { const b = await readBody(req); const r = applyChange(b.change, b.base, user); return send(res, r.status, r.body); }
      if (M === 'POST' && p === '/api/import') { if (user.role !== 'owner') return send(res, 403, { error: 'Owner only' }); const b = await readBody(req); const r = importState(b.state, b.reason || 'Import', user); return send(res, r.status, r.body); }
      if (M === 'POST' && p === '/api/proposals') { const b = await readBody(req); if (!Array.isArray(b.ops)) return send(res, 400, { error: 'ops required' }); proposals[b.id] = b; writeJson('proposals.json', proposals); broadcast('proposal', b); return send(res, 200, { ok: true }); }
      // External AI / automation entry point: submit a change set for review (never auto-applied).
      if (M === 'POST' && p === '/api/changesets') {
        const b = await readBody(req); const cs = b.proposal || b; if (!Array.isArray(cs.ops)) return send(res, 400, { error: 'Expected {title, reason, ops:[...]}' });
        const v = TP.validateOps(stateFromDb(), cs.ops);
        const prop = { id: 'prop_' + crypto.randomUUID().slice(0, 10), at: new Date().toISOString(), by: { kind: 'import', name: String(b.source || 'External AI').slice(0, 60) }, title: String(cs.title || 'External change set').slice(0, 160), reason: String(cs.reason || '').slice(0, 4000), sources: Array.isArray(cs.sources) ? cs.sources.slice(0, 20) : [], ops: cs.ops.slice(0, 300), status: 'pending' };
        proposals[prop.id] = prop; writeJson('proposals.json', proposals); broadcast('proposal', prop);
        return send(res, 200, { ok: true, id: prop.id, valid: v.ok, errors: v.errors, warnings: v.warnings, note: 'Queued for human review in the Assistant view.' });
      }
      if (M === 'POST' && p === '/api/ai') { const b = await readBody(req); if (!Array.isArray(b.messages)) return send(res, 400, { error: 'messages required' }); const text = await aiComplete(b.messages.slice(-20)); return send(res, 200, { text }); }
      if (p === '/api/afdc') return send(res, 200, await afdcNearRoute());
      return send(res, 404, { error: 'Not found' });
    }
    // static
    let fp = path.normalize(path.join(STATIC, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)));
    if (!fp.startsWith(STATIC)) return send(res, 403, 'Forbidden', 'text/plain');
    if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) fp = path.join(STATIC, 'index.html');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control': fp.endsWith('.html') || fp.endsWith('sw.js') ? 'no-cache' : 'public, max-age=3600' });
    fs.createReadStream(fp).pipe(res);
  } catch (err) { console.error(err); send(res, 500, { error: err.message || 'Server error' }); }
});
server.listen(PORT, () => {
  console.log(`Christmas Road Trip planner on http://localhost:${PORT}`);
  console.log(OPEN ? 'WARNING: open mode (no TRIP_TOKENS). Anyone who can reach this server can edit.' : `Access tokens configured for ${tokens.length} people. Share links as http://host:${PORT}/?key=<token>`);
  console.log(AI.provider ? `AI provider: ${AI.provider}${AI.model ? ' (' + AI.model + ')' : ''}` : 'AI provider: none (set AI_PROVIDER + key to enable the assistant)');
});
