/* App shell: boot, adapters, hash routing, rendering, events, AI provider, downloads. */
(function (root) {
  'use strict';
  const TP = root.TP, U = TP.util, V = TP.views, I = V.icons, store = TP.store, LS = TP.LS;
  const VIEWS = { overview: ['Overview', 'home'], itinerary: ['Itinerary', 'cal'], map: ['Map', 'map'], stays: ['Stays', 'bed'], activities: ['Activities', 'boot'], charging: ['Charging', 'bolt'], logistics: ['Logistics', 'compass'], budget: ['Budget', 'wallet'], assistant: ['Assistant', 'spark'], history: ['History & data', 'hist'], today: ['Today', 'nav'] };
  const ui = TP.ui = {
    view: 'overview', mode: LS.get('tp.mode') || 'planning', selDay: null, expanded: new Set(), filters: TP.map.defaultFilters(), stayFilter: {}, actFilter: {}, chat: LS.get('tp.chat') || [], aiBusy: false,
    propSel: {}, drawer: null, editing: null, mapQuery: '', dayOverride: LS.get('tp.override') || '', compareDay: null, panelClosed: matchMedia('(max-width: 820px)').matches, hideSplitMap: false, names: {}, geo: {},
    _ca: null, charging() { if (!this._ca) { try { this._ca = TP.chargingAnalysis(store.state); } catch (err) { console.error(err); this._ca = { perDay: {}, gaps: [], threshold: store.state.trip.settings.gapThresholdMi, totalMiles: 0 }; } } return this._ca; },
    who(by) { if (!by) return 'Someone'; if (by.kind === 'ai') return 'AI assistant'; if (by.kind === 'import') return 'Import'; if (by.id === store.user.id) return 'You'; return by.name || ui.names[by.id] || 'A collaborator'; },
  };
  const $ = (sel, el = document) => el.querySelector(sel);
  let toastT; ui.toast = (msg, ms = 4200) => { let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, ms); };

  // ------------------------------------------------------------------ AI provider (provider-agnostic)
  TP.aiProvider = {
    kind: 'none', sample: null,
    describe() {
      if (this.kind === 'artifact') return { ok: true, label: 'Claude (via claude.ai)', note: 'Answers come from Claude through this page. It has no live web access here, so facts it adds are marked unverified with an AI source.' };
      if (this.kind === 'server') return { ok: true, label: 'Server AI provider', note: 'Requests go through the trip server, which holds the API key.' };
      return { ok: false, label: 'No AI connected', note: 'No AI provider is available in this copy. Use “Use another AI” below to work with any assistant through copy-and-paste change sets.' };
    },
    async ask(messages) {
      if (this.kind === 'artifact') { const r = await this.sample(messages, { cache: false, modelTier: 'default' }); return r.text; }
      if (this.kind === 'server') return store.adapter.ai(messages);
      throw new Error('No AI provider configured');
    },
  };
  async function askAI(q) {
    if (!q.trim()) return; ui.chat.push({ role: 'user', text: q }); ui.aiBusy = true; ui.aiDraft = ''; saveChat(); render();
    const ctx = TP.ai.contextPack(store.state, store.history);
    const convo = ui.chat.slice(-9, -1).map(m => `${m.role === 'user' ? 'Traveler' : 'Assistant'}: ${m.text}`).join('\n');
    const content = `${TP.ai.instructions}\n\nTODAY: ${new Date().toISOString().slice(0, 10)}\nTRIP DATA (JSON):\n${JSON.stringify(ctx)}\n\n${convo ? 'CONVERSATION SO FAR:\n' + convo + '\n\n' : ''}TRAVELER REQUEST:\n${q}`;
    try {
      const text = await TP.aiProvider.ask([{ role: 'user', content }]);
      const out = TP.ai.parse(text); let pid = null;
      if (out.proposal) {
        const p = { id: U.uid('prop'), at: new Date().toISOString(), by: { kind: 'ai' }, title: String(out.proposal.title || 'AI proposal').slice(0, 160), reason: String(out.proposal.reason || '').slice(0, 2000), sources: (out.proposal.sources || []).filter(x => x && typeof x === 'object').slice(0, 12).map(x => ({ label: String(x.label || x.url || 'source'), url: U.safeUrl(x.url), kind: ['official', 'third-party', 'ai'].includes(x.kind) ? x.kind : 'ai' })), ops: out.proposal.ops.slice(0, 120), status: 'pending', request: q };
        pid = p.id; await store.saveProposal(p);
        const imp = TP.impact(store.state, p.ops);
        if (imp.ok && imp.level === 'low' && store.state.trip.settings.aiAutonomy === 'approve-consequential') { await applyProposal(p.id, true); }
        else if (!imp.ok) ui.chat.push({ role: 'sys', text: 'The proposal has problems that block applying it as-is: ' + imp.errors.slice(0, 3).join('; ') });
      }
      ui.chat.push({ role: 'ai', text: out.reply || (pid ? 'I drafted a proposal.' : '(no reply)'), proposalId: pid });
    } catch (err) {
      ui.chat.push({ role: 'sys', text: err?.code === 'not_granted' ? 'The AI permission was declined for this page. You can still use “Use another AI”.' : err?.code === 'rate_limited' ? 'The AI is rate-limited right now. Try again in a little while.' : 'The assistant could not answer: ' + (err?.message || err) });
    }
    ui.aiBusy = false; saveChat(); render();
  }
  const saveChat = () => LS.set('tp.chat', ui.chat.slice(-40));
  async function applyProposal(id, auto = false) {
    const p = store.proposals[id]; if (!p) return;
    const sel = ui.propSel[id] || p.ops.map(() => true); const ops = p.ops.filter((_, i) => sel[i]);
    if (!ops.length) return ui.toast('Select at least one change to apply.');
    const res = await store.commit({ ops, reason: p.title + (ops.length < p.ops.length ? ` (${ops.length} of ${p.ops.length} parts)` : ''), by: p.by?.kind === 'ai' ? { kind: 'ai', requestedBy: store.user.id } : p.by?.kind === 'import' ? { kind: 'import', requestedBy: store.user.id } : p.by, approval: auto ? 'auto (low risk)' : 'approved', proposalId: id });
    if (!res.ok) { ui.toast(res.errors.join(' ')); return; }
    await store.saveProposal({ ...p, status: 'applied', changeId: res.change.id, decidedBy: store.user.id, decidedAt: new Date().toISOString() });
    ui.toast(auto ? 'Low-risk AI change applied automatically. Undo it from History.' : 'Applied. Undo from History if needed.');
  }

  // ------------------------------------------------------------------ commit helper
  async function commit(ops, reason, msg) {
    const res = await store.commit({ ops, reason });
    if (!res.ok) { ui.toast(res.errors.join(' ')); return false; }
    if (res.warnings?.length) ui.toast(res.warnings.join(' '), 6000); else if (msg) ui.toast(msg);
    return true;
  }
  const day = id => store.state.days[id];
  const stops = id => U.clone(day(id).stops);

  // ------------------------------------------------------------------ rendering
  function shell() {
    const nav = (mode) => {
      const order = mode === 'travel' ? ['today', 'itinerary', 'map', 'stays', 'charging', 'logistics', 'assistant', 'overview', 'activities', 'budget', 'history'] : ['overview', 'itinerary', 'map', 'stays', 'activities', 'charging', 'logistics', 'budget', 'assistant', 'history', 'today'];
      return order.map(k => `<button data-view="${k}" aria-current="${ui.view === k ? 'page' : 'false'}">${I[VIEWS[k][1]]}<span>${VIEWS[k][0]}</span>${k === 'assistant' && Object.values(store.proposals).some(p => p.status === 'pending') ? `<span class="count">${Object.values(store.proposals).filter(p => p.status === 'pending').length}</span>` : ''}</button>`).join('');
    };
    const mob = ui.mode === 'travel' ? ['today', 'map', 'itinerary', 'stays', 'more'] : ['overview', 'itinerary', 'map', 'stays', 'more'];
    const meta = store.state.trip.meta;
    return `<div class="app"><aside class="rail" aria-label="Sections"><div class="brand"><div class="badge">${I.dog}</div><div class="t">${U.esc(meta.name || 'Road Trip')}</div><div class="d">${U.esc(U.fmtDate(meta.start))} – ${U.esc(U.fmtDate(meta.end))}</div></div><nav class="nav">${nav(ui.mode)}</nav>
      <div class="foot"><div>${U.esc(store.adapter?.label || '')}</div><div>${U.esc(TP.store.role)} access</div></div></aside>
      <div class="main"><header class="topbar"><h1>${U.esc(VIEWS[ui.view][0])}</h1><span class="sp"></span>
        <span class="sync ${store.status.stale ? 'stale' : store.status.mode === 'local' ? 'local' : 'live'}" title="${U.esc(store.status.note)}"><i></i><span>${U.esc(store.status.note)}</span></span>
        <div class="seg" role="group" aria-label="Mode"><button data-act="mode" data-m="planning" aria-pressed="${ui.mode === 'planning'}">Planning</button><button data-act="mode" data-m="travel" aria-pressed="${ui.mode === 'travel'}">Travel</button></div></header>
        ${store.status.empty && store.canEdit() ? `<div class="alert warn" style="margin:12px 20px 0">${I.alert}<span style="flex:1">The shared trip database is empty. You’re seeing the bundled plan. Load it into the shared trip so everyone sees and edits the same data.</span><button class="btn sm accent" data-act="seedShared">Load the plan</button></div>` : ''}
        <main class="view${['itinerary', 'map'].includes(ui.view) ? ' flush' : ''}" id="view"></main></div></div>
      <nav class="bottomnav" aria-label="Sections">${mob.map(k => k === 'more' ? `<button data-act="more" aria-current="false">${I.more}<span>More</span></button>` : `<button data-view="${k}" aria-current="${ui.view === k ? 'page' : 'false'}">${I[VIEWS[k][1]]}<span>${VIEWS[k][0]}</span></button>`).join('')}</nav>
      <div id="drawer"></div>`;
  }
  let lastView = null;
  function render(opts = {}) {
    const app = $('#app'); const pane = $('[data-pane="days"]'); const scroll = { win: scrollY, pane: pane?.scrollTop };
    const mapEl = TP.map.map?.getContainer(); if (mapEl && mapEl.parentNode) mapEl.parentNode.removeChild(mapEl);
    app.innerHTML = shell();
    const v = $('#view');
    try {
      v.innerHTML = ({ overview: V.overview, itinerary: V.itinerary, map: V.mapView, stays: V.stays, activities: V.activities, charging: V.charging, logistics: V.logistics, budget: V.budget, assistant: V.assistant, history: V.history, today: V.today }[ui.view])();
    } catch (err) { console.error(err); v.innerHTML = `<div class="alert bad">${I.alert}<span>This view failed to render: ${U.esc(err.message)}</span></div>`; }
    renderDrawer();
    const slot = $('[data-mapslot]');
    if (slot && root.L && ui.geo.states) { TP.map.init(slot, ui.geo); TP.map.setTiles(ui.filters.tiles); TP.map.render(store.state, ui.filters, { charging: ui.charging(), fit: opts.fit ?? (lastView !== ui.view) }); }
    else if (slot && !root.L) slot.innerHTML = `<div class="empty" style="margin:20px">The map library could not load (offline or blocked). Everything else works; the map returns when the connection does.</div>`;
    if (lastView === ui.view) { scrollTo(0, scroll.win); const np = $('[data-pane="days"]'); if (np && scroll.pane != null) np.scrollTop = scroll.pane; }
    lastView = ui.view;
    paintArt(); if (ui.view === 'logistics') loadForecasts();
    const msgs = $('[data-msgs]'); if (msgs) msgs.scrollTop = msgs.scrollHeight;
  }
  ui.render = render;
  function renderDrawer() {
    const el = $('#drawer'); if (!el) return;
    if (!ui.drawer) { el.innerHTML = ''; return; }
    const html = ui.drawer.t === 'place' ? V.placeDrawer(ui.drawer.id) : ui.drawer.t === 'charger' ? V.chargerDrawer(ui.drawer.id) : ui.drawer.t === 'more' ? moreSheet() : ui.drawer.t === 'newPlace' ? newPlaceForm() : '';
    el.innerHTML = html ? `<aside class="drawer" role="dialog" aria-modal="false" aria-label="Details">${html}</aside>` : '';
    paintArt();
  }
  function moreSheet() {
    return `<div class="dh"><h2>All sections</h2><button class="btn icon ghost" data-act="closeDrawer" aria-label="Close">${I.x}</button></div><div class="db"><div class="nav" style="color:var(--fg)">${Object.entries(VIEWS).map(([k, [n, ic]]) => `<button data-view="${k}" aria-current="${ui.view === k ? 'page' : 'false'}">${I[ic]}<span>${n}</span></button>`).join('')}</div>
      <div class="small muted">${U.esc(store.status.note)}</div></div>`;
  }
  function newPlaceForm() {
    return `<div class="dh"><h2>Add a place</h2><button class="btn icon ghost" data-act="closeDrawer" aria-label="Close">${I.x}</button></div><div class="db">
      <p class="small muted" style="margin:0">Tip: in Google Maps, long-press a spot to copy its coordinates, then paste them here. Mark them approximate if unsure.</p>
      <form class="stack" data-form="newPlace"><label class="field">Name<input name="name" required></label><label class="field">Coordinates (lat, lng)<input name="coords" placeholder="33.8228, -116.5469" required></label>
      <div class="fgrid"><label class="field">Kind<select name="kind">${TP.enums.placeKinds.map(k => `<option>${k}</option>`).join('')}</select></label><label class="field">State<select name="state">${['TX', 'NM', 'AZ', 'CA', 'NV'].map(k => `<option>${k}</option>`).join('')}</select></label></div>
      <label class="field">Description<textarea name="desc"></textarea></label><label class="chk"><input type="checkbox" name="approx" checked> Coordinates are approximate</label>
      <label class="chk"><input type="checkbox" name="optional" checked> Optional destination (not yet committed)</label>
      <button class="btn primary" type="submit"${store.canEdit() ? '' : ' disabled'}>Add place</button></form></div>`;
  }

  // generated "postcard" art (illustrations, not photographs)
  function paintArt() {
    document.querySelectorAll('canvas[data-art]').forEach(cv => {
      const r = cv.getBoundingClientRect(); if (!r.width) return; const dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = r.width * dpr; cv.height = r.height * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr); const W = r.width, H = r.height;
      const kind = cv.dataset.art; let seed = [...(cv.dataset.seed || kind)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7); const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
      const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
      const pal = { park: ['#e9c79a', '#c98a5a', '#8a5a3c', '#3e4f3f'], hike: ['#dfe3c8', '#9aae7a', '#5d7552', '#2f4a3a'], beach: ['#f3d9b3', '#8cc0d0', '#3f86a6', '#e9d3a8'], view: ['#f0c9a8', '#c7879a', '#7a5c9a', '#3d3554'], town: ['#efe2c6', '#cfa77c', '#8a6a4c', '#4c3d33'], hotel: ['#e7e0d0', '#9fb1c9', '#5f7896', '#2e3f55'], attraction: ['#f2dfb0', '#d7a54d', '#9a6a12', '#4d3a1c'], restaurant: ['#f1d6c8', '#d48a76', '#a3443a', '#4e2a24'], hero: null }[kind] || ['#e8dcc4', '#c49a6c', '#8a6a4c', '#3e4f3f'];
      if (kind === 'hero') { // mountain silhouette band
        c.fillStyle = 'rgba(255,255,255,.08)'; const layers = 3;
        for (let l = 0; l < layers; l++) { c.beginPath(); c.moveTo(0, H); let x = 0; const base = H * (0.35 + l * 0.2); while (x <= W) { c.lineTo(x, base - rnd() * H * 0.35); x += 30 + rnd() * 70; } c.lineTo(W, H); c.closePath(); c.fillStyle = `rgba(255,255,255,${0.06 + l * 0.05})`; c.fill(); }
        return;
      }
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(W * (0.65 + rnd() * 0.25), H * 0.32, 12 + rnd() * 8, 0, 7); c.fill();
      for (let l = 0; l < 3; l++) {
        c.beginPath(); c.moveTo(0, H); let x = 0; const base = H * (0.55 + l * 0.15);
        if (kind === 'beach' && l > 0) { while (x <= W + 10) { c.lineTo(x, base + Math.sin(x / 18 + l) * 3); x += 6; } }
        else { while (x <= W + 40) { c.lineTo(x, base - rnd() * H * (0.32 - l * 0.08)); x += 24 + rnd() * 50; } }
        c.lineTo(W, H); c.closePath(); c.fillStyle = pal[Math.min(3, l + 1)]; c.globalAlpha = 0.85; c.fill(); c.globalAlpha = 1;
      }
    });
  }

  // weather forecasts (NWS) — only when the page can reach the network and the date is within ~7 days
  const fcCache = {};
  async function loadForecasts() {
    const s = store.state; const today = U.todayIn('America/Chicago');
    for (const d of TP.sortedDays(s)) {
      const dd = U.daysBetween(today, d.date); const el = document.querySelector(`[data-forecast="${d.id}"]`); if (!el) continue;
      if (dd < 0 || dd > 6) { el.textContent = dd > 6 ? `available ~${U.fmtDate(U.addDays(d.date, -7))}` : ''; continue; }
      const p = TP.planDay(s, d.id).end; const k = p.lat.toFixed(2) + ',' + p.lng.toFixed(2) + d.date;
      if (fcCache[k]) { el.textContent = fcCache[k]; continue; }
      try {
        const pt = await (await fetch(`https://api.weather.gov/points/${p.lat.toFixed(4)},${p.lng.toFixed(4)}`)).json();
        const fc = await (await fetch(pt.properties.forecast)).json();
        const per = fc.properties.periods.find(x => x.startTime.slice(0, 10) === d.date && x.isDaytime) || fc.properties.periods.find(x => x.startTime.slice(0, 10) === d.date);
        fcCache[k] = per ? `${per.temperature}°${per.temperatureUnit} · ${per.shortForecast}` : 'n/a'; el.textContent = fcCache[k];
      } catch { el.textContent = 'live forecast unavailable here'; }
    }
  }

  // ------------------------------------------------------------------ navigation
  function go(view, opts = {}) { if (!VIEWS[view]) view = 'overview'; ui.view = view; if (!opts.keepDrawer) ui.drawer = null; if (location.hash !== '#' + view) history.replaceState(null, '', '#' + view); render(opts); if (!opts.keepScroll) scrollTo(0, 0); }
  ui.selectDay = function (id, { from } = {}) {
    ui.selDay = id; TP.map.selectedDay = id || null; ui.expanded.add(id);
    if (ui.view !== 'itinerary' && from !== 'map') go('itinerary'); else render({ fit: true });
    if (from === 'map' && ui.view === 'map') return;
    setTimeout(() => document.getElementById('day-' + id)?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 40);
  };
  ui.openPlace = id => { ui.drawer = { t: 'place', id }; renderDrawer(); };
  ui.openCharger = id => { ui.drawer = { t: 'charger', id }; renderDrawer(); };

  // ------------------------------------------------------------------ downloads
  let downloads = null;
  async function saveFile(filename, data, type = 'application/json') {
    if (downloads) { try { await downloads.save({ filename, data }); return; } catch (err) { if (err?.code === 'cancelled' || err?.code === 'dismissed') return; } }
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
    catch { ui.toast('Downloads are blocked here. Use “Copy” instead.'); }
  }
  async function copyText(t) { try { await navigator.clipboard.writeText(t); ui.toast('Copied.'); } catch { ui.toast('Copy was blocked. Select the text and copy it manually.'); } }
  function summaryHtml() {
    const s = store.state; const days = TP.sortedDays(s); const e = U.esc;
    const body = days.map(d => { const p = TP.planDay(s, d.id); const acc = p.accommodation; return `<section><h2>Day ${d.n} · ${e(U.fmtDate(d.date, true))}${d.holiday ? ' · ' + e(d.holiday) : ''}</h2><h3>${e(d.title)}</h3><p>${e(p.start?.name)} → ${e(p.end?.name)} · ${U.fmtMi(p.miles)} · ${U.fmtDur(p.driveMin)} driving (estimate)</p>
      <table>${p.timeline.filter(x => x.type !== 'drive').map(x => `<tr><td>${U.fmtClock(x.t)}</td><td>${e(x.label)}${x.stop ? ` — dogs: ${e(TP.enums.dog[x.stop.act?.dog?.status || 'unverified'])}` : ''}</td></tr>`).join('')}</table>
      <p><b>Tonight:</b> ${acc ? `${e(acc.name)} (${e(TP.enums.hotelStatus[acc.status])})${s.places[acc.placeId]?.address ? ' — ' + e(s.places[acc.placeId].address) : ''}${acc.phone ? ' — ' + e(acc.phone) : ''}` : 'not chosen'}</p>
      ${p.alerts.length ? `<ul>${p.alerts.map(a => `<li>${e(a.text)}</li>`).join('')}</ul>` : ''}${d.notes ? `<p><i>${e(d.notes)}</i></p>` : ''}</section>`; }).join('');
    return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(s.trip.meta.name)} — summary</title><style>body{font:14px/1.45 system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#222}h1{font-size:26px}h2{font-size:18px;margin:0}h3{font-size:15px;margin:2px 0 6px;color:#24463a}section{border-top:2px solid #24463a;padding:12px 0;break-after:page}td{padding:2px 10px 2px 0;vertical-align:top}ul{color:#8a4b12}</style></head><body><h1>${e(s.trip.meta.name)}</h1><p>${e(U.fmtDate(s.trip.meta.start, true))} – ${e(U.fmtDate(s.trip.meta.end, true))}. Generated ${e(new Date().toLocaleString())}. Times and distances are planning estimates.</p>${body}</body></html>`;
  }
  function afdcToOps(json) {
    const list = json.fuel_stations || json.stations || (Array.isArray(json) ? json : []); const s = store.state; const ops = [];
    const coordsAll = TP.sortedDays(s).flatMap(d => TP.planDay(s, d.id).coords); const corridor = s.trip.settings.routeCorridorMi || 12;
    for (const st of list) {
      const lat = +st.latitude, lng = +st.longitude; if (!isFinite(lat) || !isFinite(lng)) continue;
      const pr = root.TPRouting.project(coordsAll, lat, lng); if (pr.offMiles > corridor) continue;
      const net = String(st.ev_network || ''); const conn = (st.ev_connector_types || []).join(', ');
      const fast = (st.ev_dc_fast_num || 0) > 0; const tesla = /tesla/i.test(net);
      const kind = tesla ? (fast ? 'supercharger' : 'destination') : fast ? 'dcfc' : 'l2';
      const id = 'afdc_' + String(st.id || (lat.toFixed(4) + lng.toFixed(4))).replace(/[^A-Za-z0-9_]/g, '');
      if (s.chargers[id]) continue;
      ops.push({ t: 'put', c: 'chargers', id, v: { id, name: String(st.station_name || 'Charging station').slice(0, 120), kind, network: net, lat, lng, address: [st.street_address, st.city, st.state].filter(Boolean).join(', '), stalls: (st.ev_dc_fast_num || st.ev_level2_evse_num || null), kw: null, connector: conn + (tesla ? '' : ' — check adapter compatibility'), hours: st.access_days_time || '', access: st.access_code || '', status: 'open', verify: 'checked', source: { label: 'DOE AFDC', url: 'https://afdc.energy.gov/stations/', kind: 'official', checked: new Date().toISOString().slice(0, 10) } } });
      if (ops.length >= 120) break;
    }
    return ops;
  }
  async function proposeImported(ops, title, reason, sources = []) {
    const p = { id: U.uid('prop'), at: new Date().toISOString(), by: { kind: 'import' }, title, reason, sources, ops, status: 'pending' };
    await store.saveProposal(p); go('assistant'); ui.toast('Imported as a proposal — review and apply.');
  }

  // ------------------------------------------------------------------ events
  const A = {}; // click actions
  A.mode = t => { ui.mode = t.dataset.m; LS.set('tp.mode', ui.mode); go(ui.mode === 'travel' ? 'today' : 'overview'); };
  A.more = () => { ui.drawer = { t: 'more' }; renderDrawer(); };
  A.closeDrawer = () => { ui.drawer = null; renderDrawer(); };
  A.goDay = t => { ui.drawer = null; ui.selectDay(t.dataset.id); };
  A.toggleDay = t => { const id = t.dataset.id; if (ui.expanded.has(id) && ui.selDay === id) ui.expanded.delete(id); else ui.expanded.add(id); ui.selDay = id; TP.map.selectedDay = id; render({ fit: true }); };
  A.expandAll = () => { if (ui.expanded.size) ui.expanded.clear(); else TP.sortedDays(store.state).forEach(d => ui.expanded.add(d.id)); render({ fit: false }); };
  A.toggleSplitMap = () => { ui.hideSplitMap = !ui.hideSplitMap; render({ fit: false }); };
  A.showDayOnMap = t => { ui.selDay = t.dataset.id; TP.map.selectedDay = t.dataset.id; go('map', { fit: true }); };
  A.mapDay = t => { TP.map.selectedDay = t.dataset.id || null; ui.selDay = t.dataset.id || null; render({ fit: true }); };
  A.mapReset = () => { TP.map.selectedDay = null; ui.selDay = null; ui.filters = TP.map.defaultFilters(); render({ fit: true }); };
  A.togglePanel = () => { ui.panelClosed = !ui.panelClosed; render({ fit: false }); };
  A.onlyLayer = t => { const k = t.dataset.k; Object.keys(ui.filters.layers).forEach(x => ui.filters.layers[x] = false); ui.filters.layers.routes = true; if (k === 'overnight-ev') { ui.filters.layers.destination = true; ui.filters.layers.hotelev = true; ui.filters.layers.hotel = true; } else ui.filters.layers[k] = true; render({ fit: false }); };
  A.allLayers = () => { ui.filters.layers = TP.map.defaultFilters().layers; Object.keys(ui.filters.layers).forEach(k => ui.filters.layers[k] = true); render({ fit: false }); };
  A.openPlace = t => ui.openPlace(t.dataset.id); A.openCharger = t => ui.openCharger(t.dataset.id);
  A.focusPlace = t => { const p = store.state.places[t.dataset.id]; if (ui.view !== 'map') go('map', { fit: false, keepDrawer: true }); TP.map.focus(p.lat, p.lng); };
  A.focusCharger = t => { const p = store.state.chargers[t.dataset.id]; if (ui.view !== 'map') go('map', { fit: false, keepDrawer: true }); TP.map.focus(p.lat, p.lng); };
  A.openHotel = t => { ui.drawer = null; go('stays'); setTimeout(() => { const el = document.getElementById('hotel-' + t.dataset.id); el?.scrollIntoView({ block: 'center' }); el?.querySelector('details:last-of-type')?.setAttribute('open', ''); }, 50); };
  A.newPlace = () => { ui.drawer = { t: 'newPlace' }; renderDrawer(); };
  A.swapAlt = t => { const d = day(t.dataset.id); const alt = t.dataset.alt; const alts = (d.altOvernightIds || []).filter(x => x !== alt).concat(d.endPlaceId); const ops = [{ t: 'set', c: 'days', id: d.id, p: 'endPlaceId', v: alt }, { t: 'set', c: 'days', id: d.id, p: 'altOvernightIds', v: alts }]; maybeUnassign(d, alt, ops); commit(ops, `Day ${d.n}: overnight → ${store.state.places[alt].name}`); };
  A.stopMove = t => { const d = day(t.dataset.id); const ss = stops(d.id); const i = ss.findIndex(x => x.id === t.dataset.stop); const j = i + (+t.dataset.dir); if (j < 0 || j >= ss.length) return; [ss[i], ss[j]] = [ss[j], ss[i]]; commit([{ t: 'set', c: 'days', id: d.id, p: 'stops', v: ss }], `Day ${d.n}: reorder activities`); };
  A.stopRemove = t => { const d = day(t.dataset.id); const ss = stops(d.id).filter(x => x.id !== t.dataset.stop); const rm = d.stops.find(x => x.id === t.dataset.stop); commit([{ t: 'set', c: 'days', id: d.id, p: 'stops', v: ss }], `Day ${d.n}: remove ${store.state.activities[rm.activityId]?.name}`, 'Removed. Undo from History if needed.'); };
  A.shiftDepart = t => { const d = day(t.dataset.id); const m = (U.parseClock(d.departTime) ?? 480) + (+t.dataset.min); commit([{ t: 'set', c: 'days', id: d.id, p: 'departTime', v: `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }], `Day ${d.n}: departure shifted ${t.dataset.min} min`); };
  A.stayFilter = t => { ui.stayFilter[t.dataset.k] = !ui.stayFilter[t.dataset.k]; render(); };
  A.compareNight = t => { ui.compareDay = t.dataset.id || null; render(); };
  A.assignHotelBtn = t => { const d = day(t.dataset.id); commit([{ t: 'set', c: 'days', id: d.id, p: 'accommodationId', v: t.dataset.h }], `Night ${d.n}: assign ${store.state.accommodations[t.dataset.h].name}`); };
  A.askAI = t => { ui.drawer = null; if (TP.aiProvider.kind === 'none') { ui.aiDraft = t.dataset.q; go('assistant'); ui.toast('No AI is connected here. The request is in the box — copy the context pack to another AI.'); return; } go('assistant'); askAI(t.dataset.q); };
  A.clearChat = () => { ui.chat = []; saveChat(); render(); };
  A.scrollProp = (t, ev) => { ev.preventDefault(); document.getElementById('prop-' + t.dataset.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  A.propApprove = t => applyProposal(t.dataset.id);
  A.propReject = async t => { const p = store.proposals[t.dataset.id]; await store.saveProposal({ ...p, status: 'rejected', decidedBy: store.user.id, decidedAt: new Date().toISOString() }); ui.toast('Rejected.'); };
  A.propAsk = t => { const p = store.proposals[t.dataset.id]; ui.aiDraft = `About your proposal “${p.title}”: `; render(); $('[data-form="ai"] textarea')?.focus(); };
  A.copyContext = () => copyText(TP.ai.instructions + '\n\nTRIP DATA (JSON):\n' + JSON.stringify(TP.ai.contextPack(store.state, store.history)) + '\n\nReply with the JSON object described above.');
  A.downloadContext = () => saveFile('trip-context-pack.json', JSON.stringify({ instructions: TP.ai.instructions, data: TP.ai.contextPack(store.state, store.history) }, null, 1));
  A.copy = t => copyText(t.dataset.text);
  A.undo = async t => { const r = await store.undo(t.dataset.id); ui.toast(r.ok ? 'Undone.' : r.errors.join(' ')); };
  A.restore = t => { ui.confirmRestore = t.dataset.id; render(); };
  A.restoreCancel = () => { ui.confirmRestore = null; render(); };
  A.restoreConfirm = async () => { const id = ui.confirmRestore; ui.confirmRestore = null; const r = await store.restoreBefore(id); ui.toast(r.ok ? 'Restored.' : r.errors.join(' ')); };
  A.exportJson = () => saveFile(`christmas-road-trip-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(TP.toExport(store.state), null, 1));
  A.exportSummary = () => saveFile('christmas-road-trip-summary.html', summaryHtml(), 'text/html');
  A.reset = () => { ui.confirmReset = true; render(); }; A.resetCancel = () => { ui.confirmReset = false; render(); };
  A.resetConfirm = async () => { ui.confirmReset = false; const r = await store.replaceAll(TP.fromSeed(TP.seed), 'Reset to the bundled plan'); ui.toast(r.ok ? 'Reset. Undo from History if needed.' : r.errors.join(' ')); };
  A.linkRemove = t => { const c = t.dataset.c, id = t.dataset.id, ent = store.state[c][id]; const l = (ent.links || []).filter((_, i) => i !== +t.dataset.i); commit([{ t: 'set', c, id, p: 'links', v: l }], `Remove link from ${ent.name || 'Day ' + ent.n}`, 'Link removed. Undo from History if needed.'); };
  A.costDel = t => { const c = store.state.costs[t.dataset.id]; commit([{ t: 'del', c: 'costs', id: c.id }], `Remove cost “${c.label}”`); };
  A.seedShared = async () => { ui.toast('Loading the plan into the shared trip…', 20000); try { await store.adapter.seed(TP.fromSeed(TP.seed)); store.status.empty = false; ui.toast('Shared trip ready.'); render(); } catch (err) { ui.toast('Could not load: ' + (err.message || err.code)); } };
  A.afdcFetch = async () => { try { const r = await fetch('/api/afdc', { headers: TP.LS.get('tp.key') ? { Authorization: 'Bearer ' + TP.LS.get('tp.key') } : {} }); const j = await r.json(); if (!r.ok) throw new Error(j.error); const ops = afdcToOps(j); if (!ops.length) return ui.toast('No new stations near the route.'); proposeImported(ops, `Add ${ops.length} AFDC charging stations near the route`, 'Fetched from the DOE Alternative Fuels Data Center API.', [{ label: 'DOE AFDC', url: 'https://afdc.energy.gov/stations/', kind: 'official' }]); } catch (err) { ui.toast('AFDC fetch failed: ' + err.message); } };

  function maybeUnassign(d, newEnd, ops) {
    const s = store.state; const acc = d.accommodationId && s.accommodations[d.accommodationId]; const np = s.places[newEnd];
    if (acc?.placeId && np && root.TPRouting.hav(s.places[acc.placeId].lng, s.places[acc.placeId].lat, np.lng, np.lat) > 40000) {
      ops.push({ t: 'set', c: 'days', id: d.id, p: 'accommodationId', v: null });
      ops.push({ t: 'set', c: 'days', id: d.id, p: 'candidateHotelIds', v: [...new Set([...(d.candidateHotelIds || []), acc.id])] });
      ui.toast(`${acc.name} was unassigned (not near ${np.name}) and kept as a candidate.`, 6000);
    }
  }

  const C = {}; // change handlers
  C.setOvernight = t => { const d = day(t.dataset.id); const v = t.value; const ops = [{ t: 'set', c: 'days', id: d.id, p: 'endPlaceId', v }]; if ((d.altOvernightIds || []).includes(v)) ops.push({ t: 'set', c: 'days', id: d.id, p: 'altOvernightIds', v: d.altOvernightIds.filter(x => x !== v).concat(d.endPlaceId) }); maybeUnassign(d, v, ops); commit(ops, `Day ${d.n}: overnight ${store.state.places[d.endPlaceId]?.name} → ${store.state.places[v]?.name}`); };
  C.assignHotel = t => { const d = day(t.dataset.id); commit([{ t: 'set', c: 'days', id: d.id, p: 'accommodationId', v: t.value || null }], `Night ${d.n}: ${t.value ? 'assign ' + store.state.accommodations[t.value].name : 'clear accommodation'}`); };
  C.setDepart = t => { const d = day(t.dataset.id); commit([{ t: 'set', c: 'days', id: d.id, p: 'departTime', v: t.value }], `Day ${d.n}: depart ${t.value}`); };
  C.setDayNotes = t => { const d = day(t.dataset.id); if ((d.notes || '') === t.value) return; commit([{ t: 'set', c: 'days', id: d.id, p: 'notes', v: t.value }], `Day ${d.n}: notes`); };
  const stopSet = (t, f, reason) => { const d = day(t.dataset.id); const ss = stops(d.id); const x = ss.find(y => y.id === t.dataset.stop); f(x); commit([{ t: 'set', c: 'days', id: d.id, p: 'stops', v: ss }], `Day ${d.n}: ${reason} (${store.state.activities[x.activityId]?.name})`); };
  C.stopPriority = t => stopSet(t, x => { x.priority = t.value; delete x.include; }, 'priority ' + t.value);
  C.stopInclude = t => stopSet(t, x => { x.include = t.checked; }, t.checked ? 'include in route' : 'skip in route');
  C.stopDuration = t => stopSet(t, x => { x.durationMin = Math.max(5, +t.value || 60); }, 'duration ' + t.value + ' min');
  C.stopToDay = t => { if (!t.value) return; const from = day(t.dataset.id), to = day(t.value); const x = from.stops.find(y => y.id === t.dataset.stop); commit([{ t: 'set', c: 'days', id: from.id, p: 'stops', v: from.stops.filter(y => y.id !== x.id) }, { t: 'set', c: 'days', id: to.id, p: 'stops', v: [...U.clone(to.stops), U.clone(x)] }], `Move ${store.state.activities[x.activityId]?.name} from Day ${from.n} to Day ${to.n}`); };
  C.layer = t => { ui.filters.layers[t.dataset.k] = t.checked; render({ fit: false }); };
  C.optional = t => { ui.filters.optional = t.checked; render({ fit: false }); }; C.alts = t => { ui.filters.alts = t.checked; render({ fit: false }); };
  C.tiles = t => { ui.filters.tiles = t.checked; TP.map.setTiles(t.checked); };
  C.phase = t => { ui.filters.phase = t.value; TP.map.selectedDay = null; render({ fit: true }); };
  C.dogFilter = t => { ui.filters.dog = t.value; render({ fit: false }); }; C.catFilter = t => { ui.filters.category = t.value; render({ fit: false }); };
  C.hotelStatus = t => { const h = store.state.accommodations[t.dataset.id]; commit([{ t: 'set', c: 'accommodations', id: h.id, p: 'status', v: t.value }], `${h.name}: status → ${TP.enums.hotelStatus[t.value]}`, t.value === 'booked' ? 'Marked booked. Add the confirmation number and cancel-by date on the card.' : null); };
  C.actF = t => { ui.actFilter[t.dataset.k] = t.value; render(); };
  C.gapThreshold = t => commit([{ t: 'set', c: 'trip', id: 'settings', p: 'gapThresholdMi', v: Math.max(40, +t.value || 120) }], 'Charging gap threshold → ' + t.value + ' mi');
  C.corridor = t => commit([{ t: 'set', c: 'trip', id: 'settings', p: 'routeCorridorMi', v: Math.max(2, +t.value || 12) }], 'Charging corridor → ' + t.value + ' mi');
  C.resStatus = t => commit([{ t: 'set', c: 'reservations', id: t.dataset.id, p: 'status', v: t.value }], `${store.state.reservations[t.dataset.id].title}: ${t.value}`);
  C.resDeadline = t => commit([{ t: 'set', c: 'reservations', id: t.dataset.id, p: 'deadline', v: t.value || null }], `${store.state.reservations[t.dataset.id].title}: deadline`);
  C.checkItem = t => commit([{ t: 'set', c: 'checklist', id: t.dataset.id, p: 'done', v: t.checked }], `Checklist: ${store.state.checklist[t.dataset.id].text.slice(0, 40)}`);
  C.costStatus = t => commit([{ t: 'set', c: 'costs', id: t.dataset.id, p: 'status', v: t.value }], `Cost status → ${t.value}`);
  C.autonomy = t => commit([{ t: 'set', c: 'trip', id: 'settings', p: 'aiAutonomy', v: t.value }], 'AI autonomy → ' + t.value);
  C.propOp = t => { const p = store.proposals[t.dataset.id]; const sel = ui.propSel[p.id] || p.ops.map(() => true); sel[+t.dataset.i] = t.checked; ui.propSel[p.id] = sel; render(); };
  C.dayOverride = t => { ui.dayOverride = t.value; LS.set('tp.override', t.value); render(); };
  const readFile = t => new Promise((res, rej) => { const f = t.files?.[0]; if (!f) return rej(new Error('No file')); const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(f); });
  C.importFile = async t => { try { const j = JSON.parse(await readFile(t)); if (!j.days || !j.places) throw new Error('This file is not an itinerary export.'); const next = TP.fromSeed(j); const r = await store.replaceAll(next, 'Import itinerary from file'); ui.toast(r.ok ? 'Imported. Undo from History if needed.' : r.errors.slice(0, 3).join(' ')); } catch (err) { ui.toast('Import failed: ' + err.message); } t.value = ''; };
  C.changesetFile = async t => { try { await importChangeset(await readFile(t)); } catch (err) { ui.toast('Import failed: ' + err.message); } t.value = ''; };
  C.afdcFile = async t => { try { const ops = afdcToOps(JSON.parse(await readFile(t))); if (!ops.length) return ui.toast('No new stations within the route corridor.'); proposeImported(ops, `Add ${ops.length} AFDC charging stations near the route`, 'Imported from a DOE AFDC JSON file.', [{ label: 'DOE AFDC', url: 'https://afdc.energy.gov/stations/', kind: 'official' }]); } catch (err) { ui.toast('Import failed: ' + err.message); } t.value = ''; };
  async function importChangeset(text) {
    const j = JSON.parse(text); const cs = j.proposal || j; if (!Array.isArray(cs.ops)) throw new Error('Expected {"ops": [...]}');
    await proposeImported(cs.ops.slice(0, 200), String(cs.title || 'Imported change set').slice(0, 160), String(cs.reason || ''), (cs.sources || []).map(x => ({ label: String(x.label || x.url || ''), url: U.safeUrl(x.url), kind: x.kind || 'ai' })));
  }

  const F = {}; // form handlers
  F.addStop = (f, fd) => { const d = day(f.dataset.id); const a = fd.get('activityId'); if (!a) return; commit([{ t: 'set', c: 'days', id: d.id, p: 'stops', v: [...stops(d.id), { id: U.uid('s'), activityId: a, priority: fd.get('priority') }] }], `Day ${d.n}: add ${store.state.activities[a].name}`); };
  F.libAdd = (f, fd) => { const d = day(fd.get('dayId')); const a = f.dataset.actId; const act = store.state.activities[a]; commit([{ t: 'set', c: 'days', id: d.id, p: 'stops', v: [...stops(d.id), { id: U.uid('s'), activityId: a, priority: act.priority === 'must' ? 'preferred' : act.priority || 'optional' }] }], `Day ${d.n}: add ${act.name}`, `Added to Day ${d.n}.`); };
  F.addToDay = (f, fd) => {
    const pid = f.dataset.place, d = day(fd.get('dayId')); let aid = fd.get('activityId'); const ops = [];
    if (aid === '__new') { const p = store.state.places[pid]; aid = U.uid('a'); ops.push({ t: 'put', c: 'activities', id: aid, v: { id: aid, name: `Visit ${p.name}`, placeId: pid, category: { park: 'national_park', hike: 'hiking', beach: 'beach', view: 'viewpoint', town: 'town', restaurant: 'restaurant' }[p.kind] || 'attraction', priority: fd.get('priority'), durationMin: 60, dog: { status: 'unverified' }, verify: 'unverified' } }); }
    ops.push({ t: 'set', c: 'days', id: d.id, p: 'stops', v: [...stops(d.id), { id: U.uid('s'), activityId: aid, priority: fd.get('priority') }] });
    commit(ops, `Day ${d.n}: add ${store.state.places[pid].name}`, `Added to Day ${d.n}.`);
  };
  F.editPlace = (f, fd) => { const p = U.clone(store.state.places[f.dataset.id]); Object.assign(p, { name: fd.get('name').trim(), kind: fd.get('kind'), lat: +fd.get('lat'), lng: +fd.get('lng'), address: fd.get('address'), website: U.safeUrl(fd.get('website')) || undefined, desc: fd.get('desc'), coord: fd.get('approx') ? 'approx' : undefined }); commit([{ t: 'put', c: 'places', id: p.id, v: p }], `Edit place ${p.name}`, 'Saved.'); };
  F.newPlace = (f, fd) => { const m = String(fd.get('coords')).match(/(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)/); if (!m) return ui.toast('Enter coordinates like 33.82, -116.55'); const tz = { TX: 'America/Chicago', NM: 'America/Denver', AZ: 'America/Phoenix', CA: 'America/Los_Angeles', NV: 'America/Los_Angeles' }[fd.get('state')]; const id = U.uid('p'); commit([{ t: 'put', c: 'places', id, v: { id, name: fd.get('name').trim(), kind: fd.get('kind'), lat: +m[1], lng: +m[2], state: fd.get('state'), tz, desc: fd.get('desc'), coord: fd.get('approx') ? 'approx' : undefined, optional: !!fd.get('optional') } }], `Add place ${fd.get('name')}`).then(ok => { if (ok) ui.openPlace(id); }); };
  F.editHotel = (f, fd) => {
    const h = U.clone(store.state.accommodations[f.dataset.id]); const num = k => { const v = fd.get(k); return v === '' || v == null ? null : +v; };
    const lim = k => { const v = String(fd.get(k) || '').trim().toLowerCase(); return v === '' ? null : v === 'none' || v === 'no-limit' || v === 'no limit' ? (k === 'maxDogs' ? 'no-limit' : 'none') : v === 'conflict' ? 'conflict' : isFinite(+v) ? +v : v; };
    h.status = fd.get('status'); h.cancelBy = fd.get('cancelBy') || null; h.phone = fd.get('phone'); h.confirmation = fd.get('confirmation') || undefined; h.notes = fd.get('notes');
    h.costs = { ...(h.costs || {}), rate: num('rate'), taxRate: num('taxRate'), parkingNight: num('parkingNight'), resortNight: num('resortNight'), petStay: num('petStay'), points: num('points'), status: fd.get('costStatus') };
    h.pets = { ...(h.pets || {}), maxDogs: lim('maxDogs'), perDogLb: lim('perDogLb'), combinedLb: lim('combinedLb'), unattended: fd.get('unattended'), verify: fd.get('verify'), maxDogsNote: fd.get('maxDogsNote') };
    h.ev = { ...(h.ev || {}), status: fd.get('evStatus'), type: fd.get('evType') };
    const u = U.safeUrl(fd.get('srcUrl')); if (u) h.sources = [...(h.sources || []), { label: u.replace(/^https:\/\//, '').slice(0, 60), url: u, kind: 'user', checked: new Date().toISOString().slice(0, 10) }];
    commit([{ t: 'put', c: 'accommodations', id: h.id, v: h }], `Edit ${h.name}`, 'Saved.');
  };
  F.addHotel = (f, fd) => {
    const s = store.state; const town = s.places[fd.get('town')]; const id = U.uid('h'); const pid = 'h_' + id; const lat = fd.get('lat') ? +fd.get('lat') : town.lat, lng = fd.get('lng') ? +fd.get('lng') : town.lng;
    const ops = [{ t: 'put', c: 'places', id: pid, v: { id: pid, name: fd.get('name').trim(), kind: 'hotel', lat, lng, state: town.state, tz: town.tz, coord: fd.get('lat') ? undefined : 'approx' } },
      { t: 'put', c: 'accommodations', id, v: { id, name: fd.get('name').trim(), placeId: pid, brand: fd.get('brand'), loyalty: fd.get('loyalty'), website: U.safeUrl(fd.get('website')), status: 'pet-verify', pets: { maxDogs: null, perDogLb: null, combinedLb: null, verify: 'unverified' }, ev: { status: 'unverified' }, costs: {}, sources: [] } }];
    if (fd.get('dayId')) ops.push({ t: 'set', c: 'days', id: fd.get('dayId'), p: 'accommodationId', v: id });
    commit(ops, `Add accommodation ${fd.get('name')}`, 'Added. Fill in the pet policy on its card.');
  };
  F.newActivity = (f, fd) => {
    const id = U.uid('a'); const v = { id, name: fd.get('name').trim(), placeId: fd.get('placeId'), category: fd.get('category'), priority: fd.get('priority'), durationMin: +fd.get('durationMin') || 60, dog: { status: fd.get('dog'), notes: fd.get('dogNotes') || undefined }, verify: 'unverified', sources: [] };
    if (fd.get('distanceMi')) v.hike = { distanceMi: +fd.get('distanceMi'), gainFt: +fd.get('gainFt') || 0, difficulty: fd.get('difficulty') || 'TBD', timeH: +(v.durationMin / 60).toFixed(1), type: 'TBD', surface: 'TBD', winter: 'TBD', safety: 'TBD' };
    const u = U.safeUrl(fd.get('srcUrl')); if (u) v.sources.push({ label: u.replace(/^https:\/\//, '').slice(0, 60), url: u, kind: 'user', checked: new Date().toISOString().slice(0, 10) });
    commit([{ t: 'put', c: 'activities', id, v }], `Add activity ${v.name}`, 'Added to the library.');
  };
  F.addLink = (f, fd) => { const u = U.safeUrl(String(fd.get('url') || '').trim()); if (!u) return ui.toast('Links must start with https://'); const c = f.dataset.c, id = f.dataset.id, ent = store.state[c][id]; const label = String(fd.get('label') || '').trim() || u.replace(/^https:\/\//, '').slice(0, 70); commit([{ t: 'set', c, id, p: 'links', v: [...(ent.links || []), { label, url: u, addedAt: new Date().toISOString().slice(0, 10) }] }], `Save link “${label}” to ${ent.name || 'Day ' + ent.n}`, 'Link saved.'); };
  F.comment = async (f, fd) => { const t = String(fd.get('text') || '').trim(); if (!t) return; try { await store.addComment(f.dataset.target, t); } catch (err) { ui.toast('Could not post: ' + (err.message || err.code)); } };
  F.addRes = (f, fd) => { const id = U.uid('r'); commit([{ t: 'put', c: 'reservations', id, v: { id, type: 'task', title: fd.get('title').trim(), status: 'todo', deadline: null, dayIds: fd.get('dayId') ? [fd.get('dayId')] : [] } }], 'Add reservation/task'); };
  F.addCheck = (f, fd) => { const id = U.uid('k'); commit([{ t: 'put', c: 'checklist', id, v: { id, text: fd.get('text').trim(), done: false } }], 'Add checklist item'); };
  F.addCost = (f, fd) => { const id = U.uid('c'); commit([{ t: 'put', c: 'costs', id, v: { id, label: fd.get('label').trim(), category: fd.get('category'), amount: fd.get('amount') === '' ? null : +fd.get('amount'), status: fd.get('status') } }], 'Add cost'); };
  F.ai = (f, fd) => askAI(String(fd.get('q') || ''));
  F.importChangeset = async (f, fd) => { try { await importChangeset(String(fd.get('json') || '')); } catch (err) { ui.toast('Import failed: ' + err.message); } };

  function bind() {
    document.addEventListener('click', ev => {
      const v = ev.target.closest('[data-view]'); if (v) { ev.preventDefault(); ui.drawer = null; go(v.dataset.view); return; }
      const t = ev.target.closest('[data-act]'); if (!t || t.disabled) return;
      if (t.tagName === 'A' && !t.target) ev.preventDefault();
      const f = A[t.dataset.act]; if (f) f(t, ev);
    });
    document.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[role="button"][data-act]')) { ev.preventDefault(); ev.target.click(); } if (ev.key === 'Escape' && ui.drawer) A.closeDrawer(); });
    document.addEventListener('change', ev => { const t = ev.target.closest('[data-change]'); if (t && C[t.dataset.change]) C[t.dataset.change](t, ev); });
    document.addEventListener('input', ev => {
      const t = ev.target;
      if (t.dataset.input === 'mapSearch') { ui.mapQuery = t.value; const r = $('[data-searchres]'); if (r) r.innerHTML = V.searchResults(t.value); }
      if (t.dataset.input === 'actQ') { clearTimeout(ui._aq); ui._aq = setTimeout(() => { ui.actFilter.q = t.value; render(); const i = $('[data-input="actQ"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); }
      if (t.closest('[data-form="ai"]')) ui.aiDraft = t.value;
    });
    document.addEventListener('submit', ev => { const f = ev.target.closest('[data-form]'); if (!f) return; ev.preventDefault(); const h = F[f.dataset.form]; if (h) h(f, new FormData(f)); });
    addEventListener('hashchange', () => { const v = location.hash.slice(1); if (VIEWS[v] && v !== ui.view) go(v); });
    addEventListener('resize', () => { clearTimeout(ui._rs); ui._rs = setTimeout(() => { TP.map.map?.invalidateSize(); paintArt(); }, 150); });
    addEventListener('online', () => store.setStatus({ note: store.status.note })); addEventListener('offline', () => store.setStatus({ stale: true, note: 'Offline — showing saved data' }));
    matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { TP.map.map && TP.map.restyle?.(); render({ fit: false }); });
  }

  // ------------------------------------------------------------------ boot
  async function boot() {
    const app = $('#app'); app.innerHTML = `<div style="padding:40px;font:15px system-ui;color:var(--muted)">Loading the trip…</div>`;
    const get = async p => { const r = await fetch(p); if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); };
    let seed, roads;
    try { [seed, roads, ui.geo.states, ui.geo.parks, ui.geo.places] = await Promise.all([get('data/seed.json'), get('data/roads.json'), get('data/states.json').catch(() => null), get('data/parks.json').catch(() => null), get('data/places.json').catch(() => null)]); }
    catch (err) { app.innerHTML = `<div class="alert bad" style="margin:24px">${I.alert}<span>Could not load trip data (${U.esc(err.message)}). If you opened index.html directly from disk, run the bundled server instead: <span class="mono">node server/server.mjs</span>.</span></div>`; return; }
    TP.seed = seed; root.TPRouting.load(roads);
    const cached = LS.get('tp.cache'); if (cached?.state) store.state = cached.state; else store.state = TP.fromSeed(seed);
    bind(); ui.view = VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : (ui.mode === 'travel' ? 'today' : 'overview');
    store.on(what => { if (what === 'state' || what === 'history') ui._ca = null; if (what === 'status' && ui.view === 'map') { const s = $('.sync'); if (s) { s.className = 'sync ' + (store.status.stale ? 'stale' : store.status.mode === 'local' ? 'local' : 'live'); s.title = store.status.note; s.lastElementChild.textContent = store.status.note; } return; } clearTimeout(ui._r); ui._r = setTimeout(() => render({ fit: false }), 30); });
    // choose persistence
    let adapter = null;
    if (root.claude && typeof root.claude.use === 'function') {
      store.role = 'viewer'; store.setStatus({ mode: 'artifact', note: 'Connecting to the shared trip…' }); render();
      const [db, user, sample, dl] = await Promise.all(['db', 'user', 'sample', 'downloads'].map(n => root.claude.use(n).catch(() => null)));
      downloads = dl; if (sample) { TP.aiProvider.kind = 'artifact'; TP.aiProvider.sample = sample; }
      if (db) adapter = TP.ArtifactAdapter(db, user);
      ui.userCap = user;
    }
    if (!adapter) { const sa = TP.ServerAdapter(''); if (location.protocol.startsWith('http') && await sa.probe()) { adapter = sa; TP.aiProvider.kind = 'server-pending'; } }
    if (!adapter) adapter = TP.LocalAdapter();
    store.adapter = adapter;
    try { await adapter.init(seed); }
    catch (err) { console.error(err); store.adapter = TP.LocalAdapter(); await store.adapter.init(seed); store.setStatus({ mode: 'local', note: 'Could not reach shared storage (' + (err.message || err) + '). Using this browser only.' }); }
    if (TP.aiProvider.kind === 'server-pending') { try { const r = await fetch('/api/ai/status', { headers: TP.LS.get('tp.key') ? { Authorization: 'Bearer ' + TP.LS.get('tp.key') } : {} }); const j = await r.json(); TP.aiProvider.kind = j.configured ? 'server' : 'none'; } catch { TP.aiProvider.kind = 'none'; } }
    if (adapter.kind === 'artifact' && ui.userCap) resolveNames();
    store.on(what => { if ((what === 'history' || what === 'comments' || what === 'proposals') && adapter.kind === 'artifact') resolveNames(); });
    render();
  }
  let namesPending = false;
  async function resolveNames() {
    if (namesPending || !ui.userCap?.profiles) return; namesPending = true;
    const ids = new Set(); store.history.forEach(h => h.by?.id && ids.add(h.by.id)); Object.values(store.comments).forEach(c => c.by?.id && ids.add(c.by.id));
    const missing = [...ids].filter(id => !(id in ui.names)); if (!missing.length) { namesPending = false; return; }
    try { const ps = await ui.userCap.profiles(missing); missing.forEach(id => ui.names[id] = ps?.[id]?.name || ''); render({ fit: false }); } catch { }
    namesPending = false;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);
