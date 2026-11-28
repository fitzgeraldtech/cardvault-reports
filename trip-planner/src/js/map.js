/* Interactive map (Leaflet). Offline vector basemap from Natural Earth + optional online street tiles. */
(function (root) {
  'use strict';
  const TP = root.TP, U = TP.util;
  const cv = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888';
  const M = TP.map = { map: null, layers: {}, basemap: {}, routeLayer: null, gapLayer: null, markers: new Map(), selectedDay: null, filters: null, ready: false };

  const GLYPH = {
    park: '<path d="M12 3l7 12h-4l3 5H6l3-5H5z"/>', hike: '<path d="M13 4a2 2 0 110 4 2 2 0 010-4zm-3 6l3-1 2 3 3 1-1 2-3-1-1-1-1 3 2 2v5h-2v-4l-2-2-1 3-3 2-1-2 2-2 1-4z"/>',
    beach: '<path d="M3 18c2 0 2-1.5 4.5-1.5S10 18 12 18s2-1.5 4.5-1.5S19 18 21 18v2c-2 0-2-1.5-4.5-1.5S14 20 12 20s-2-1.5-4.5-1.5S5 20 3 20zM12 4a6 6 0 016 6H6a6 6 0 016-6zm-.6 6h1.2l1 6h-3.2z"/>',
    view: '<path d="M12 6c5 0 9 6 9 6s-4 6-9 6-9-6-9-6 4-6 9-6zm0 3a3 3 0 100 6 3 3 0 000-6z"/>', attraction: '<path d="M12 3l2.6 5.6 6 .7-4.5 4 1.3 6L12 16.3 6.6 19.3l1.3-6-4.5-4 6-.7z"/>',
    restaurant: '<path d="M7 3v8a2 2 0 002 2v8h2v-8a2 2 0 002-2V3h-1.5v6h-1V3H9v6H8V3zm9 0c-1.7 0-3 2-3 5v5h2v8h2V3z"/>', town: '<path d="M4 20V10l5-4 5 4v10h-3v-5H7v5zm11 0V8h5v12z"/>',
    hotel: '<path d="M3 19V6h2v8h6V9h7a3 3 0 013 3v7h-2v-2H5v2zm4-7a2 2 0 110-4 2 2 0 010 4z"/>', bolt: '<path d="M13 2L4 14h6l-1 8 9-12h-6z"/>', plug: '<path d="M9 2v5H7v5a5 5 0 004 4.9V22h2v-5.1A5 5 0 0017 12V7h-2V2h-2v5h-2V2z"/>',
    moon: '<path d="M15 3a9 9 0 100 18 7 7 0 010-18z"/>',
  };
  const KIND_STYLE = {
    park: { c: 'var(--m-park)', g: 'park', label: 'National parks & public lands' }, hike: { c: 'var(--m-hike)', g: 'hike', label: 'Hiking trails' }, beach: { c: 'var(--m-beach)', g: 'beach', label: 'Beaches' },
    view: { c: 'var(--m-view)', g: 'view', label: 'Scenic viewpoints' }, attraction: { c: 'var(--m-attr)', g: 'attraction', label: 'Attractions' }, restaurant: { c: 'var(--m-food)', g: 'restaurant', label: 'Restaurants' },
    town: { c: 'var(--m-town)', g: 'town', label: 'Towns' }, hotel: { c: 'var(--m-hotel)', g: 'hotel', label: 'Accommodations' },
    overnight: { c: 'var(--m-night)', g: 'moon', label: 'Primary overnight targets' }, altnight: { c: 'var(--m-alt)', g: 'moon', label: 'Alternative overnights' },
    supercharger: { c: 'var(--m-sc)', g: 'bolt', label: 'Tesla Superchargers' }, destination: { c: 'var(--m-dest)', g: 'plug', label: 'Tesla Destination Chargers' },
    dcfc: { c: 'var(--m-dcfc)', g: 'bolt', label: 'Other DC fast (adapter)' }, l2: { c: 'var(--m-l2)', g: 'plug', label: 'Other Level 2 (adapter)' }, hotelev: { c: 'var(--m-hotelev)', g: 'plug', label: 'Hotels with overnight charging' },
  };
  M.KIND_STYLE = KIND_STYLE; M.GLYPH = GLYPH;
  M.layerOrder = ['park', 'hike', 'beach', 'view', 'attraction', 'restaurant', 'town', 'hotel', 'overnight', 'altnight', 'supercharger', 'destination', 'dcfc', 'l2', 'hotelev', 'gaps', 'routes'];
  M.defaultFilters = () => ({ layers: Object.fromEntries(M.layerOrder.map(k => [k, !['l2', 'restaurant'].includes(k)])), optional: true, alts: true, dog: 'any', category: 'any', phase: 'all', tiles: false, screened: false });

  M.icon = (kind, opts = {}) => {
    const s = KIND_STYLE[kind] || KIND_STYLE.attraction; const cls = ['tp-pin', opts.dim ? 'dim' : '', opts.optional ? 'opt' : '', opts.unconfirmed ? 'unconf' : '', opts.sel ? 'sel' : '', 'k-' + kind].filter(Boolean).join(' ');
    return L.divIcon({ className: '', iconSize: [28, 28], iconAnchor: [14, 14], html: `<span class="${cls}" style="--pin:${s.c}"><svg viewBox="0 0 24 24" aria-hidden="true">${GLYPH[s.g]}</svg>${opts.badge ? `<b>${U.esc(opts.badge)}</b>` : ''}</span>` });
  };

  M.init = function (el, geo) {
    if (M.map) { el.appendChild(M.map.getContainer()); setTimeout(() => M.map.invalidateSize(), 30); return; }
    const box = document.createElement('div'); box.className = 'tp-map'; el.appendChild(box);
    const map = M.map = L.map(box, { zoomControl: false, attributionControl: true, preferCanvas: false, minZoom: 4, maxZoom: 17, zoomSnap: 0.5 });
    map.attributionControl.setPrefix(''); L.control.zoom({ position: 'bottomright' }).addTo(map);
    map.attributionControl.addAttribution('Basemap & road network: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a> (public domain)');
    map.createPane('base'); map.getPane('base').style.zIndex = 250;
    map.createPane('routes'); map.getPane('routes').style.zIndex = 420;
    if (geo.states) M.basemap.states = L.geoJSON(geo.states, { pane: 'base', interactive: false, style: f => ({ color: cv('--map-border'), weight: f.properties.country === 'USA' ? 1.2 : 0.6, fillColor: f.properties.country === 'USA' ? cv('--map-land') : cv('--map-land2'), fillOpacity: 1, className: 'st' }) }).addTo(map);
    if (geo.parks) M.basemap.parks = L.geoJSON(geo.parks, { pane: 'base', interactive: false, style: () => ({ color: cv('--map-parkline'), weight: 0.8, fillColor: cv('--map-park'), fillOpacity: 0.55 }) }).addTo(map);
    if (geo.states) M.basemap.stateLabels = L.layerGroup(geo.states.features.filter(f => f.properties.country === 'USA' && f.properties.lx).map(f => L.marker([f.properties.ly, f.properties.lx], { interactive: false, icon: L.divIcon({ className: 'tp-statelabel', html: U.esc(f.properties.name.toUpperCase()), iconSize: [160, 16], iconAnchor: [80, 8] }) }))).addTo(map);
    if (geo.places) M.basemap.placeLabels = L.layerGroup(geo.places.filter(p => p[3] <= 7).map(p => L.marker([p[1], p[2]], { interactive: false, icon: L.divIcon({ className: 'tp-citylabel', html: `<i></i>${U.esc(p[0])}`, iconSize: [140, 14], iconAnchor: [3, 7] }) })));
    map.on('zoomend', () => { const z = map.getZoom(); if (M.basemap.placeLabels) { if (z >= 6.5) M.basemap.placeLabels.addTo(map); else M.basemap.placeLabels.remove(); } });
    M.tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' });
    let tileErr = 0; M.tiles.on('tileerror', () => { if (++tileErr === 3) TP.ui?.toast('Street tiles could not load here. The offline basemap is still shown.'); });
    for (const k of M.layerOrder) M.layers[k] = L.layerGroup().addTo(map);
    M.routeLayer = M.layers.routes; M.gapLayer = M.layers.gaps;
    map.fitBounds([[31.2, -118.6], [37.2, -96.5]]);
    M.ready = true;
  };

  M.setTiles = on => { if (!M.map) return; if (on) M.tiles.addTo(M.map); else M.tiles.remove(); };

  /** Rebuild markers and routes from state. */
  M.render = function (state, filters, opts = {}) {
    if (!M.map) return; M.filters = filters;
    Object.values(M.layers).forEach(l => l.clearLayers()); M.markers.clear();
    const days = TP.sortedDays(state); const sel = M.selectedDay;
    const dayRange = filters.phase === 'all' ? null : days.filter(d => TP.phaseOf(d) === filters.phase).map(d => d.id);
    const visibleDays = sel ? [sel] : dayRange;
    // which places belong to which days
    const placeDays = new Map(); const add = (pid, dn) => { if (!pid) return; if (!placeDays.has(pid)) placeDays.set(pid, new Set()); placeDays.get(pid).add(dn); };
    days.forEach(d => { d.stops.forEach(s => { const a = state.activities[s.activityId]; if (a) { add(a.placeId, d.id); const p = state.places[a.placeId]; if (p?.parent) add(p.parent, d.id); } }); add(TP.nightPlaceId(state, d), d.id); add(d.endPlaceId, d.id); });
    const overnight = new Set(days.map(d => d.endPlaceId)); const alts = new Set(days.flatMap(d => d.altOvernightIds || []));
    const hotelPlaces = new Map(Object.values(state.accommodations).filter(h => h.placeId).map(h => [h.placeId, h]));
    // routes
    const colors = { outbound: cv('--route-out'), coast: cv('--route-coast'), return: cv('--route-ret') };
    const allBounds = [];
    days.forEach(d => {
      if (filters.layers.routes === false) return;
      if (visibleDays && !visibleDays.includes(d.id)) { if (!sel) return; }
      const p = TP.planDay(state, d.id); const on = !sel || sel === d.id;
      p.legs.forEach(l => {
        if (!l.coords || l.coords.length < 2) return;
        const main = l.coords.slice(1, -1), c = colors[p.phase];
        const style = { pane: 'routes', color: c, weight: on ? (sel ? 6 : 4) : 2.5, opacity: on ? 0.95 : 0.28, lineJoin: 'round', className: 'tp-route' };
        if (main.length > 1) { const pl = L.polyline(main, style).addTo(M.routeLayer); pl.on('click', () => TP.ui?.selectDay(d.id, { from: 'map' })); pl.bindTooltip(`Day ${d.n} · ${U.fmtDate(d.date)}`, { sticky: true }); if (on) allBounds.push(...main); }
        const stub = { ...style, dashArray: '2 7', weight: on ? 3 : 2, opacity: on ? 0.9 : 0.3 };
        if (main.length > 1) { L.polyline([l.coords[0], main[0]], stub).addTo(M.routeLayer); L.polyline([main[main.length - 1], l.coords[l.coords.length - 1]], stub).addTo(M.routeLayer); }
        else L.polyline(l.coords, stub).addTo(M.routeLayer);
        if (on) allBounds.push(l.coords[0], l.coords[l.coords.length - 1]);
      });
    });
    // charging gaps
    if (filters.layers.gaps && opts.charging) opts.charging.gaps.forEach(g => { if (g.coords?.length > 1 && (!sel || g.days.includes(state.days[sel].n))) L.polyline(g.coords, { pane: 'routes', color: cv('--gap'), weight: 12, opacity: 0.28, lineCap: 'round', className: 'tp-gap' }).bindTooltip(`${Math.round(g.miles)} mi between fast chargers (${g.from.label} → ${g.to.label})`, { sticky: true }).addTo(M.gapLayer); });
    // places
    for (const p of Object.values(state.places)) {
      const pd = placeDays.get(p.id); const inItin = !!pd;
      let kind = p.kind; if (overnight.has(p.id) && p.kind !== 'hotel') kind = 'overnight'; else if (alts.has(p.id) && !inItin) kind = 'altnight';
      if (p.kind === 'hotel') { const h = hotelPlaces.get(p.id); if (!h || (h.status === 'screened-out' && !filters.screened)) continue; }
      if (kind === 'town' && !inItin && !p.optional) continue;
      if (!filters.layers[kind]) continue;
      if (kind === 'altnight' && !filters.alts) continue;
      if ((p.optional || !inItin) && !filters.optional && kind !== 'altnight') continue;
      if (visibleDays && !(pd && visibleDays.some(x => pd.has(x))) && !(kind === 'altnight' && sel && (state.days[sel].altOvernightIds || []).includes(p.id))) continue;
      const acts = Object.values(state.activities).filter(a => a.placeId === p.id || state.places[a.placeId]?.parent === p.id);
      if (filters.dog !== 'any' && acts.length && !acts.some(a => (a.dog?.status || 'unverified') === filters.dog)) continue;
      if (filters.dog !== 'any' && !acts.length && p.kind !== 'hotel' && kind !== 'overnight' && kind !== 'altnight') continue;
      if (filters.category !== 'any' && !acts.some(a => a.category === filters.category)) continue;
      const badge = pd ? [...pd].map(id => state.days[id]?.n).sort((a, b) => a - b)[0] : '';
      const m = L.marker([p.lat, p.lng], { icon: M.icon(kind, { optional: !inItin, badge: kind === 'overnight' ? badge : '' }), keyboard: true, title: p.name, riseOnHover: true });
      m.on('click', () => TP.ui?.openPlace(p.id)); m.addTo(M.layers[kind]); M.markers.set('p:' + p.id, m);
      if (p.kind === 'hotel' && filters.layers.hotelev) { const h = hotelPlaces.get(p.id); if (h?.ev?.status === 'onsite' || h?.ev?.status === 'restricted') L.marker([p.lat, p.lng], { icon: M.icon('hotelev'), interactive: false, zIndexOffset: -10 }).addTo(M.layers.hotelev); }
    }
    // chargers
    for (const c of Object.values(state.chargers)) {
      if (!filters.layers[c.kind]) continue;
      if (sel && opts.charging) { const pd = opts.charging.perDay[sel]; if (!pd?.along.some(a => a.charger.id === c.id)) continue; }
      const m = L.marker([c.lat, c.lng], { icon: M.icon(c.kind, { unconfirmed: c.status === 'unconfirmed' }), title: c.name, riseOnHover: true });
      m.on('click', () => TP.ui?.openCharger(c.id)); m.addTo(M.layers[c.kind]); M.markers.set('c:' + c.id, m);
    }
    if (opts.fit !== false) M.fit(allBounds, sel);
  };
  M.fit = function (pts, sel) {
    if (!M.map) return; if (!pts || !pts.length) { M.map.fitBounds([[31.2, -118.6], [37.2, -96.5]]); return; }
    M.map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: sel ? 11 : 8, animate: false });
  };
  M.focus = function (lat, lng, z = 11) { M.map?.flyTo([lat, lng], z, { duration: 0.6 }); };
})(typeof window !== 'undefined' ? window : globalThis);
;(function (root) { const M = root.TP.map; const cv = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888';
  M.restyle = () => { M.basemap.states?.setStyle(f => ({ color: cv('--map-border'), fillColor: f.properties.country === 'USA' ? cv('--map-land') : cv('--map-land2') })); M.basemap.parks?.setStyle(() => ({ color: cv('--map-parkline'), fillColor: cv('--map-park') })); };
})(window);
