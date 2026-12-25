/* Shared by the spin page and the dashboard: rules of the draw + storage (test = this browser, live = Firebase) */
(() => {
  const C = window.LUCKY, DB = ((window.FIREBASE_CONFIG || {}).databaseURL || "").replace(/\/$/, "");
  class LuckyError extends Error { constructor(code) { super(code); this.code = code; } }

  /* one person = one full international number, however it was typed */
  function phoneOf(cc, raw) {
    let d = String(raw).replace(/\D/g, "");
    if (/^\s*(\+|00)/.test(raw)) { d = d.replace(/^00/, ""); if (!d.startsWith(cc)) return null; d = d.slice(cc.length); }
    d = d.replace(/^0+/, "");
    if (cc === "91" && d.length === 12 && d.startsWith("91")) d = d.slice(2);
    if (cc === "91" ? !/^[6-9]\d{9}$/.test(d) : cc === "971" ? !/^5\d{8}$/.test(d) : !/^\d{7,12}$/.test(d)) return null;
    return cc + d;
  }
  function newCode() {
    const a = new Uint32Array(1); let n;
    do { crypto.getRandomValues(a); n = a[0]; } while (n >= 4230000000);      // no modulo bias (47 × 90,000,000)
    return String(10000000 + n % 90000000);
  }
  const showCode = c => c.slice(0, 4) + " " + c.slice(4);

  /* The result comes only from the time the database itself stamped on the entry,
     so changing the page in a browser can't change who wins. */
  function resultOf(ts) {
    let h = 2166136261; for (const ch of "kp27:" + ts) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    const total = C.slices.reduce((s, x) => s + x.w, 0), at = (h >>> 0) / 4294967296 * total;
    let from = 0;
    for (let i = 0; i < C.slices.length; i++) { const x = C.slices[i]; if (at < from + x.w) return { ...x, index: i, mid: (from + x.w / 2) / total }; from += x.w; }
  }

  /* ---- test storage ---- */
  const KEY = "kp_lucky_test";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } };
  const save = d => localStorage.setItem(KEY, JSON.stringify(d));
  const test = {
    async enter(phone, name, code) {
      const d = load(); d.entries = d.entries || {};
      if (d.open === false) throw new LuckyError("closed");
      if (d.entries[phone]) throw new LuckyError("used");
      if (Object.values(d.entries).some(e => e.code === code)) throw new LuckyError("code");
      const ts = Date.now(); d.entries[phone] = { name, code, ts }; save(d); return ts;
    },
    async stampOf(code) { const e = Object.values(load().entries || {}).find(e => e.code === code); return e ? e.ts : null; },
    async isOpen() { return load().open !== false; },
    async login() {},
    async all() { const d = load(); return { entries: d.entries || {}, status: d.status || {}, open: d.open !== false }; },
    async setStatus(phone, s) { const d = load(); d.status = d.status || {}; d.status[phone] = s; save(d); },
    async setOpen(v) { const d = load(); d.open = v; save(d); },
    async clear() { localStorage.removeItem(KEY); },
  };

  /* ---- live storage (Firebase over REST; the rules in tools/firebase-rules.json enforce everything) ---- */
  let token = "";
  async function call(path, method = "GET", body) {
    let r; const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
    try { r = await fetch(`${DB}/lucky${path}.json${token ? "?auth=" + encodeURIComponent(token) : ""}`, { method, cache: "no-store", signal: ctl.signal, body: body === undefined ? undefined : JSON.stringify(body) }); }
    catch (_) { throw new LuckyError("net"); } finally { clearTimeout(t); }
    if (r.status === 401 || r.status === 403) throw new LuckyError("denied");
    if (!r.ok) throw new LuckyError("net");
    return r.json();
  }
  const NOW = { ".sv": "timestamp" };
  const live = {
    async enter(phone, name, code) {
      try { await call("", "PATCH", { ["entries/" + phone]: { name, code, ts: NOW }, ["coupons/" + code]: { phone, ts: NOW } }); }
      catch (e) {
        if (e.code !== "denied") throw e;
        if (!(await live.isOpen())) throw new LuckyError("closed");
        throw new LuckyError("used");
      }
      return live.stampOf(code);
    },
    stampOf: code => call(`/coupons/${code}/ts`),
    async isOpen() { return (await call("/open")) === true; },
    async login(email, password) {
      let r; try { r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + encodeURIComponent(C.apiKey), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password, returnSecureToken: true }) }); }
      catch (_) { throw new LuckyError("net"); }
      if (!r.ok) throw new LuckyError("login"); token = (await r.json()).idToken;
    },
    async all() { const [entries, status, open] = await Promise.all([call("/entries"), call("/status"), call("/open")]); return { entries: entries || {}, status: status || {}, open: open === true }; },
    setStatus: (phone, s) => call("/status/" + phone, "PUT", s),
    setOpen: v => call("/open", "PUT", v),
  };
  window.Lucky = { C, phoneOf, newCode, showCode, resultOf, store: C.live ? live : test, LuckyError };
})();
