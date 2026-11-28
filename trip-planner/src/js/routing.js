/* Road routing on the bundled Natural Earth 1:10m major-road graph.
 * Produces road-following geometry and road distances. Natural Earth is a generalized
 * dataset: minor park roads are missing, so the first/last few miles to a trailhead are
 * drawn as an "access stub" and flagged as approximate. Distances are typically within
 * ~5–10% of turn-by-turn navigation; always confirm in the Tesla's navigation. */
(function (root) {
  'use strict';
  const SPEED_MPH = [66, 54, 48, 40]; // major, secondary, beltway, road/connector — planning averages, not legal limits
  const M_PER_MI = 1609.344;
  let G = null; // {x:Float64Array, y, adj: Array<Array<[v, meters, cls, nameIdx]>>, names}

  function hav(lng1, lat1, lng2, lat2) {
    const R = 6371008.8, t = Math.PI / 180;
    const dLat = (lat2 - lat1) * t, dLng = (lng2 - lng1) * t;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * t) * Math.cos(lat2 * t) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  function load(raw) {
    const N = raw.n.length / 2, x = new Float64Array(N), y = new Float64Array(N);
    for (let i = 0; i < N; i++) { x[i] = raw.n[2 * i]; y[i] = raw.n[2 * i + 1]; }
    const adj = Array.from({ length: N }, () => []);
    for (let i = 0; i < raw.e.length; i += 4) {
      const a = raw.e[i], b = raw.e[i + 1], c = raw.e[i + 2], n = raw.e[i + 3];
      const m = hav(x[a], y[a], x[b], y[b]);
      adj[a].push([b, m, c, n]); adj[b].push([a, m, c, n]);
    }
    // spatial grid for snapping
    const cell = 0.1, grid = new Map();
    for (let i = 0; i < N; i++) { const k = Math.floor(x[i] / cell) + ':' + Math.floor(y[i] / cell); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(i); }
    G = { x, y, adj, names: raw.names, grid, cell, source: raw.source };
    return G;
  }

  function nearest(lat, lng) {
    let best = -1, bd = Infinity;
    for (let ring = 0; ring < 30 && (best < 0 || ring < 3); ring++) {
      const cx = Math.floor(lng / G.cell), cy = Math.floor(lat / G.cell);
      for (let gx = cx - ring; gx <= cx + ring; gx++) for (let gy = cy - ring; gy <= cy + ring; gy++) {
        if (Math.max(Math.abs(gx - cx), Math.abs(gy - cy)) !== ring) continue;
        for (const i of G.grid.get(gx + ':' + gy) || []) { const d = hav(lng, lat, G.x[i], G.y[i]); if (d < bd) { bd = d; best = i; } }
      }
    }
    return { node: best, meters: bd };
  }

  // Binary-heap Dijkstra on travel time.
  function shortest(s, t) {
    const N = G.x.length, dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), prevE = new Array(N);
    const heap = [[0, s]]; dist[s] = 0;
    const push = (it) => { heap.push(it); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    while (heap.length) {
      const [d, u] = pop(); if (d > dist[u]) continue; if (u === t) break;
      for (const e of G.adj[u]) {
        const [v, m, c] = e; const nd = d + m / (SPEED_MPH[c] * M_PER_MI / 3600);
        if (nd < dist[v]) { dist[v] = nd; prev[v] = u; prevE[v] = e; push([nd, v]); }
      }
    }
    if (!isFinite(dist[t])) return null;
    const path = [], es = []; for (let v = t; v !== -1; v = prev[v]) { path.push(v); if (prevE[v]) es.push(prevE[v]); }
    return { path: path.reverse(), edges: es.reverse() };
  }

  const cache = new Map();
  /** Route between two {lat,lng}. Returns {coords:[[lat,lng]..], miles, driveMin, roadMiles, stubMiles, roads:[names], quality} */
  function route(a, b) {
    if (!G) throw new Error('Road graph not loaded');
    const k = [a.lat, a.lng, b.lat, b.lng].map(v => v.toFixed(4)).join(',');
    if (cache.has(k)) return cache.get(k);
    const sa = nearest(a.lat, a.lng), sb = nearest(b.lat, b.lng);
    let res;
    const stubMi = (sa.meters + sb.meters) * 1.25 / M_PER_MI; // detour factor for unmapped access roads
    if (sa.node === sb.node || hav(a.lng, a.lat, b.lng, b.lat) < 3000) {
      const mi = hav(a.lng, a.lat, b.lng, b.lat) * 1.3 / M_PER_MI;
      res = { coords: [[a.lat, a.lng], [b.lat, b.lng]], miles: mi, driveMin: mi / 30 * 60, roadMiles: 0, stubMiles: mi, roads: [], quality: 'local' };
    } else {
      const sp = shortest(sa.node, sb.node);
      if (!sp) { res = null; }
      else {
        let m = 0, sec = 0; const roads = [];
        for (const [, len, c, n] of sp.edges) { m += len; sec += len / (SPEED_MPH[c] * M_PER_MI / 3600); const nm = G.names[n]; if (nm && nm !== 'connector' && roads[roads.length - 1] !== nm) roads.push(nm); }
        const coords = [[a.lat, a.lng], ...sp.path.map(i => [G.y[i], G.x[i]]), [b.lat, b.lng]];
        const roadMi = m / M_PER_MI;
        res = { coords, miles: roadMi + stubMi, driveMin: sec / 60 + stubMi / 35 * 60, roadMiles: roadMi, stubMiles: stubMi,
          roads: [...new Set(roads)].slice(0, 8), quality: stubMi > 15 ? 'approximate' : 'routed' };
      }
    }
    cache.set(k, res);
    return res;
  }

  /** Cumulative distance along a polyline, used for charger gap analysis. */
  function project(coords, lat, lng) {
    let best = { d: Infinity, along: 0 }, along = 0;
    for (let i = 0; i < coords.length; i++) {
      const d = hav(lng, lat, coords[i][1], coords[i][0]);
      if (d < best.d) best = { d, along };
      if (i < coords.length - 1) along += hav(coords[i][1], coords[i][0], coords[i + 1][1], coords[i + 1][0]);
    }
    return { offMiles: best.d / M_PER_MI, alongMiles: best.along / M_PER_MI, totalMiles: along / M_PER_MI };
  }

  root.TPRouting = { load, route, project, hav, loaded: () => !!G, SPEED_MPH, source: () => G && G.source };
})(typeof window !== 'undefined' ? window : globalThis);
