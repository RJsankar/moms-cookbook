// Storage for recipes, audio and photos.
// Every recording is saved on the phone first (IndexedDB), so nothing is lost if the network drops.
// When Supabase is configured in config.js, recordings are then copied online and the
// phone copy is removed. Without it, everything stays on this device.
(function () {
  const C = window.COOKBOOK_CONFIG;
  const ONLINE = !!(C.supabaseUrl && C.supabaseAnonKey);
  const BUCKET = "cookbook";

  // ---------- IndexedDB (this device) ----------
  let dbp;
  function idb() {
    if (!dbp) dbp = new Promise((res, rej) => {
      const r = indexedDB.open("amma-cookbook", 1);
      r.onupgradeneeded = () => {
        r.result.createObjectStore("recipes", { keyPath: "id" });
        r.result.createObjectStore("blobs");
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const db = await idb();
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode);
      const req = fn(t.objectStore(store));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
    });
  }
  const local = {
    all: () => tx("recipes", "readonly", s => s.getAll()),
    get: id => tx("recipes", "readonly", s => s.get(id)),
    put: rec => tx("recipes", "readwrite", s => s.put(rec)),
    del: id => tx("recipes", "readwrite", s => s.delete(id)),
    putBlob: (k, b) => tx("blobs", "readwrite", s => s.put(b, k)),
    getBlob: k => tx("blobs", "readonly", s => s.get(k)),
    delBlob: k => tx("blobs", "readwrite", s => s.delete(k))
  };

  // ---------- Supabase (online) ----------
  // New-style keys (sb_publishable_...) go in the apikey header only; old JWT anon keys also need Authorization.
  const H = () => C.supabaseAnonKey.startsWith("sb_")
    ? { apikey: C.supabaseAnonKey }
    : { apikey: C.supabaseAnonKey, Authorization: "Bearer " + C.supabaseAnonKey };
  const toRow = r => ({
    id: r.id, cook: r.cook, created_at: r.createdAt, title: r.title, ingredients: r.ingredients,
    steps: r.steps, transcript: r.transcript, audio: r.audio, photo: r.photo, ready: !!r.ready
  });
  const fromRow = w => ({
    id: w.id, cook: w.cook, createdAt: w.created_at, title: w.title || "", ingredients: w.ingredients || "",
    steps: w.steps || "", transcript: w.transcript || "", audio: w.audio, photo: w.photo, ready: !!w.ready, synced: true
  });
  async function ok(resp) {
    if (!resp.ok) throw new Error(resp.status + " " + (await resp.text()).slice(0, 200));
    return resp;
  }
  const remote = {
    async all() {
      const r = await ok(await fetch(C.supabaseUrl + "/rest/v1/recipes?select=*&order=created_at.asc", { headers: H() }));
      return (await r.json()).map(fromRow);
    },
    async get(id) {
      const r = await ok(await fetch(C.supabaseUrl + "/rest/v1/recipes?select=*&id=eq." + encodeURIComponent(id), { headers: H() }));
      const rows = await r.json();
      return rows[0] ? fromRow(rows[0]) : null;
    },
    async put(rec) {
      await ok(await fetch(C.supabaseUrl + "/rest/v1/recipes", {
        method: "POST",
        headers: { ...H(), "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify(toRow(rec))
      }));
    },
    async del(id) {
      await ok(await fetch(C.supabaseUrl + "/rest/v1/recipes?id=eq." + encodeURIComponent(id), { method: "DELETE", headers: H() }));
    },
    async putBlob(path, blob) {
      await ok(await fetch(C.supabaseUrl + "/storage/v1/object/" + BUCKET + "/" + path, {
        method: "POST",
        headers: { ...H(), "Content-Type": blob.type || "application/octet-stream", "x-upsert": "true" },
        body: blob
      }));
    },
    url: path => C.supabaseUrl + "/storage/v1/object/public/" + BUCKET + "/" + path
  };

  // ---------- public API ----------
  const extFor = t => (t.includes("mp4") ? "m4a" : t.includes("ogg") ? "ogg" : t.includes("jpeg") ? "jpg" : "webm");
  const objectUrls = {};

  async function syncOne(rec) {
    if (rec.audio && rec.audio.startsWith("local:")) {
      const key = rec.audio.slice(6), blob = await local.getBlob(key);
      await remote.putBlob(key, blob);
    }
    if (rec.photo && rec.photo.startsWith("local:")) {
      const key = rec.photo.slice(6), blob = await local.getBlob(key);
      await remote.putBlob(key, blob);
    }
    const clean = { ...rec,
      audio: rec.audio && rec.audio.replace(/^local:/, ""),
      photo: rec.photo && rec.photo.replace(/^local:/, "") };
    await remote.put(clean);
    if (rec.audio && rec.audio.startsWith("local:")) await local.delBlob(rec.audio.slice(6));
    if (rec.photo && rec.photo.startsWith("local:")) await local.delBlob(rec.photo.slice(6));
    await local.del(rec.id);
    return { ...clean, synced: true };
  }

  window.Store = {
    online: ONLINE,

    async saveRecording({ cook, blob, transcript }) {
      const id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
      const key = "audio/" + id + "." + extFor(blob.type || "");
      await local.putBlob(key, blob);
      const rec = { id, cook, createdAt: new Date().toISOString(), title: "", ingredients: "", steps: "",
        transcript: transcript || "", audio: "local:" + key, photo: null, ready: false, synced: false };
      await local.put(rec);
      if (ONLINE) { try { return await syncOne(rec); } catch (e) { console.warn("sync later", e); } }
      return rec;
    },

    // Send anything recorded while offline. Returns how many are still waiting.
    async syncPending() {
      if (!ONLINE) return 0;
      let left = 0;
      for (const r of await local.all()) { try { await syncOne(r); } catch (e) { left++; } }
      return left;
    },

    async pendingCount() { return ONLINE ? (await local.all()).length : 0; },

    // Never hides recordings still on this phone, even when online storage can't be reached.
    async list() {
      const mine = await local.all();
      let theirs = [], error = "";
      if (ONLINE) { try { theirs = await remote.all(); } catch (e) { error = e.message || "network error"; } }
      const all = [...theirs, ...mine].sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
      all.error = error;
      return all;
    },

    async get(id) {
      const mine = await local.get(id);
      if (mine || !ONLINE) return mine || null;
      return remote.get(id);
    },

    async update(rec) {
      if (!rec.synced) { await local.put(rec); if (ONLINE) { try { await syncOne(rec); } catch (e) {} } return; }
      await remote.put(rec);
    },

    async remove(rec) {
      if (!rec.synced) {
        for (const ref of [rec.audio, rec.photo]) if (ref && ref.startsWith("local:")) await local.delBlob(ref.slice(6));
        await local.del(rec.id);
      } else await remote.del(rec.id); // files stay in storage; harmless, and recoverable by hand
    },

    async setPhoto(rec, blob) {
      const key = "photo/" + rec.id + "-" + Date.now() + ".jpg";
      if (rec.synced) { await remote.putBlob(key, blob); rec.photo = key; }
      else { await local.putBlob(key, blob); rec.photo = "local:" + key; }
      await this.update(rec);
    },

    async mediaUrl(ref) {
      if (!ref) return null;
      if (!ref.startsWith("local:")) return remote.url(ref);
      if (objectUrls[ref]) return objectUrls[ref];
      const blob = await local.getBlob(ref.slice(6));
      return blob ? (objectUrls[ref] = URL.createObjectURL(blob)) : null;
    },

    async mediaBlob(ref) {
      if (!ref) return null;
      if (ref.startsWith("local:")) return local.getBlob(ref.slice(6));
      return (await fetch(remote.url(ref))).blob();
    }
  };
})();
