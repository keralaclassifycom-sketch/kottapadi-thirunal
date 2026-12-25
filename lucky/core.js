/* Shared by the spin page and the dashboard: rules of the draw + storage (test = this browser, live = Firebase) */
(() => {
  const C = window.LUCKY, DB = (C.databaseURL || "").replace(/\/$/, "");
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

  /* Two steps. Online: every spin puts the person in one club's list (no limit on people).
     On stage: each club, at its own times (one day or several), draws from the people in its list by then (live.html).
     A club leaves the wheel at `until`, its last draw time, so nobody joins a list that is already finished.

     Which club a spin lands on comes only from the time the database itself stamped on the entry, so changing
     the page in a browser can't choose the club. That is why the club names and `until` are locked after the first spin. */
  const rnd = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; };
  const onWheel = (clubs, ts) => clubs.filter(c => !c.until || c.until > ts);
  function clubOf(ts, all) {
    const clubs = onWheel(all, ts);
    let h = 2166136261; for (const ch of "kp27:" + ts) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    return clubs[Math.floor((h >>> 0) / 4294967296 * clubs.length)];
  }
  const total = c => c.gifts.reduce((n, g) => n + g.n, 0);
  const giftText = c => c.gifts.map(g => `${g.label}: ${g.n}`).join(", ");
  /* the draw time to show first: today's or the next one, else the last */
  const nextTime = c => c.times.find(t => t > Date.now() - 4 * 3600000) || c.times[c.times.length - 1] || 0;

  /* why nobody can spin now ("" = they can) */
  const whyNot = s => !(s.clubs || []).length || !s.start ? "closed" : Date.now() < s.start ? "early" : Date.now() > s.end || !onWheel(s.clubs, Date.now()).length ? "ended" : !s.open ? "paused" : "";
  /* the list as people: which club, and what happened on stage */
  function people(d) {
    return Object.entries(d.entries).map(([phone, e]) => { const dr = d.draws[phone]; return { phone, ...e, dummy: phone.startsWith("910000"), club: clubOf(e.ts, d.clubs), draw: dr, won: !!dr && !dr.absent, gift: dr && !dr.absent ? dr.label : "", s: d.status[phone] || {} }; }).sort((a, b) => b.ts - a.ts);
  }

  /* ---- test storage: this browser only ---- */
  const KEY = "kp_lucky_test7", HOUR = 3600000;
  const save = d => localStorage.setItem(KEY, JSON.stringify(d));
  const NAMES = ["അനു", "ബിജു", "സിനി", "ജോസ്", "മേരി", "റിയ", "ടോണി", "ലിജോ", "നീതു", "സാജൻ", "ആൻ", "വർഗീസ്", "ജിൻസി", "പോൾ", "ഷീല", "രാജു", "ദിവ്യ", "അരുൺ", "ഫാത്തിമ", "നിഖിൽ"];
  function fill(d, n) {        // pretend people. Their numbers start with 0000, so they can never be a real person's
    const now = Date.now();
    for (let i = 0; i < n; i++) { let p; do { p = "910000" + String(Math.floor(rnd() * 1e6)).padStart(6, "0"); } while (d.entries[p]);
      d.entries[p] = { name: NAMES[Math.floor(rnd() * NAMES.length)] + " (ഡമ്മി)", code: newCode(), ts: Math.floor(now - rnd() * HOUR), dummy: true }; }
  }
  function load() {
    let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    if (!d) { const day = 24 * HOUR, now = Date.now(), t0 = Math.ceil(now / day) * day + 12.5 * HOUR;      // sample: evenings, from tomorrow (6 PM in India)
      const clubs = C.prizes.map((p, i) => { const times = p.days > 1 ? Array.from({ length: p.days }, (_, k) => t0 + k * day) : [t0 + (i % 3) * day + (i % 6) * HOUR / 2]; return { club: p.club, times, until: Math.max(...times), gifts: p.gifts.map(([label, n], k) => ({ id: "g" + (k + 1), label, n })) }; });
      d = { open: true, stage: C.stage, start: now - HOUR, end: Math.max(...clubs.map(c => c.until)), entries: {}, draws: {}, status: {}, clubs }; fill(d, 600); save(d); }
    return d;
  }
  const change = fn => async (...a) => { const d = load(); fn(d, ...a); save(d); };
  const test = {
    async enter(phone, name, code) {
      const d = load(), no = whyNot(d); if (no) throw new LuckyError(no);
      if (d.entries[phone]) throw new LuckyError("used");
      const ts = Date.now(); d.entries[phone] = { name, code, ts }; save(d); return ts;
    },
    async used(phone) { return !!load().entries[phone]; },
    async stampOf(code) { const e = Object.values(load().entries).find(e => e.code === code); return e ? e.ts : null; },
    async state() { const d = load(); return { why: whyNot(d), start: d.start, end: d.end, clubs: d.clubs, stage: d.stage }; },
    // the same door as in live use, but without a password: there is nothing here except this browser's own test data
    hasLogin() { try { return sessionStorage.getItem("kp_lucky_testlogin") === "1"; } catch (_) { return true; } },
    async login() { try { sessionStorage.setItem("kp_lucky_testlogin", "1"); } catch (_) {} },
    logout() { try { sessionStorage.removeItem("kp_lucky_testlogin"); } catch (_) {} },
    async all() { return load(); },
    setStatus: change((d, phone, s) => { d.status[phone] = { ...d.status[phone], ...s }; }),
    setOpen: change((d, v) => { d.open = v; }),
    setPlan: change((d, plan) => { Object.assign(d, plan, { open: true }); }),
    setGifts: change((d, i, gifts) => { d.clubs[i].gifts = gifts; }),
    pick: change((d, phone, gift) => { if (d.draws[phone]) throw new LuckyError("picked"); d.draws[phone] = { at: Date.now(), g: gift.id, label: gift.label }; }),
    setAbsent: change((d, phone, v) => { d.draws[phone].absent = v; }),
    addDummy: change(fill),
    removeDummy: change(d => { for (const p in d.entries) if (d.entries[p].dummy) { delete d.entries[p]; delete d.draws[p]; delete d.status[p]; } }),
    reset: change(d => { d.entries = {}; d.draws = {}; d.status = {}; }),
  };

  /* ---- live storage (Firebase over REST; the rules in tools/firebase-rules.json enforce everything) ---- */
  let token = "", refresh = ""; const SS = "kp_lucky_login"; try { [token, refresh] = JSON.parse(sessionStorage.getItem(SS)) || ["", ""]; } catch (_) {}
  const keep = (t, r) => { token = t; refresh = r; try { t ? sessionStorage.setItem(SS, JSON.stringify([t, r])) : sessionStorage.removeItem(SS); } catch (_) {} };
  async function renew() {      // a login lasts an hour; the stage event may last longer
    let r; try { r = await fetch("https://securetoken.googleapis.com/v1/token?key=" + encodeURIComponent(C.apiKey), { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(refresh) }); } catch (_) { throw new LuckyError("net"); }
    if (!r.ok) { keep("", ""); return false; } const j = await r.json(); keep(j.id_token, j.refresh_token); return true;
  }
  async function call(path, method = "GET", body, again) {
    let r; const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
    try { r = await fetch(`${DB}/lucky${path}.json${token ? "?auth=" + encodeURIComponent(token) : ""}`, { method, cache: "no-store", signal: ctl.signal, body: body === undefined ? undefined : JSON.stringify(body) }); }
    catch (_) { throw new LuckyError("net"); } finally { clearTimeout(t); }
    if (r.status === 401 || r.status === 403) { if (token && !again && r.status === 401 && await renew()) return call(path, method, body, true); throw new LuckyError("denied"); }
    if (!r.ok) throw new LuckyError("net");
    return r.json();
  }
  const NOW = { ".sv": "timestamp" };
  const get = keys => Promise.all(keys.map(k => call("/" + k))).then(v => Object.fromEntries(keys.map((k, i) => [k, v[i]])));
  const live = {
    async enter(phone, name, code) {
      try { await call("", "PATCH", { ["entries/" + phone]: { name, code, ts: NOW }, ["coupons/" + code]: { phone, ts: NOW } }); }
      catch (e) { if (e.code !== "denied") throw e; throw new LuckyError((await live.state()).why || "used"); }
      return live.stampOf(code);
    },
    /* has this number taken part? true / false, or null when it can't be checked (then the spin itself still refuses it) */
    used: phone => call(`/entries/${phone}/ts`).then(ts => ts !== null, () => null),
    /* pretend people for a trial, entered through the same door as everybody else. "Start fresh" removes them. */
    async addDummy(n) {
      const one = () => live.enter("910000" + String(Math.floor(rnd() * 1e6)).padStart(6, "0"), NAMES[Math.floor(rnd() * NAMES.length)] + " (ഡമ്മി)", newCode()).catch(e => { if (e.code !== "used") throw e; });
      for (let i = 0; i < n; i += 10) await Promise.all(Array.from({ length: Math.min(10, n - i) }, one));
    },
    stampOf: code => call(`/coupons/${code}/ts`),
    async state() { const s = await get(["open", "clubs", "start", "end", "stage"]); s.clubs = Object.values(s.clubs || {}); return { ...s, stage: s.stage || "", why: whyNot(s) }; },
    hasLogin: () => !!token,
    logout: () => keep("", ""),
    async login(email, password) {
      if (!email.includes("@")) email += "@kottapadithirunal.in";                 // a username is enough: Firebase itself wants the form of an e-mail address
      let r; try { r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + encodeURIComponent(C.apiKey), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password, returnSecureToken: true }) }); }
      catch (_) { throw new LuckyError("net"); }
      if (!r.ok) throw new LuckyError("login"); const j = await r.json(); keep(j.idToken, j.refreshToken);
    },
    /* own password only: the current one is asked again, so an open dashboard left on a table can't be used to take the account */
    async changePassword(old, fresh) {
      let email; try { email = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).email; } catch (_) { throw new LuckyError("denied"); }
      await live.login(email, old);
      let r; try { r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:update?key=" + encodeURIComponent(C.apiKey), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: token, password: fresh, returnSecureToken: true }) }); }
      catch (_) { throw new LuckyError("net"); }
      if (!r.ok) throw new LuckyError("net"); const j = await r.json(); if (j.idToken) keep(j.idToken, j.refreshToken);
    },
    async all() { const d = await get(["entries", "status", "draws", "clubs", "start", "end", "stage", "open"]); for (const k of ["entries", "status", "draws"]) d[k] = d[k] || {}; d.clubs = Object.values(d.clubs || {}); d.open = d.open === true; return d; },
    async marks() { const d = await get(["draws", "status"]); return { draws: d.draws || {}, status: d.status || {} }; },
    setPlan: plan => call("", "PATCH", { ...plan, open: true }),
    setGifts: (i, gifts) => call(`/clubs/${i}/gifts`, "PUT", gifts),
    async pick(phone, gift) { try { await call("/draws/" + phone, "PUT", { at: NOW, g: gift.id, label: gift.label }); } catch (e) { if (e.code === "denied" && await call("/draws/" + phone)) throw new LuckyError("picked"); throw e; } },
    reset: () => call("", "PATCH", { entries: null, coupons: null, draws: null, status: null }),
    setAbsent: (phone, v) => call(`/draws/${phone}/absent`, "PUT", v),
    setStatus: (phone, s) => call("/status/" + phone, "PATCH", s)      /* only the mark that changed: stage and dashboard may be on two devices */,
    setOpen: v => call("/open", "PUT", v),
  };
  window.Lucky = { C, phoneOf, newCode, showCode, clubOf, onWheel, total, giftText, nextTime, people, rnd, store: C.live ? live : test, LuckyError,
    when: ts => new Date(ts).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) };
})();
