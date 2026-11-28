/* Core: utilities, sun times, the change/ops model, validation, eligibility and derived itinerary data.
 * Pure logic — no DOM. Shared by the browser app and the Node server (validation). */
(function (root) {
  'use strict';
  const TP = root.TP = root.TP || {};

  // ------------------------------------------------------------------ utils
  const U = TP.util = {};
  U.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.uid = (p = 'x') => p + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
  U.clone = o => o === undefined ? undefined : JSON.parse(JSON.stringify(o));
  U.getPath = (o, path) => path.split('.').reduce((a, k) => a == null ? undefined : a[k], o);
  U.setPath = (o, path, v) => {
    const ks = path.split('.'); let a = o;
    for (let i = 0; i < ks.length - 1; i++) { if (a[ks[i]] == null || typeof a[ks[i]] !== 'object') a[ks[i]] = {}; a = a[ks[i]]; }
    if (v === undefined) delete a[ks[ks.length - 1]]; else a[ks[ks.length - 1]] = v;
  };
  U.safeUrl = u => (typeof u === 'string' && /^https:\/\//i.test(u)) ? u : '';
  U.fmtMi = m => m == null || !isFinite(m) ? '—' : (m < 10 ? m.toFixed(1) : Math.round(m).toLocaleString()) + ' mi';
  U.fmtDur = min => { if (min == null || !isFinite(min)) return '—'; min = Math.round(min); const h = Math.floor(min / 60), m = min % 60; return h ? `${h} h${m ? ' ' + String(m).padStart(2, '0') + ' m' : ''}` : `${m} min`; };
  U.fmtClock = (min) => { if (min == null || !isFinite(min)) return '—'; min = ((Math.round(min) % 1440) + 1440) % 1440; let h = Math.floor(min / 60); const m = min % 60; const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${ap}`; };
  U.parseClock = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; };
  U.money = v => v == null || v === '' || !isFinite(+v) ? '—' : '$' + (+v).toLocaleString(undefined, { maximumFractionDigits: 0 });
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  U.dateParts = iso => { const [y, m, d] = iso.split('-').map(Number); const dt = new Date(Date.UTC(y, m - 1, d, 12)); return { y, m, d, dow: DOW[dt.getUTCDay()], mon: MON[m - 1], dt }; };
  U.fmtDate = (iso, long) => { if (!iso) return 'TBD'; const p = U.dateParts(iso); return long ? `${p.dow}, ${p.mon} ${p.d}, ${p.y}` : `${p.dow} ${p.mon} ${p.d}`; };
  U.addDays = (iso, n) => { const p = U.dateParts(iso); const dt = new Date(p.dt.getTime() + n * 864e5); return dt.toISOString().slice(0, 10); };
  U.daysBetween = (a, b) => Math.round((U.dateParts(b).dt - U.dateParts(a).dt) / 864e5);
  /** Minutes east of UTC for a timezone on a date (noon local). */
  U.tzOffset = (tz, iso) => {
    try {
      const p = U.dateParts(iso); const d = new Date(Date.UTC(p.y, p.m - 1, p.d, 19));
      const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
      const o = Object.fromEntries(f.formatToParts(d).map(x => [x.type, x.value]));
      const asUTC = Date.UTC(+o.year, +o.month - 1, +o.day, +o.hour % 24, +o.minute);
      return Math.round((asUTC - d.getTime()) / 60000);
    } catch { return 0; }
  };
  U.tzAbbr = (tz, iso) => {
    const off = U.tzOffset(tz, iso) / 60; const map = { '-5': 'CDT', '-6': tz === 'America/Chicago' ? 'CST' : 'MDT', '-7': tz === 'America/Phoenix' ? 'MST (AZ)' : tz === 'America/Denver' ? 'MST' : 'PDT', '-8': 'PST' };
    return map[String(off)] || `UTC${off >= 0 ? '+' : ''}${off}`;
  };
  /** Today's ISO date in a timezone. */
  U.todayIn = (tz, now = new Date()) => {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now); } catch { return now.toISOString().slice(0, 10); }
  };
  U.gmaps = (pts) => { // pts: [{lat,lng}] — first origin, last destination
    if (!pts.length) return '';
    if (pts.length === 1) return `https://www.google.com/maps/search/?api=1&query=${pts[0].lat},${pts[0].lng}`;
    const o = pts[0], d = pts[pts.length - 1], w = pts.slice(1, -1).slice(0, 8).map(p => `${p.lat},${p.lng}`).join('|');
    return `https://www.google.com/maps/dir/?api=1&origin=${o.lat},${o.lng}&destination=${d.lat},${d.lng}${w ? '&waypoints=' + encodeURIComponent(w) : ''}&travelmode=driving`;
  };
  U.amaps = (pts) => { if (!pts.length) return ''; const d = pts[pts.length - 1]; if (pts.length === 1) return `https://maps.apple.com/?ll=${d.lat},${d.lng}&q=${d.lat},${d.lng}`; const s = pts[0]; return `https://maps.apple.com/?saddr=${s.lat},${s.lng}&daddr=${d.lat},${d.lng}&dirflg=d`; };

  // ------------------------------------------------------------------ sun (NOAA algorithm)
  /** Sunrise/sunset in minutes after local midnight for lat/lng on ISO date with UTC offset (min). */
  TP.sun = function (lat, lng, iso, offsetMin) {
    const p = U.dateParts(iso), rad = Math.PI / 180;
    const jd = Date.UTC(p.y, p.m - 1, p.d) / 864e5 + 2440587.5;
    const calc = (rising) => {
      const t = (jd - 2451545.0) / 36525;
      const L0 = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
      const M = 357.52911 + t * (35999.05029 - 0.0001537 * t);
      const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
      const C = Math.sin(M * rad) * (1.914602 - t * (0.004817 + 0.000014 * t)) + Math.sin(2 * M * rad) * (0.019993 - 0.000101 * t) + Math.sin(3 * M * rad) * 0.000289;
      const trueLong = L0 + C, omega = 125.04 - 1934.136 * t, lambda = trueLong - 0.00569 - 0.00478 * Math.sin(omega * rad);
      const eps0 = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60, eps = eps0 + 0.00256 * Math.cos(omega * rad);
      const decl = Math.asin(Math.sin(eps * rad) * Math.sin(lambda * rad)) / rad;
      const y = Math.tan(eps * rad / 2) ** 2;
      const eqTime = 4 / rad * (y * Math.sin(2 * L0 * rad) - 2 * e * Math.sin(M * rad) + 4 * e * y * Math.sin(M * rad) * Math.cos(2 * L0 * rad) - 0.5 * y * y * Math.sin(4 * L0 * rad) - 1.25 * e * e * Math.sin(2 * M * rad));
      const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl * rad)) - Math.tan(lat * rad) * Math.tan(decl * rad)) / rad;
      const utcMin = 720 - 4 * (lng + (rising ? ha : -ha)) - eqTime;
      return utcMin + offsetMin;
    };
    const rise = calc(true), set = calc(false);
    return { rise, set, daylightMin: set - rise };
  };

  // ------------------------------------------------------------------ enums
  TP.enums = {
    colls: ['places', 'activities', 'accommodations', 'chargers', 'days', 'reservations', 'checklist', 'costs', 'notes', 'trip'],
    placeKinds: ['town', 'park', 'hike', 'beach', 'view', 'attraction', 'restaurant', 'hotel'],
    dog: { full: 'Fully dog-friendly', partial: 'Partially / restricted', none: 'Dogs not permitted', unverified: 'Unverified' },
    priority: { must: 'Must-see', preferred: 'Preferred', optional: 'Optional', backup: 'Backup' },
    hotelStatus: { research: 'Research needed', candidate: 'Candidate identified', 'pet-verify': 'Pet policy verification needed', preferred: 'Preferred', booked: 'Booked', cancelled: 'Cancelled', alternative: 'Alternative', 'screened-out': 'Screened out' },
    verify: { checked: 'Checked (official source)', reported: 'Reported — confirm', conflict: 'Conflicting sources', unverified: 'Unverified' },
    ev: { onsite: 'Verified on-site', restricted: 'On-site with restrictions', nearby: 'Nearby public charging', none: 'None identified', unverified: 'Unverified' },
    chargerKinds: { supercharger: 'Tesla Supercharger', destination: 'Tesla Destination Charger', dcfc: 'Other DC fast (adapter)', l2: 'Other Level 2 (adapter)' },
    categories: { national_park: 'National parks', hiking: 'Hiking', scenic: 'Scenic drives', beach: 'Beaches', historic: 'Historic', town: 'Small towns', shopping: 'Shopping & local', restaurant: 'Restaurants', viewpoint: 'Viewpoints', holiday: 'Holiday', dog_park: 'Dog parks', attraction: 'Attractions', backup: 'Backup' },
    costStatus: { estimated: 'Estimated', quoted: 'Quoted', booked: 'Booked', actual: 'Actual' },
    costCats: { lodging: 'Accommodation', taxes: 'Taxes & resort fees', parking: 'Parking', pets: 'Pet fees', charging: 'EV charging', park: 'Park admission', permits: 'Permits', activities: 'Activities', dining: 'Dining', misc: 'Miscellaneous' },
  };

  // ------------------------------------------------------------------ state shape
  /** Normalize a seed/export into the entity-map state. */
  TP.fromSeed = (seed) => ({
    places: seed.places || {}, activities: seed.activities || {}, accommodations: seed.accommodations || {}, chargers: seed.chargers || {},
    days: seed.days || {}, reservations: seed.reservations || {}, checklist: seed.checklist || {}, costs: seed.costs || {}, notes: seed.notes || {},
    trip: { meta: seed.meta || seed.trip?.meta || {}, settings: seed.settings || seed.trip?.settings || {}, climate: seed.climate || seed.trip?.climate || {} },
  });
  TP.toExport = (state) => ({ format: 'christmas-road-trip/v1', exportedAt: new Date().toISOString(), meta: state.trip.meta, settings: state.trip.settings, climate: state.trip.climate,
    places: state.places, activities: state.activities, accommodations: state.accommodations, chargers: state.chargers, days: state.days, reservations: state.reservations, checklist: state.checklist, costs: state.costs, notes: state.notes });
  TP.emptyState = () => TP.fromSeed({});

  // ------------------------------------------------------------------ ops
  /* op = {t:'put', c:coll, id, v}  create/replace entity
   *    | {t:'set', c, id, p:'path.in.entity', v}   (v undefined → remove field)
   *    | {t:'del', c, id} */
  TP.applyOps = function (state, ops) {
    const inverse = [];
    for (const op of ops) {
      const coll = state[op.c]; if (!coll) throw new Error('Unknown collection ' + op.c);
      const prev = U.clone(coll[op.id]);
      if (op.t === 'put') { coll[op.id] = U.clone(op.v); inverse.unshift(prev === undefined ? { t: 'del', c: op.c, id: op.id } : { t: 'put', c: op.c, id: op.id, v: prev }); }
      else if (op.t === 'set') {
        if (!coll[op.id]) throw new Error(`${op.c}/${op.id} does not exist`);
        const before = U.clone(U.getPath(coll[op.id], op.p)); U.setPath(coll[op.id], op.p, U.clone(op.v));
        inverse.unshift({ t: 'set', c: op.c, id: op.id, p: op.p, v: before });
      } else if (op.t === 'del') { if (prev !== undefined) { delete coll[op.id]; inverse.unshift({ t: 'put', c: op.c, id: op.id, v: prev }); } }
      else throw new Error('Unknown op ' + op.t);
    }
    return inverse;
  };
  TP.touched = ops => [...new Set(ops.map(o => o.c + '/' + o.id))];

  /** Describe an op in words for history and proposals. */
  TP.describeOp = function (state, op) {
    const name = (c, id) => { const e = state[c]?.[id]; return e?.name || e?.title || e?.text || (c === 'days' && e ? `Day ${e.n}` : id); };
    const ent = `${name(op.c, op.id)}`;
    if (op.t === 'put') return state[op.c]?.[op.id] ? `Replace ${ent}` : `Add ${({ places: 'place', activities: 'activity', accommodations: 'accommodation', chargers: 'charger', days: 'day', reservations: 'reservation', checklist: 'checklist item', costs: 'cost', notes: 'note' })[op.c] || op.c} “${op.v?.name || op.v?.title || op.v?.text || op.id}”`;
    if (op.t === 'del') return `Remove ${ent}`;
    const v = op.v; let vs;
    if (op.p === 'endPlaceId' || op.p === 'startPlaceId') vs = state.places[v]?.name || v;
    else if (op.p === 'accommodationId') vs = v ? (state.accommodations[v]?.name || v) : 'none';
    else if (op.p === 'stops') vs = Array.isArray(v) ? v.map(s => state.activities[s.activityId]?.name || s.activityId).join(', ') || 'no stops' : '';
    else vs = typeof v === 'object' ? JSON.stringify(v).slice(0, 80) : String(v);
    return `${ent}: set ${op.p.replace(/\./g, ' › ')} → ${vs}`;
  };

  /** Risk of an op for AI autonomy. 'high' always needs approval. */
  TP.opRisk = function (state, op) {
    if (op.c === 'days') {
      if (op.t !== 'set') return 'high';
      if (['endPlaceId', 'startPlaceId', 'accommodationId', 'date', 'n'].includes(op.p)) return 'high';
      if (op.p === 'stops') {
        const before = state.days[op.id]?.stops || [], after = op.v || [];
        const removed = before.filter(s => !after.some(a => a.id === s.id));
        if (removed.some(s => (s.priority || state.activities[s.activityId]?.priority) === 'must')) return 'high';
        const added = after.filter(a => !before.some(s => s.id === a.id));
        if (added.some(s => (s.priority || state.activities[s.activityId]?.priority) === 'must')) return 'high';
        return 'medium';
      }
      return 'low';
    }
    if (op.c === 'accommodations') {
      const cur = state.accommodations[op.id];
      if (op.t === 'del') return 'high';
      if (cur?.status === 'booked') return 'high';
      if (op.t === 'set' && op.p === 'status' && (op.v === 'booked' || op.v === 'cancelled')) return 'high';
      return 'low';
    }
    if (op.t === 'del') { const e = state[op.c]?.[op.id]; if (e?.priority === 'high' || e?.priority === 'must') return 'high'; return 'medium'; }
    if (op.c === 'trip') return 'high';
    return 'low';
  };

  // ------------------------------------------------------------------ validation
  const isNum = v => typeof v === 'number' && isFinite(v);
  TP.validateEntity = function (state, c, id, v) {
    const err = [];
    if (!v || typeof v !== 'object') return ['must be an object'];
    if (v.id !== undefined && v.id !== id) err.push('id mismatch');
    const needName = { places: 'name', activities: 'name', accommodations: 'name', chargers: 'name', reservations: 'title', checklist: 'text', costs: 'label' }[c];
    if (needName && (typeof v[needName] !== 'string' || !v[needName].trim())) err.push(`${needName} is required`);
    if (c === 'places' || c === 'chargers') {
      if (!isNum(v.lat) || v.lat < 24 || v.lat > 50) err.push('latitude out of range for this trip');
      if (!isNum(v.lng) || v.lng < -125 || v.lng > -93) err.push('longitude out of range for this trip');
    }
    if (c === 'places' && v.kind && !TP.enums.placeKinds.includes(v.kind)) err.push('unknown place kind ' + v.kind);
    if (c === 'activities') {
      if (!state.places[v.placeId]) err.push('placeId must reference an existing place');
      if (v.dog && !TP.enums.dog[v.dog.status]) err.push('dog.status must be full|partial|none|unverified');
      if (v.priority && !TP.enums.priority[v.priority]) err.push('bad priority');
    }
    if (c === 'accommodations') {
      if (v.status && !TP.enums.hotelStatus[v.status]) err.push('bad status');
      if (v.placeId && !state.places[v.placeId]) err.push('placeId must reference an existing place');
    }
    if (c === 'chargers' && !TP.enums.chargerKinds[v.kind]) err.push('bad charger kind');
    if (c === 'days') {
      if (!state.places[v.endPlaceId]) err.push('endPlaceId must reference a place');
      if (v.startPlaceId && !state.places[v.startPlaceId]) err.push('startPlaceId must reference a place');
      if (v.accommodationId && !state.accommodations[v.accommodationId]) err.push('accommodationId must reference an accommodation');
      if (!Array.isArray(v.stops)) err.push('stops must be an array');
      else {
        const ids = new Set();
        v.stops.forEach(s => { if (!state.activities[s.activityId]) err.push(`stop ${s.id}: unknown activity ${s.activityId}`); if (ids.has(s.id)) err.push('duplicate stop id ' + s.id); ids.add(s.id); if (s.priority && !TP.enums.priority[s.priority]) err.push('bad stop priority'); });
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date || '')) err.push('date must be YYYY-MM-DD');
    }
    return err;
  };
  /** Validate a set of ops by applying to a clone. Returns {ok, errors, warnings, next}. */
  TP.validateOps = function (state, ops) {
    const errors = [], warnings = [];
    if (!Array.isArray(ops) || !ops.length) return { ok: false, errors: ['No operations'], warnings };
    const next = U.clone(state);
    for (const op of ops) {
      if (!op || !['put', 'set', 'del'].includes(op.t)) { errors.push('Unknown operation type'); continue; }
      if (!TP.enums.colls.includes(op.c)) { errors.push('Unknown collection ' + op.c); continue; }
      if (typeof op.id !== 'string' || !/^[A-Za-z0-9_\-]{1,64}$/.test(op.id)) { errors.push('Bad id ' + op.id); continue; }
      if (op.t === 'set' && (typeof op.p !== 'string' || /__proto__|constructor|prototype/.test(op.p))) { errors.push('Bad path'); continue; }
      if (op.t === 'set' && op.c === 'days' && op.p === 'id') { errors.push('Cannot change ids'); continue; }
      try { TP.applyOps(next, [op]); } catch (e) { errors.push(e.message); continue; }
    }
    if (!errors.length) {
      for (const k of TP.touched(ops)) {
        const [c, id] = k.split('/'); const v = next[c][id]; if (v === undefined || c === 'trip') continue;
        TP.validateEntity(next, c, id, v).forEach(e => errors.push(`${c}/${id}: ${e}`));
      }
      // referential integrity: deleted entities still referenced
      for (const op of ops.filter(o => o.t === 'del')) {
        if (op.c === 'places' && (Object.values(next.activities).some(a => a.placeId === op.id) || Object.values(next.days).some(d => d.endPlaceId === op.id))) errors.push(`Place ${op.id} is still referenced`);
        if (op.c === 'activities' && Object.values(next.days).some(d => d.stops.some(s => s.activityId === op.id))) errors.push(`Activity ${op.id} is still on a day — remove the stop first`);
        if (op.c === 'accommodations' && Object.values(next.days).some(d => d.accommodationId === op.id)) errors.push(`Accommodation ${op.id} is assigned to a night`);
      }
      // constraint warnings
      for (const k of TP.touched(ops)) {
        const [c, id] = k.split('/');
        if (c === 'accommodations' && next.accommodations[id]) { const el = TP.eligibility(next, next.accommodations[id]); if (el.level === 'fails') warnings.push(`${next.accommodations[id].name} fails the 3-dog / 35 lb requirement: ${el.reasons.join('; ')}`); else if (el.level !== 'eligible') warnings.push(`${next.accommodations[id].name}: pet policy needs verification`); }
        if (c === 'days' && next.days[id]?.accommodationId) { const a = next.accommodations[next.days[id].accommodationId]; const el = a && TP.eligibility(next, a); if (el && el.level === 'fails') warnings.push(`Day ${next.days[id].n} is assigned to a hotel that fails the dog requirement`); }
      }
      // duplicate names in places
      for (const op of ops.filter(o => o.t === 'put' && (o.c === 'places' || o.c === 'activities'))) {
        const nm = (op.v?.name || '').trim().toLowerCase();
        const dup = Object.values(state[op.c]).find(e => e.id !== op.id && (e.name || '').trim().toLowerCase() === nm);
        if (dup) warnings.push(`Possible duplicate of existing ${op.c.slice(0, -1)} “${dup.name}” (${dup.id})`);
      }
    }
    return { ok: !errors.length, errors, warnings, next };
  };

  // ------------------------------------------------------------------ dog eligibility
  TP.eligibility = function (state, h) {
    const req = state.trip.meta.dogs || { count: 3, minWeightLb: 35 };
    const p = h.pets || {}; const reasons = [], unknown = [];
    if (h.status === 'screened-out') return { level: 'fails', reasons: [h.screenReason || 'Screened out'], label: 'Fails requirements' };
    let fail = false;
    if (p.maxDogs === 'conflict') unknown.push('Sources disagree on number of dogs');
    else if (typeof p.maxDogs === 'number') { if (p.maxDogs < req.count) { fail = true; reasons.push(`Max ${p.maxDogs} dogs`); } }
    else if (p.maxDogs !== 'no-limit') unknown.push('Maximum dogs not stated');
    if (typeof p.perDogLb === 'number' && p.perDogLb < req.minWeightLb) { fail = true; reasons.push(`${p.perDogLb} lb per-dog limit`); }
    else if (p.perDogLb == null) unknown.push('Per-dog weight limit not stated');
    if (typeof p.combinedLb === 'number' && p.combinedLb < req.count * req.minWeightLb) { fail = true; reasons.push(`${p.combinedLb} lb combined limit`); }
    if (fail) return { level: 'fails', reasons, label: 'Fails requirements' };
    if (unknown.length) return { level: 'verify', reasons: unknown, label: p.verify === 'conflict' || p.maxDogs === 'conflict' ? 'Conflicting policy' : 'Verify pet policy' };
    if (p.verify === 'checked') return { level: 'eligible', reasons: ['Meets 3 dogs ≥35 lb per published policy — confirm at booking'], label: 'Meets requirements' };
    return { level: 'likely', reasons: ['Policy from a third-party source'], label: 'Likely — confirm' };
  };

  // ------------------------------------------------------------------ derived itinerary
  const R = () => root.TPRouting;
  TP.sortedDays = state => Object.values(state.days).sort((a, b) => a.n - b.n || a.date.localeCompare(b.date));
  TP.nightPlaceId = (state, d) => { const a = d.accommodationId && state.accommodations[d.accommodationId]; if (a?.placeId && state.places[a.placeId]) { const ap = state.places[a.placeId], ep = state.places[d.endPlaceId]; if (!ep || R().hav(ap.lng, ap.lat, ep.lng, ep.lat) < 40000) return a.placeId; } return d.endPlaceId; };
  TP.startPlaceId = (state, d) => { if (d.startPlaceId) return d.startPlaceId; const ds = TP.sortedDays(state); const i = ds.findIndex(x => x.id === d.id); return i > 0 ? TP.nightPlaceId(state, ds[i - 1]) : state.trip.meta.origin; };
  TP.phaseOf = d => d.n <= 4 ? 'outbound' : d.n <= 8 ? 'coast' : 'return';
  TP.stopIncluded = (state, s) => s.include !== undefined ? s.include : ['must', 'preferred'].includes(s.priority || state.activities[s.activityId]?.priority);
  TP.stopPriority = (state, s) => s.priority || state.activities[s.activityId]?.priority || 'optional';

  const planCache = new Map();
  TP.clearPlanCache = () => planCache.clear();
  /** Full derived plan of one day. */
  TP.planDay = function (state, dayId) {
    const d = state.days[dayId]; if (!d) return null;
    const S = state.trip.settings || {};
    const key = JSON.stringify([d, TP.startPlaceId(state, d), TP.nightPlaceId(state, d), S.chargeAllowanceMinPer100Mi, S.dogBreakMinPer2h, d.accommodationId && state.accommodations[d.accommodationId]?.placeId]);
    if (planCache.has(dayId) && planCache.get(dayId).key === key) return planCache.get(dayId).plan;
    const P = state.places;
    const start = P[TP.startPlaceId(state, d)], end = P[TP.nightPlaceId(state, d)];
    const stops = d.stops.map(s => ({ ...s, act: state.activities[s.activityId], place: P[state.activities[s.activityId]?.placeId], prio: TP.stopPriority(state, s), included: TP.stopIncluded(state, s) }));
    const seq = [start, ...stops.filter(s => s.included && s.place).map(s => s.place), end].filter(Boolean);
    const legs = []; const alerts = [];
    for (let i = 0; i < seq.length - 1; i++) {
      const a = seq[i], b = seq[i + 1];
      if (a.id === b.id) { legs.push({ from: a, to: b, miles: 0, driveMin: 0, coords: [], quality: 'none', roads: [] }); continue; }
      let r = null; try { r = R()?.loaded() ? R().route(a, b) : null; } catch { r = null; }
      if (!r) { const mi = R() ? R().hav(a.lng, a.lat, b.lng, b.lat) * 1.3 / 1609.344 : 0; r = { coords: [[a.lat, a.lng], [b.lat, b.lng]], miles: mi, driveMin: mi / 55 * 60, quality: 'estimate', roads: [], stubMiles: mi }; }
      legs.push({ from: a, to: b, ...r });
    }
    const miles = legs.reduce((s, l) => s + l.miles, 0), driveMin = legs.reduce((s, l) => s + l.driveMin, 0);
    const chargeMin = miles > 150 ? Math.round((miles - 150) * (S.chargeAllowanceMinPer100Mi ?? 12) / 100) : 0;
    const dogBreakMin = Math.floor(driveMin / 120) * (S.dogBreakMinPer2h ?? 15);
    // timeline
    const tl = []; const startTz = start?.tz || 'America/Chicago';
    let t = U.parseClock(d.departTime) ?? 8 * 60; let curTz = startTz; let mealDone = false;
    const offs = tz => U.tzOffset(tz, d.date);
    tl.push({ type: 'depart', t, tz: curTz, label: `Depart ${start?.name || '?'}`, place: start });
    let si = 0; const incl = stops.filter(s => s.included && s.place);
    legs.forEach((l, i) => {
      if (l.miles > 0.2) {
        const extra = (miles ? chargeMin * l.miles / miles : 0) + (driveMin ? dogBreakMin * l.driveMin / driveMin : 0);
        tl.push({ type: 'drive', t, tz: curTz, label: `${U.fmtMi(l.miles)} · ${U.fmtDur(l.driveMin)} drive${l.roads?.length ? ' via ' + l.roads.slice(0, 4).join(', ') : ''}`, leg: l, extra });
        t += l.driveMin + extra;
        if (!mealDone && t >= 12 * 60 && l.driveMin > 90) { tl.push({ type: 'meal', t, tz: curTz, label: 'Lunch window (~45 min, dog break)' }); t += 45; mealDone = true; }
      }
      if (l.to.tz && l.to.tz !== curTz) { const delta = offs(l.to.tz) - offs(curTz); if (delta) { tl.push({ type: 'tz', t: t + delta, tz: l.to.tz, label: `Time zone change: ${U.tzAbbr(curTz, d.date)} → ${U.tzAbbr(l.to.tz, d.date)} (${delta > 0 ? '+' : ''}${delta / 60} h)` }); t += delta; } curTz = l.to.tz; }
      if (i < legs.length - 1) {
        const s = incl[si++]; const dur = s.durationMin ?? s.act?.durationMin ?? 60;
        tl.push({ type: 'stop', t, tz: curTz, end: t + dur, label: s.act?.name, stop: s, place: s.place }); t += dur;
        if (!mealDone && t >= 12.5 * 60) { tl.push({ type: 'meal', t, tz: curTz, label: 'Lunch (~45 min)' }); t += 45; mealDone = true; }
      }
    });
    tl.push({ type: 'arrive', t, tz: curTz, label: `Arrive ${end?.name || '?'}`, place: end });
    // sun at the main outdoor stop (or end)
    const sunAt = incl[0]?.place || end || start;
    const sun = sunAt ? TP.sun(sunAt.lat, sunAt.lng, d.date, offs(sunAt.tz)) : null;
    const endSun = end ? TP.sun(end.lat, end.lng, d.date, offs(end.tz)) : null;
    // dog participation
    const dc = { full: 0, partial: 0, none: 0, unverified: 0 };
    incl.forEach(s => dc[s.act?.dog?.status || 'unverified']++);
    const n = incl.length; const dogScore = n ? (dc.full + dc.partial * 0.5) / n : null;
    // alerts
    if (driveMin > 8 * 60) alerts.push({ level: 'warn', text: `Long driving day: ~${U.fmtDur(driveMin)} behind the wheel before charging and breaks.` });
    const travelMin = driveMin + chargeMin + dogBreakMin + (mealDone ? 45 : 0) + incl.reduce((s, x) => s + (x.durationMin ?? x.act?.durationMin ?? 60), 0);
    if (travelMin > 12 * 60) alerts.push({ level: 'bad', text: `Overly ambitious: ~${U.fmtDur(travelMin)} door to door. Consider moving a stop or using an alternative overnight.` });
    if (endSun && tl[tl.length - 1].t > endSun.set + 120 && miles > 60) alerts.push({ level: 'warn', text: `Arrival ~${U.fmtClock(tl[tl.length - 1].t)}, about ${U.fmtDur(tl[tl.length - 1].t - endSun.set)} after sunset — night driving.` });
    tl.filter(x => x.type === 'stop').forEach(x => { const sp = x.place; if (!sp) return; const ss = TP.sun(sp.lat, sp.lng, d.date, offs(sp.tz)); if (['park', 'hike', 'beach', 'view'].includes(sp.kind) && x.t > ss.set - 20) alerts.push({ level: 'warn', text: `${x.label} starts ~${U.fmtClock(x.t)}, after/near sunset (${U.fmtClock(ss.set)}).` }); });
    if (dc.none >= 2) alerts.push({ level: 'warn', text: `${dc.none} activities exclude the dogs — reconsider.` });
    const acc = d.accommodationId && state.accommodations[d.accommodationId];
    if (acc && acc.placeId && P[acc.placeId] && P[d.endPlaceId] && R() && R().hav(P[acc.placeId].lng, P[acc.placeId].lat, P[d.endPlaceId].lng, P[d.endPlaceId].lat) > 40000) alerts.push({ level: 'bad', text: `Assigned hotel ${acc.name} is not near the overnight target ${P[d.endPlaceId].name}. Pick a hotel for the new overnight.` });
    if (acc) { const el = TP.eligibility(state, acc); if (el.level === 'fails') alerts.push({ level: 'bad', text: `${acc.name} fails the dog requirement: ${el.reasons.join('; ')}` }); else if (el.level !== 'eligible') alerts.push({ level: 'info', text: `${acc.name}: ${el.label.toLowerCase()} (${el.reasons.join('; ')}).` }); }
    if (!acc && d.n < 16) alerts.push({ level: 'info', text: 'No accommodation chosen for tonight.' });
    if (legs.some(l => l.quality === 'approximate' || l.quality === 'estimate')) alerts.push({ level: 'info', text: 'Part of today’s route uses approximate access roads (dashed on the map).' });
    const coords = legs.flatMap(l => l.coords || []);
    const plan = { day: d, start, end, stops, legs, coords, miles, driveMin, chargeMin, dogBreakMin, travelMin, timeline: tl, sun, endSun, sunAt, dog: { ...dc, n, score: dogScore }, alerts, phase: TP.phaseOf(d), accommodation: acc || null };
    planCache.set(dayId, { key, plan });
    return plan;
  };

  // ------------------------------------------------------------------ charging analysis
  TP.isFast = c => (c.kind === 'supercharger' || c.kind === 'dcfc') && c.status !== 'unconfirmed';
  /** Trip-wide fast-charger gaps along the concatenated route. */
  TP.chargingAnalysis = function (state) {
    const S = state.trip.settings; const corridor = S.routeCorridorMi ?? 12, threshold = S.gapThresholdMi ?? 120;
    const days = TP.sortedDays(state); const perDay = {}; const allPts = []; let offset = 0;
    const chargers = Object.values(state.chargers);
    for (const d of days) {
      const p = TP.planDay(state, d.id); const coords = p.coords; if (!coords.length) { perDay[d.id] = { along: [], miles: 0 }; continue; }
      const along = [];
      for (const c of chargers) {
        const pr = R().project(coords, c.lat, c.lng); if (pr.offMiles > corridor) continue;
        const scale = pr.totalMiles ? p.miles / pr.totalMiles : 1; // routed miles include access stubs
        along.push({ charger: c, alongMiles: pr.alongMiles * scale, offMiles: pr.offMiles });
      }
      along.sort((a, b) => a.alongMiles - b.alongMiles);
      perDay[d.id] = { along, miles: p.miles, offset };
      along.filter(a => TP.isFast(a.charger)).forEach(a => allPts.push({ ...a, tripMiles: offset + a.alongMiles, dayId: d.id }));
      offset += p.miles;
    }
    // de-duplicate consecutive (same charger across adjacent day boundary)
    const pts = allPts.sort((a, b) => a.tripMiles - b.tripMiles);
    const gaps = []; let prev = { tripMiles: 0, label: 'Dallas (start)', dayId: days[0]?.id };
    for (const p of pts) { const g = p.tripMiles - prev.tripMiles; if (g > threshold) gaps.push({ from: prev, to: { ...p, label: p.charger.name }, miles: g }); prev = { ...p, label: p.charger.name }; }
    if (offset - prev.tripMiles > threshold) gaps.push({ from: prev, to: { tripMiles: offset, label: 'Dallas (end)' }, miles: offset - prev.tripMiles });
    // map gaps onto day coordinates for drawing
    const dayOf = m => { for (const d of days) { const pd = perDay[d.id]; if (m >= pd.offset && m <= pd.offset + pd.miles + 0.01) return { d, local: m - pd.offset }; } return null; };
    for (const g of gaps) {
      const seg = []; const a = g.from.tripMiles, b = g.to.tripMiles;
      for (const d of days) {
        const pd = perDay[d.id]; if (pd.offset + pd.miles < a || pd.offset > b) continue;
        const p = TP.planDay(state, d.id); let acc = 0; const scale = (() => { let tot = 0; for (let i = 1; i < p.coords.length; i++) tot += R().hav(p.coords[i - 1][1], p.coords[i - 1][0], p.coords[i][1], p.coords[i][0]); return tot ? p.miles / (tot / 1609.344) : 1; })();
        for (let i = 0; i < p.coords.length; i++) {
          if (i) acc += R().hav(p.coords[i - 1][1], p.coords[i - 1][0], p.coords[i][1], p.coords[i][0]) / 1609.344 * scale;
          const m = pd.offset + acc; if (m >= a && m <= b) seg.push(p.coords[i]);
        }
      }
      g.coords = seg; g.days = [...new Set([dayOf(a)?.d.n, dayOf(b)?.d.n].filter(Boolean))];
    }
    return { perDay, gaps, threshold, totalMiles: offset, fastCount: new Set(pts.map(p => p.charger.id)).size };
  };
  TP.overnightCharging = function (state, d) {
    const acc = d.accommodationId && state.accommodations[d.accommodationId];
    if (!acc) return { status: 'none-assigned', label: 'No hotel chosen' };
    const ev = acc.ev || {}; return { status: ev.status || 'unverified', label: TP.enums.ev[ev.status || 'unverified'], note: ev.note, type: ev.type, acc };
  };

  // ------------------------------------------------------------------ trip stats
  TP.tripStats = function (state, now = new Date()) {
    const days = TP.sortedDays(state); const meta = state.trip.meta;
    let miles = 0, driveMin = 0, approx = false;
    const parks = new Set(); const plans = days.map(d => TP.planDay(state, d.id));
    plans.forEach(p => { miles += p.miles; driveMin += p.driveMin; if (p.legs.some(l => l.quality !== 'routed' && l.quality !== 'none' && l.quality !== 'local')) approx = true; p.stops.filter(s => s.included).forEach(s => { const pl = s.place; const park = pl?.kind === 'park' ? pl : pl?.parent ? state.places[pl.parent] : null; if (park && park.kind === 'park') parks.add(park.id); }); });
    const nights = days.filter(d => d.n < days.length);
    const booked = nights.filter(d => state.accommodations[d.accommodationId]?.status === 'booked').length;
    const chosen = nights.filter(d => d.accommodationId).length;
    const tz = state.places[meta.origin]?.tz || 'America/Chicago';
    const today = U.todayIn(tz, now);
    const toStart = U.daysBetween(today, meta.start), toEnd = U.daysBetween(today, meta.end);
    const phase = toStart > 14 ? 'Planning' : toStart > 0 ? 'Final preparation' : toEnd >= 0 ? 'Underway' : 'Completed';
    const todayDay = days.find(d => d.date === today) || null;
    const decisions = [];
    days.forEach(d => {
      if (d.n < days.length && !d.accommodationId) decisions.push({ dayId: d.id, text: `Day ${d.n} (${U.fmtDate(d.date)}): choose accommodation near ${state.places[d.endPlaceId]?.name}` });
      if (d.provisional) decisions.push({ dayId: d.id, text: `Day ${d.n}: ${d.title} is provisional` });
      if (d.flexible) decisions.push({ dayId: d.id, text: `Day ${d.n}: flexible day — keep on the coast or reallocate` });
    });
    Object.values(state.accommodations).forEach(a => { if (['preferred', 'candidate', 'pet-verify'].includes(a.status) && days.some(d => d.accommodationId === a.id) && TP.eligibility(state, a).level !== 'eligible') decisions.push({ accId: a.id, text: `Verify pet policy: ${a.name}` }); });
    const deadlines = [
      ...Object.values(state.reservations).filter(r => r.status !== 'done').map(r => ({ title: r.title, date: r.deadline, id: r.id, kind: 'reservation' })),
      ...Object.values(state.accommodations).filter(a => a.cancelBy).map(a => ({ title: `Cancel-by: ${a.name}`, date: a.cancelBy, id: a.id, kind: 'hotel' })),
    ].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
    return { miles, driveMin, approx, parks: [...parks], nights: nights.length, booked, chosen, toStart, toEnd, phase, today, todayDay, decisions, deadlines, plans, totalDays: days.length };
  };

  // ------------------------------------------------------------------ AI contract
  TP.ai = TP.ai || {};
  TP.ai.contextPack = function (state, history = []) {
    const days = TP.sortedDays(state).map(d => {
      const p = TP.planDay(state, d.id); const acc = d.accommodationId && state.accommodations[d.accommodationId];
      return { id: d.id, n: d.n, date: d.date, holiday: d.holiday, title: d.title, start: p.start?.id, endPlaceId: d.endPlaceId, altOvernightIds: d.altOvernightIds, accommodationId: d.accommodationId, accommodationStatus: acc?.status, candidateHotelIds: d.candidateHotelIds,
        stops: d.stops.map(s => ({ id: s.id, activityId: s.activityId, priority: TP.stopPriority(state, s), included: TP.stopIncluded(state, s) })), departTime: d.departTime, notes: d.notes,
        derived: { miles: Math.round(p.miles), driveHours: +(p.driveMin / 60).toFixed(1), doorToDoorHours: +(p.travelMin / 60).toFixed(1), dogScore: p.dog.score, alerts: p.alerts.map(a => a.text) } };
    });
    const brief = (o, f) => Object.fromEntries(Object.values(o).map(e => [e.id, f(e)]));
    return {
      trip: state.trip.meta, settings: state.trip.settings,
      constraints: ['All accommodations must allow 3 dogs in one room, each at least 35 lb; no incompatible combined weight limit; policy verified with a credible source.', 'Prefer Marriott Bonvoy, World of Hyatt, Hilton Honors, IHG; independents OK.', 'Most activities should include the dogs.', 'Tesla Dog Mode never overrides rules against unattended pets.', 'Never mark anything booked or make reservations or purchases.', 'Do not invent prices, pet policies, coordinates, charger locations or hours. Use null/"unverified" and say what to verify.', 'Excluded: Pinnacles, Sequoia, Kings Canyon.'],
      days,
      places: brief(state.places, p => ({ name: p.name, kind: p.kind, lat: p.lat, lng: p.lng, state: p.state, optional: !!p.optional })),
      activities: brief(state.activities, a => ({ name: a.name, placeId: a.placeId, category: a.category, priority: a.priority, durationMin: a.durationMin, dog: a.dog?.status })),
      accommodations: brief(state.accommodations, h => ({ name: h.name, placeId: h.placeId, status: h.status, eligibility: TP.eligibility(state, h).level, ev: h.ev?.status })),
      chargers: brief(state.chargers, c => ({ name: c.name, kind: c.kind, lat: c.lat, lng: c.lng, status: c.status })),
      recentChanges: history.slice(0, 15).map(h => ({ at: h.at, by: h.by?.kind, reason: h.reason, ops: h.ops?.length })),
    };
  };
  TP.ai.instructions = `You are the planning assistant inside a shared road-trip planner. You receive the current trip data as JSON.
Reply with ONE JSON object only (no markdown fences), shaped:
{"reply": "<concise answer for the travelers, plain text>",
 "proposal": null | {"title": "<short>", "reason": "<why>", "sources": [{"label": "...", "url": "https://...", "kind": "official|third-party|ai"}], "ops": [ ... ]}}
Operations modify the shared dataset. Allowed ops:
 {"t":"set","c":"days","id":"d3","p":"endPlaceId","v":"yuma"}            // change a field (dot paths allowed, e.g. "pets.maxDogs")
 {"t":"set","c":"days","id":"d3","p":"stops","v":[{"id":"s3a","activityId":"a_chir_drive","priority":"must"}]}  // replace a day's stop list (keep existing stop ids; new stops need new unique ids like "s3_x1")
 {"t":"put","c":"places","id":"new_id","v":{ "id":"new_id","name":"...","kind":"town|park|hike|beach|view|attraction|restaurant|hotel","lat":0,"lng":0,"state":"CA","tz":"America/Los_Angeles","coord":"approx"}}
 {"t":"put","c":"activities","id":"a_new","v":{"id":"a_new","name":"...","placeId":"<existing or new place id>","category":"hiking|scenic|beach|historic|town|restaurant|viewpoint|holiday|dog_park|attraction|national_park|backup","priority":"must|preferred|optional|backup","durationMin":60,"dog":{"status":"full|partial|none|unverified","notes":"..."},"verify":"unverified"}}
 {"t":"put","c":"accommodations","id":"h_new","v":{"id":"h_new","name":"...","placeId":"...","status":"research|candidate|pet-verify|alternative","pets":{"maxDogs":null,"perDogLb":null,"combinedLb":null,"verify":"unverified","maxDogsNote":"..."},"ev":{"status":"unverified"},"costs":{}}}
 {"t":"del","c":"activities","id":"..."}
Collections: places, activities, accommodations, chargers, days, reservations, checklist, costs, notes.
Rules: Use only ids that exist in the data unless you create them with "put" in the same proposal (put new places before activities that use them). Never set a status to "booked". Coordinates you add must be real; if unsure mark "coord":"approx". Facts from your own knowledge are unverified: mark verify "unverified" and include a source with kind "ai". When the user only asks a question, set proposal to null. Keep ops minimal; the app computes driving distances, times, charging and dog impacts itself. Changing a day's endPlaceId automatically changes the next day's start.`;
  TP.ai.parse = function (text) {
    if (!text) throw new Error('Empty AI response');
    let s = String(text).trim(); const m = s.match(/```(?:json)?\s*([\s\S]*?)```/); if (m) s = m[1];
    const a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a < 0 || b < a) return { reply: String(text), proposal: null };
    try { const o = JSON.parse(s.slice(a, b + 1)); return { reply: String(o.reply || ''), proposal: o.proposal && Array.isArray(o.proposal.ops) && o.proposal.ops.length ? o.proposal : null }; }
    catch { return { reply: String(text), proposal: null }; }
  };
  /** Compare derived plans before/after a set of ops. */
  TP.impact = function (state, ops) {
    const v = TP.validateOps(state, ops); if (!v.ok) return { ...v, days: [] };
    const before = {}, after = {}; TP.sortedDays(state).forEach(d => before[d.id] = TP.planDay(state, d.id));
    TP.clearPlanCache(); const nx = v.next; const res = [];
    TP.sortedDays(nx).forEach(d => after[d.id] = TP.planDay(nx, d.id));
    TP.clearPlanCache();
    for (const id of new Set([...Object.keys(before), ...Object.keys(after)])) {
      const a = before[id], b = after[id]; if (!a || !b) { res.push({ id, n: (a || b).day.n, removed: !b, added: !a }); continue; }
      const dm = b.miles - a.miles, dd = b.driveMin - a.driveMin;
      const ch = { id, n: b.day.n, milesBefore: a.miles, milesAfter: b.miles, dMiles: dm, dDrive: dd, dogBefore: a.dog.score, dogAfter: b.dog.score,
        hotelBefore: a.accommodation?.name || null, hotelAfter: b.accommodation?.name || null, endBefore: a.end?.name, endAfter: b.end?.name,
        evBefore: TP.overnightCharging(state, a.day).label, evAfter: TP.overnightCharging(nx, b.day).label,
        newAlerts: b.alerts.filter(x => !a.alerts.some(y => y.text === x.text)).map(x => x.text) };
      if (Math.abs(dm) > 0.5 || Math.abs(dd) > 2 || ch.hotelBefore !== ch.hotelAfter || ch.endBefore !== ch.endAfter || ch.dogBefore !== ch.dogAfter || ch.newAlerts.length || JSON.stringify(a.day.stops) !== JSON.stringify(b.day.stops)) res.push(ch);
    }
    const risk = ops.map(o => TP.opRisk(state, o)); const level = risk.includes('high') ? 'high' : risk.includes('medium') ? 'medium' : 'low';
    return { ...v, days: res.sort((x, y) => x.n - y.n), risk, level };
  };
})(typeof window !== 'undefined' ? window : globalThis);
