'use strict';
(() => {
  const T = window.Cadence;
  const archives = new Map();
  const summary = (s) => ({
    id: s.id,
    ended: s.ended,
    mode: s.mode,
    target: s.target,
    score: s.score,
    length: s.ids.length,
    setNumber: s.setNumber,
    ...(s.target === 'skill' ? { firstQuestionId: s.ids[0] } : {}),
  });
  function forScope(scope = '') {
    if (archives.has(scope)) return archives.get(scope);
    const name = 'cadence-grade5-attempts' + (scope ? '.' + encodeURIComponent(scope) : '');
    const syncable = scope.startsWith('account.');
    let connection, memory;
    const storeNames = [
      'attempts',
      'summaries',
      'study',
      ...(syncable ? ['baselines', 'outbox', 'meta'] : []),
    ];
    function open() {
      if (!connection)
        connection = new Promise((resolve, reject) => {
          const request = indexedDB.open(name, 2);
          request.onupgradeneeded = () => {
            const db = request.result;
            for (const store of storeNames)
              if (!db.objectStoreNames.contains(store)) db.createObjectStore(store, { keyPath: 'id' });
          };
          request.onsuccess = () => {
            const db = request.result;
            db.onversionchange = () => {
              db.close();
              connection = null;
            };
            resolve(db);
          };
          request.onerror = () => reject(request.error);
          request.onblocked = () => reject(new Error('The progress archive is busy.'));
        }).catch((error) => {
          if (!syncable) {
            connection = null;
            throw error;
          }
          // With IndexedDB disabled, the quick cache retains local attempts and the account
          // can still upload and re-download its history. This map lasts for this page only.
          memory = Object.fromEntries(storeNames.map((name) => [name, new Map()]));
          return null;
        });
      return connection;
    }
    async function read(store, id, limit, keysOnly = false) {
      const db = await open();
      if (!db)
        return id === undefined
          ? [...(keysOnly ? memory[store].keys() : memory[store].values())].slice(0, limit ?? Infinity)
          : memory[store].get(id);
      return new Promise((resolve, reject) => {
        const table = db.transaction(store).objectStore(store);
        const request = keysOnly ? table.getAllKeys() : id === undefined ? table.getAll(undefined, limit) : table.get(id);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    }
    async function write(stores, callback, fallback) {
      const db = await open();
      if (!db) {
        fallback();
        return;
      }
      return new Promise((resolve, reject) => {
        const tx = db.transaction(stores, 'readwrite');
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error || new Error('The archive write was interrupted.'));
        callback(tx);
      });
    }
    // Store the complete result, index and outstanding upload atomically.
    async function put(records, after) {
      const remote = after !== undefined;
      await write(
        storeNames,
        (tx) => {
          for (const record of records) {
            const store = ['study', 'paper'].includes(record.kind)
                ? 'study'
                : record.kind === 'baseline'
                  ? 'baselines'
                  : 'attempts',
              table = tx.objectStore(store);
            function persist() {
              table.put(record);
              if (store === 'attempts') tx.objectStore('summaries').put(summary(record));
              if (syncable) {
                const queue = tx.objectStore('outbox');
                if (remote) queue.delete(record.id);
                else queue.put(record);
              }
            }
            if (remote) persist();
            else {
              const found = table.getKey(record.id);
              found.onsuccess = () => {
                if (found.result === undefined) persist();
              };
            }
          }
          if (remote) {
            const meta = tx.objectStore('meta'),
              request = meta.get('cursor');
            request.onsuccess = () =>
              meta.put({ id: 'cursor', value: Math.max(after, request.result?.value || 0) });
          }
        },
        () => {
          for (const r of records) {
            const store = ['study', 'paper'].includes(r.kind)
                ? 'study'
                : r.kind === 'baseline'
                  ? 'baselines'
                  : 'attempts',
              table = memory[store];
            if (!remote && table.has(r.id)) continue;
            table.set(r.id, r);
            if (store === 'attempts') memory.summaries.set(r.id, summary(r));
            if (remote) memory.outbox.delete(r.id);
            else memory.outbox.set(r.id, r);
          }
          if (remote)
            memory.meta.set('cursor', {
              id: 'cursor',
              value: Math.max(after, memory.meta.get('cursor')?.value || 0),
            });
        },
      );
    }
    const archive = {
      summary,
      put,
      get persistent() {
        return !memory;
      },
      summaries: () => read('summaries'),
      get: (id) => read('attempts', id),
      attempts: () => read('attempts'),
      studies: () => read('study'),
      baselines: () => (syncable ? read('baselines') : Promise.resolve([])),
      pending: () => read('outbox', undefined, 8),
      recordIds: async () => (await Promise.all(
        ['attempts', 'study', 'baselines'].map((store) => read(store, undefined, undefined, true)),
      )).flat(),
      cursor: async () => (await read('meta', 'cursor'))?.value || 0,
      acknowledge: (ids) =>
        write(
          ['outbox'],
          (tx) => {
            for (const id of ids) tx.objectStore('outbox').delete(id);
          },
          () => {
            for (const id of ids) memory.outbox.delete(id);
          },
        ),
    };
    archives.set(scope, archive);
    return archive;
  }
  T.archiveFor = forScope;
  T.archive = forScope();
})();
