'use strict';
(() => {
  const sessionKey = 'cadence.grade5.puter.v1';
  const recordPrefix = 'cadence.grade5.record.';
  const chunkSize = 48_000;
  const apiOrigin = 'https://api.puter.com';

  function session() {
    try {
      return JSON.parse(localStorage.getItem(sessionKey));
    } catch {
      return null;
    }
  }
  async function digest(text) {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  function accountChanged() {
    return Object.assign(new Error('Log in again to sync your progress.'), { status: 401 });
  }
  async function request(token, path, body) {
    // An immutable app token keeps background retries bound to the original account.
    // Only the Log in / Sign up button is allowed to open an identity prompt.
    const response = await fetch(apiOrigin + path, {
      method: body ? 'POST' : 'GET',
      credentials: 'omit',
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
      headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (response.status === 401) throw accountChanged();
    const data = await response.json();
    const code = data.error?.code || data.code;
    if (['token_auth_failed', 'reauth_required'].includes(code)) throw accountChanged();
    if (!response.ok || data.success === false) {
      const error = Error('Puter could not complete the request.');
      if (response.status === 402) {
        error.syncMessage = 'Check your usage allowance in Puter, then choose Sync now.';
      } else if (['email_confirmation_required', 'phone_verification_required', 'card_verification_required'].includes(code)) {
        error.syncMessage = 'Puter needs to verify your account. Complete verification in Puter, then choose Sync now.';
      }
      throw error;
    }
    return data;
  }
  async function signIn() {
    const sdk = window.puter;
    if (!sdk?.auth) throw Error('The Puter login could not load. Refresh the page and try again.');
    const result = await sdk.auth.signIn({ attempt_temp_user_creation: false, request_auth: true });
    if (!result?.success || !result.token) throw Error('Puter did not finish signing you in.');
    const user = await request(result.token, '/whoami');
    if (!user.uuid || !user.username || user.is_temp) {
      throw Error('Choose a permanent Puter account to save your progress.');
    }
    const fingerprint = await digest(result.token);
    if (sdk.authToken !== result.token) throw accountChanged();
    const owner = { id: 'puter.' + user.uuid, name: user.username, fingerprint };
    localStorage.setItem(sessionKey, JSON.stringify(owner));
  }
  function signOut() {
    localStorage.removeItem(sessionKey);
    window.puter?.auth.signOut();
  }
  function progressStore(token, owner) {
    function assertSession() {
      if (window.puter?.authToken !== token || session()?.fingerprint !== owner.fingerprint) throw accountChanged();
    }
    async function api(path, body) {
      assertSession();
      try {
        return await request(token, path, body);
      } catch (error) {
        if (error.status === 401 && session()?.fingerprint === owner.fingerprint) {
          localStorage.removeItem(sessionKey);
        }
        throw error;
      }
    }
    const kv = async (method, args) =>
      (await api('/drivers/call', { interface: 'puter-kvstore', method, args })).result;
    const write = async (key, value) => {
      const written = await kv('set', { key, value, optConfig: { onlyIfAbsent: true, disableSharing: true } });
      // false is Puter's acknowledgement that an earlier upload already created this key.
      if (typeof written !== 'boolean') throw Error('Puter did not confirm the save.');
      return written;
    };
    const partKey = (hash, index) => 'cadence.grade5.part.' + hash + '.' + index;
    async function save(record) {
      const data = JSON.stringify(record);
      let value = data;
      // A large legacy baseline can exceed Puter's per-key limit. Publish its
      // manifest only after all the immutable parts are readable.
      if (data.length > chunkSize) {
        const hash = await digest(data);
        const parts = Math.ceil(data.length / chunkSize);
        for (let i = 0; i < parts; i++) {
          await write(partKey(hash, i), data.slice(i * chunkSize, (i + 1) * chunkSize));
        }
        value = { hash, parts };
      }
      return write(recordPrefix + record.id, value);
    }
    async function read(key, value) {
      if (typeof value !== 'string') {
        if (!/^[a-f0-9]{64}$/.test(value?.hash) ||
            !Number.isSafeInteger(value.parts) || value.parts < 1 || value.parts > 100) {
          throw Error('The progress record could not be read.');
        }
        let data = '';
        for (let i = 0; i < value.parts; i++) {
          const part = await kv('get', { key: partKey(value.hash, i) });
          if (typeof part !== 'string') throw Error('The progress record is incomplete.');
          data += part;
        }
        if ((await digest(data)) !== value.hash) throw Error('The progress record is incomplete.');
        value = data;
      }
      const record = JSON.parse(value);
      if (!record?.id || key !== recordPrefix + record.id) throw Error('The progress record could not be read.');
      return record;
    }
    async function upload(records, receive) {
      await Promise.all(records.map(async (record) => {
        if (await save(record)) return;
        const key = recordPrefix + record.id;
        const existing = await kv('get', { key });
        await receive([await read(key, existing)]);
      }));
      return records.map((r) => r.id);
    }
    async function pull(known, receive) {
      // Keys are immutable and ordered by ID, not arrival. Re-scan keys on each
      // sync so a late offline upload can fall anywhere in the listing.
      const keysOnly = known.size > 0;
      let cursor;
      do {
        const page = await kv('list', {
          pattern: recordPrefix,
          limit: keysOnly ? 200 : 32,
          ...(keysOnly ? { as: 'keys' } : {}),
          ...(cursor ? { cursor } : {}),
        });
        if (!Array.isArray(page?.items) || (page.cursor && page.cursor === cursor)) {
          throw Error('Puter returned an invalid progress page.');
        }
        const missing = page.items.filter((item) => {
          const key = keysOnly ? item : item.key;
          return !known.has(key.slice(recordPrefix.length));
        });
        for (let i = 0; i < missing.length; i += 6) {
          const batch = missing.slice(i, i + 6);
          const records = await Promise.all(batch.map(async (item) => {
            if (keysOnly) return read(item, await kv('get', { key: item }));
            return read(item.key, item.value);
          }));
          await receive(records);
          for (const record of records) known.add(record.id);
        }
        cursor = page.cursor;
      } while (cursor);
    }
    async function verify() {
      const user = await api('/whoami');
      if ('puter.' + user.uuid !== owner.id || user.is_temp) {
        assertSession();
        localStorage.removeItem(sessionKey);
        throw accountChanged();
      }
    }
    return { verify, upload, pull };
  }
  async function identify() {
    const guest = { user: null, puter: true };
    const owner = session(), token = window.puter?.authToken;
    if (!owner || !token || (await digest(token)) !== owner.fingerprint) return guest;
    return { puter: true, user: { id: owner.id, name: owner.name }, store: progressStore(token, owner) };
  }
  window.CadencePuter = { identify, signIn, signOut, sessionKey };
})();
