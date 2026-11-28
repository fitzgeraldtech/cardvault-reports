// Builds the offline basemap + road graph used by the planner from Natural Earth 1:10m data.
// Usage: node tools/build-geo.mjs <dir-with-natural-earth-geojson> <out-dir>
// Natural Earth is public domain: https://www.naturalearthdata.com/about/terms-of-use/
import fs from 'node:fs';
import path from 'node:path';

const [, , srcDir, outDir] = process.argv;
if (!srcDir || !outDir) { console.error('usage: build-geo.mjs <src> <out>'); process.exit(1); }
fs.mkdirSync(outDir, { recursive: true });
const read = f => JSON.parse(fs.readFileSync(path.join(srcDir, f), 'utf8'));

const BB = { w: -121.5, e: -95.0, s: 30.0, n: 38.8 };
const inBB = ([x, y], pad = 0) => x > BB.w - pad && x < BB.e + pad && y > BB.s - pad && y < BB.n + pad;
const lines = g => g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
const polys = g => g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
const r = (v, d) => Math.round(v * 10 ** d) / 10 ** d;

// Douglas–Peucker on lng/lat (tolerance in degrees)
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let md = 0, mi = -1;
    const [x1, y1] = pts[a], [x2, y2] = pts[b]; const dx = x2 - x1, dy = y2 - y1; const L = dx * dx + dy * dy || 1e-12;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = pts[i]; let t = ((x - x1) * dx + (y - y1) * dy) / L; t = Math.max(0, Math.min(1, t));
      const ex = x1 + t * dx - x, ey = y1 + t * dy - y; const d = ex * ex + ey * ey;
      if (d > md) { md = d; mi = i; }
    }
    if (md > tol * tol && mi > 0) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

// ---------- States ----------
const states = read('ne_10m_admin_1_states_provinces_lakes.geojson');
const stOut = { type: 'FeatureCollection', features: [] };
for (const f of states.features) {
  const p = f.properties; if (!['USA', 'MEX'].includes(p.adm0_a3)) continue;
  const ps = polys(f.geometry).map(poly => poly.map(ring => simplify(ring, 0.01).map(([x, y]) => [r(x, 3), r(y, 3)])).filter(rg => rg.length > 3))
    .filter(poly => poly.length && poly[0].some(c => inBB(c, 3)));
  if (!ps.length) continue;
  stOut.features.push({ type: 'Feature', properties: { name: p.name, abbr: (p.postal || '').toUpperCase(), country: p.adm0_a3, lx: p.longitude, ly: p.latitude }, geometry: { type: 'MultiPolygon', coordinates: ps } });
}
fs.writeFileSync(path.join(outDir, 'states.json'), JSON.stringify(stOut));
console.log('states', stOut.features.length);

// ---------- Protected areas ----------
const parks = read('ne_10m_parks_and_protected_lands_area.geojson');
const pkOut = { type: 'FeatureCollection', features: [] };
for (const f of parks.features) {
  const ps = polys(f.geometry).map(poly => poly.map(ring => simplify(ring, 0.004).map(([x, y]) => [r(x, 3), r(y, 3)]))).filter(poly => poly[0].some(c => inBB(c)));
  if (!ps.length) continue;
  pkOut.features.push({ type: 'Feature', properties: { name: f.properties.name || f.properties.unit_name, kind: f.properties.unit_type || f.properties.nps_region || '' }, geometry: { type: 'MultiPolygon', coordinates: ps } });
}
fs.writeFileSync(path.join(outDir, 'parks.json'), JSON.stringify(pkOut));
console.log('parks', pkOut.features.length);

// ---------- Places (labels) ----------
const places = read('ne_10m_populated_places_simple.geojson');
const plOut = [];
for (const f of places.features) {
  const p = f.properties; const c = f.geometry.coordinates; if (!inBB(c) || p.adm0_a3 !== 'USA') continue;
  plOut.push([p.name, r(c[1], 4), r(c[0], 4), p.scalerank, p.adm1name]);
}
fs.writeFileSync(path.join(outDir, 'places.json'), JSON.stringify(plOut));
console.log('places', plOut.length);

// ---------- Road graph ----------
const roads = read('ne_10m_roads.geojson');
const nodes = []; const key = new Map();
const nodeId = (x, y) => { const k = r(x, 3) + ',' + r(y, 3); let id = key.get(k); if (id === undefined) { id = nodes.length; nodes.push([r(x, 4), r(y, 4)]); key.set(k, id); } return id; };
const edges = []; // [a,b,class,nameIdx]
const names = []; const nameIdx = new Map();
const nm = s => { s = s || ''; if (!nameIdx.has(s)) { nameIdx.set(s, names.length); names.push(s); } return nameIdx.get(s); };
const CLS = { 'Major Highway': 0, 'Secondary Highway': 1, 'Beltway': 2, 'Road': 3, 'Bypass': 2, 'Ferry Route': 9 };
const lineEnds = [];
for (const f of roads.features) {
  const p = f.properties; if (p.continent !== 'North America' || p.sov_a3 !== 'USA') continue;
  const cls = CLS[p.type] ?? 3; if (cls === 9) continue;
  for (const ln of lines(f.geometry)) {
    if (!ln.some(c => inBB(c, 0.5))) continue;
    let prev = null; const ids = [];
    for (const [x, y] of ln) { const id = nodeId(x, y); if (id !== prev) { ids.push(id); if (prev !== null) edges.push([prev, id, cls, nm(p.name)]); prev = id; } }
    if (ids.length > 1) lineEnds.push(ids[0], ids[ids.length - 1]);
  }
}
// Supplemental park roads missing from Natural Earth. Alignment is a straight-line approximation
// between known endpoints (distance error a few %); flagged as "approx." in road names.
const SUPPLEMENTAL = [
  { name: 'Kelbaker Rd (approx.)', pts: [[-116.0731, 35.2656], [-115.6536, 35.0125], [-115.6544, 34.7347]] },
];
for (const s of SUPPLEMENTAL) {
  let prev = null; for (const [x, y] of s.pts) { const id = nodeId(x, y); if (prev !== null) edges.push([prev, id, 1, nm(s.name)]); prev = id; }
  lineEnds.push(nodeId(...s.pts[0]), nodeId(...s.pts[s.pts.length - 1]));
}
// Connect dangling line ends to nearby vertices of other lines (Natural Earth junctions are not always noded).
const deg = new Map(); for (const [a, b] of edges) { deg.set(a, (deg.get(a) || 0) + 1); deg.set(b, (deg.get(b) || 0) + 1); }
const grid = new Map(); const G = 0.02;
nodes.forEach(([x, y], i) => { const k = Math.floor(x / G) + ':' + Math.floor(y / G); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); });
const hav = (a, b) => { const R = 6371008.8, t = Math.PI / 180; const dLat = (b[1] - a[1]) * t, dLng = (b[0] - a[0]) * t; const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * t) * Math.cos(b[1] * t) * Math.sin(dLng / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const adj = new Map(); for (const [a, b] of edges) { (adj.get(a) || adj.set(a, new Set()).get(a)).add(b); (adj.get(b) || adj.set(b, new Set()).get(b)).add(a); }
let joins = 0;
for (const e of new Set(lineEnds)) {
  if (deg.get(e) !== 1) continue;
  const [x, y] = nodes[e]; let best = -1, bd = 3000;
  for (let gx = -1; gx <= 1; gx++) for (let gy = -1; gy <= 1; gy++) {
    for (const j of grid.get((Math.floor(x / G) + gx) + ':' + (Math.floor(y / G) + gy)) || []) {
      if (j === e || adj.get(e)?.has(j)) continue; const d = hav(nodes[e], nodes[j]); if (d < bd) { bd = d; best = j; }
    }
  }
  if (best >= 0) { edges.push([e, best, 3, nm('connector')]); joins++; }
}
// Node true crossings (Natural Earth lines often cross without a shared vertex).
// Planning-grade assumption: highways that cross in the rural Southwest are connected by an interchange.
{
  const segGrid = new Map(); const SG = 0.1;
  edges.forEach(([a, b], i) => {
    const [x1, y1] = nodes[a], [x2, y2] = nodes[b];
    for (let gx = Math.floor(Math.min(x1, x2) / SG); gx <= Math.floor(Math.max(x1, x2) / SG); gx++)
      for (let gy = Math.floor(Math.min(y1, y2) / SG); gy <= Math.floor(Math.max(y1, y2) / SG); gy++) {
        const k = gx + ':' + gy; if (!segGrid.has(k)) segGrid.set(k, []); segGrid.get(k).push(i);
      }
  });
  const seen = new Set(); let cross = 0; const add = [];
  for (const list of segGrid.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const ei = list[i], ej = list[j]; const pk = ei < ej ? ei + '-' + ej : ej + '-' + ei; if (seen.has(pk)) continue; seen.add(pk);
    const [a, b] = edges[ei], [c, d] = edges[ej]; if (a === c || a === d || b === c || b === d) continue;
    if (edges[ei][3] === edges[ej][3]) continue; // same named road
    const [x1, y1] = nodes[a], [x2, y2] = nodes[b], [x3, y3] = nodes[c], [x4, y4] = nodes[d];
    const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4); if (Math.abs(den) < 1e-12) continue;
    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den, u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / den;
    if (t <= 0 || t >= 1 || u <= 0 || u >= 1) continue;
    const id = nodes.length; nodes.push([r(x1 + t * (x2 - x1), 4), r(y1 + t * (y2 - y1), 4)]);
    add.push([ei, id], [ej, id]); cross++;
  }
  // split edges at crossing nodes (an edge may be split several times; sort along the edge)
  const byEdge = new Map(); for (const [ei, id] of add) { if (!byEdge.has(ei)) byEdge.set(ei, []); byEdge.get(ei).push(id); }
  for (const [ei, ids] of byEdge) {
    const [a, b, c, n] = edges[ei]; const [ax, ay] = nodes[a];
    ids.sort((p, q) => Math.hypot(nodes[p][0] - ax, nodes[p][1] - ay) - Math.hypot(nodes[q][0] - ax, nodes[q][1] - ay));
    const chain = [a, ...ids, b]; edges[ei] = [chain[0], chain[1], c, n];
    for (let k = 1; k < chain.length - 1; k++) edges.push([chain[k], chain[k + 1], c, n]);
  }
  console.log('crossings noded', cross);
}
// Keep the largest connected component only.
const A = Array.from({ length: nodes.length }, () => []);
edges.forEach(([a, b], i) => { A[a].push(i); A[b].push(i); });
const comp = new Int32Array(nodes.length).fill(-1); let cc = 0; const sizes = [];
for (let s = 0; s < nodes.length; s++) { if (comp[s] >= 0) continue; let n = 0; const st = [s]; comp[s] = cc; while (st.length) { const u = st.pop(); n++; for (const ei of A[u]) { const [a, b] = edges[ei]; const v = a === u ? b : a; if (comp[v] < 0) { comp[v] = cc; st.push(v); } } } sizes.push(n); cc++; }
const main = sizes.indexOf(Math.max(...sizes));
const remap = new Int32Array(nodes.length).fill(-1); const nOut = [];
nodes.forEach((c, i) => { if (comp[i] === main) { remap[i] = nOut.length / 2; nOut.push(c[0], c[1]); } });
const eOut = [];
for (const [a, b, c, n] of edges) if (comp[a] === main) eOut.push(remap[a], remap[b], c, n);
fs.writeFileSync(path.join(outDir, 'roads.json'), JSON.stringify({ source: 'Natural Earth 1:10m roads v5 (public domain)', classes: ['Major Highway', 'Secondary Highway', 'Beltway', 'Road/connector'], names, n: nOut, e: eOut }));
console.log('nodes', nodes.length, 'kept', nOut.length / 2, 'edges', eOut.length / 4, 'joins', joins, 'components', cc, 'largest', sizes[main]);
