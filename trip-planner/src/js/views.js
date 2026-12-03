/* View renderers — return HTML strings. All dynamic text goes through esc(). */
(function (root) {
  'use strict';
  const TP = root.TP, U = TP.util, e = U.esc, EN = TP.enums;
  const st = () => TP.store.state;
  const V = TP.views = {};

  // ------------------------------------------------------------------ icons
  const ic = p => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const I = V.icons = {
    home: ic('<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z"/>'), map: ic('<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>'),
    cal: ic('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'), bed: ic('<path d="M3 19V7M3 15h18v4M21 15v-3a3 3 0 00-3-3h-7v6M7 12a2 2 0 100-4 2 2 0 000 4z"/>'),
    boot: ic('<path d="M7 3h5l1 7 6 3a2 2 0 011 2v3H4v-4l2-1z"/><path d="M4 21h16"/>'), bolt: ic('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'),
    compass: ic('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'), spark: ic('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>'),
    hist: ic('<path d="M3 12a9 9 0 109-9 9 9 0 00-7 3.3"/><path d="M3 4v4h4M12 7v5l3 2"/>'), wallet: ic('<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M16 13h2M3 10h18"/>'),
    dog: ic('<path d="M10 5L7 3 4 6l1 4M14 5l3-2 3 3-1 4"/><path d="M5 10c0 6 3 10 7 10s7-4 7-10c0-3-3-5-7-5s-7 2-7 5z"/><circle cx="9.5" cy="12" r=".6" fill="currentColor"/><circle cx="14.5" cy="12" r=".6" fill="currentColor"/><path d="M11 16h2"/>'),
    clock: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'), road: ic('<path d="M5 21L9 3M19 21L15 3M12 6v2M12 11v2M12 16v2"/>'), sun: ic('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>'),
    nav: ic('<path d="M3 11l18-8-8 18-2-8z"/>'), plus: ic('<path d="M12 5v14M5 12h14"/>'), x: ic('<path d="M6 6l12 12M18 6L6 18"/>'), up: ic('<path d="M6 15l6-6 6 6"/>'), down: ic('<path d="M6 9l6 6 6-6"/>'),
    trash: ic('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'), check: ic('<path d="M5 12l5 5 9-10"/>'), alert: ic('<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17h.01"/>'), info: ic('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>'),
    edit: ic('<path d="M4 20h4L20 8l-4-4L4 16z"/>'), dl: ic('<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>'), ul: ic('<path d="M12 20V9M7 14l5-5 5 5M4 4h16"/>'), more: ic('<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>'),
    moon: ic('<path d="M20 15A8 8 0 019 4a8 8 0 1011 11z"/>'), list: ic('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'), layers: ic('<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'), copy: ic('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 011-1h10"/>'),
    phone: ic('<path d="M5 3h4l2 5-3 2a12 12 0 006 6l2-3 5 2v4a2 2 0 01-2 2A17 17 0 013 5a2 2 0 012-2z"/>'), pin: ic('<path d="M12 21s-7-6-7-12a7 7 0 0114 0c0 6-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>'),
  };

  // ------------------------------------------------------------------ small pieces
  const DOGCLS = { full: 'ok', partial: 'warn', none: 'bad', unverified: 'line' };
  V.dog = (s, long) => { s = s || 'unverified'; return `<span class="pill ${DOGCLS[s]} dog" title="${e(EN.dog[s])}">${I.dog}${e(long ? EN.dog[s] : { full: 'Dogs OK', partial: 'Restricted', none: 'No dogs', unverified: 'Dogs ?' }[s])}</span>`; };
  V.prio = p => `<span class="pill ${{ must: 'terra', preferred: 'forest', optional: 'line', backup: 'line' }[p] || 'line'}">${e(EN.priority[p] || p)}</span>`;
  const HS = { research: 'line', candidate: 'info', 'pet-verify': 'warn', preferred: 'forest', booked: 'ok', cancelled: 'bad', alternative: 'line', 'screened-out': 'bad' };
  V.hstatus = s => `<span class="pill ${HS[s] || 'line'}">${e(EN.hotelStatus[s] || s || 'Research needed')}</span>`;
  V.elig = el => `<span class="pill ${{ eligible: 'ok', likely: 'info', verify: 'warn', fails: 'bad' }[el.level]} elig" title="${e(el.reasons.join('; '))}">${I.dog}${e(el.label)}</span>`;
  V.verify = v => v ? `<span class="pill ${{ checked: 'ok', reported: 'info', conflict: 'warn', unverified: 'line' }[v] || 'line'}">${e(EN.verify[v] || v)}</span>` : '';
  V.ev = s => `<span class="pill ${{ onsite: 'ocean', restricted: 'info', nearby: 'forest', none: 'line', unverified: 'line', 'none-assigned': 'line' }[s] || 'line'}">${I.bolt}${e(EN.ev[s] || (s === 'none-assigned' ? 'No hotel' : 'Unverified'))}</span>`;
  V.alert = a => `<div class="alert ${a.level === 'bad' ? 'bad' : a.level === 'warn' ? 'warn' : a.level === 'ok' ? 'ok' : ''}">${a.level === 'info' ? I.info : I.alert}<span>${e(a.text)}</span></div>`;
  V.sources = (list = []) => list.length ? `<div class="src">${list.map(s => { const u = U.safeUrl(s.url); return `<div>${u ? `<a href="${e(u)}" target="_blank" rel="noopener">${e(s.label || u)}</a>` : e(s.label)} <span class="muted">· ${e(s.kind === 'official' ? 'official' : s.kind === 'ai' ? 'AI suggestion' : s.kind === 'user' ? 'your note' : 'third-party')}${s.checked ? ' · checked ' + e(s.checked) : ''}${s.note ? ' · ' + e(s.note) : ''}</span></div>`; }).join('')}</div>` : '<div class="muted small">No sources recorded yet.</div>';
  const pname = id => st().places[id]?.name || id || 'TBD';
  const dayLabel = d => `Day ${d.n} · ${U.fmtDate(d.date)}`;
  const opt = (v, label, sel) => `<option value="${e(v)}"${sel ? ' selected' : ''}>${e(label)}</option>`;
  V.navLinks = (pts, label = 'Open route') => { if (!pts.length) return ''; return `<a class="btn sm" href="${e(U.gmaps(pts))}" target="_blank" rel="noopener">${I.nav}Google Maps</a><a class="btn sm" href="${e(U.amaps(pts))}" target="_blank" rel="noopener">${I.nav}Apple Maps</a>`; };
  const ro = () => !TP.store.canEdit();
  const dis = () => ro() ? ' disabled title="View-only access"' : '';

  // ------------------------------------------------------------------ OVERVIEW
  V.overview = function () {
    const s = st(), ts = TP.tripStats(s), meta = s.trip.meta, ca = TP.ui.charging();
    const days = TP.sortedDays(s);
    const pct = ts.nights ? Math.round(ts.chosen / ts.nights * 100) : 0;
    const today = ts.todayDay;
    return `
    <section class="hero" aria-label="Trip summary">
      <canvas data-art="hero" aria-hidden="true"></canvas>
      <div class="eyebrow" style="color:inherit;opacity:.8">${e(U.fmtDate(meta.start, true))} – ${e(U.fmtDate(meta.end, true))} · ${ts.totalDays} days / ${ts.nights} nights</div>
      <div class="title">${e(meta.name)}</div>
      <div class="sub">Dallas to the Southern California coast and back by Tesla, with three dogs. Phase: <b>${e(ts.phase)}</b>.</div>
      <div class="count">
        <div><b class="num">${ts.toStart > 0 ? ts.toStart : 0}</b><span>days to departure</span></div>
        <div><b class="num">${U.fmtMi(ts.miles).replace(' mi', '')}</b><span>road miles${ts.approx ? ' (est.)' : ''}</span></div>
        <div><b class="num">${Math.round(ts.driveMin / 60)}</b><span>driving hours (est.)</span></div>
        <div><b class="num">${ts.parks.length}</b><span>parks & public lands</span></div>
      </div>
      <div class="actions">
        <button class="btn" data-view="map">${I.map}Trip map</button><button class="btn" data-view="itinerary">${I.cal}Itinerary</button><button class="btn" data-view="stays">${I.bed}Stays</button><button class="btn" data-view="assistant">${I.spark}Assistant</button>
      </div>
    </section>
    ${today ? `<div class="card today-card" style="margin-top:16px"><div class="eyebrow">Today · ${e(dayLabel(today))}</div><h3 style="margin:4px 0">${e(today.title)}</h3><button class="btn primary sm" data-view="today">Open today</button></div>` : ''}
    <div class="stats">
      <div class="stat"><span class="eyebrow">Nights with a hotel</span><b>${ts.chosen}/${ts.nights}</b><span class="small muted">${ts.booked} booked · ${ts.chosen - ts.booked} preferred/candidate</span><div class="meter"><i style="width:${pct}%"></i></div></div>
      <div class="stat"><span class="eyebrow">Open decisions</span><b>${ts.decisions.length}</b><span class="small muted">listed below</span></div>
      <div class="stat"><span class="eyebrow">Fast-charger gaps</span><b>${ca.gaps.length}</b><span class="small muted">over ${ca.threshold} mi apart</span></div>
      <div class="stat"><span class="eyebrow">Longest drive</span><b>${U.fmtDur(Math.max(...ts.plans.map(p => p.driveMin)))}</b><span class="small muted">Day ${ts.plans.reduce((a, p) => p.driveMin > a.driveMin ? p : a).day.n} · estimate</span></div>
    </div>
    <div class="sec-h"><h2>Sixteen days at a glance</h2><span class="sp"></span><span class="small muted"><span class="dot" style="background:var(--route-out)"></span> outbound <span class="dot" style="background:var(--route-coast);margin-left:8px"></span> coast <span class="dot" style="background:var(--route-ret);margin-left:8px"></span> return · bar height = driving</span></div>
    <div class="strip">${days.map(d => { const p = TP.planDay(s, d.id); const h = Math.min(100, p.driveMin / 600 * 100); const acc = d.accommodationId && s.accommodations[d.accommodationId]; return `<button data-act="goDay" data-id="${e(d.id)}" title="${e(dayLabel(d) + ' — ' + d.title)}"><span class="${d.holiday ? 'hol' : ''}">${U.dateParts(d.date).d}</span><span class="bar ${p.phase}"><span class="h" style="height:${100 - h}%"></span></span><span>${acc ? (acc.status === 'booked' ? '●' : '◐') : d.n < 16 ? '○' : '⌂'}</span></button>`; }).join('')}</div>
    <div class="tiny muted" style="margin-top:4px">● booked · ◐ hotel chosen, not booked · ○ no hotel yet</div>
    <div class="ov-grid" style="margin-top:18px">
      <div class="card"><div class="sec-h" style="margin-top:0"><h2>Outstanding decisions</h2></div>
        <div class="list">${ts.decisions.map(x => `<div><span class="pill warn">To do</span><span style="flex:1">${e(x.text)}</span>${x.dayId ? `<button class="btn sm ghost" data-act="goDay" data-id="${e(x.dayId)}">Open</button>` : `<button class="btn sm ghost" data-view="stays">Stays</button>`}</div>`).join('') || '<div class="muted">Nothing outstanding.</div>'}</div>
      </div>
      <div class="stack">
        <div class="card"><div class="sec-h" style="margin-top:0"><h2>Charging watch-outs</h2><span class="sp"></span><button class="btn sm ghost" data-view="charging">Details</button></div>
          <div class="list">${ca.gaps.slice().sort((a, b) => b.miles - a.miles).slice(0, 5).map(g => `<div><span class="pill bad num">${Math.round(g.miles)} mi</span><span style="flex:1" class="small">${e(g.from.label)} → ${e(g.to.label)} <span class="muted">(Day ${e(g.days.join('–'))})</span></span></div>`).join('')}</div>
          <p class="tiny muted" style="margin:8px 0 0">Gaps measure distance between known compatible fast chargers on the planned route. A gap is not a judgment that the car can’t make it — Tesla’s navigation plans the actual stops.</p></div>
        <div class="card"><div class="sec-h" style="margin-top:0"><h2>Reservations & deadlines</h2><span class="sp"></span><button class="btn sm ghost" data-view="logistics">All</button></div>
          <div class="list">${ts.deadlines.slice(0, 6).map(x => `<div><span class="pill ${x.date ? 'terra' : 'line'} num">${x.date ? e(U.fmtDate(x.date)) : 'No date'}</span><span class="small" style="flex:1">${e(x.title)}</span></div>`).join('')}</div></div>
      </div>
    </div>
    <p class="tiny muted" style="margin-top:18px">Distances and times are planning estimates from a generalized road network (Natural Earth 1:10m) with assumed average speeds. Nothing here is booked unless its status says “Booked”.</p>`;
  };

  // ------------------------------------------------------------------ ITINERARY
  V.itinerary = function () {
    const s = st(); const days = TP.sortedDays(s); const ui = TP.ui; const ts = TP.tripStats(s);
    return `<div class="split"><div class="pane" data-pane="days">
      <div class="row" style="margin-bottom:12px"><h2 class="display" style="font-size:21px;flex:1">Daily itinerary</h2><button class="btn sm ghost" data-act="expandAll">${ui.expanded.size ? 'Collapse all' : 'Expand all'}</button><button class="btn sm ghost" data-act="toggleSplitMap">${I.map}<span>Map</span></button></div>
      ${days.map(d => V.dayCard(d, ts)).join('')}
    </div><div class="mapbox${ui.hideSplitMap ? ' hide' : ''}" data-mapslot></div></div>`;
  };
  V.dayCard = function (d, ts) {
    const s = st(), p = TP.planDay(s, d.id), ui = TP.ui; const open = ui.expanded.has(d.id); const sel = ui.selDay === d.id;
    const acc = p.accommodation; const past = ts && d.date < ts.today;
    const worst = p.alerts.find(a => a.level === 'bad') || p.alerts.find(a => a.level === 'warn');
    const ds = p.dog; const color = { outbound: 'var(--route-out)', coast: 'var(--route-coast)', return: 'var(--route-ret)' }[p.phase];
    const dp = U.dateParts(d.date);
    return `<article class="daycard${sel ? ' sel' : ''}${past ? ' past' : ''}" id="day-${e(d.id)}" data-day="${e(d.id)}">
      <div class="hd" data-act="toggleDay" data-id="${e(d.id)}" role="button" tabindex="0" aria-expanded="${open}">
        <div class="num" style="border-right-color:${color}"><span>${e(dp.dow)}</span><b>${dp.d}</b><span>${e(dp.mon)}</span></div>
        <div style="min-width:0">
          <div class="row" style="gap:6px"><span class="eyebrow">Day ${d.n}</span>${d.holiday ? `<span class="pill terra">${e(d.holiday)}</span>` : ''}${d.provisional ? '<span class="pill warn">Provisional</span>' : ''}${d.flexible ? '<span class="pill info">Flexible</span>' : ''}</div>
          <h3>${e(d.title)}</h3>
          <div class="meta"><span>${I.pin}${e(p.start?.name || '?')} → ${e(pname(d.endPlaceId))}</span></div>
          <div class="meta"><span class="num">${I.road}${U.fmtMi(p.miles)}</span><span class="num">${I.clock}${U.fmtDur(p.driveMin)} drive</span><span class="num" title="Driving + charging allowance + dog breaks + meals + activities">~${U.fmtDur(p.travelMin)} total</span>${ds.n ? `<span>${I.dog}${Math.round(ds.score * 100)}% dog-friendly</span>` : ''}</div>
          <div class="meta" style="margin-top:6px">${acc ? `${V.hstatus(acc.status)} <span class="small" style="min-width:0">${e(acc.name)}</span>` : d.n < TP.sortedDays(s).length ? '<span class="pill line">No hotel yet</span>' : '<span class="pill forest">Home</span>'}</div>
          ${worst && !open ? `<div style="margin-top:6px">${V.alert(worst)}</div>` : ''}
        </div>
        <div class="r">${I[open ? 'up' : 'down']}</div>
      </div>
      ${open ? V.dayDetail(d, p) : ''}
    </article>`;
  };
  V.dayDetail = function (d, p) {
    const s = st(); const ca = TP.ui.charging(); const pd = ca.perDay[d.id] || { along: [] };
    const ptsAll = [p.start, ...p.stops.filter(x => x.included && x.place).map(x => x.place), p.end].filter(Boolean);
    const offs = tz => U.tzOffset(tz, d.date);
    const towns = Object.values(s.places).filter(x => ['town', 'hotel', 'park'].includes(x.kind)).sort((a, b) => a.name.localeCompare(b.name));
    const hotels = Object.values(s.accommodations).filter(h => h.status !== 'screened-out' && h.placeId);
    const endP = s.places[d.endPlaceId]; const R = root.TPRouting;
    hotels.sort((a, b) => R.hav(s.places[a.placeId].lng, s.places[a.placeId].lat, endP.lng, endP.lat) - R.hav(s.places[b.placeId].lng, s.places[b.placeId].lat, endP.lng, endP.lat));
    const actOpts = Object.values(s.activities).filter(a => !d.stops.some(x => x.activityId === a.id)).map(a => ({ a, dist: R.hav(s.places[a.placeId].lng, s.places[a.placeId].lat, endP.lng, endP.lat) })).sort((x, y) => x.dist - y.dist);
    const clim = s.trip.climate?.byPlace || {};
    const climFor = [p.sunAt?.id, p.sunAt?.parent, d.endPlaceId, TP.nightPlaceId(s, d)].map(k => k && clim[k] && [k, clim[k]]).find(Boolean);
    const days = TP.sortedDays(s);
    const res = Object.values(s.reservations).filter(r => (r.dayIds || []).includes(d.id));
    const och = TP.overnightCharging(s, d);
    const gapsHere = ca.gaps.filter(g => g.days.includes(d.n));
    return `<div class="bd">
      ${p.alerts.length ? `<div class="stack" style="gap:6px">${p.alerts.map(V.alert).join('')}</div>` : ''}
      <div class="row">${V.navLinks(ptsAll)}<button class="btn sm" data-act="showDayOnMap" data-id="${e(d.id)}">${I.map}Highlight on map</button></div>
      <div class="subgrid">
        <div class="mini"><h4>Overnight target</h4>
          <select class="inline" data-change="setOvernight" data-id="${e(d.id)}" aria-label="Overnight target for day ${d.n}"${dis()}>${towns.map(t => opt(t.id, t.name + (t.kind === 'hotel' ? ' (hotel)' : ''), t.id === d.endPlaceId)).join('')}</select>
          ${(d.altOvernightIds || []).length ? `<div class="small">Alternatives: ${(d.altOvernightIds || []).map(a => `<button class="btn sm ghost" data-act="swapAlt" data-id="${e(d.id)}" data-alt="${e(a)}" title="Make primary"${dis()}>${e(pname(a))} ↺</button>`).join(' ')}</div>` : '<div class="small muted">No alternatives listed.</div>'}
        </div>
        <div class="mini"><h4>Tonight’s accommodation</h4>
          <select class="inline" data-change="assignHotel" data-id="${e(d.id)}" aria-label="Hotel for day ${d.n}"${dis()}>${opt('', '— none —', !d.accommodationId)}${hotels.map(h => { const el = TP.eligibility(s, h); return opt(h.id, `${h.name} · ${el.label}`, h.id === d.accommodationId); }).join('')}</select>
          ${p.accommodation ? `<div class="row">${V.hstatus(p.accommodation.status)} ${V.elig(TP.eligibility(s, p.accommodation))}</div>` : ''}
          <div>${V.ev(och.status)}</div>
        </div>
        <div class="mini"><h4>Departure & daylight</h4>
          <label class="small">Depart <input class="inline" type="time" value="${e(d.departTime || '08:00')}" data-change="setDepart" data-id="${e(d.id)}"${dis()}></label>
          ${p.sun ? `<div class="small num">${I.sun} ${U.fmtClock(p.sun.rise)} – ${U.fmtClock(p.sun.set)} at ${e(p.sunAt?.name)} · ${U.fmtDur(p.sun.daylightMin)} daylight</div>` : ''}
          ${p.endSun && p.end?.id !== p.sunAt?.id ? `<div class="small num muted">Sunset at ${e(p.end?.name)}: ${U.fmtClock(p.endSun.set)}</div>` : ''}
        </div>
        <div class="mini"><h4>Climate (normals, not a forecast)</h4>${climFor ? `<div class="small num">High ~${climFor[1][0]}°F · Low ~${climFor[1][1]}°F <span class="muted">(${e(pname(climFor[0]))})</span></div>` : '<div class="small muted">No normals recorded.</div>'}
          <a class="small" href="${e(`https://forecast.weather.gov/MapClick.php?lat=${(p.end || p.start).lat}&lon=${(p.end || p.start).lng}`)}" target="_blank" rel="noopener">NWS forecast (live within ~7 days)</a></div>
      </div>
      <div><h4 class="eyebrow" style="margin-bottom:8px">Schedule (estimated)</h4><div class="tl">${p.timeline.map(x => V.tlItem(d, x)).join('')}</div>
        <p class="tiny muted" style="margin:4px 0 0">Includes a charging allowance of ~${U.fmtDur(p.chargeMin)} and ${U.fmtDur(p.dogBreakMin)} of dog breaks. Actual charging stops come from the Tesla’s navigation.</p></div>
      <div><div class="row" style="margin-bottom:8px"><h4 class="eyebrow" style="flex:1">Activities</h4></div>
        <div class="stack" style="gap:8px">${p.stops.map((x, i) => V.stopCard(d, x, i, days)).join('') || '<div class="empty">No activities yet — add one below.</div>'}</div>
        <form class="row" data-form="addStop" data-id="${e(d.id)}" style="margin-top:10px">
          <select class="inline" name="activityId" aria-label="Activity to add" style="max-width:100%;flex:1;min-width:0"${dis()}>${actOpts.slice(0, 80).map(x => opt(x.a.id, `${x.a.name} · ${Math.round(x.dist / 1609)} mi from ${endP.name} · ${EN.dog[x.a.dog?.status || 'unverified']}`)).join('')}</select>
          <select class="inline" name="priority" aria-label="Priority"${dis()}>${Object.entries(EN.priority).map(([k, v]) => opt(k, v, k === 'optional')).join('')}</select>
          <button class="btn sm primary" type="submit"${dis()}>${I.plus}Add</button>
        </form>
      </div>
      <div class="subgrid">
        <div class="mini"><h4>Fast charging on this route</h4>${pd.along.filter(a => TP.isFast(a.charger)).map(a => `<div class="small">${I.bolt} <a href="#" data-act="openCharger" data-id="${e(a.charger.id)}">${e(a.charger.name)}</a> <span class="muted num">· mile ${Math.round(a.alongMiles)}${a.offMiles > 2 ? ` · ${a.offMiles.toFixed(0)} mi off route` : ''}</span></div>`).join('') || '<div class="small muted">None identified within the route corridor.</div>'}
          ${gapsHere.map(g => `<div class="small" style="color:var(--bad)">Gap: ${Math.round(g.miles)} mi (${e(g.from.label)} → ${e(g.to.label)})</div>`).join('')}</div>
        <div class="mini"><h4>Overnight & backup charging</h4><div class="small">${e(och.label)}${och.type ? ' · ' + e(och.type) : ''}</div>${och.note ? `<div class="small muted">${e(och.note)}</div>` : ''}
          ${pd.along.filter(a => !TP.isFast(a.charger)).map(a => `<div class="small">${I.bolt} ${e(a.charger.name)} <span class="muted">(${e(EN.chargerKinds[a.charger.kind])}${a.charger.status === 'unconfirmed' ? ', unconfirmed' : ''})</span></div>`).join('')}</div>
        <div class="mini"><h4>Reservations & permits</h4>${res.map(r => `<div class="small"><span class="pill ${r.status === 'done' ? 'ok' : 'warn'}">${e(r.status)}</span> ${e(r.title)}</div>`).join('') || '<div class="small muted">None tracked.</div>'}</div>
      </div>
      ${V.links('days', d.id, d.links)}
      <div class="field"><span>Notes & contingencies</span><textarea data-change="setDayNotes" data-id="${e(d.id)}" rows="3"${dis()}>${e(d.notes || '')}</textarea></div>
      ${V.comments('days/' + d.id)}
    </div>`;
  };
  V.tlItem = function (d, x) {
    const cls = x.type; let body = e(x.label);
    if (x.type === 'stop') { const a = x.stop.act; body = `<b>${e(a?.name)}</b> <span class="muted num">until ${U.fmtClock(x.end)} · ${U.fmtDur(x.end - x.t)}</span><div class="row" style="gap:4px;margin-top:3px">${V.dog(a?.dog?.status)}${a?.hours ? `<span class="small muted">${e(a.hours)}</span>` : ''}</div>`; }
    if (x.type === 'drive' && x.leg?.quality !== 'routed' && x.leg?.quality !== 'local') body += ' <span class="pill line">approximate</span>';
    if (x.type === 'arrive' || x.type === 'depart') body = `<b>${e(x.label)}</b> <span class="muted small">${e(U.tzAbbr(x.tz, d.date))}</span>`;
    return `<div class="it ${cls}"><div class="tm">${x.type === 'drive' ? '' : U.fmtClock(x.t)}</div><div class="rl"><i></i></div><div class="bx">${body}</div></div>`;
  };
  V.stopCard = function (d, x, i, days) {
    const a = x.act || {}; const pr = x.prio;
    return `<div class="stopc${x.included ? '' : ' excl'}">
      <div class="top"><b><a href="#" data-act="openPlace" data-id="${e(a.placeId)}">${e(a.name || x.activityId)}</a></b>${V.prio(pr)}${V.dog(a.dog?.status)}</div>
      ${a.dog?.notes ? `<div class="small muted">${e(a.dog.notes)}</div>` : ''}
      ${a.reservation ? `<div class="small">${I.info} ${e(a.reservation)}</div>` : ''}
      <div class="ctl">
        <button class="btn sm icon ghost" data-act="stopMove" data-id="${e(d.id)}" data-stop="${e(x.id)}" data-dir="-1" aria-label="Move up"${dis()}>${I.up}</button>
        <button class="btn sm icon ghost" data-act="stopMove" data-id="${e(d.id)}" data-stop="${e(x.id)}" data-dir="1" aria-label="Move down"${dis()}>${I.down}</button>
        <select class="inline" data-change="stopPriority" data-id="${e(d.id)}" data-stop="${e(x.id)}" aria-label="Priority"${dis()}>${Object.entries(EN.priority).map(([k, v]) => opt(k, v, k === pr)).join('')}</select>
        <label class="chk small"><input type="checkbox" data-change="stopInclude" data-id="${e(d.id)}" data-stop="${e(x.id)}"${x.included ? ' checked' : ''}${dis()}> In route</label>
        <input class="inline num" type="number" min="5" step="5" style="width:70px" value="${e(x.durationMin ?? a.durationMin ?? 60)}" data-change="stopDuration" data-id="${e(d.id)}" data-stop="${e(x.id)}" aria-label="Duration minutes"${dis()}><span class="tiny muted">min</span>
        <select class="inline" data-change="stopToDay" data-id="${e(d.id)}" data-stop="${e(x.id)}" aria-label="Move to day"${dis()}>${opt('', 'Move to…', true)}${days.filter(o => o.id !== d.id).map(o => opt(o.id, `Day ${o.n} · ${U.fmtDate(o.date)}`)).join('')}</select>
        <button class="btn sm icon ghost" data-act="stopRemove" data-id="${e(d.id)}" data-stop="${e(x.id)}" aria-label="Remove"${dis()}>${I.trash}</button>
      </div></div>`;
  };
  V.links = function (c, id, links = []) {
    return `<div class="links"><h4 class="eyebrow">Saved links</h4>${links.length ? `<div class="stack" style="gap:6px;margin-top:6px">${links.map((l, i) => { const u = U.safeUrl(l.url); return `<div class="row" style="gap:6px;align-items:flex-start"><span style="flex:1;min-width:0">${u ? `<a href="${e(u)}" target="_blank" rel="noopener">${e(l.label || u)}</a>` : e(l.label)}${l.note ? `<div class="small muted">${e(l.note)}</div>` : ''}</span><button class="btn sm icon ghost" data-act="linkRemove" data-c="${e(c)}" data-id="${e(id)}" data-i="${i}" aria-label="Remove link"${dis()}>${I.trash}</button></div>`; }).join('')}</div>` : '<div class="small muted">No links saved yet.</div>'}
      <form class="row" data-form="addLink" data-c="${e(c)}" data-id="${e(id)}" style="margin-top:8px"><input class="inline" name="url" type="url" placeholder="https://…" required aria-label="Link address" style="flex:2;min-width:0"><input class="inline" name="label" placeholder="What is it?" aria-label="Link name" style="flex:1;min-width:0"><button class="btn sm" type="submit"${dis()}>${I.plus}Save link</button></form></div>`;
  };
  V.comments = function (target) {
    const cs = TP.store.commentsFor(target);
    return `<div class="comments"><h4 class="eyebrow">Comments</h4>${cs.map(c => `<div class="cmt"><div class="by">${e(TP.ui.who(c.by))} · ${e(new Date(c.at).toLocaleString())}</div>${e(c.text)}</div>`).join('')}
      <form class="row" data-form="comment" data-target="${e(target)}"><input class="inline" name="text" placeholder="Add a comment or suggestion" style="flex:1;min-width:0" aria-label="Comment"><button class="btn sm" type="submit">Post</button></form></div>`;
  };

  // ------------------------------------------------------------------ MAP VIEW
  V.mapView = function () {
    const ui = TP.ui, f = ui.filters, s = st(), days = TP.sortedDays(s);
    const MS = TP.map.KIND_STYLE;
    const lg = (k) => { const sty = MS[k]; return `<label><input type="checkbox" data-change="layer" data-k="${k}"${f.layers[k] ? ' checked' : ''}><span class="sw" style="background:${sty.c}"><svg viewBox="0 0 24 24">${TP.map.GLYPH[sty.g]}</svg></span>${e(sty.label)}</label>`; };
    return `<div class="mapview"><div data-mapslot style="position:absolute;inset:0"></div>
      <div class="maptools"><button class="btn sm" data-act="mapReset">Reset view</button><button class="btn sm" data-act="togglePanel">${I.layers}Filters</button></div>
      <aside class="panel${ui.panelClosed ? ' closed' : ''}" aria-label="Map filters">
        <div><h4>Search the trip</h4><input class="inline" type="search" placeholder="Place, activity or charger" data-input="mapSearch" value="${e(ui.mapQuery || '')}" style="width:100%" aria-label="Search">
          <div class="searchres" data-searchres>${V.searchResults(ui.mapQuery)}</div>
          <button class="btn sm ghost" data-act="newPlace" style="margin-top:4px">${I.plus}Add a new place by coordinates</button></div>
        <div><h4>Day</h4><div class="daypick"><button data-act="mapDay" data-id="" aria-pressed="${!TP.map.selectedDay}">All</button>${days.map(d => `<button data-act="mapDay" data-id="${e(d.id)}" aria-pressed="${TP.map.selectedDay === d.id}" title="${e(dayLabel(d))}">${d.n}</button>`).join('')}</div>
          <div class="row" style="margin-top:6px"><select class="inline" data-change="phase" aria-label="Trip phase">${opt('all', 'All phases', f.phase === 'all')}${opt('outbound', 'Outbound (Days 1–4)', f.phase === 'outbound')}${opt('coast', 'Coast (Days 5–8)', f.phase === 'coast')}${opt('return', 'Return (Days 9–16)', f.phase === 'return')}</select></div></div>
        <div><h4>Show</h4><div class="legend">
          <label><input type="checkbox" data-change="layer" data-k="routes"${f.layers.routes ? ' checked' : ''}><span class="ln" style="background:linear-gradient(90deg,var(--route-out) 33%,var(--route-coast) 33% 66%,var(--route-ret) 66%)"></span>Driving routes</label>
          <label><input type="checkbox" data-change="layer" data-k="gaps"${f.layers.gaps ? ' checked' : ''}><span class="ln" style="background:var(--gap);opacity:.5;height:8px"></span>Fast-charging gaps (&gt;${s.trip.settings.gapThresholdMi} mi)</label>
          <label><input type="checkbox" data-change="optional"${f.optional ? ' checked' : ''}><span class="ln" style="border:1px dashed var(--ink-3)"></span>Optional / unplanned places</label>
          <label><input type="checkbox" data-change="alts"${f.alts ? ' checked' : ''}><span class="ln" style="background:var(--m-alt)"></span>Alternative overnights</label>
          <label><input type="checkbox" data-change="tiles"${f.tiles ? ' checked' : ''}><span class="ln" style="background:var(--map-park)"></span>Online street tiles (OpenStreetMap)</label>
        </div></div>
        <div><h4>Destinations</h4><div class="legend">${['park', 'hike', 'beach', 'view', 'attraction', 'restaurant', 'town', 'overnight', 'altnight', 'hotel'].map(lg).join('')}</div></div>
        <div><h4>Charging</h4><div class="legend">${['supercharger', 'destination', 'dcfc', 'l2', 'hotelev'].map(lg).join('')}</div>
          <div class="row" style="margin-top:6px"><button class="btn sm ghost" data-act="onlyLayer" data-k="supercharger">Superchargers only</button><button class="btn sm ghost" data-act="onlyLayer" data-k="overnight-ev">Overnight charging</button><button class="btn sm ghost" data-act="allLayers">All layers</button></div></div>
        <div><h4>Filter activities</h4><div class="row"><select class="inline" data-change="dogFilter" aria-label="Dog access">${opt('any', 'Any dog access', f.dog === 'any')}${Object.entries(EN.dog).map(([k, v]) => opt(k, v, f.dog === k)).join('')}</select>
          <select class="inline" data-change="catFilter" aria-label="Activity type">${opt('any', 'Any activity type', f.category === 'any')}${Object.entries(EN.categories).map(([k, v]) => opt(k, v, f.category === k)).join('')}</select></div></div>
        <p class="tiny muted" style="margin:0">Dashed route ends are approximate access roads. Dashed-outline pins are optional or not yet on a day. Pins marked “approx.” in their card are area-level positions.</p>
      </aside></div>`;
  };
  V.searchResults = function (q) {
    if (!q || q.length < 2) return ''; const s = st(); q = q.toLowerCase();
    const hits = [...Object.values(s.places).filter(p => p.name.toLowerCase().includes(q)).map(p => ({ t: 'place', id: p.id, name: p.name, sub: p.kind })),
      ...Object.values(s.activities).filter(a => a.name.toLowerCase().includes(q)).map(a => ({ t: 'place', id: a.placeId, name: a.name, sub: 'activity' })),
      ...Object.values(s.chargers).filter(c => c.name.toLowerCase().includes(q)).map(c => ({ t: 'charger', id: c.id, name: c.name, sub: 'charger' }))].slice(0, 12);
    return hits.map(h => `<button data-act="${h.t === 'charger' ? 'openCharger' : 'openPlace'}" data-id="${e(h.id)}">${I.pin}<span style="flex:1">${e(h.name)}</span><span class="tiny muted">${e(h.sub)}</span></button>`).join('') || '<div class="small muted">No matches in this trip. Add it by coordinates, or ask the assistant to research it.</div>';
  };

  // ------------------------------------------------------------------ PLACE / CHARGER DRAWERS
  V.placeDrawer = function (id) {
    const s = st(), p = s.places[id]; if (!p) return '';
    const acts = Object.values(s.activities).filter(a => a.placeId === id || s.places[a.placeId]?.parent === id);
    const days = TP.sortedDays(s).filter(d => d.endPlaceId === id || TP.nightPlaceId(s, d) === id || d.stops.some(x => acts.some(a => a.id === x.activityId)) || (d.altOvernightIds || []).includes(id));
    const hotel = Object.values(s.accommodations).find(h => h.placeId === id);
    const parent = p.parent && s.places[p.parent];
    const ed = TP.ui.editing === 'place:' + id;
    return `<div class="dh"><div style="flex:1;min-width:0"><div class="eyebrow">${e({ park: 'Park / public land', hike: 'Hike / trailhead', beach: 'Beach', view: 'Viewpoint', attraction: 'Attraction', restaurant: 'Restaurant', town: 'Town', hotel: 'Accommodation' }[p.kind] || p.kind)}${p.optional ? ' · optional' : ''}</div><h2>${e(p.name)}</h2></div><button class="btn icon ghost" data-act="closeDrawer" aria-label="Close">${I.x}</button></div>
    <div class="db">
      <div class="postcard"><canvas data-art="${e(p.kind)}" data-seed="${e(p.id)}" aria-hidden="true"></canvas><span>${e((p.state || '') + ' · ILLUSTRATION')}</span></div>
      ${p.desc ? `<p style="margin:0">${e(p.desc)}</p>` : ''}
      <dl class="kv">
        ${parent ? `<dt>Within</dt><dd><a href="#" data-act="openPlace" data-id="${e(parent.id)}">${e(parent.name)}</a></dd>` : ''}
        <dt>Itinerary</dt><dd>${days.map(d => `<a href="#" data-act="goDay" data-id="${e(d.id)}">${e(dayLabel(d))}</a>${(d.altOvernightIds || []).includes(id) ? ' (alternative)' : ''}`).join(', ') || 'Not on a day yet'}</dd>
        ${p.address ? `<dt>Address</dt><dd>${e(p.address)}</dd>` : ''}
        <dt>Coordinates</dt><dd class="mono">${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}${p.coord === 'approx' ? ' <span class="pill warn">approx.</span>' : ''}</dd>
        ${p.agency ? `<dt>Managed by</dt><dd>${e(p.agency)}</dd>` : ''}
        ${p.website ? `<dt>Website</dt><dd><a href="${e(U.safeUrl(p.website))}" target="_blank" rel="noopener">${e(p.website.replace(/^https:\/\//, ''))}</a></dd>` : ''}
        <dt>Time zone</dt><dd>${e(p.tz || '—')}</dd>
      </dl>
      <div class="row">${V.navLinks([p])}<button class="btn sm" data-act="focusPlace" data-id="${e(p.id)}">${I.map}Show on map</button></div>
      ${V.links('places', p.id, p.links)}
      ${hotel ? `<div class="card" style="padding:12px"><div class="row"><b style="flex:1">${e(hotel.name)}</b>${V.hstatus(hotel.status)}</div><div class="row" style="margin-top:6px">${V.elig(TP.eligibility(s, hotel))}${V.ev(hotel.ev?.status)}</div><button class="btn sm ghost" data-act="openHotel" data-id="${e(hotel.id)}" style="margin-top:6px">Open in Stays</button></div>` : ''}
      ${acts.map(a => V.actDetail(a)).join('')}
      <form class="card stack" data-form="addToDay" data-place="${e(id)}" style="padding:12px;gap:8px"><b>Add to the itinerary</b>
        <div class="row"><select class="inline" name="activityId" aria-label="Activity">${acts.map(a => opt(a.id, a.name)).join('')}${opt('__new', acts.length ? 'New activity here…' : `Visit ${p.name}`)}</select>
        <select class="inline" name="dayId" aria-label="Day">${TP.sortedDays(s).map(d => opt(d.id, dayLabel(d), TP.ui.selDay === d.id)).join('')}</select>
        <select class="inline" name="priority" aria-label="Priority">${Object.entries(EN.priority).map(([k, v]) => opt(k, v, k === 'optional')).join('')}</select>
        <button class="btn sm primary" type="submit"${dis()}>${I.plus}Add</button></div></form>
      <details${ed ? ' open' : ''}><summary class="btn sm ghost">${I.edit}Edit place details</summary>
        <form class="stack" data-form="editPlace" data-id="${e(id)}" style="margin-top:10px">
          <div class="fgrid"><label class="field">Name<input name="name" value="${e(p.name)}" required></label><label class="field">Kind<select name="kind">${EN.placeKinds.map(k => opt(k, k, k === p.kind)).join('')}</select></label>
          <label class="field">Latitude<input name="lat" type="number" step="0.0001" value="${p.lat}"></label><label class="field">Longitude<input name="lng" type="number" step="0.0001" value="${p.lng}"></label>
          <label class="field">Address<input name="address" value="${e(p.address || '')}"></label><label class="field">Website (https)<input name="website" value="${e(p.website || '')}"></label></div>
          <label class="field">Description<textarea name="desc">${e(p.desc || '')}</textarea></label>
          <label class="chk"><input type="checkbox" name="approx"${p.coord === 'approx' ? ' checked' : ''}> Coordinates are approximate</label>
          <div class="row"><button class="btn sm primary" type="submit"${dis()}>Save</button><button class="btn sm" type="button" data-act="askAI" data-q="${e(`Research ${p.name} (${p.id}) and propose updates: verify dog policy, hours (including holidays near the date we visit), fees, reservations, and sources.`)}">${I.spark}Ask the assistant to update</button></div>
        </form></details>
      ${V.comments('places/' + id)}
    </div>`;
  };
  V.actDetail = function (a) {
    const h = a.hike;
    return `<section class="card stack" style="padding:12px;gap:8px">
      <div class="row"><b style="flex:1;min-width:0">${e(a.name)}</b>${V.prio(a.priority)}</div>
      <div class="row">${V.dog(a.dog?.status, true)}${V.verify(a.verify)}<span class="pill line">${e(EN.categories[a.category] || a.category)}</span></div>
      ${a.desc ? `<div class="small">${e(a.desc)}</div>` : ''}
      <dl class="kv">
        ${a.dog?.notes ? `<dt>Dogs</dt><dd>${e(a.dog.notes)}</dd>` : ''}${a.dog?.leash ? `<dt>Leash</dt><dd>${e(a.dog.leash)}</dd>` : ''}${a.dog?.offLeash ? `<dt>Off-leash</dt><dd>${e(a.dog.offLeash)}</dd>` : ''}${a.dog?.buildings ? `<dt>Buildings</dt><dd>${e(a.dog.buildings)}</dd>` : ''}
        <dt>Duration</dt><dd>${U.fmtDur(a.durationMin)}</dd>${a.hours ? `<dt>Hours</dt><dd>${e(a.hours)}</dd>` : '<dt>Hours</dt><dd class="muted">Not verified</dd>'}
        ${a.fee ? `<dt>Fee</dt><dd>${e(a.fee)}</dd>` : ''}${a.reservation ? `<dt>Reservations</dt><dd>${e(a.reservation)}</dd>` : ''}${a.seasonal ? `<dt>Seasonal</dt><dd>${e(a.seasonal)}</dd>` : ''}
        ${h ? `<dt>Hike</dt><dd class="num">${h.distanceMi} mi · ${h.gainFt} ft gain · ${e(h.difficulty)} · ~${h.timeH} h · ${e(h.type)}</dd><dt>Surface</dt><dd>${e(h.surface)}</dd><dt>Winter</dt><dd>${e(h.winter)}</dd><dt>Safety</dt><dd>${e(h.safety)}</dd>` : ''}
      </dl>${V.sources(a.sources)}</section>`;
  };
  V.chargerDrawer = function (id) {
    const s = st(), c = s.chargers[id]; if (!c) return '';
    const ca = TP.ui.charging(); const days = TP.sortedDays(s).filter(d => ca.perDay[d.id]?.along.some(a => a.charger.id === id));
    const compat = c.kind === 'supercharger' ? 'Native for Tesla.' : c.kind === 'destination' ? 'Tesla connector, Level 2.' : c.connector || 'Check connector type and adapter.';
    return `<div class="dh"><div style="flex:1;min-width:0"><div class="eyebrow">${e(EN.chargerKinds[c.kind])}</div><h2>${e(c.name)}</h2></div><button class="btn icon ghost" data-act="closeDrawer" aria-label="Close">${I.x}</button></div>
    <div class="db"><div class="row">${V.verify(c.verify)}${c.status === 'unconfirmed' ? '<span class="pill warn">Unconfirmed — not counted in gap analysis</span>' : '<span class="pill ok">Listed open</span>'}</div>
      <dl class="kv"><dt>Network</dt><dd>${e(c.network || '—')}</dd><dt>Address</dt><dd>${e(c.address || 'TBD')}</dd><dt>Coordinates</dt><dd class="mono">${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}${c.coord === 'approx' ? ' <span class="pill warn">approx. (town level)</span>' : ''}</dd>
        <dt>Stalls / ports</dt><dd class="num">${c.stalls ?? '—'}</dd><dt>Max power</dt><dd class="num">${c.kw ? c.kw + ' kW' : '—'}</dd><dt>Hours</dt><dd>${e(c.hours || '—')}</dd><dt>Access</dt><dd>${e(c.access || (c.kind === 'supercharger' ? 'Public' : '—'))}</dd>
        <dt>Compatibility</dt><dd>${e(compat)}</dd>${c.overnight ? '<dt>Overnight</dt><dd>Suitable for overnight charging (guests)</dd>' : ''}${c.fees ? `<dt>Fees</dt><dd>${e(c.fees)}</dd>` : ''}
        <dt>On days</dt><dd>${days.map(d => `<a href="#" data-act="goDay" data-id="${e(d.id)}">Day ${d.n}</a>`).join(', ') || 'Not near the planned route'}</dd>${c.note ? `<dt>Note</dt><dd>${e(c.note)}</dd>` : ''}</dl>
      <div class="row">${V.navLinks([c])}<button class="btn sm" data-act="focusCharger" data-id="${e(c.id)}">${I.map}Show on map</button></div>
      ${V.sources([c.source].filter(Boolean))}
      <p class="tiny muted">Live stall availability, pricing and outages: check the Tesla app before relying on this site.</p>
      ${V.comments('chargers/' + id)}</div>`;
  };

  // ------------------------------------------------------------------ STAYS
  V.hotelCost = function (h, nights) {
    const c = h.costs || {}; if (!nights) return { total: null };
    const n = v => (typeof v === 'number' && isFinite(v)) ? v : null;
    const rate = n(c.rate); if (rate == null && !n(c.points)) return { total: null, note: 'Rate TBD' };
    const room = (rate || 0) * nights; const tax = room * (n(c.taxRate) || 0) / 100; const park = (n(c.parkingNight) || 0) * nights; const resort = (n(c.resortNight) || 0) * nights; const pet = n(c.petStay) ?? n(h.costs?.petPerStay) ?? 0;
    return { total: room + tax + park + resort + pet, room, tax, park, resort, pet, points: n(c.points) ? c.points * nights : null, status: c.status };
  };
  V.stays = function () {
    const s = st(), ui = TP.ui, f = ui.stayFilter; const days = TP.sortedDays(s).filter(d => d.n < TP.sortedDays(s).length);
    const hs = Object.values(s.accommodations);
    const nightsOf = h => days.filter(d => d.accommodationId === h.id);
    let list = hs.filter(h => h.status !== 'screened-out');
    if (f.eligible) list = list.filter(h => ['eligible', 'likely'].includes(TP.eligibility(s, h).level));
    if (f.ev) list = list.filter(h => ['onsite', 'restricted'].includes(h.ev?.status));
    if (f.assigned) list = list.filter(h => nightsOf(h).length);
    const screened = hs.filter(h => h.status === 'screened-out');
    return `<div class="sec-h" style="margin-top:0"><h2>Night-by-night tracker</h2><span class="sp"></span><span class="small muted">${days.filter(d => s.accommodations[d.accommodationId]?.status === 'booked').length} of ${days.length} nights booked</span></div>
    <div class="card scroll-x" style="padding:0"><table class="t"><thead><tr><th>Night</th><th>Overnight target</th><th>Accommodation</th><th>Status</th><th>Dogs (3 × 35 lb+)</th><th>Overnight EV</th><th>Est. cost</th><th></th></tr></thead><tbody>
    ${days.map(d => { const h = d.accommodationId && s.accommodations[d.accommodationId]; const el = h && TP.eligibility(s, h); const c = h && V.hotelCost(h, 1);
      return `<tr><td class="n"><b>${d.n}</b> <span class="muted">${e(U.fmtDate(d.date))}</span></td><td>${e(pname(d.endPlaceId))}${(d.altOvernightIds || []).length ? `<div class="tiny muted">alt: ${e(d.altOvernightIds.map(pname).join(', '))}</div>` : ''}</td>
        <td>${h ? `<a href="#" data-act="openHotel" data-id="${e(h.id)}">${e(h.name)}</a>` : '<span class="muted">—</span>'}</td>
        <td>${h ? `<select class="inline" data-change="hotelStatus" data-id="${e(h.id)}" aria-label="Status"${dis()}>${Object.entries(EN.hotelStatus).filter(([k]) => k !== 'screened-out').map(([k, v]) => opt(k, v, k === h.status)).join('')}</select>` : V.hstatus('research')}</td>
        <td>${h ? V.elig(el) : '—'}</td><td>${V.ev(h ? h.ev?.status : 'none-assigned')}</td><td class="n">${c?.total != null ? U.money(c.total) + '/night' : '<span class="muted">TBD</span>'}</td>
        <td><button class="btn sm ghost" data-act="compareNight" data-id="${e(d.id)}">Compare</button></td></tr>`; }).join('')}
    </tbody></table></div>
    ${ui.compareDay ? V.compareNight(ui.compareDay) : ''}
    <div class="sec-h"><h2>Accommodations</h2><span class="sp"></span>
      <div class="filters" style="margin:0"><button class="chip" data-act="stayFilter" data-k="eligible" aria-pressed="${!!f.eligible}">Meets dog requirements</button><button class="chip" data-act="stayFilter" data-k="ev" aria-pressed="${!!f.ev}">${I.bolt} Overnight charging</button><button class="chip" data-act="stayFilter" data-k="assigned" aria-pressed="${!!f.assigned}">Assigned to a night</button></div></div>
    <div class="hotels">${list.map(h => V.hotelCard(h, nightsOf(h))).join('') || '<div class="empty">No accommodations match these filters.</div>'}</div>
    <div class="sec-h"><h2>Add an accommodation</h2></div>${V.addHotelForm()}
    <details style="margin-top:20px"><summary class="btn sm ghost">Screened out (${screened.length}) — fail the 3-dog / 35 lb rule</summary>
      <div class="card scroll-x" style="margin-top:10px;padding:0"><table class="t"><thead><tr><th>Property</th><th>Town</th><th>Reason</th><th>Source</th></tr></thead><tbody>${screened.map(h => `<tr><td>${e(h.name)}</td><td>${e(h.town || '')}</td><td>${e(h.screenReason)}</td><td>${h.sources?.[0] ? `<a href="${e(U.safeUrl(h.sources[0].url))}" target="_blank" rel="noopener">${e(h.sources[0].kind)}</a>` : ''}</td></tr>`).join('')}</tbody></table></div></details>`;
  };
  V.hotelCard = function (h, nights) {
    const s = st(), el = TP.eligibility(s, h), p = h.placeId && s.places[h.placeId], c = h.costs || {}, pets = h.pets || {}; const cost = V.hotelCost(h, nights.length);
    return `<article class="card hcard" id="hotel-${e(h.id)}"><div class="h"><div><div class="eyebrow">${e(h.brand || '')}${h.loyalty && h.loyalty !== 'None' ? ' · ' + e(h.loyalty) : ''}</div><h3>${e(h.name)}</h3><div class="small muted">${e(p?.address || p?.name || '')}</div></div>${V.hstatus(h.status)}</div>
      <div class="row">${V.elig(el)}${V.ev(h.ev?.status)}${V.verify(pets.verify)}</div>
      <div class="small">${e(pets.maxDogsNote || el.reasons.join('; '))}</div>
      <dl class="kv"><dt>Nights</dt><dd>${nights.map(d => `<a href="#" data-act="goDay" data-id="${e(d.id)}">${e(U.fmtDate(d.date))}</a>`).join(', ') || 'Not assigned'}</dd>
        <dt>Max dogs</dt><dd>${e(pets.maxDogs == null ? 'Not stated' : pets.maxDogs === 'no-limit' ? 'No stated limit' : pets.maxDogs === 'conflict' ? 'Conflicting' : pets.maxDogs)}</dd><dt>Per-dog limit</dt><dd>${e(pets.perDogLb == null ? 'Not stated' : pets.perDogLb === 'none' ? 'None' : pets.perDogLb + ' lb')}</dd>
        <dt>Combined limit</dt><dd>${e(pets.combinedLb == null ? 'Not stated' : pets.combinedLb === 'none' ? 'None' : pets.combinedLb + ' lb')}</dd><dt>Unattended pets</dt><dd>${e(pets.unattended || 'Unverified')}</dd>
        ${pets.relief ? `<dt>Pet relief</dt><dd>${e(pets.relief)}</dd>` : ''}<dt>EV</dt><dd>${e([h.ev?.type, h.ev?.note].filter(Boolean).join(' — ') || 'Unverified')}</dd>
        <dt>Room rate</dt><dd class="num">${typeof c.rate === 'number' ? U.money(c.rate) + '/night' : 'TBD'}${c.status && c.status !== 'unknown' ? ` (${e(c.status)})` : ''}</dd>
        ${c.pet ? `<dt>Pet fee</dt><dd>${e(c.pet)}</dd>` : ''}${c.resort ? `<dt>Resort fee</dt><dd>${e(c.resort)}</dd>` : ''}
        <dt>Est. total</dt><dd class="num">${cost.total != null ? U.money(cost.total) + ` for ${nights.length} night(s)` : 'Needs a room rate'}</dd>
        <dt>Cancel by</dt><dd>${e(h.cancelBy ? U.fmtDate(h.cancelBy) : 'TBD')}</dd>${h.phone ? `<dt>Phone</dt><dd><span class="mono">${e(h.phone)}</span> <button class="btn sm ghost" data-act="copy" data-text="${e(h.phone)}">${I.copy}</button></dd>` : ''}
        ${h.website ? `<dt>Website</dt><dd><a href="${e(U.safeUrl(h.website))}" target="_blank" rel="noopener">${e(h.website.replace(/^https:\/\//, '').slice(0, 60))}</a></dd>` : ''}</dl>
      ${h.notes ? `<div class="small">${e(h.notes)}</div>` : ''}
      <details><summary class="small muted" style="cursor:pointer">Sources</summary>${V.sources(h.sources)}</details>
      <details><summary class="btn sm ghost">${I.edit}Edit</summary>${V.hotelForm(h)}</details>
      ${V.comments('accommodations/' + h.id)}</article>`;
  };
  V.hotelForm = function (h) {
    const c = h.costs || {}, p = h.pets || {}, ev = h.ev || {};
    const md = p.maxDogs == null ? '' : p.maxDogs; const pl = p.perDogLb == null ? '' : p.perDogLb; const cl = p.combinedLb == null ? '' : p.combinedLb;
    return `<form class="stack" data-form="editHotel" data-id="${e(h.id)}" style="margin-top:10px;gap:10px">
      <div class="fgrid"><label class="field">Status<select name="status">${Object.entries(EN.hotelStatus).map(([k, v]) => opt(k, v, k === h.status)).join('')}</select></label>
        <label class="field">Nightly rate ($)<input name="rate" type="number" min="0" step="1" value="${e(c.rate ?? '')}"></label><label class="field">Tax (%)<input name="taxRate" type="number" min="0" step="0.1" value="${e(c.taxRate ?? '')}"></label>
        <label class="field">Parking ($/night)<input name="parkingNight" type="number" min="0" value="${e(c.parkingNight ?? '')}"></label><label class="field">Resort fee ($/night)<input name="resortNight" type="number" min="0" value="${e(c.resortNight ?? '')}"></label>
        <label class="field">Pet fee ($/stay)<input name="petStay" type="number" min="0" value="${e(c.petStay ?? c.petPerStay ?? '')}"></label><label class="field">Points per night<input name="points" type="number" min="0" value="${e(c.points ?? '')}"></label>
        <label class="field">Cost status<select name="costStatus">${opt('unknown', 'Unknown', !c.status || c.status === 'unknown')}${Object.entries(EN.costStatus).map(([k, v]) => opt(k, v, k === c.status)).join('')}</select></label>
        <label class="field">Cancel by<input name="cancelBy" type="date" value="${e(h.cancelBy || '')}"></label><label class="field">Phone<input name="phone" value="${e(h.phone || '')}"></label><label class="field">Confirmation # (yours)<input name="confirmation" value="${e(h.confirmation || '')}"></label></div>
      <div class="fgrid"><label class="field">Max dogs (number, "no-limit", blank = not stated)<input name="maxDogs" value="${e(md)}"></label><label class="field">Per-dog lb limit ("none" or number)<input name="perDogLb" value="${e(pl)}"></label><label class="field">Combined lb limit<input name="combinedLb" value="${e(cl)}"></label>
        <label class="field">Unattended pets<input name="unattended" value="${e(p.unattended || '')}"></label><label class="field">Policy verification<select name="verify">${Object.entries(EN.verify).map(([k, v]) => opt(k, v, k === p.verify)).join('')}</select></label>
        <label class="field">Overnight EV<select name="evStatus">${Object.entries(EN.ev).map(([k, v]) => opt(k, v, k === (ev.status || 'unverified'))).join('')}</select></label><label class="field">Charger type & speed<input name="evType" value="${e(ev.type || '')}"></label></div>
      <label class="field">Policy notes<textarea name="maxDogsNote">${e(p.maxDogsNote || '')}</textarea></label><label class="field">Personal notes<textarea name="notes">${e(h.notes || '')}</textarea></label>
      <label class="field">Add a source link (https)<input name="srcUrl" placeholder="https://…"></label>
      <div class="row"><button class="btn sm primary" type="submit"${dis()}>Save</button><span class="tiny muted">Saving re-runs the 3-dog / 35 lb check.</span></div></form>`;
  };
  V.addHotelForm = function () {
    const s = st(); const towns = Object.values(s.places).filter(p => p.kind === 'town').sort((a, b) => a.name.localeCompare(b.name));
    return `<form class="card stack" data-form="addHotel" style="gap:10px"><div class="fgrid">
      <label class="field">Property name<input name="name" required></label><label class="field">Near town<select name="town">${towns.map(t => opt(t.id, t.name)).join('')}</select></label>
      <label class="field">Latitude (optional)<input name="lat" type="number" step="0.0001"></label><label class="field">Longitude (optional)<input name="lng" type="number" step="0.0001"></label>
      <label class="field">Brand<input name="brand"></label><label class="field">Loyalty program<select name="loyalty">${['Marriott Bonvoy', 'World of Hyatt', 'Hilton Honors', 'IHG One Rewards', 'None', 'Other'].map(x => opt(x, x)).join('')}</select></label>
      <label class="field">Website (https)<input name="website"></label><label class="field">Assign to night<select name="dayId">${opt('', '— not yet —')}${TP.sortedDays(s).slice(0, -1).map(d => opt(d.id, dayLabel(d))).join('')}</select></label></div>
      <div class="row"><button class="btn sm primary" type="submit"${dis()}>${I.plus}Add as “Pet policy verification needed”</button><span class="tiny muted">Without coordinates the town position is used (marked approximate).</span></div></form>`;
  };
  V.compareNight = function (dayId) {
    const s = st(), d = s.days[dayId]; if (!d) return ''; const R = root.TPRouting; const endP = s.places[d.endPlaceId];
    const near = Object.values(s.accommodations).filter(h => h.status !== 'screened-out' && h.placeId && R.hav(s.places[h.placeId].lng, s.places[h.placeId].lat, endP.lng, endP.lat) < 60000);
    const alts = (d.altOvernightIds || []).flatMap(a => Object.values(s.accommodations).filter(h => h.placeId && h.status !== 'screened-out' && R.hav(s.places[h.placeId].lng, s.places[h.placeId].lat, s.places[a].lng, s.places[a].lat) < 40000));
    const ids = [...new Set([d.accommodationId, ...(d.candidateHotelIds || []), ...near.map(h => h.id), ...alts.map(h => h.id)].filter(Boolean))];
    return `<div class="card" style="margin-top:14px"><div class="row"><h3 style="flex:1">Compare options for Day ${d.n} · ${e(U.fmtDate(d.date))} (${e(endP.name)})</h3><button class="btn sm ghost" data-act="compareNight" data-id="">Close</button></div>
      <div class="compare" style="margin-top:10px">${ids.map(id => { const h = s.accommodations[id]; const el = TP.eligibility(s, h); const c = V.hotelCost(h, 1); return `<div class="mini"><b>${e(h.name)}</b><div class="small muted">${e(pname(h.placeId))}</div><div class="row">${V.elig(el)}${V.ev(h.ev?.status)}</div><div class="small num">Per night: ${c.total != null ? U.money(c.total) + ' incl. fees' : 'rate TBD'}</div><div class="small">${e((h.pets?.maxDogsNote || '').slice(0, 160))}</div>
        ${id === d.accommodationId ? '<span class="pill forest">Assigned</span>' : `<button class="btn sm" data-act="assignHotelBtn" data-id="${e(d.id)}" data-h="${e(id)}"${dis()}>Assign to this night</button>`}</div>`; }).join('') || '<div class="empty">No candidates near this overnight yet. Add one below or ask the assistant.</div>'}</div>
      <div class="row" style="margin-top:10px"><button class="btn sm" data-act="askAI" data-q="${e(`Find accommodations near ${endP.name} for the night of ${U.fmtDate(d.date, true)} (day ${d.id}) that accept three dogs over 35 lb in one room, ideally with overnight EV charging. Propose them as accommodations with status pet-verify and cite sources; do not invent policies.`)}">${I.spark}Ask the assistant to research</button></div></div>`;
  };

  // ------------------------------------------------------------------ ACTIVITIES
  V.activities = function () {
    const s = st(), f = TP.ui.actFilter; const days = TP.sortedDays(s);
    const planned = new Map(); days.forEach(d => d.stops.forEach(x => planned.set(x.activityId, d)));
    let list = Object.values(s.activities);
    const q = (f.q || '').toLowerCase();
    if (q) list = list.filter(a => (a.name + ' ' + (s.places[a.placeId]?.name || '') + ' ' + (a.desc || '')).toLowerCase().includes(q));
    if (f.cat) list = list.filter(a => a.category === f.cat); if (f.dog) list = list.filter(a => (a.dog?.status || 'unverified') === f.dog);
    if (f.prio) list = list.filter(a => a.priority === f.prio); if (f.plan === 'planned') list = list.filter(a => planned.has(a.id)); if (f.plan === 'unplanned') list = list.filter(a => !planned.has(a.id));
    if (f.diff) list = list.filter(a => a.hike && a.hike.difficulty.toLowerCase().startsWith(f.diff)); if (f.maxDur) list = list.filter(a => (a.durationMin || 0) <= +f.maxDur); if (f.maxDist) list = list.filter(a => a.hike && a.hike.distanceMi <= +f.maxDist);
    if (f.state) list = list.filter(a => s.places[a.placeId]?.state === f.state);
    list.sort((a, b) => (planned.get(a.id)?.n ?? 99) - (planned.get(b.id)?.n ?? 99) || a.name.localeCompare(b.name));
    const states = [...new Set(Object.values(s.places).map(p => p.state))].sort();
    return `<div class="sec-h" style="margin-top:0"><h2>Activity & hiking library</h2><span class="sp"></span><span class="small muted">${list.length} of ${Object.keys(s.activities).length}</span></div>
    <form class="filters" data-form="actFilter" onsubmit="return false">
      <input class="inline" type="search" name="q" placeholder="Search" value="${e(f.q || '')}" data-input="actQ" aria-label="Search activities">
      <select class="inline" data-change="actF" data-k="state" aria-label="State">${opt('', 'Any state')}${states.map(x => opt(x, x, f.state === x)).join('')}</select>
      <select class="inline" data-change="actF" data-k="cat" aria-label="Type">${opt('', 'Any type')}${Object.entries(EN.categories).map(([k, v]) => opt(k, v, f.cat === k)).join('')}</select>
      <select class="inline" data-change="actF" data-k="dog" aria-label="Dogs">${opt('', 'Any dog access')}${Object.entries(EN.dog).map(([k, v]) => opt(k, v, f.dog === k)).join('')}</select>
      <select class="inline" data-change="actF" data-k="prio" aria-label="Priority">${opt('', 'Any priority')}${Object.entries(EN.priority).map(([k, v]) => opt(k, v, f.prio === k)).join('')}</select>
      <select class="inline" data-change="actF" data-k="plan" aria-label="Planned">${opt('', 'Planned + optional')}${opt('planned', 'On a day', f.plan === 'planned')}${opt('unplanned', 'Not on a day', f.plan === 'unplanned')}</select>
      <select class="inline" data-change="actF" data-k="diff" aria-label="Difficulty">${opt('', 'Any difficulty')}${['easy', 'moderate', 'strenuous'].map(x => opt(x, x[0].toUpperCase() + x.slice(1), f.diff === x)).join('')}</select>
      <select class="inline" data-change="actF" data-k="maxDur" aria-label="Duration">${opt('', 'Any duration')}${[30, 60, 120, 180].map(x => opt(x, '≤ ' + U.fmtDur(x), +f.maxDur === x)).join('')}</select>
      <select class="inline" data-change="actF" data-k="maxDist" aria-label="Hike distance">${opt('', 'Any hike length')}${[1, 3, 5].map(x => opt(x, '≤ ' + x + ' mi', +f.maxDist === x)).join('')}</select>
    </form>
    <div class="acts">${list.map(a => { const pl = s.places[a.placeId]; const d = planned.get(a.id); return `<article class="card acard"><div class="top"><div><div class="eyebrow">${e(EN.categories[a.category] || a.category)} · ${e(pl?.state || '')}</div><h3><a href="#" data-act="openPlace" data-id="${e(a.placeId)}">${e(a.name)}</a></h3><div class="small muted">${e(pl?.name || '')}</div></div>${V.prio(a.priority)}</div>
      <div class="row">${V.dog(a.dog?.status, true)}${V.verify(a.verify)}${d ? `<a class="pill forest" href="#" data-act="goDay" data-id="${e(d.id)}">Day ${d.n}</a>` : '<span class="pill line">Not on a day</span>'}</div>
      ${a.hike ? `<div class="hikeline num"><span>${a.hike.distanceMi} mi</span><span>${a.hike.gainFt} ft</span><span>${e(a.hike.difficulty)}</span><span>~${a.hike.timeH} h</span></div>` : `<div class="hikeline"><span>${U.fmtDur(a.durationMin)}</span></div>`}
      ${a.dog?.notes ? `<div class="small">${e(a.dog.notes)}</div>` : ''}
      <form class="row" data-form="libAdd" data-act-id="${e(a.id)}"><select class="inline" name="dayId" aria-label="Day">${days.map(x => opt(x.id, `Day ${x.n} · ${U.fmtDate(x.date)}`)).join('')}</select><button class="btn sm" type="submit"${dis()}>${I.plus}Add to day</button></form></article>`; }).join('') || '<div class="empty">No activities match.</div>'}</div>
    <div class="sec-h"><h2>Add an activity</h2></div>
    <form class="card stack" data-form="newActivity" style="gap:10px"><div class="fgrid">
      <label class="field">Name<input name="name" required></label><label class="field">Place<select name="placeId">${Object.values(s.places).sort((a, b) => a.name.localeCompare(b.name)).map(p => opt(p.id, p.name)).join('')}</select></label>
      <label class="field">Type<select name="category">${Object.entries(EN.categories).map(([k, v]) => opt(k, v)).join('')}</select></label><label class="field">Priority<select name="priority">${Object.entries(EN.priority).map(([k, v]) => opt(k, v, k === 'optional')).join('')}</select></label>
      <label class="field">Duration (min)<input name="durationMin" type="number" min="5" value="60"></label><label class="field">Dogs<select name="dog">${Object.entries(EN.dog).map(([k, v]) => opt(k, v, k === 'unverified')).join('')}</select></label>
      <label class="field">Hike distance (mi, optional)<input name="distanceMi" type="number" step="0.1"></label><label class="field">Elevation gain (ft)<input name="gainFt" type="number"></label>
      <label class="field">Difficulty<select name="difficulty">${opt('', '—')}${['Easy', 'Moderate', 'Strenuous'].map(x => opt(x, x)).join('')}</select></label><label class="field">Source link (https)<input name="srcUrl"></label></div>
      <label class="field">Dog notes / restrictions<textarea name="dogNotes"></textarea></label>
      <div class="row"><button class="btn sm primary" type="submit"${dis()}>${I.plus}Add to library</button><span class="tiny muted">Need a place that isn’t listed? Add it on the map first.</span></div></form>`;
  };

  // ------------------------------------------------------------------ CHARGING
  V.charging = function () {
    const s = st(), ca = TP.ui.charging(), days = TP.sortedDays(s), S = s.trip.settings;
    const chs = Object.values(s.chargers); const tot = ca.totalMiles || 1;
    const fastPts = []; days.forEach(d => (ca.perDay[d.id]?.along || []).filter(a => TP.isFast(a.charger)).forEach(a => fastPts.push(ca.perDay[d.id].offset + a.alongMiles)));
    return `<div class="sec-h" style="margin-top:0"><h2>Charging infrastructure</h2></div>
    <p class="small muted" style="max-width:75ch;margin-top:0">This view shows where compatible charging exists along the planned route, where fast chargers are far apart, and where you can charge overnight. It doesn’t replace Tesla’s trip planner: battery levels, charge durations and the actual stops come from the car.</p>
    <div class="card"><div class="row"><b style="flex:1">Fast-charger spacing along the whole route</b>
      <label class="small">Flag gaps over <input class="inline num" type="number" min="40" max="400" step="10" value="${S.gapThresholdMi}" data-change="gapThreshold" style="width:76px"${dis()}> mi</label>
      <label class="small">Route corridor <input class="inline num" type="number" min="2" max="40" step="1" value="${S.routeCorridorMi}" data-change="corridor" style="width:64px"${dis()}> mi</label></div>
      <div class="gapbar" role="img" aria-label="Trip mileage with fast chargers and gaps">${days.map(d => `<span class="dl" style="left:${(ca.perDay[d.id]?.offset || 0) / tot * 100}%"></span>`).join('')}${ca.gaps.map(g => `<b style="left:${g.from.tripMiles / tot * 100}%;width:${g.miles / tot * 100}%"></b>`).join('')}${fastPts.map(m => `<i style="left:${m / tot * 100}%"></i>`).join('')}</div>
      <div class="row tiny muted"><span>Dallas</span><span style="flex:1"></span><span>${U.fmtMi(tot)} · ticks = fast chargers within ${S.routeCorridorMi} mi of the route · thin lines = day boundaries</span><span style="flex:1"></span><span>Dallas</span></div>
      <div class="gaps" style="margin-top:12px">${ca.gaps.map(g => `<div class="gap"><span class="pill bad num">${Math.round(g.miles)} mi</span><span class="small">${e(g.from.label)} → ${e(g.to.label)} <span class="muted">· Day ${e(g.days.join('–'))}</span></span></div>`).join('') || '<div class="alert ok">No gaps above the threshold.</div>'}</div>
      <p class="tiny muted">Unconfirmed sites and Level 2 / destination chargers are excluded from gap math. “Multiple sites” entries are metro-level positions.</p></div>
    <div class="sec-h"><h2>Day by day</h2></div>
    <div class="card scroll-x" style="padding:0"><table class="t"><thead><tr><th>Day</th><th>Route</th><th>Fast chargers on route</th><th>Overnight charging</th><th>Remote-area notes</th></tr></thead><tbody>
    ${days.map(d => { const p = TP.planDay(s, d.id); const pd = ca.perDay[d.id] || { along: [] }; const och = TP.overnightCharging(s, d); const g = ca.gaps.filter(x => x.days.includes(d.n));
      return `<tr><td class="n"><a href="#" data-act="goDay" data-id="${e(d.id)}"><b>${d.n}</b></a> ${e(U.fmtDate(d.date))}</td><td>${e(p.start?.name)} → ${e(p.end?.name)}<div class="tiny muted num">${U.fmtMi(p.miles)}</div></td>
        <td>${pd.along.filter(a => TP.isFast(a.charger)).map(a => `<div class="small"><a href="#" data-act="openCharger" data-id="${e(a.charger.id)}">${e(a.charger.name)}</a> <span class="muted num">mi ${Math.round(a.alongMiles)}</span></div>`).join('') || '<span class="small muted">None identified</span>'}</td>
        <td>${V.ev(och.status)}${och.acc ? `<div class="tiny muted">${e(och.acc.name)}</div>` : ''}</td><td class="small">${g.map(x => `<div style="color:var(--bad)">${Math.round(x.miles)} mi gap</div>`).join('')}</td></tr>`; }).join('')}
    </tbody></table></div>
    <div class="sec-h"><h2>Overnight charging by night</h2></div>
    <div class="compare">${days.slice(0, -1).map(d => { const och = TP.overnightCharging(s, d); return `<div class="mini"><h4>Night ${d.n} · ${e(U.fmtDate(d.date))}</h4><div class="small">${e(pname(d.endPlaceId))}</div>${V.ev(och.status)}${och.acc ? `<div class="small">${e(och.acc.name)}</div>` : ''}${och.note ? `<div class="tiny muted">${e(och.note)}</div>` : ''}</div>`; }).join('')}</div>
    <div class="sec-h"><h2>Charging sites in the dataset</h2><span class="sp"></span><span class="small muted">${chs.length} sites</span></div>
    <div class="card scroll-x" style="padding:0"><table class="t"><thead><tr><th>Site</th><th>Type</th><th>Stalls</th><th>kW</th><th>Status</th><th>Source</th></tr></thead><tbody>
      ${chs.sort((a, b) => a.kind.localeCompare(b.kind) || b.lng - a.lng).map(c => `<tr><td><a href="#" data-act="openCharger" data-id="${e(c.id)}">${e(c.name)}</a><div class="tiny muted">${e(c.address || '')}</div></td><td>${e(EN.chargerKinds[c.kind])}</td><td class="n">${c.stalls ?? '—'}</td><td class="n">${c.kw ?? '—'}</td><td>${V.verify(c.verify)}${c.status === 'unconfirmed' ? ' <span class="pill warn">unconfirmed</span>' : ''}</td><td class="small">${c.source ? `<a href="${e(U.safeUrl(c.source.url))}" target="_blank" rel="noopener">${e(c.source.kind)}</a>` : ''}</td></tr>`).join('')}</tbody></table></div>
    <div class="sec-h"><h2>Refresh or extend charging data</h2></div>
    <div class="card stack"><p class="small" style="margin:0">Live lookups need a network connection the hosted page doesn’t have. Options: (1) on the self-hosted server, set <span class="mono">NREL_API_KEY</span> and use “Fetch from AFDC”; (2) download a JSON export from the <a href="https://afdc.energy.gov/stations/" target="_blank" rel="noopener">DOE Alternative Fuels Data Center</a> or the <a href="https://developer.nrel.gov/docs/transportation/alt-fuel-stations-v1/" target="_blank" rel="noopener">AFDC API</a> and import it here. Imported stations near the route become a proposal you approve.</p>
      <div class="row"><label class="btn sm">${I.ul}Import AFDC JSON<input type="file" accept=".json,application/json" data-change="afdcFile" hidden></label>${TP.store.adapter?.kind === 'server' ? `<button class="btn sm" data-act="afdcFetch">${I.dl}Fetch from AFDC (server)</button>` : ''}<a class="btn sm" href="https://www.tesla.com/findus" target="_blank" rel="noopener">Tesla Find Us</a><a class="btn sm" href="https://www.plugshare.com/" target="_blank" rel="noopener">PlugShare</a></div></div>`;
  };

  // ------------------------------------------------------------------ LOGISTICS
  V.logistics = function () {
    const s = st(), days = TP.sortedDays(s), clim = s.trip.climate || {};
    const dot = { TX: ['DriveTexas', 'https://drivetexas.org/'], NM: ['NMRoads', 'https://nmroads.com/'], AZ: ['AZ 511', 'https://www.az511.gov/'], CA: ['Caltrans QuickMap', 'https://quickmap.dot.ca.gov/'], NV: ['Nevada 511', 'https://www.nvroads.com/'] };
    const parks = Object.values(s.places).filter(p => p.kind === 'park' && /nps\.gov/.test(p.website || ''));
    const res = Object.values(s.reservations); const chk = Object.values(s.checklist);
    return `<div class="sec-h" style="margin-top:0"><h2>Weather & daylight</h2></div>
    <div class="alert" style="margin-bottom:10px">${I.info}<span>Forecasts exist only about 7 days out (from ~Dec 12). Until then this table shows approximate climate normals, which are not forecasts. ${e(clim.note || '')}</span></div>
    <div class="card scroll-x" style="padding:0"><table class="t"><thead><tr><th>Day</th><th>Key location</th><th>Normal high / low</th><th>Sunrise</th><th>Sunset</th><th>Daylight</th><th>Forecast</th><th>Winter risk</th></tr></thead><tbody>
    ${days.map(d => { const p = TP.planDay(s, d.id); const loc = p.sunAt || p.end; const n = (clim.byPlace || {})[loc?.id] || (clim.byPlace || {})[loc?.parent] || (clim.byPlace || {})[d.endPlaceId]; const risk = TP.views.winterRisk(d, p);
      return `<tr><td class="n"><b>${d.n}</b> ${e(U.fmtDate(d.date))}</td><td>${e(loc?.name)}</td><td class="n">${n ? `${n[0]}° / ${n[1]}°F` : '—'}</td><td class="n">${p.sun ? U.fmtClock(p.sun.rise) : '—'}</td><td class="n">${p.sun ? U.fmtClock(p.sun.set) : '—'}</td><td class="n">${p.sun ? U.fmtDur(p.sun.daylightMin) : '—'}</td>
        <td><a class="small" href="${e(`https://forecast.weather.gov/MapClick.php?lat=${loc.lat}&lon=${loc.lng}`)}" target="_blank" rel="noopener">NWS</a> <span data-forecast="${e(d.id)}" class="tiny muted"></span></td><td class="small">${risk.map(r => `<div>${e(r)}</div>`).join('') || '<span class="muted">Low</span>'}</td></tr>`; }).join('')}</tbody></table></div>
    <div class="sec-h"><h2>Road conditions & park alerts</h2></div>
    <div class="compare">${Object.entries(dot).map(([k, [n, u]]) => `<a class="mini" href="${e(u)}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit"><h4>${e(k)}</h4><b>${e(n)}</b><span class="tiny muted">Official closures, chain controls, incidents</span></a>`).join('')}
      ${parks.map(p => `<a class="mini" href="${e(p.website.replace(/\/$/, '') + '/planyourvisit/conditions.htm')}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit"><h4>NPS alerts</h4><b>${e(p.name.split(' — ')[0])}</b><span class="tiny muted">Current conditions page</span></a>`).join('')}</div>
    <p class="tiny muted">California chain controls (R1–R3) can apply on CA-74/CA-243 (Idyllwild) and US-395; Arizona I-40 near Flagstaff closes in storms. Southern fallback for Days 14–15: Las Vegas → Kingman → Phoenix → I-10 east (much longer, lower elevation).</p>
    <div class="sec-h"><h2>Reservations, permits & holiday logistics</h2><span class="sp"></span></div>
    <div class="card scroll-x" style="padding:0"><table class="t"><thead><tr><th>Item</th><th>Days</th><th>Status</th><th>Deadline</th><th>Notes</th></tr></thead><tbody>
      ${res.map(r => `<tr><td>${U.safeUrl(r.url) ? `<a href="${e(U.safeUrl(r.url))}" target="_blank" rel="noopener">${e(r.title)}</a>` : e(r.title)}<div class="tiny muted">${e(r.type)}</div></td><td class="small">${(r.dayIds || []).map(id => s.days[id] ? `Day ${s.days[id].n}` : '').join(', ')}</td>
        <td><select class="inline" data-change="resStatus" data-id="${e(r.id)}" aria-label="Status"${dis()}>${['research', 'todo', 'requested', 'done', 'not-needed'].map(x => opt(x, x, r.status === x)).join('')}</select></td><td><input class="inline" type="date" value="${e(r.deadline || '')}" data-change="resDeadline" data-id="${e(r.id)}" aria-label="Deadline"${dis()}></td><td class="small">${e(r.note || '')}</td></tr>`).join('')}</tbody></table></div>
    <form class="row" data-form="addRes" style="margin-top:8px"><input class="inline" name="title" placeholder="Add a reservation, permit or task" style="flex:1;min-width:0" required aria-label="New item"><select class="inline" name="dayId" aria-label="Day">${opt('', 'Any day')}${days.map(d => opt(d.id, `Day ${d.n}`)).join('')}</select><button class="btn sm" type="submit"${dis()}>${I.plus}Add</button></form>
    <div class="card" style="margin-top:14px"><b>Holiday days</b><div class="list" style="margin-top:6px">${days.filter(d => d.holiday).map(d => `<div><span class="pill terra">${e(d.holiday)}</span><span class="small" style="flex:1">Day ${d.n}: ${e(d.stops.map(x => s.activities[x.activityId]?.name).filter(Boolean).join(', '))}. ${e(d.notes || '')}</span><button class="btn sm ghost" data-act="askAI" data-q="${e(`For ${d.holiday} (${d.date}) on day ${d.id}, which of the planned activities and nearby restaurants have holiday operating hours we should verify? Propose updates to activity hours marked unverified, and dog-friendly restaurant ideas as optional activities.`)}">${I.spark}Research</button></div>`).join('')}</div>
      <p class="tiny muted">Do not assume normal hours apply on Dec 24–25, Dec 31 or Jan 1. New Year’s Eve fireworks: Las Vegas Strip at midnight; many towns also set off fireworks on Dec 31.</p></div>
    <div class="sec-h"><h2>Shared checklist</h2></div>
    <div class="card"><div class="list">${chk.map(c => `<label class="chk" style="padding:8px 0"><input type="checkbox" data-change="checkItem" data-id="${e(c.id)}"${c.done ? ' checked' : ''}${dis()}><span style="${c.done ? 'text-decoration:line-through;opacity:.6' : ''}">${e(c.text)}</span></label>`).join('')}</div>
      <form class="row" data-form="addCheck" style="margin-top:8px"><input class="inline" name="text" placeholder="Add an item" style="flex:1;min-width:0" required aria-label="Checklist item"><button class="btn sm" type="submit"${dis()}>${I.plus}Add</button></form></div>`;
  };
  V.winterRisk = function (d, p) {
    const r = []; const ids = [p.end?.id, ...p.stops.filter(x => x.included).map(x => x.place?.id), ...p.stops.map(x => x.place?.parent)].filter(Boolean);
    if (ids.some(i => ['flagstaff', 'kingman'].includes(i)) || d.endPlaceId === 'flagstaff') r.push('Flagstaff ~7,000 ft: snow/ice, I-40 closures possible');
    if (ids.some(i => ['ernie_maxwell', 'idyllwild'].includes(i)) && p.stops.some(x => x.included && x.place?.id === 'ernie_maxwell')) r.push('Idyllwild 5,400 ft: chain controls possible');
    if (ids.includes('capitan') || ids.includes('smokey_bear')) r.push('Capitan 6,350 ft: icy mornings possible');
    if (ids.includes('massai_point') || ids.includes('chiricahua')) r.push('Bonita Canyon Dr to 6,870 ft: snow closures possible');
    if (ids.includes('lone_pine') || ids.includes('mobius_arch')) r.push('Owens Valley: wind and cold nights; US-395 storms');
    if (ids.includes('dantes_view')) r.push("Dante's View 5,475 ft: cold, windy");
    if (d.n === 15) r.push('I-40 across NM high plains: wind, blowing snow');
    return r;
  };

  // ------------------------------------------------------------------ BUDGET
  V.budget = function () {
    const s = st(); const days = TP.sortedDays(s).slice(0, -1);
    const byHotel = new Map(); days.forEach(d => { if (d.accommodationId) byHotel.set(d.accommodationId, (byHotel.get(d.accommodationId) || 0) + 1); });
    const lodging = [...byHotel].map(([id, n]) => ({ h: s.accommodations[id], n, c: V.hotelCost(s.accommodations[id], n) }));
    const costs = Object.values(s.costs);
    const sum = { estimated: 0, quoted: 0, booked: 0, actual: 0 }; const byCat = {};
    costs.forEach(c => { if (typeof c.amount === 'number') { sum[c.status] = (sum[c.status] || 0) + c.amount; byCat[c.category] = (byCat[c.category] || 0) + c.amount; } });
    lodging.forEach(l => { if (l.c.total != null) { const k = ['quoted', 'booked', 'actual'].includes(l.c.status) ? l.c.status : 'estimated'; sum[k] += l.c.total; byCat.lodging = (byCat.lodging || 0) + l.c.room + (l.c.tax || 0); byCat.parking = (byCat.parking || 0) + (l.c.park || 0); byCat.taxes = (byCat.taxes || 0) + (l.c.resort || 0); byCat.pets = (byCat.pets || 0) + (l.c.pet || 0); } });
    const known = Object.values(sum).reduce((a, b) => a + b, 0); const unknownNights = days.length - lodging.filter(l => l.c.total != null).reduce((a, l) => a + l.n, 0);
    return `<div class="sec-h" style="margin-top:0"><h2>Budget</h2><span class="sp"></span><span class="small muted">Points are tracked separately; no cash value is assigned to them.</span></div>
    <div class="stats">${Object.entries(EN.costStatus).map(([k, v]) => `<div class="stat"><span class="eyebrow">${e(v)}</span><b>${U.money(sum[k] || 0)}</b></div>`).join('')}<div class="stat"><span class="eyebrow">Nights without a rate</span><b>${unknownNights}</b><span class="small muted">total is incomplete</span></div></div>
    <div class="sec-h"><h2>Accommodation</h2></div>
    <div class="card scroll-x" style="padding:0"><table class="t"><thead><tr><th>Property</th><th>Nights</th><th>Room</th><th>Tax</th><th>Parking</th><th>Resort</th><th>Pet</th><th>Total</th><th>Points</th><th>Status</th></tr></thead><tbody>
      ${lodging.map(l => `<tr><td><a href="#" data-act="openHotel" data-id="${e(l.h.id)}">${e(l.h.name)}</a></td><td class="n">${l.n}</td>${l.c.total == null ? '<td colspan="6" class="muted">Rate TBD — add it on the Stays card</td>' : `<td class="n">${U.money(l.c.room)}</td><td class="n">${U.money(l.c.tax)}</td><td class="n">${U.money(l.c.park)}</td><td class="n">${U.money(l.c.resort)}</td><td class="n">${U.money(l.c.pet)}</td><td class="n"><b>${U.money(l.c.total)}</b></td>`}<td class="n">${l.c.points ? l.c.points.toLocaleString() : '—'}</td><td>${e(l.c.status || 'unknown')}</td></tr>`).join('') || '<tr><td colspan="10" class="muted">No hotels assigned.</td></tr>'}</tbody></table></div>
    <div class="sec-h"><h2>Other costs</h2></div>
    <div class="card scroll-x" style="padding:0"><table class="t"><thead><tr><th>Item</th><th>Category</th><th>Amount</th><th>Status</th><th>Note</th><th></th></tr></thead><tbody>
      ${costs.map(c => `<tr><td>${e(c.label)}</td><td>${e(EN.costCats[c.category] || c.category)}</td><td class="n">${U.money(c.amount)}</td><td><select class="inline" data-change="costStatus" data-id="${e(c.id)}" aria-label="Status"${dis()}>${Object.entries(EN.costStatus).map(([k, v]) => opt(k, v, k === c.status)).join('')}</select></td><td class="small">${e(c.note || '')}</td><td><button class="btn sm icon ghost" data-act="costDel" data-id="${e(c.id)}" aria-label="Delete"${dis()}>${I.trash}</button></td></tr>`).join('')}</tbody></table></div>
    <form class="row" data-form="addCost" style="margin-top:8px"><input class="inline" name="label" placeholder="Item" required aria-label="Item" style="flex:1;min-width:140px"><select class="inline" name="category" aria-label="Category">${Object.entries(EN.costCats).map(([k, v]) => opt(k, v)).join('')}</select><input class="inline num" name="amount" type="number" min="0" step="1" placeholder="$" style="width:100px" aria-label="Amount"><select class="inline" name="status" aria-label="Status">${Object.entries(EN.costStatus).map(([k, v]) => opt(k, v)).join('')}</select><button class="btn sm" type="submit"${dis()}>${I.plus}Add</button></form>
    <div class="sec-h"><h2>By category</h2></div><div class="compare">${Object.entries(EN.costCats).map(([k, v]) => `<div class="mini"><h4>${e(v)}</h4><b class="num">${U.money(byCat[k] || 0)}</b></div>`).join('')}</div>
    <p class="tiny muted">Known total so far: ${U.money(known)}. EV charging cost depends on Supercharger pricing at the time and isn’t estimated.</p>`;
  };

  // ------------------------------------------------------------------ ASSISTANT
  V.assistant = function () {
    const ui = TP.ui, s = st(); const props = Object.values(TP.store.proposals).sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0) || b.at.localeCompare(a.at));
    const prov = TP.aiProvider.describe();
    const examples = ['Find a hotel near Gila Bend or Yuma that accepts all three dogs and offers overnight EV charging.', 'Move our Death Valley visit forward by one day.', 'Remove Alabama Hills and redistribute the available time.', 'Find better dog-friendly hiking options near Palm Springs.', 'Reduce driving time on Day 4 without sacrificing Imperial Sand Dunes.', 'Suggest a southern return route if Flagstaff has snow.', 'Compare overnight charging options for every unbooked night.', 'Find restaurants open on Christmas Day near Ocean Villa Inn.'];
    return `<div class="chat"><section class="card stack" aria-label="Assistant chat">
      <div class="row"><h2 class="display" style="font-size:21px;flex:1">Planning assistant</h2><span class="pill ${prov.ok ? 'ok' : 'warn'}">${e(prov.label)}</span></div>
      <p class="small muted" style="margin:0">${e(prov.note)} The assistant sees the whole trip (dates, route, dog rules, hotels, charging, history). Changes come back as proposals you review before anything is applied.</p>
      <div class="msgs" data-msgs>${ui.chat.map(m => `<div class="msg ${m.role === 'user' ? 'user' : m.role === 'sys' ? 'sys' : 'ai'}">${e(m.text)}${m.proposalId ? `<div style="margin-top:6px"><a href="#prop-${e(m.proposalId)}" data-act="scrollProp" data-id="${e(m.proposalId)}">View proposal →</a></div>` : ''}</div>`).join('') || `<div class="small muted">Try one of these:</div><div class="row">${examples.map(x => `<button class="chip" data-act="askAI" data-q="${e(x)}">${e(x)}</button>`).join('')}</div>`}${ui.aiBusy ? '<div class="msg ai muted">Thinking…</div>' : ''}</div>
      <form class="stack" data-form="ai" style="gap:8px"><textarea class="field" name="q" rows="3" placeholder="Ask a question or describe a change…" style="border:1px solid var(--line-2);border-radius:8px;padding:8px;background:var(--surface);color:var(--fg);width:100%" aria-label="Message">${e(ui.aiDraft || '')}</textarea>
        <div class="row"><button class="btn primary" type="submit"${prov.ok && !ui.aiBusy ? '' : ' disabled'}>${I.spark}Send</button>${ui.chat.length ? '<button class="btn ghost sm" type="button" data-act="clearChat">Clear chat</button>' : ''}<span class="sp" style="flex:1"></span>
        <label class="small">Autonomy <select class="inline" data-change="autonomy"${dis()}>${opt('approve-all', 'Approve every change', s.trip.settings.aiAutonomy === 'approve-all')}${opt('approve-consequential', 'Auto-apply low-risk additions', s.trip.settings.aiAutonomy === 'approve-consequential')}</select></label></div></form>
      <details><summary class="btn sm ghost">${I.copy}Use another AI (ChatGPT, Claude, Gemini…)</summary><div class="stack" style="margin-top:10px">
        <p class="small" style="margin:0">Copy the context pack into any AI conversation. Ask it to answer with a change set in the same JSON format, then paste the JSON here. It becomes a proposal you review like any other.</p>
        <div class="row"><button class="btn sm" data-act="copyContext">${I.copy}Copy context pack</button><button class="btn sm" data-act="downloadContext">${I.dl}Download context pack</button></div>
        <form class="stack" data-form="importChangeset" style="gap:6px"><textarea name="json" rows="5" placeholder='{"title":"…","reason":"…","ops":[…]}' style="border:1px solid var(--line-2);border-radius:8px;padding:8px;font-family:var(--f-mono);font-size:12px;background:var(--surface);color:var(--fg);width:100%" aria-label="Change set JSON"></textarea><div class="row"><button class="btn sm" type="submit">${I.ul}Import change set</button><label class="btn sm ghost">or choose a file<input type="file" accept=".json" data-change="changesetFile" hidden></label></div></form></div></details>
    </section>
    <section class="stack" aria-label="Proposals"><div class="row"><h2 class="display" style="font-size:21px;flex:1">Proposals</h2><span class="small muted">${props.filter(p => p.status === 'pending').length} pending</span></div>
      ${props.map(V.proposal).join('') || '<div class="empty">No proposals yet. Ask the assistant to change something, or import a change set.</div>'}</section></div>`;
  };
  V.proposal = function (p) {
    const s = st(); const pending = p.status === 'pending'; const imp = pending ? TP.impact(s, p.ops) : null; const sel = TP.ui.propSel[p.id] || p.ops.map(() => true);
    return `<article class="card prop ${e(p.status)}" id="prop-${e(p.id)}"><div class="row"><b style="flex:1;min-width:0">${e(p.title || 'Proposed change')}</b><span class="pill ${p.status === 'pending' ? 'warn' : p.status === 'applied' ? 'ok' : 'line'}">${e(p.status)}</span></div>
      <div class="small muted">${e(p.by?.kind === 'ai' ? 'AI assistant' : p.by?.kind === 'import' ? 'Imported change set' : TP.ui.who(p.by))} · ${e(new Date(p.at).toLocaleString())}${imp ? ` · risk: ${e(imp.level)}` : ''}</div>
      ${p.reason ? `<p class="small" style="margin:6px 0">${e(p.reason)}</p>` : ''}
      ${pending && imp && !imp.ok ? `<div class="alert bad">${I.alert}<span>This proposal no longer applies cleanly: ${e(imp.errors.slice(0, 3).join('; '))}</span></div>` : ''}
      <div class="oplist">${p.ops.map((o, i) => `<label><input type="checkbox" data-change="propOp" data-id="${e(p.id)}" data-i="${i}"${sel[i] ? ' checked' : ''}${pending ? '' : ' disabled'}><span>${e(TP.describeOp(s, o))} <span class="pill ${{ high: 'bad', medium: 'warn', low: 'line' }[TP.opRisk(s, o)]}">${e(TP.opRisk(s, o))}</span></span></label>`).join('')}</div>
      ${imp && imp.ok ? `<div class="diff" style="margin-top:8px"><b class="small">Effects</b>${imp.days.map(x => `<div class="d"><span class="pill line">Day ${x.n}</span><span class="small">${x.endBefore !== x.endAfter ? `Overnight ${e(x.endBefore)} → <b>${e(x.endAfter)}</b>. ` : ''}${Math.abs(x.dMiles) > 0.5 ? `<span class="${x.dMiles > 0 ? 'up' : 'down'} num">${x.dMiles > 0 ? '+' : ''}${Math.round(x.dMiles)} mi, ${x.dDrive > 0 ? '+' : ''}${U.fmtDur(Math.abs(x.dDrive)).replace(/^/, x.dDrive < 0 ? '−' : '')} driving</span>. ` : ''}${x.hotelBefore !== x.hotelAfter ? `Hotel ${e(x.hotelBefore || 'none')} → ${e(x.hotelAfter || 'none')}. ` : ''}${x.evBefore !== x.evAfter ? `Overnight EV ${e(x.evBefore)} → ${e(x.evAfter)}. ` : ''}${x.dogBefore !== x.dogAfter && x.dogAfter != null ? `Dog participation ${Math.round((x.dogBefore || 0) * 100)}% → ${Math.round(x.dogAfter * 100)}%. ` : ''}${x.newAlerts.map(a => e(a)).join(' ')}</span></div>`).join('') || '<div class="small muted">No change to routes, hotels or dog participation.</div>'}
        ${imp.warnings.map(w => `<div class="alert warn">${I.alert}<span>${e(w)}</span></div>`).join('')}</div>` : ''}
      ${p.sources?.length ? `<details><summary class="small muted" style="cursor:pointer">Sources (${p.sources.length})</summary>${V.sources(p.sources)}</details>` : ''}
      ${pending ? `<div class="row" style="margin-top:10px"><button class="btn sm primary" data-act="propApprove" data-id="${e(p.id)}"${dis()}>${I.check}Apply selected</button><button class="btn sm" data-act="propReject" data-id="${e(p.id)}"${dis()}>Reject</button><button class="btn sm ghost" data-act="propAsk" data-id="${e(p.id)}">Ask a follow-up</button></div>` : p.changeId ? `<div class="tiny muted" style="margin-top:6px">Applied as change ${e(p.changeId)} — undo it from History.</div>` : ''}</article>`;
  };

  // ------------------------------------------------------------------ HISTORY & DATA
  V.history = function () {
    const H = TP.store.history; const cm = Object.values(TP.store.comments).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 20);
    return `<div class="sec-h" style="margin-top:0"><h2>Change history</h2><span class="sp"></span><span class="small muted">${H.length} changes</span></div>
    <div class="card hist">${H.map((h, i) => `<div class="h"><div class="small muted">${e(new Date(h.at).toLocaleString())}<div class="who ${h.by?.kind === 'ai' ? 'ai' : ''}">${h.by?.kind === 'ai' ? I.spark + 'AI assistant' : h.by?.kind === 'import' ? I.ul + 'Import' : I.edit + e(TP.ui.who(h.by))}</div>${h.approval && h.approval !== 'manual' ? `<span class="pill line">${e(h.approval)}</span>` : ''}</div>
      <div style="min-width:0"><b class="small">${e(h.reason || 'Edit')}</b>${(h.summary || []).map(x => `<div class="small muted">${e(x)}</div>`).join('')}${h.ops?.length > 6 ? `<div class="tiny muted">…and ${h.ops.length - 6} more</div>` : ''}</div>
      <div class="row">${h.truncated ? '<span class="tiny muted">Too large to undo</span>' : `<button class="btn sm" data-act="undo" data-id="${e(h.id)}"${dis()}>Undo</button>${i > 0 ? `<button class="btn sm ghost" data-act="restore" data-id="${e(h.id)}"${dis()} title="Undo this and every later change">Restore before</button>` : ''}`}</div></div>`).join('') || '<div class="muted">No changes yet. Edits, AI changes and imports appear here with who made them.</div>'}</div>
    ${TP.ui.confirmRestore ? `<div class="alert warn" style="margin-top:10px">${I.alert}<span style="flex:1">Restore the trip to before this change? Every later change is undone as one new change (which you can undo).</span><button class="btn sm accent" data-act="restoreConfirm">Restore</button><button class="btn sm" data-act="restoreCancel">Cancel</button></div>` : ''}
    <div class="sec-h"><h2>Recent comments</h2></div><div class="card"><div class="list">${cm.map(c => `<div><span class="small"><b>${e(TP.ui.who(c.by))}</b> on ${e(c.target.replace('/', ' '))}: ${e(c.text)}</span></div>`).join('') || '<div class="muted small">No comments yet.</div>'}</div></div>
    <div class="sec-h"><h2>Data</h2></div>
    <div class="card stack"><div class="row"><button class="btn" data-act="exportJson">${I.dl}Export itinerary (JSON)</button><label class="btn">${I.ul}Import itinerary (JSON)<input type="file" accept=".json,application/json" data-change="importFile" hidden></label><button class="btn" data-act="exportSummary">${I.dl}Trip summary (HTML)</button></div>
      <p class="small muted" style="margin:0">Export is a full backup (places, days, hotels, chargers, checklists, costs). Import replaces the trip as one change, so it can be undone. The summary file opens in any browser and prints cleanly, one day per page.</p>
      ${TP.store.role === 'owner' ? `<div class="row">${TP.ui.confirmReset ? `<span class="small">Replace the whole trip with the bundled original plan?</span><button class="btn sm accent" data-act="resetConfirm">Yes, reset</button><button class="btn sm" data-act="resetCancel">Cancel</button>` : `<button class="btn sm ghost" data-act="reset">Reset to the bundled plan…</button>`}</div>` : ''}
      <div class="small muted">Storage: ${e(TP.store.adapter?.label || '')} · role: ${e(TP.store.role)}</div></div>`;
  };

  // ------------------------------------------------------------------ TODAY (travel mode)
  V.today = function () {
    const s = st(), days = TP.sortedDays(s), ui = TP.ui; const ts = TP.tripStats(s);
    const d = (ui.dayOverride && s.days[ui.dayOverride]) || ts.todayDay || null;
    const preview = !d; const day = d || days[0]; const p = TP.planDay(s, day.id);
    const nowMin = (() => { const tz = p.start?.tz || 'America/Chicago'; try { const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()); const o = Object.fromEntries(f.map(x => [x.type, x.value])); return (+o.hour) * 60 + (+o.minute); } catch { return 0; } })();
    const stops = p.timeline.filter(x => x.type === 'stop');
    const next = preview || ts.today !== day.date ? stops[0] : (stops.find(x => x.end > nowMin) || null);
    const nextPlace = next?.place || p.end;
    const acc = p.accommodation; const accP = acc && s.places[acc.placeId];
    const ca = TP.ui.charging(); const along = (ca.perDay[day.id]?.along || []);
    const tomorrow = days.find(x => x.n === day.n + 1);
    return `<div class="travel">
      <div class="row"><span class="eyebrow" style="flex:1">${preview ? `Preview — trip starts in ${ts.toStart} days` : ts.today === day.date ? 'Today' : 'Selected day'} · ${e(dayLabel(day))}</span>
        <select class="inline" data-change="dayOverride" aria-label="Choose day">${opt('', 'Auto (by date)', !ui.dayOverride)}${days.map(x => opt(x.id, `Day ${x.n} · ${U.fmtDate(x.date)}`, ui.dayOverride === x.id)).join('')}</select></div>
      <h2 class="display" style="font-size:28px">${e(day.title)}</h2>
      ${p.alerts.filter(a => a.level !== 'info').map(V.alert).join('')}
      <div class="card next"><span class="eyebrow">Next planned stop${preview ? '' : ' (by schedule — not tracked)'}</span><div class="nm">${e(next ? next.label : 'Tonight: ' + (p.end?.name || ''))}</div>
        ${next ? `<div class="small muted num">Planned ${U.fmtClock(next.t)}–${U.fmtClock(next.end)} · ${V.dog(next.stop.act?.dog?.status, true)}</div>${next.stop.act?.dog?.notes ? `<div class="small">${e(next.stop.act.dog.notes)}</div>` : ''}` : ''}
        <a class="bigbtn go" href="${e(U.gmaps([nextPlace]))}" target="_blank" rel="noopener">${I.nav}Navigate (Google Maps)</a><a class="bigbtn alt" href="${e(U.amaps([nextPlace]))}" target="_blank" rel="noopener">${I.nav}Apple Maps</a>
        <div class="row"><a class="btn sm" href="${e(U.gmaps([p.start, ...p.stops.filter(x => x.included && x.place).map(x => x.place), p.end].filter(Boolean)))}" target="_blank" rel="noopener">Whole day’s route</a><button class="btn sm" data-act="goDay" data-id="${e(day.id)}">Full day plan</button></div></div>
      <div class="card stack"><span class="eyebrow">Tonight</span>${acc ? `<b>${e(acc.name)}</b><div class="row">${V.hstatus(acc.status)}${V.ev(acc.ev?.status)}${V.elig(TP.eligibility(s, acc))}</div>${accP?.address ? `<div class="small">${e(accP.address)}</div>` : ''}${acc.phone ? `<div class="row"><span class="mono">${e(acc.phone)}</span><button class="btn sm" data-act="copy" data-text="${e(acc.phone)}">${I.copy}Copy</button></div>` : '<div class="small muted">Phone not recorded yet.</div>'}${acc.confirmation ? `<div class="small">Confirmation: <span class="mono">${e(acc.confirmation)}</span></div>` : ''}<a class="bigbtn alt" href="${e(U.gmaps([accP || p.end]))}" target="_blank" rel="noopener">${I.bed}Navigate to hotel</a>` : `<div class="alert warn">${I.alert}<span>No accommodation chosen near ${e(p.end?.name)}.</span></div>`}</div>
      <div class="card stack"><span class="eyebrow">Charging today</span>${along.map(a => `<div class="row"><span style="flex:1">${I.bolt} ${e(a.charger.name)} <span class="muted small num">mile ${Math.round(a.alongMiles)}</span></span><a class="btn sm" href="${e(U.gmaps([a.charger]))}" target="_blank" rel="noopener">${I.nav}Go</a></div>`).join('') || '<div class="small muted">No chargers in the dataset along today’s route.</div>'}</div>
      <div class="card stack"><span class="eyebrow">Today’s stops</span>${p.stops.map(x => `<div class="row"><label class="chk" style="flex:1"><input type="checkbox" data-change="stopInclude" data-id="${e(day.id)}" data-stop="${e(x.id)}"${x.included ? ' checked' : ''}${dis()}> ${e(x.act?.name)}</label>${V.dog(x.act?.dog?.status)}</div>`).join('') || '<div class="small muted">Driving day.</div>'}
        <div class="row"><span class="small">Running late? Shift departure</span><button class="btn sm" data-act="shiftDepart" data-id="${e(day.id)}" data-min="30"${dis()}>+30 min</button><button class="btn sm" data-act="shiftDepart" data-id="${e(day.id)}" data-min="60"${dis()}>+1 h</button></div></div>
      <div class="card small"><span class="eyebrow">Daylight & weather</span><div class="num">${p.sun ? `${I.sun} ${U.fmtClock(p.sun.rise)} – ${U.fmtClock(p.sun.set)}` : ''}</div><a href="${e(`https://forecast.weather.gov/MapClick.php?lat=${p.end.lat}&lon=${p.end.lng}`)}" target="_blank" rel="noopener">NWS forecast for ${e(p.end.name)}</a></div>
      ${tomorrow ? `<div class="card"><span class="eyebrow">Tomorrow · ${e(dayLabel(tomorrow))}</span><div><b>${e(tomorrow.title)}</b></div><div class="small muted num">${U.fmtMi(TP.planDay(s, tomorrow.id).miles)} · ${U.fmtDur(TP.planDay(s, tomorrow.id).driveMin)} driving · depart ${e(tomorrow.departTime)}</div></div>` : ''}
      <p class="tiny muted">${TP.store.status.stale ? 'Offline or not yet synced — showing the copy saved on this device.' : 'Saved on this device for offline use.'}</p></div>`;
  };
})(typeof window !== 'undefined' ? window : globalThis);
