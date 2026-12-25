/* A fake runtime for Made by players tests: the parts of claude.use('db') and claude.use('user') the page calls,
   modeled on the capability's d.ts. One in-memory store keyed by path, collection listeners fed after each write,
   several viewers on one store. Used by smoke-players.js and smoke-players-hub.js. */
'use strict';
function makeCloud() {
  const store = new Map(), clients = [];
  const people = { u_alice: 'Alice Ames', u_bob: 'Bob Brook', u_carol: 'Carol Cho', u_owner: 'Olive Owner' };
  const collOf = p => p.split('/')[0];
  function snap(coll, lim) {
    const docs = [...store.keys()].filter(p => p.split('/').length === 2 && collOf(p) === coll).sort().slice(0, lim).map(p => {
      const body = store.get(p);
      return { id: p.split('/')[1], exists: true, data: () => JSON.parse(body), metadata: { fromCache: false, hasPendingWrites: false } };
    });
    return { docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: { fromCache: false, hasPendingWrites: false } };
  }
  function fire(coll) { Promise.resolve().then(() => clients.forEach(c => c.subs.filter(s => s.coll === coll && !s.dead).forEach(s => s.next(snap(coll, s.lim))))); }
  function put(path, body) { store.set(path, typeof body === 'string' ? body : JSON.stringify(body)); fire(collOf(path)); }
  function client(uid, opts) {
    opts = opts || {};
    // opts.failWrites: '<code>' refuses every write with that code; with opts.failN: n, only the first n of them
    // (a store that is busy for a moment, then takes the write). c.writes counts the writes asked for, c.refused those refused.
    const c = { uid, subs: [], writes: 0, refused: 0 };
    clients.push(c);
    function query(coll, lim) {
      return {
        where() { return query(coll, lim); }, orderBy() { return query(coll, lim); }, limit: n => query(coll, n),
        get: () => Promise.resolve(snap(coll, lim || 1000)),
        onSnapshot(next, err) {
          const s = { coll, lim: lim || 1000, next, err, dead: false };
          c.subs.push(s);
          if (!opts.silent) Promise.resolve().then(() => { if (!s.dead) next(snap(coll, s.lim)); });
          return () => { s.dead = true; };
        }
      };
    }
    const db = {
      collection(path) { if (path.split('/').length % 2 !== 1) throw new TypeError('a collection path has an odd number of segments'); return Object.assign(query(path, 0), { path, doc: id => db.doc(path + '/' + id) }); },
      doc(path) {
        const seg = path.split('/');
        if (seg.length % 2 !== 0 || seg.some(x => !/^[A-Za-z0-9_.~:@+-]+$/.test(x))) throw new TypeError('bad document path');
        const allowed = () => ['shelf', 'plays'].includes(seg[0]) && (seg[1] === uid || opts.owner);
        return {
          id: seg[seg.length - 1], path,
          get: () => Promise.resolve(store.has(path) ? { id: seg[1], exists: true, data: () => JSON.parse(store.get(path)), metadata: {} } : { id: seg[1], exists: false, data: () => undefined, metadata: {} }),
          set(body) {
            c.writes++;
            if (opts.failWrites && (opts.failN === undefined || c.refused < opts.failN)) { c.refused++; return Promise.reject({ code: opts.failWrites, message: 'refused' }); }
            if (!allowed() || !body || typeof body !== 'object' || Array.isArray(body)) return Promise.reject({ code: 'invalid_argument', message: 'not allowed' });
            put(path, JSON.stringify(body));
            return Promise.resolve();
          },
          delete() { if (!allowed()) return Promise.reject({ code: 'invalid_argument', message: 'no' }); store.delete(path); fire(seg[0]); return Promise.resolve(); }
        };
      }
    };
    const user = {
      id: () => Promise.resolve(uid), isOwner: () => Promise.resolve(!!opts.owner), canEdit: () => Promise.resolve(!!opts.owner), can: () => Promise.resolve(null),
      profiles: ids => Promise.resolve(Object.fromEntries([].concat(ids).map(i => [i, { id: i, name: people[i] || '', avatarUrl: 'data:,', color: '#888', email: null, isMe: i === uid, guest: false, roles: null }])))
    };
    c.claude = { use: name => Promise.resolve(name === 'db' ? (opts.noDb ? null : db) : name === 'user' ? (opts.noDb ? null : user) : null) };
    return c;
  }
  // people: the names user.profiles() answers with, by id. A test may add its own before they are first asked for.
  return { store, put, client, get: p => (store.has(p) ? JSON.parse(store.get(p)) : null), clients, people };
}

module.exports = { makeCloud };
