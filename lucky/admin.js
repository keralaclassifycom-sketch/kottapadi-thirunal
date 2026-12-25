(() => {
  const { C, showCode, makeSlots, cleanPrizes, store } = window.Lucky, $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  let data = { entries: {}, coupons: {}, status: {}, slots: {}, wins: {}, prizes: [], next: "", open: true };
  const MSG = { login: "ഇമെയിൽ അല്ലെങ്കിൽ പാസ്‌വേഡ് തെറ്റാണ്.", denied: "അനുവാദമില്ല. വീണ്ടും ലോഗിൻ ചെയ്യുക.", started: "സമ്മാനം കൊടുത്തുതുടങ്ങി. ഇനി ലിസ്റ്റ് മാറ്റാൻ പറ്റില്ല.", net: "കണക്ഷൻ കിട്ടിയില്ല. വീണ്ടും ശ്രമിക്കുക." };
  const guard = fn => async (...a) => { $("#err").hidden = true; try { await fn(...a); } catch (x) { $("#err").textContent = MSG[x.code] || MSG.net; $("#err").hidden = false; if (x.code === "denied") { $("#login").hidden = false; $("#board").hidden = true; } } };
  const when = ts => new Date(ts).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const prizeOf = code => { const k = (data.coupons[code] || {}).win, id = k && (data.slots[k] || {}).prize, p = data.prizes.find(x => x.id === id); return { win: !!k, id, label: p ? p.label : id || "" }; };
  const list = () => Object.entries(data.entries).map(([phone, e]) => ({ phone, ...e, r: prizeOf(e.code), s: data.status[phone] || {} })).sort((a, b) => b.ts - a.ts);

  function draw() {
    const all = list(), win = all.filter(x => x.r.win), prizes = data.prizes, stock = prizes.reduce((n, p) => n + p.count, 0);
    $("#stats").innerHTML = [["ആകെ സ്പിൻ", all.length], ["ജയിച്ചവർ", win.length], ["ബാക്കി സമ്മാനം", stock - win.length], ["ഉറപ്പിച്ചത്", win.filter(x => x.s.ok).length], ["കൊടുത്തത്", win.filter(x => x.s.given).length], ...prizes.map(p => [p.label, win.filter(x => x.r.id === p.id).length + "/" + p.count])].map(([l, n]) => `<span><b>${n}</b>${esc(l)}</span>`).join("");
    const q = $("#q").value.trim().toLowerCase(), dg = q.replace(/\D/g, ""), show = $("#show").value;
    const rows = all.filter(x => show === "all" || (x.r.win && (show === "win" || !x.s.given))).filter(x => !q || x.name.toLowerCase().includes(q) || (dg && ((x.r.win && x.code.includes(dg)) || x.phone.includes(dg))));
    $("#rows").innerHTML = rows.slice(0, 300).map(x => `<tr><td class="c">${x.r.win ? showCode(esc(x.code)) : "–"}</td><td>${esc(x.name)}</td><td class="n"><a href="https://wa.me/${esc(x.phone)}" target="_blank" rel="noopener">+${esc(x.phone)}</a></td><td>${esc(x.r.win ? x.r.label : "സമ്മാനമില്ല")}</td><td class="n">${when(x.ts)}</td>
      <td>${x.r.win ? `<div class="act"><button class="btn ${x.s.ok ? "on" : ""}" data-p="${esc(x.phone)}" data-k="ok" aria-pressed="${!!x.s.ok}">ഉറപ്പിച്ചു</button><button class="btn ${x.s.given ? "on" : ""}" data-p="${esc(x.phone)}" data-k="given" aria-pressed="${!!x.s.given}">കൊടുത്തു</button></div>` : ""}</td></tr>`).join("") + (rows.length > 300 ? `<tr><td colspan="6" class="empty">ആദ്യത്തെ 300 മാത്രം (ആകെ ${rows.length}). ബാക്കി കാണാൻ തിരയുക അല്ലെങ്കിൽ Excel എടുക്കുക.</td></tr>` : "") || `<tr><td colspan="6" class="empty">ഒന്നുമില്ല</td></tr>`;
    $("#open").textContent = data.open ? "ഡ്രോ നിർത്തുക" : "ഡ്രോ തുറക്കുക";
  }
  /* gifts and dates */
  const giftRow = (g = { label: "", count: 1 }) => { const d = document.createElement("div"); d.className = "gift"; d.innerHTML = `<input class="gl" aria-label="സമ്മാനത്തിന്റെ പേര്" placeholder="സമ്മാനത്തിന്റെ പേര്" maxlength="40"><input class="gc" type="number" min="1" max="2000" aria-label="എണ്ണം"><button type="button" class="btn" aria-label="ഒഴിവാക്കുക">✕</button>`; d.querySelector(".gl").value = g.label; d.querySelector(".gc").value = g.count; d.querySelector("button").onclick = () => { d.remove(); giftBtn(); }; $("#gifts").append(d); giftBtn(); };
  const giftBtn = () => { $("#addGift").hidden = $("#gifts").children.length >= 6; };
  const readGifts = () => cleanPrizes([...document.querySelectorAll(".gift")].map(d => ({ label: d.querySelector(".gl").value, count: d.querySelector(".gc").value })));
  const lt = ms => { const d = new Date(ms); return new Date(ms - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
  function fillPlan() {
    const at = Object.values(data.slots).map(s => s.at), locked = Object.keys(data.wins).length > 0;
    $("#gifts").replaceChildren(); (data.prizes.length ? data.prizes : C.prizes).forEach(giftRow);
    $("#from").value = lt(Date.now()); $("#to").value = lt(Math.max(Date.now() + 5 * 86400000, ...at));
    $("#planForm").querySelectorAll("input,button").forEach(e => e.disabled = locked);
    $("#planNote").textContent = locked ? MSG.started : at.length ? "ഇപ്പോൾ ഒരു ലിസ്റ്റ് സേവ് ചെയ്തിട്ടുണ്ട്. ആദ്യ സമ്മാനം കൊടുക്കുന്നതുവരെ മാറ്റാം." : "ലിസ്റ്റ് സേവ് ചെയ്യുന്നതുവരെ ആർക്കും സ്പിൻ ചെയ്യാനാവില്ല.";
  }
  function checked() {
    const p = readGifts(), a = Date.parse($("#from").value), b = Date.parse($("#to").value);
    const bad = !p.length || p.some(x => !x.label || x.count < 1) ? "എല്ലാ സമ്മാനത്തിനും പേരും എണ്ണവും നൽകുക." : !(b > a) ? "അവസാന തീയതി തുടക്കത്തിന് ശേഷമാകണം." : p.reduce((n, x) => n + x.count, 0) > 2000 ? "ആകെ 2000 സമ്മാനം വരെ മാത്രം." : "";
    return { p, a, b, bad };
  }
  $("#addGift").onclick = () => giftRow();
  $("#planForm").onsubmit = e => { e.preventDefault(); const { p, a, b, bad } = checked(); if (bad) { $("#planNote").textContent = bad; return; } guard(async () => { await store.setPlan(p, makeSlots(p, a, b)); await load(); $("#planNote").textContent = "സേവ് ചെയ്തു."; })(); };
  $("#sim").onclick = () => {
    const { p, a, b, bad } = checked(); if (bad) { $("#simOut").textContent = bad; return; }
    const n = Math.min(50000, Math.max(1, Math.floor(+$("#simN").value) || 1)), s = Object.values(makeSlots(p, a, b)), day = {}; let k = 0, won = 0;
    const [h1, h2] = C.hours, t = []; while (t.length < n) { const x = a + Math.random() * (b - a), h = new Date(x + 19800000).getUTCHours(); if ((h >= h1 && h < h2) || b - a < 86400000) t.push(x); } t.sort((x, y) => x - y);
    for (const x of t) if (k < s.length && s[k].at <= x) { k++; won++; const d = new Date(x).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" }); day[d] = (day[d] || 0) + 1; }
    $("#simOut").textContent = `${n} പേർ വന്നാൽ: ${won} പേർക്ക് സമ്മാനം, ${n - won} പേർക്ക് ഇല്ല. ആകെ സമ്മാനം ${s.length}. ദിവസം തിരിച്ച്: ${Object.entries(day).map(([d, c]) => d + " – " + c).join(", ") || "–"}.`;
  };

  const load = async () => { data = await store.all(); $("#login").hidden = true; $("#board").hidden = false; draw(); fillPlan(); };

  $("#rows").addEventListener("click", guard(async e => { const b = e.target.closest("[data-k]"); if (!b) return; const { p, k } = b.dataset, s = { ...(data.status[p] || {}), [k]: !(data.status[p] || {})[k] }; await store.setStatus(p, s); data.status[p] = s; draw(); }));
  $("#q").oninput = draw; $("#show").onchange = draw; $("#reload").onclick = guard(load);
  $("#open").onclick = guard(async () => { await store.setOpen(!data.open); data.open = !data.open; draw(); });
  $("#clear").hidden = C.live; $("#clear").onclick = guard(async () => { if (confirm("ഈ ബ്രൗസറിലെ ടെസ്റ്റ് വിവരങ്ങൾ മായ്ക്കട്ടെ?")) { await store.clear(); localStorage.removeItem("kp_lucky_mine_test2"); await load(); } });
  $("#csv").onclick = () => {
    const cell = v => { v = String(v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
    const csv = [["Coupon", "Name", "WhatsApp", "Result", "Time", "Verified", "Given"], ...list().map(x => [x.r.win ? showCode(x.code) : "", x.name, "'" + x.phone, x.r.win ? x.r.label : "-", when(x.ts), x.s.ok ? "yes" : "", x.s.given ? "yes" : ""])].map(r => r.map(cell).join(",")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" })); a.download = "lucky-draw.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $("#login").onsubmit = e => { e.preventDefault(); guard(async () => { await store.login($("#em").value.trim(), $("#pw").value); $("#pw").value = ""; await load(); })(); };
  $("#badge").hidden = C.live;
  if (C.live) $("#login").hidden = false;
  else { $("#plan").open = true; $("#note").textContent = "ടെസ്റ്റ് രീതി: ഈ ബ്രൗസറിൽ ചെയ്ത സ്പിന്നുകൾ മാത്രമേ ഇവിടെ കാണൂ."; guard(load)(); addEventListener("storage", guard(load)); }
})();
