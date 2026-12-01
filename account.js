'use strict';
(() => {
  const T = window.Cadence,
    legacyKey = 'cadence.grade5.v1',
    claimKey = 'cadence.grade5.import.v1';
  const guestPointer = 'cadence.grade5.guest.v1';
  const claimFor = (s) => (s ? claimKey + '.' + encodeURIComponent(s) : claimKey);
  const signIn = '/signin-with-chatgpt?return_to=%2F%23progress';
  const chronology = (a, b) => a.ended - b.ended || a.id.localeCompare(b.id);
  function readLocal(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || 'null');
    } catch {
      return null;
    }
  }
  async function request(path, options = {}) {
    return fetch(path, {
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(12000),
      ...options,
    });
  }
  async function identify() {
    if (location.protocol === 'file:') return { user: null, local: true };
    if (window.CadencePuter) return window.CadencePuter.identify();
    try {
      const r = await request('/api/account');
      if (r.status === 404) return { user: null, local: true };
      if (!r.ok || !r.headers.get('content-type')?.includes('application/json')) throw Error();
      const { user, signIn: login, signOut } = await r.json();
      return { user, signIn: login, signOut };
    } catch {
      return { user: null, signIn, unavailable: true };
    }
  }
  function guestScope() {
    const source = readLocal(guestPointer) || '';
    const claim = readLocal(claimFor(source));
    if (!claim?.done) return source;
    // A successful import seals that collection. A later guest starts a separate one.
    const next = 'guest.' + claim.id;
    try {
      localStorage.setItem(guestPointer, JSON.stringify(next));
    } catch {}
    return next;
  }
  function scope(profile) {
    return profile.user ? 'account.' + profile.user.id : guestScope();
  }
  const stateKey = (scope) => (scope ? legacyKey + '.' + encodeURIComponent(scope) : legacyKey);
  const unique = (...lists) => [...new Map(lists.flat().map((a) => [a.id, a])).values()];
  function restore(record) {
    if (['baseline', 'study', 'paper'].includes(record.kind)) return record;
    if (record.ids.some((id) => !T.byId.has(id)))
      throw Error('Open the latest version of Cadence to read these questions.');
    return {
      ...record,
      score: T.mark(record),
      checked: {},
      index: 0,
      deadline: record.mode === 'exam' ? record.started + 7200000 : null,
    };
  }
  function summarize(attempts, baselines = []) {
    const stats = {},
      ranges = { mixed: [], exam: [] };
    let total = 0;
    for (const r of [...baselines, ...attempts].sort(chronology)) {
      if (r.kind === 'baseline') {
        total += r.count;
        for (const [id, seen, right, missed] of r.stats) {
          const a = stats[id] || { seen: 0, right: 0 };
          stats[id] = { seen: a.seen + seen, right: a.right + right, missed };
        }
      } else if (!['study', 'paper'].includes(r.kind)) {
        total++;
        T.mark(r, stats);
        if (r.setNumber) ranges[r.mode === 'exam' ? 'exam' : 'mixed'].push([r.setNumber, r.setNumber]);
      }
    }
    return { stats, total, ranges };
  }
  function rebuild(state, stored, baselines, persistent = true, studies = []) {
    const persisted = new Set(stored.map((a) => a.id));
    const attempts = unique(state.history, stored).sort(chronology).reverse();
    const { stats, total, ranges } = summarize(attempts, baselines);
    state.stats = stats;
    state.totalSessions = total;
    state.study = T.study.compact(state.study, studies);
    state.papers = T.official.compact(state.papers, studies);
    for (const mode of ['mixed', 'exam']) T.numbered.addRanges(state, mode, ranges[mode]);
    state.history = persistent ? attempts.filter((a, i) => i < 40 || !persisted.has(a.id)) : attempts;
  }
  function legacyBaseline(old, details, id) {
    const covered = summarize(details).stats,
      stats = [];
    for (const [qid, stat] of Object.entries(old.stats)) {
      const known = covered[qid],
        seen = stat.seen - (known?.seen || 0);
      if (seen > 0)
        stats.push([qid, seen, Math.max(0, Math.min(seen, stat.right - (known?.right || 0))), !!stat.missed]);
    }
    const count = Math.max(0, old.totalSessions - details.length);
    return count || stats.length
      ? {
          id,
          kind: 'baseline',
          ended: details.reduce((n, r) => Math.min(n, r.ended), Date.now()) - 1,
          count,
          stats,
        }
      : null;
  }
  function wire(r) {
    if (['baseline', 'study', 'paper'].includes(r.kind)) return r;
    const { id, mode, target, ids, answers, flags, started, ended, studyDay, setNumber, sourceId } = r;
    const clean = {};
    for (const [qid, v] of Object.entries(answers)) {
      if (v === null || v === undefined) continue;
      const q = T.byId.get(qid);
      if (q?.kind === 'number' && typeof v === 'string' && v.length > 250) {
        const trimmed = v.trim().replace(/^0+(?=\d)/, '');
        clean[qid] =
          trimmed.length <= 250 ? trimmed : /^\d+$/.test(trimmed) ? '9'.repeat(250) : 'Invalid entry';
      } else clean[qid] = v;
    }
    return {
      id,
      mode,
      target,
      ids,
      answers: clean,
      flags: flags || {},
      started,
      ended,
      studyDay,
      setNumber,
      sourceId,
      ...(r.sourceQuestionId ? { sourceQuestionId: r.sourceQuestionId } : {}),
    };
  }
  function connect(profile, archive, hooks) {
    const { user, store } = profile;
    const view = {
      phase: user ? 'syncing' : 'device',
      last: 0,
      legacy: null,
      importing: false,
      importError: '',
      detail: '',
    };
    let running = null,
      again = false,
      rebuildNeeded = true,
      backoff = 15000,
      retry = null,
      changed = false;
    const notify = () => hooks.notify();
    function signedOut() {
      changed = true;
      view.phase = 'signedout';
      view.detail = 'Sign in again to sync your results.';
      notify();
      identify().then((p) => {
        if (!p.unavailable && p.user?.id !== user.id) location.reload();
      });
    }
    async function api(method, after, records) {
      const options = {
        method,
        headers: { 'X-Cadence-Account': user.id, 'X-Cadence-Study': '1', 'X-Cadence-Papers': '1' },
      };
      if (method === 'POST') {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify({ records: records.map(wire) });
      }
      const response = await request('/api/progress' + (after === null ? '' : '?after=' + after), options);
      if ([401, 409].includes(response.status) || response.type === 'opaqueredirect') {
        signedOut();
        throw Error('Sign in again to continue syncing.');
      }
      if (!response.ok) throw Error('Your device will retry when the connection is available.');
      return response.json();
    }
    async function pass() {
      view.phase = 'syncing';
      view.detail = '';
      notify();
      // Recover any results saved in the quick cache before the archive transaction finished.
      const state = hooks.current();
      await archive.put([...state.history, ...(state.study || []), ...(state.papers || [])]);
      if (store) await store.verify();
      const receive = async (records) => {
        await archive.put(records.map(restore), 0);
        rebuildNeeded = true;
      };
      for (;;) {
        const pending = await archive.pending();
        if (!pending.length) break;
        // A historical counter record can be larger than a whole batch of ordinary quizzes.
        const hasBase = pending.find((r) => r.kind === 'baseline'),
          batch = hasBase ? [hasBase] : pending;
        const saved = store
          ? await store.upload(batch.map(wire), receive)
          : (await api('POST', null, batch)).saved;
        if (saved?.length !== batch.length || batch.some((r) => !saved.includes(r.id)))
          throw Error('The save is awaiting confirmation.');
        await archive.acknowledge(saved);
      }
      let after = 0;
      if (store) {
        await store.pull(new Set(await archive.recordIds()), receive);
      } else {
        // Older Sites clients advanced their cursor without requesting paper logs.
        after = Math.min(await archive.cursor(), hooks.current().paperCursor || 0);
        if ((hooks.current().accountCursor || 0) !== after) rebuildNeeded = true;
        for (;;) {
          const page = await api('GET', after);
          if (
            !Array.isArray(page.records) ||
            !Number.isSafeInteger(page.after) ||
            page.after < after ||
            (page.more && page.after === after)
          )
            throw Error('The history could not be read.');
          if (page.records.length) {
            rebuildNeeded = true;
            await archive.put(page.records.map(restore), page.after);
          }
          after = page.after;
          if (!page.more) break;
        }
      }
      if (rebuildNeeded) {
        const [attempts, bases, studies] = await Promise.all([
          archive.attempts(),
          archive.baselines(),
          archive.studies(),
        ]);
        hooks.reconcile(attempts, bases, null, after, studies);
        rebuildNeeded = false;
      }
      backoff = 15000;
      view.phase = 'synced';
      view.last = Date.now();
      notify();
    }
    function sync() {
      if (!user || changed) return Promise.resolve();
      if (running) {
        again = true;
        return running;
      }
      clearTimeout(retry);
      running = (async () => {
        do {
          again = false;
          await pass();
        } while (again);
      })()
        .catch((error) => {
          if (store && error.status === 401 && !changed) signedOut();
          view.phase = changed ? 'signedout' : 'pending';
          view.detail = changed
            ? 'Sign in again to sync your results.'
            : hooks.deviceCanSave()
              ? 'Your results are saved on this device. Sync will retry.'
              : 'Keep this tab open while Cadence retries the upload.';
          if (error.message.startsWith('Open the latest')) view.detail = error.message;
          if (error.syncMessage && !changed) view.detail = error.syncMessage;
          if (!changed) {
            retry = setTimeout(() => {
              if (!document.hidden) sync();
            }, backoff);
            backoff = Math.min(300000, backoff * 2);
          }
          notify();
        })
        .finally(() => {
          running = null;
        });
      return running;
    }
    async function inspectLegacy() {
      if (!user) return;
      const source = guestScope(),
        claim = readLocal(claimFor(source));
      if (claim && (claim.owner !== user.id || claim.done)) {
        view.legacy = null;
        notify();
        return;
      }
      const old = readLocal(stateKey(source));
      const historical = await T.archiveFor(source)
        .summaries()
        .catch(() => []);
      const count = new Set([...historical, ...(old?.history || [])].map((s) => s.id)).size;
      const studies = await T.archiveFor(source)
        .studies()
        .catch(() => []);
      view.legacy =
        count ||
        old?.practice ||
        old?.exam ||
        old?.skill ||
        old?.cards ||
        old?.totalSessions ||
        old?.study?.length ||
        old?.papers?.length ||
        studies.length
          ? { count, source }
          : null;
      notify();
    }
    async function importPrevious() {
      if (!user || changed || !view.legacy || view.importing) return;
      const { source } = view.legacy,
        key = claimFor(source);
      view.importing = true;
      view.importError = '';
      notify();
      const perform = async () => {
        let claim = readLocal(key);
        if (claim && (claim.owner !== user.id || claim.done)) {
          view.legacy = null;
          return;
        }
        // Confirm the browser session still belongs to the person choosing Import.
        if (store) await store.verify();
        else await api('GET', await archive.cursor());
        claim = claim || { owner: user.id, id: 'legacy-' + crypto.randomUUID(), done: false };
        localStorage.setItem(key, JSON.stringify(claim));
        const old = readLocal(stateKey(source)) || T.fresh();
        const archived = await T.archiveFor(source)
          .attempts()
          .catch((error) => {
            if (old.history.length >= old.totalSessions) return [];
            throw error;
          });
        const details = unique(old.history, archived);
        const studies = await T.archiveFor(source)
          .studies()
          .catch((error) => {
            if (Array.isArray(old.study)) return [];
            throw error;
          });
        const reading = T.study.compact(old.study, studies);
        const papers = T.official.compact(old.papers, studies);
        const baseline = legacyBaseline(old, details, claim.id);
        await archive.put([...details, ...reading, ...papers, ...(baseline ? [baseline] : [])]);
        const [attempts, bases, allStudies] = await Promise.all([
          archive.attempts(),
          archive.baselines(),
          archive.studies(),
        ]);
        hooks.reconcile(attempts, bases, old, undefined, allStudies);
        rebuildNeeded = true;
        await sync();
        if (!archive.persistent && view.phase !== 'synced') throw Error('The cloud save is still pending.');
        localStorage.setItem(key, JSON.stringify({ ...claim, done: true }));
        guestScope();
        view.legacy = null;
      };
      try {
        if (navigator.locks) await navigator.locks.request('cadence-import-previous', perform);
        else await perform();
      } catch (error) {
        if (store && error.status === 401 && !changed) signedOut();
        view.importError =
          'The import is unfinished. Your earlier results are still on this device. Try again.';
      } finally {
        view.importing = false;
        notify();
      }
    }
    return { view, sync, inspectLegacy, importPrevious };
  }
  T.accounts = { identify, scope, stateKey, connect, restore, rebuild, summarize, legacyBaseline, wire };
})();
