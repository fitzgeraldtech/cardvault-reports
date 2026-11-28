/* Store + persistence adapters.
 * The store holds the entity-map state and applies validated changes. An adapter persists entities,
 * change history, proposals and comments, and feeds remote updates back in.
 *   ArtifactAdapter — claude.ai Artifact shared database (multi-user, live)
 *   ServerAdapter   — the bundled Node server (REST + Server-Sent Events, token roles)
 *   LocalAdapter    — this browser only (localStorage + BroadcastChannel between tabs) */
(function (root) {
  'use strict';
  const TP = root.TP; const U = TP.util;
  const LS = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem(k); } catch { } } };
  TP.LS = LS;

  // ------------------------------------------------------------------ store
  const store = TP.store = {
    state: TP.emptyState(), revs: {}, history: [], proposals: {}, comments: {}, adapter: null, user: { id: 'local', name: 'You', kind: 'user' }, role: 'owner',
    listeners: new Set(), status: { mode: 'loading', note: '', stale: false },
    on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); },
    emit(what) { TP.clearPlanCache(); for (const fn of this.listeners) try { fn(what); } catch (e) { console.error(e); } },
    canEdit() { return this.role === 'owner' || this.role === 'editor'; },
    setStatus(s) { Object.assign(this.status, s); this.emit('status'); },

    /** Commit a change: validate, apply locally, persist. Returns {ok, errors, warnings, change}. */
    async commit({ ops, reason = '', by, approval = 'manual', proposalId = null, silentUndo = false }) {
      if (!this.canEdit()) return { ok: false, errors: ['You have view-only access to this trip.'] };
      const v = TP.validateOps(this.state, ops);
      if (!v.ok) return { ok: false, errors: v.errors, warnings: v.warnings };
      const base = {}; TP.touched(ops).forEach(k => base[k] = this.revs[k] || 0);
      const snapshot = U.clone(this.state);
      const inverse = TP.applyOps(this.state, ops);
      const change = { id: U.uid('chg'), at: new Date().toISOString(), by: by || this.user, reason, ops, inverse, approval, proposalId, summary: ops.map(o => TP.describeOp(snapshot, o)).slice(0, 6) };
      try {
        const res = await this.adapter.commit(change, base, this.state);
        if (res && res.conflicts && res.conflicts.length) {
          this.state = snapshot; this.emit('state');
          return { ok: false, errors: [`Someone else changed ${res.conflicts.map(k => k.replace('/', ' ')).join(', ')} a moment ago. Your edit was not applied — review the latest version and try again.`], conflict: true };
        }
        Object.assign(this.revs, res?.revs || {});
      } catch (e) {
        this.state = snapshot; this.emit('state');
        return { ok: false, errors: ['Could not save: ' + (e.message || e)] };
      }
      this.history.unshift(change); this.emit('state');
      return { ok: true, warnings: v.warnings, change };
    },
    async undo(changeId) {
      const ch = this.history.find(h => h.id === changeId); if (!ch) return { ok: false, errors: ['Change not found'] };
      return this.commit({ ops: ch.inverse, reason: `Undo: ${ch.reason || ch.summary?.[0] || ch.id}`, approval: 'manual' });
    },
    /** Restore the whole trip to the state just before a change (undoes it and everything after). */
    async restoreBefore(changeId) {
      const idx = this.history.findIndex(h => h.id === changeId); if (idx < 0) return { ok: false, errors: ['Change not found'] };
      const ops = this.history.slice(0, idx + 1).flatMap(h => h.inverse);
      return this.commit({ ops, reason: `Restore to before “${this.history[idx].reason || this.history[idx].summary?.[0]}”` });
    },
    async saveProposal(p) { this.proposals[p.id] = p; await this.adapter.saveProposal(p); this.emit('proposals'); },
    async addComment(target, text) { const c = { id: U.uid('cm'), target, text, at: new Date().toISOString(), by: this.user }; this.comments[c.id] = c; await this.adapter.saveComment(c); this.emit('comments'); return c; },
    commentsFor(target) { return Object.values(this.comments).filter(c => c.target === target).sort((a, b) => a.at.localeCompare(b.at)); },
    async replaceAll(next, reason) {
      // full import/restore as a single change (puts and deletes per entity)
      const ops = [];
      for (const c of TP.enums.colls) {
        const cur = this.state[c] || {}, nx = next[c] || {};
        for (const id of Object.keys(nx)) if (JSON.stringify(cur[id]) !== JSON.stringify(nx[id])) ops.push({ t: 'put', c, id, v: nx[id] });
        for (const id of Object.keys(cur)) if (!(id in nx)) ops.push({ t: 'del', c, id });
      }
      if (!ops.length) return { ok: true, warnings: ['Nothing changed'] };
      // validate deletes last: apply puts first
      ops.sort((a, b) => (a.t === 'del') - (b.t === 'del'));
      return this.commit({ ops, reason, approval: 'manual' });
    },
    remoteEntity(key, v, rev) { // from adapters
      const [c, id] = key.split('/'); if (!this.state[c]) return;
      if (v === undefined || v === null) delete this.state[c][id]; else this.state[c][id] = v;
      this.revs[key] = rev; this.emitSoon();
    },
    emitSoon() { clearTimeout(this._t); this._t = setTimeout(() => this.emit('state'), 60); },
  };

  // ------------------------------------------------------------------ local adapter
  TP.LocalAdapter = function () {
    const K = 'tp.v1.'; let bc = null;
    return {
      kind: 'local', label: 'This device only',
      async init(seed) {
        let st = LS.get(K + 'state');
        if (!st) { st = TP.fromSeed(seed); LS.set(K + 'state', st); }
        store.state = st; store.history = LS.get(K + 'history') || []; store.proposals = LS.get(K + 'proposals') || {}; store.comments = LS.get(K + 'comments') || {};
        store.role = 'owner'; store.user = { id: 'local', name: 'You', kind: 'user' };
        try { bc = new BroadcastChannel('tp-sync'); bc.onmessage = () => { store.state = LS.get(K + 'state') || store.state; store.history = LS.get(K + 'history') || []; store.proposals = LS.get(K + 'proposals') || {}; store.comments = LS.get(K + 'comments') || {}; store.emit('state'); }; } catch { }
        store.setStatus({ mode: 'local', note: 'Saved in this browser. Sharing needs the hosted or server version.' });
      },
      async commit(change, base, state) { const ok = LS.set(K + 'state', state); LS.set(K + 'history', [change, ...store.history].slice(0, 400)); bc?.postMessage(1); if (!ok) throw new Error('browser storage is full or blocked'); return { revs: {} }; },
      async saveProposal() { LS.set(K + 'proposals', store.proposals); bc?.postMessage(1); },
      async saveComment() { LS.set(K + 'comments', store.comments); bc?.postMessage(1); },
      async reset(seed) { LS.del(K + 'state'); LS.del(K + 'history'); LS.del(K + 'proposals'); LS.del(K + 'comments'); await this.init(seed); store.emit('state'); },
    };
  };

  // ------------------------------------------------------------------ server adapter
  TP.ServerAdapter = function (baseUrl = '') {
    const key = (() => { const q = new URLSearchParams(location.search).get('key'); if (q) LS.set('tp.key', q); return q || LS.get('tp.key') || ''; })();
    const H = () => ({ 'Content-Type': 'application/json', ...(key ? { Authorization: 'Bearer ' + key } : {}) });
    const j = async (path, opt = {}) => { const r = await fetch(baseUrl + path, { ...opt, headers: { ...H(), ...(opt.headers || {}) } }); const b = await r.json().catch(() => ({})); if (!r.ok && r.status !== 409) throw new Error(b.error || r.statusText); return { status: r.status, ...b }; };
    let es = null;
    return {
      kind: 'server', label: 'Shared trip server',
      async probe() { try { const r = await fetch(baseUrl + '/api/health', { headers: H() }); return r.ok; } catch { return false; } },
      async init(seed) {
        const s = await j('/api/state');
        store.role = s.role; store.user = { id: s.user?.id || 'anon', name: s.user?.name || s.role, kind: 'user' };
        if (s.empty && store.role === 'owner') { await j('/api/import', { method: 'POST', body: JSON.stringify({ state: TP.fromSeed(seed), reason: 'Initial itinerary' }) }); return this.init(seed); }
        store.state = s.state; store.revs = s.revs || {};
        const [h, p, c] = await Promise.all([j('/api/history?limit=300'), j('/api/proposals'), j('/api/comments')]);
        store.history = h.items || []; store.proposals = p.items || {}; store.comments = c.items || {};
        LS.set('tp.cache', { state: store.state, at: Date.now() });
        try {
          es = new EventSource(baseUrl + '/api/events' + (key ? '?key=' + encodeURIComponent(key) : ''));
          es.addEventListener('change', e => { const m = JSON.parse(e.data); if (store.history.some(h => h.id === m.change.id)) return; for (const [k, v] of Object.entries(m.entities)) store.remoteEntity(k, v.v, v.rev); store.history.unshift(m.change); store.emitSoon(); });
          es.addEventListener('proposal', e => { const p = JSON.parse(e.data); store.proposals[p.id] = p; store.emit('proposals'); });
          es.addEventListener('comment', e => { const c = JSON.parse(e.data); store.comments[c.id] = c; store.emit('comments'); });
          es.onerror = () => store.setStatus({ stale: true, note: 'Reconnecting to the trip server…' });
          es.onopen = () => store.setStatus({ stale: false, note: `Live — signed in as ${store.role}` });
        } catch { }
        store.setStatus({ mode: 'server', note: `Live — ${store.role} access` });
      },
      async commit(change, base) { const r = await j('/api/changes', { method: 'POST', body: JSON.stringify({ change, base }) }); return r.status === 409 ? { conflicts: r.conflicts } : { revs: r.revs }; },
      async saveProposal(p) { await j('/api/proposals', { method: 'POST', body: JSON.stringify(p) }); },
      async saveComment(c) { await j('/api/comments', { method: 'POST', body: JSON.stringify(c) }); },
      async ai(messages) { const r = await j('/api/ai', { method: 'POST', body: JSON.stringify({ messages }) }); return r.text; },
      async reset() { await j('/api/import', { method: 'POST', body: JSON.stringify({ state: TP.fromSeed(TP.seed), reason: 'Reset to bundled plan' }) }); location.reload(); },
    };
  };

  // ------------------------------------------------------------------ artifact adapter (claude.ai shared DB)
  TP.ArtifactAdapter = function (db, user) {
    const ENT = 'ent', HIST = 'hist', PROP = 'prop', CMT = 'cmt';
    const docId = k => k.replace('/', '~'); const keyOf = id => id.replace('~', '/');
    let ready = false;
    return {
      kind: 'artifact', label: 'Shared on claude.ai',
      async init(seed, onEmpty) {
        if (user) {
          try { const id = await user.id(); store.user = { id, kind: 'user' }; } catch { }
          try { const ce = await user.can('data.write'); store.role = ce === false ? 'viewer' : (await user.canEdit()) ? 'owner' : 'editor'; } catch { store.role = 'editor'; }
        }
        const timer = setTimeout(() => { if (!ready) store.setStatus({ stale: true, note: 'The shared trip can’t be reached yet. Showing the copy saved on this device.' }); }, 10000);
        return new Promise((resolve) => {
          let first = true;
          db.collection(ENT).onSnapshot(snap => {
            if (first) {
              first = false; ready = true; clearTimeout(timer);
              if (snap.empty) { store.state = TP.fromSeed(seed); store.setStatus({ mode: 'artifact', note: 'Shared trip is empty — showing the bundled plan.', empty: true }); resolve(); onEmpty && onEmpty(); return; }
              const st = TP.emptyState();
              snap.docs.forEach(d => { const b = d.data(); if (st[b.c]) st[b.c][b.id] = b.v; store.revs[b.c + '/' + b.id] = b.rev || 0; });
              store.state = st; store.setStatus({ mode: 'artifact', stale: !!snap.metadata?.fromCache, note: `Live — shared trip (${store.role})`, empty: false });
              LS.set('tp.cache', { state: st, at: Date.now() });
              resolve(); store.emit('state'); return;
            }
            for (const ch of snap.docChanges()) {
              if (ch.doc.metadata?.hasPendingWrites) continue;
              const b = ch.doc.data(); const k = b.c + '/' + b.id;
              if (ch.type === 'removed') store.remoteEntity(k, null, 0);
              else if ((store.revs[k] || 0) !== b.rev || JSON.stringify(store.state[b.c]?.[b.id]) !== JSON.stringify(b.v)) store.remoteEntity(k, b.v, b.rev);
            }
            if (!snap.metadata?.fromCache) { store.setStatus({ stale: false }); LS.set('tp.cache', { state: store.state, at: Date.now() }); }
          }, err => { clearTimeout(timer); store.setStatus({ stale: true, note: 'Lost connection to the shared trip (' + err.code + '). Reload to reconnect.' }); resolve(); });
          db.collection(HIST).orderBy('at', 'desc').limit(300).onSnapshot(s => { store.history = s.docs.map(d => d.data()); store.emit('history'); }, () => { });
          db.collection(PROP).onSnapshot(s => { store.proposals = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); store.emit('proposals'); }, () => { });
          db.collection(CMT).onSnapshot(s => { store.comments = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); store.emit('comments'); }, () => { });
        });
      },
      async seed(state) {
        const writes = [];
        for (const c of TP.enums.colls) for (const [id, v] of Object.entries(state[c] || {})) writes.push([c + '/' + id, v]);
        for (const [k, v] of writes) { const [c, id] = k.split('/'); await db.collection(ENT).doc(docId(k)).set({ c, id, v, rev: 1, by: store.user.id, at: new Date().toISOString() }); store.revs[k] = 1; }
      },
      async commit(change, base, state) {
        const keys = TP.touched(change.ops); const conflicts = [];
        // optimistic concurrency: verify base revisions
        for (const k of keys) { const s = await db.collection(ENT).doc(docId(k)).get(); const rev = s.exists ? (s.data().rev || 0) : 0; if (rev !== (base[k] || 0)) conflicts.push(k); }
        if (conflicts.length) return { conflicts };
        const revs = {};
        for (const k of keys) {
          const [c, id] = k.split('/'); const v = state[c][id]; const ref = db.collection(ENT).doc(docId(k));
          if (v === undefined) { await ref.delete(); revs[k] = 0; }
          else { const rev = (base[k] || 0) + 1; await ref.set({ c, id, v, rev, by: store.user.id, at: change.at }); revs[k] = rev; }
        }
        let rec = JSON.parse(JSON.stringify(change));
        if (JSON.stringify(rec).length > 200000) rec = { ...rec, ops: [], inverse: [], truncated: true, summary: [...(rec.summary || []), `(${change.ops.length} operations — too large to keep for undo)`] };
        await db.collection(HIST).doc(change.id).set(rec);
        return { revs };
      },
      async saveProposal(p) { await db.collection(PROP).doc(p.id).set(JSON.parse(JSON.stringify(p))); },
      async saveComment(c) { await db.collection(CMT).doc(c.id).set(c); },
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
