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

  /* The number of gifts is fixed, however many people come. Every gift gets a secret moment inside the
     draw's dates; the first spin made after that moment wins it. Slots form a chain k0000 → k0001 → … → end. */
  const key = i => "k" + String(i).padStart(4, "0");
  const rnd = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; };
  function makeSlots(prizes, start, end) {
    const IST = 19800000, DAY = 86400000, [h1, h2] = C.hours, spans = [];
    for (let d = Math.floor((start + IST) / DAY) * DAY - IST; d < end; d += DAY) { const a = Math.max(start, d + h1 * 3600000), b = Math.min(end, d + h2 * 3600000); if (b > a) spans.push([a, b]); }
    if (!spans.length) spans.push([start, end]);
    const open = spans.reduce((s, [a, b]) => s + b - a, 0);
    const bag = prizes.flatMap(p => Array(p.count).fill(p.id));
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    const at = bag.map(() => { let x = rnd() * open; for (const [a, b] of spans) { if (x < b - a) return Math.floor(a + x); x -= b - a; } return end; }).sort((a, b) => a - b);
    return Object.fromEntries(bag.map((p, i) => [key(i), { at: at[i], prize: p, n: i + 1 < bag.length ? key(i + 1) : "end" }]));
  }
  const cleanPrizes = list => list.map((p, i) => ({ id: "p" + (i + 1), label: String(p.label).trim(), count: Math.floor(+p.count) || 0 }));

  /* ---- test storage ---- */
  const KEY = "kp_lucky_test2";
  const save = d => localStorage.setItem(KEY, JSON.stringify(d));
  function load() {
    let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    if (!d) { const prizes = cleanPrizes(C.prizes), now = Date.now(), s = makeSlots(prizes, now, now + 1);   // first look: quick sample plan, half the gifts ready now
      Object.values(s).forEach((x, i, l) => { x.at = i < l.length / 2 ? now - 1000 : now + (i + 1) * 120000; });
      d = { open: true, prizes, slots: s, next: key(0), wins: {}, entries: {}, coupons: {}, status: {} }; save(d); }
    return d;
  }
  const test = {
    async enter(phone, name, code) {
      const d = load();
      if (!d.open) throw new LuckyError("closed"); if (d.next === "end") throw new LuckyError("over");
      if (d.entries[phone] || d.coupons[code]) throw new LuckyError("used");
      const ts = Date.now(); d.entries[phone] = { name, code, ts }; d.coupons[code] = { phone, ts }; save(d); return ts;
    },
    async claim(code) {
      const d = load(), c = d.coupons[code], s = d.slots[d.next];
      if (c && !c.win && s && s.at <= c.ts) { c.win = d.next; d.wins[d.next] = code; d.next = s.n; save(d); }
      return c && c.win ? d.slots[c.win].prize : null;
    },
    async stampOf(code) { const c = load().coupons[code]; return c ? c.ts : null; },
    async state() { const d = load(); return { open: d.open, over: d.next === "end", prizes: d.prizes }; },
    async login() {},
    async all() { return load(); },
    async setStatus(phone, s) { const d = load(); d.status[phone] = s; save(d); },
    async setOpen(v) { const d = load(); d.open = v; save(d); },
    async setPlan(prizes, slots) { const d = load(); if (Object.keys(d.wins).length) throw new LuckyError("started"); Object.assign(d, { prizes, slots, next: key(0) }); save(d); },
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
        const s = await live.state(); throw new LuckyError(!s.open ? "closed" : s.over ? "over" : "used");
      }
      return live.stampOf(code);
    },
    /* Try the gift that is next in the chain. Refused and nobody else took it = its moment hasn't come = no gift.
       Refused because someone took it a blink earlier = look at the following one. */
    async claim(code) {
      let k = await call("/next");
      for (;;) {
        const mine = await call(`/coupons/${code}/win`); if (mine) return call(`/slots/${mine}/prize`);
        if (!k || k === "end") return null;
        const after = await call(`/slots/${k}/n`);
        try { await call("", "PATCH", { ["coupons/" + code + "/win"]: k, ["wins/" + k]: code, next: after }); }
        catch (e) { if (e.code !== "denied") throw e; const now = await call("/next"); if (now === k) return null; k = now; }
      }
    },
    stampOf: code => call(`/coupons/${code}/ts`),
    async state() { const [open, next, prizes] = await Promise.all([call("/open"), call("/next"), call("/prizes")]); return { open: open === true && !!next, over: next === "end", prizes: prizes || [] }; },
    async login(email, password) {
      let r; try { r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + encodeURIComponent(C.apiKey), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password, returnSecureToken: true }) }); }
      catch (_) { throw new LuckyError("net"); }
      if (!r.ok) throw new LuckyError("login"); token = (await r.json()).idToken;
    },
    async all() {
      const keys = ["entries", "coupons", "status", "slots", "wins", "prizes", "next", "open"], v = await Promise.all(keys.map(k => call("/" + k)));
      return Object.fromEntries(keys.map((k, i) => [k, k === "open" ? v[i] === true : k === "prizes" ? v[i] || [] : v[i] || (k === "next" ? "" : {})]));
    },
    async setPlan(prizes, slots) { if (await call("/wins")) throw new LuckyError("started"); await call("", "PATCH", { prizes, slots, next: key(0) }); },
    setStatus: (phone, s) => call("/status/" + phone, "PUT", s),
    setOpen: v => call("/open", "PUT", v),
  };
  window.Lucky = { C, phoneOf, newCode, showCode, makeSlots, cleanPrizes, store: C.live ? live : test, LuckyError };
})();
