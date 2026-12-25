(() => {
  const { C, showCode, total, giftText, nextTime, people, when, store } = window.Lucky, $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  let data = { entries: {}, status: {}, draws: {}, clubs: [], open: false };
  const MSG = { login: "യൂസർനെയിം അല്ലെങ്കിൽ പാസ്‌വേഡ് തെറ്റാണ്.", denied: "അനുവാദമില്ല. വീണ്ടും ലോഗിൻ ചെയ്യുക.", net: "കണക്ഷൻ കിട്ടിയില്ല. വീണ്ടും ശ്രമിക്കുക." };
  const guard = fn => async (...a) => { $("#err").hidden = true; try { await fn(...a); } catch (x) { $("#err").textContent = MSG[x.code] || MSG.net; $("#err").hidden = false; if (x.code === "denied") { $("#login").hidden = false; $("#board").hidden = true; } } };
  const dummies = () => Object.keys(data.entries).filter(p => p.startsWith("910000")).length;

  function draw() {
    const all = data.clubs.length ? people(data) : [], won = all.filter(x => x.won), nd = dummies();
    $("#stats").innerHTML = [["ലിസ്റ്റിലുള്ളവർ", all.length], ["സമ്മാനം കിട്ടിയവർ", won.length], ["കൈമാറിയത്", won.filter(x => x.s.given).length]].map(([l, n]) => `<span><b>${n}</b>${esc(l)}</span>`).join("");
    $("#dummyNote").textContent = `ഇതിൽ ${nd} ഡമ്മി, ${all.length - nd} യഥാർത്ഥ എൻട്രി.`;
    $("#addDummy").disabled = nd >= 5000; $("#delDummy").disabled = !nd; $("#reset").disabled = !all.length;
    const at = c => { const l = all.filter(x => x.club === c); return [l.length, l.filter(x => x.won).length, l.filter(x => x.won && x.s.given).length]; };
    $("#pdfAll").disabled = !won.length;
    $("#clubRows").innerHTML = data.clubs.map((c, i) => { const [n, w, gv] = at(c); return `<tr><td>${esc(c.club)}</td><td><div class="act"><button class="btn" data-pdf="${i}" aria-label="${esc(c.club)}: വിജയികളുടെ PDF" ${w ? "" : "disabled"}>PDF</button></div></td><td class="n">${c.gifts.map(g => `${esc(g.label)}: ${g.n}`).join("<br>")}</td><td class="n">${c.times.map(when).join("<br>")}</td><td>${n}</td><td>${w} / ${total(c)}</td><td>${gv}</td></tr>`; }).join("");
    const cl = $("#club").value; $("#club").innerHTML = ["", ...new Set(data.clubs.map(c => c.club))].map(c => `<option value="${esc(c)}">${esc(c) || "എല്ലാ ക്ലബ്ബും"}</option>`).join(""); $("#club").value = cl; if ($("#club").selectedIndex < 0) $("#club").value = "";
    const q = $("#q").value.trim().toLowerCase(), dg = q.replace(/\D/g, ""), club = $("#club").value;
    const rows = { all, won, todo: won.filter(x => !x.s.given) }[$("#show").value].filter(x => !club || x.club.club === club).filter(x => !q || x.name.toLowerCase().includes(q) || (dg && (x.code.includes(dg) || x.phone.includes(dg))));
    const btn = (x, k, l) => `<button class="btn ${x.s[k] ? "on" : ""}" data-p="${esc(x.phone)}" data-k="${k}" aria-pressed="${!!x.s[k]}">${l}</button>`;
    $("#rows").innerHTML = rows.slice(0, 200).map(x => `<tr><td class="c">${showCode(esc(x.code))}</td><td>${esc(x.name)}</td><td class="n">${x.dummy ? "ഡമ്മി" : `<a href="https://wa.me/${esc(x.phone)}" target="_blank" rel="noopener">+${esc(x.phone)}</a>`}</td><td>${esc(x.club.club)}</td>
      <td>${x.won ? `<b>${esc(x.gift)}</b>` : x.draw ? "ഹാജരില്ല" : ""}</td><td class="n">${when(x.ts)}</td><td><div class="act">${x.won ? btn(x, "given", "കൈമാറി") : ""}</div></td></tr>`).join("")
      + (rows.length > 200 ? `<tr><td colspan="7" class="empty">ആദ്യത്തെ 200 മാത്രം (ആകെ ${rows.length}). ബാക്കി കാണാൻ തിരയുക അല്ലെങ്കിൽ Excel എടുക്കുക.</td></tr>` : "") || `<tr><td colspan="7" class="empty">ആരുമില്ല</td></tr>`;
    // first screen: is the spin open, and which clubs draw next
    const now = Date.now(), S = !data.clubs.length ? "സ്പിൻ അടഞ്ഞിരിക്കുന്നു: ക്ലബ്ബുകൾ സേവ് ചെയ്തിട്ടില്ല" : !data.open ? "സ്പിൻ നിർത്തിവെച്ചിരിക്കുന്നു" : now < data.start ? `സ്പിൻ ${when(data.start)}-ന് തുടങ്ങും` : now > data.end ? "സ്പിൻ സമയം കഴിഞ്ഞു" : `സ്പിൻ തുറന്നിരിക്കുന്നു, ${when(data.end)} വരെ`;
    $("#spinState").textContent = S;
    const running = data.open && data.clubs.length && now >= data.start && now <= data.end;
    $("#spinCard").className = "spincard " + (running ? "running" : "stopped"); $("#open").className = "btn " + (data.open ? "stop" : "start"); $("#open").disabled = !data.clubs.length;
    $("#spinHint").textContent = data.open ? "നിർത്തിയാൽ ആർക്കും സ്പിൻ ചെയ്യാൻ പറ്റില്ല. ചേർന്നവരുടെ പേര് അങ്ങനെ തന്നെ നിൽക്കും." : data.clubs.length ? "ഇപ്പോൾ ആർക്കും സ്പിൻ ചെയ്യാൻ പറ്റില്ല. തുറക്കാൻ ബട്ടൺ അമർത്തുക." : "";
    const next = data.clubs.filter(c => at(c)[1] < total(c)).sort((a, b) => nextTime(a) - nextTime(b)).slice(0, 6);
    $("#nextRows").innerHTML = next.map(c => { const [n, w] = at(c); return `<tr><td><b>${esc(c.club)}</b><br>${when(nextTime(c))}</td><td class="n">${n} പേർ<br>ബാക്കി ${total(c) - w} ഗിഫ്റ്റ്</td></tr>`; }).join("") || `<tr><td class="empty">${data.clubs.length ? "എല്ലാ നറുക്കെടുപ്പും കഴിഞ്ഞു" : `<a href="#clubs">ക്ലബ്ബുകൾ ചേർത്ത് സേവ് ചെയ്യുക</a>`}</td></tr>`;
    $("#open").textContent = data.open ? "സ്പിൻ നിർത്തുക" : "സ്പിൻ തുറക്കുക";
  }

  /* clubs, gifts, times */
  const lt = ms => { const d = new Date(ms); return new Date(ms - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
  let locked = false, dirty = false;                             // dirty = changes in the form that are not saved yet
  const html = s => { const t = document.createElement("template"); t.innerHTML = s.trim(); return t.content.firstChild; };
  const X = l => `<button type="button" class="btn x" aria-label="${l}">✕</button>`;
  const timeRow = t => { const r = html(`<div class="row t"><input type="datetime-local" aria-label="ലൈവ് സമയം">${X("സമയം ഒഴിവാക്കുക")}</div>`); if (t) r.firstChild.value = lt(t); return r; };
  const giftRow = g => { const r = html(`<div class="row g"><input class="gl" aria-label="സമ്മാനം" placeholder="സമ്മാനം" maxlength="60"><input class="gg" type="number" min="1" max="2000" aria-label="എണ്ണം">${X("സമ്മാനം ഒഴിവാക്കുക")}</div>`); r.dataset.id = g.id || "g" + Date.now().toString(36) + Math.floor(Math.random() * 1e4); r.children[0].value = g.label; r.children[1].value = g.n; return r; };
  function clubBox(c, open) {
    const d = html(`<details class="cb"><summary></summary><div class="cbin"><div class="row"><input class="gb" list="clubs" aria-label="ക്ലബ്ബ്" placeholder="ക്ലബ്ബ് അല്ലെങ്കിൽ വ്യക്തിയുടെ പേര്" maxlength="40">${X("ക്ലബ്ബ് ഒഴിവാക്കുക")}</div>
      <div class="cols"><div><b>നറുക്കെടുപ്പ് സമയം</b><div class="ts"></div><button type="button" class="btn addT">മറ്റൊരു ദിവസം ചേർക്കുക</button></div><div><b>സമ്മാനവും എണ്ണവും</b><div class="gs"></div><div class="bar"><button type="button" class="btn addG">സമ്മാനം ചേർക്കുക</button><button type="button" class="btn rank">1, 2, 3 ആയി തിരിക്കുക</button></div></div></div></div></details>`);
    const f = s => d.querySelector(s); d.open = !!open; d.dataset.until = c.until || "";
    f(".gb").value = c.club; f(".gb").disabled = f(".gb + .x").disabled = locked;
    c.times.forEach(t => f(".ts").append(timeRow(t))); c.gifts.forEach(g => f(".gs").append(giftRow(g)));
    f(".gb + .x").onclick = () => { d.remove(); sum(); };
    f(".addT").onclick = () => { const l = readBox(d).times, n = timeRow(l.length ? Math.max(...l) + 86400000 : 0); f(".ts").append(n); sum(); n.firstChild.focus(); };
    f(".addG").onclick = () => { const n = giftRow({ label: "", n: 1 }); f(".gs").append(n); sum(); n.firstChild.focus(); };
    f(".rank").onclick = () => { const have = readBox(d).gifts, n = Math.max(3, have.reduce((s, g) => s + g.n, 0)); f(".gs").replaceChildren(...["ഒന്നാം സമ്മാനം", "രണ്ടാം സമ്മാനം", "മൂന്നാം സമ്മാനം"].map((label, i) => giftRow({ label, n: i < 2 ? 1 : n - 2 }))); sum(); };
    d.addEventListener("click", e => { const x = e.target.closest(".ts .x, .gs .x"); if (x) { x.parentNode.remove(); sum(); } });
    $("#gifts").append(d); sum(); return d;
  }
  const readBox = d => ({ club: d.querySelector(".gb").value.trim(), until: +d.dataset.until || 0,
    times: [...d.querySelectorAll(".row.t input")].map(i => Date.parse(i.value) || 0).sort((a, b) => a - b),
    gifts: [...d.querySelectorAll(".row.g")].map(r => ({ id: r.dataset.id, label: r.children[0].value.trim(), n: Math.floor(+r.children[1].value) || 0 })) });
  const read = () => [...document.querySelectorAll("#gifts .cb")].map(readBox);
  const sum = () => {
    document.querySelectorAll("#gifts .cb").forEach(d => { const c = readBox(d), s = d.querySelector("summary"), b = document.createElement("b"); b.textContent = c.club || "പുതിയ ക്ലബ്ബ്"; s.replaceChildren(b, ` ${total(c)} ഗിഫ്റ്റ് | ${c.times.filter(Boolean).map(when).join("; ") || "സമയം നൽകുക"}`); });
    const p = read(); $("#sum").textContent = `${p.length} ക്ലബ്ബ്, ആകെ ${p.reduce((n, c) => n + total(c), 0)} ഗിഫ്റ്റ്.`; $("#addGift").disabled = locked || p.length >= 40;
  };
  $("#gifts").addEventListener("input", sum);
  $("#planForm").addEventListener("input", () => { dirty = true; }); $("#planForm").addEventListener("click", e => { if (e.target.closest("button[type=button]")) dirty = true; });
  $("#clubs").innerHTML = (window.CLUBS || []).map(c => `<option value="${esc(c.name)}">`).join("");
  function fillPlan() {
    dirty = false; locked = Object.keys(data.entries).length > 0; const now = Date.now(), H = 3600000;
    $("#from").value = lt(data.start || now); $("#to").value = lt(data.end || now + 120 * H); $("#stage").value = data.stage || C.stage;
    $("#gifts").replaceChildren(); (data.clubs.length ? data.clubs : C.prizes.map(p => ({ club: p.club, times: [now + 121 * H], gifts: p.gifts.map(([label, n], i) => ({ id: "g" + (i + 1), label, n })) }))).forEach(c => clubBox(c));
    $("#planNote").textContent = locked ? "എൻട്രികൾ ഉള്ളതുകൊണ്ട് ക്ലബ്ബ് ചേർക്കാനോ ഒഴിവാക്കാനോ പറ്റില്ല. സമയവും സമ്മാനവും എണ്ണവും എപ്പോഴും മാറ്റാം." : "";
  }
  $("#addGift").onclick = () => clubBox({ club: "", times: [Date.parse($("#to").value) || Date.now() + 86400000], gifts: [{ label: "ഗിഫ്റ്റ്", n: 1 }] }, true).querySelector(".gb").focus();
  $("#planForm").onsubmit = e => {
    e.preventDefault(); const clubs = read(), start = Date.parse($("#from").value), end = Date.parse($("#to").value);
    const names = clubs.map(c => c.club.toLowerCase());
    const drawn = data.clubs.length ? people(data).filter(x => x.won) : [];
    const cut = clubs.find(c => c.gifts.some(g => drawn.filter(x => x.club.club === c.club && x.draw.g === g.id).length > g.n) || drawn.some(x => x.club.club === c.club && !c.gifts.some(g => g.id === x.draw.g)));
    const bad = !clubs.length || clubs.some(c => !c.club || !c.times.length || c.times.includes(0) || !c.gifts.length || c.gifts.some(g => !g.label || g.n < 1)) ? "എല്ലാ ക്ലബ്ബിനും പേര്, സമയം, സമ്മാനം, എണ്ണം എന്നിവ നൽകുക."
      : new Set(names).size < names.length ? "ഒരേ ക്ലബ്ബ് രണ്ടു തവണ ഉണ്ട്. ഒരെണ്ണത്തിൽ സമയവും സമ്മാനവും ചേർത്താൽ മതി." : !(end > start) ? "സ്പിൻ അവസാനിക്കുന്ന സമയം തുടക്കത്തിന് ശേഷമാകണം."
      : cut ? `${cut.club}: കൊടുത്തുകഴിഞ്ഞ സമ്മാനം ഒഴിവാക്കാനോ അതിൽ താഴെ എണ്ണമാക്കാനോ പറ്റില്ല.` : "";
    if (bad) { $("#planNote").textContent = bad; $("#planNote").scrollIntoView({ block: "center" }); return; }
    if (!locked) clubs.forEach(c => { c.until = Math.max(...c.times); });       // locked: keep the old `until`, or people already in would move to another club
    guard(async () => { await store.setPlan({ clubs, start, end, stage: $("#stage").value.trim() }); dirty = false; await load(); $("#planNote").textContent = "സേവ് ചെയ്തു."; $("#planNote").scrollIntoView({ block: "center" }); })();
  };

  const load = async () => { if (!store.hasLogin()) { $("#login").hidden = false; return; } data = await store.all(); $("#login").hidden = true; $("#board").hidden = false; draw(); if (!dirty || locked !== Object.keys(data.entries).length > 0) fillPlan(); };
  $("#rows").addEventListener("click", guard(async e => { const b = e.target.closest("[data-k]"); if (!b) return; const { p, k } = b.dataset, s = { [k]: !(data.status[p] || {})[k] }; await store.setStatus(p, s); data.status[p] = { ...data.status[p], ...s }; draw(); }));
  $("#q").oninput = draw; $("#show").onchange = draw; $("#club").onchange = draw; $("#reload").onclick = guard(load);
  $("#open").onclick = guard(async () => { await store.setOpen(!data.open); await load(); });
  $("#addDummy").hidden = C.live && !C.testing; $("#delDummy").hidden = C.live; const MORE = C.live ? 50 : 500; $("#addDummy").textContent = `${MORE} ഡമ്മി ചേർക്കുക`;
  $("#addDummy").onclick = guard(async () => { const b = $("#addDummy"); b.disabled = true; try { await store.addDummy(MORE); } catch (x) { if (x.code === "paused" || x.code === "closed" || x.code === "early" || x.code === "ended") { alert("ആദ്യം സ്പിൻ തുറക്കുക. അപ്പോഴേ ഡമ്മി ചേർക്കാൻ പറ്റൂ."); return; } throw x; } finally { b.disabled = false; } await load(); });
  $("#delDummy").onclick = guard(async () => { if (confirm(`${dummies()} ഡമ്മി എൻട്രി മായ്ക്കട്ടെ? യഥാർത്ഥ എൻട്രികൾ നിൽക്കും.`)) { await store.removeDummy(); await load(); } });
  $("#reset").onclick = guard(async () => {
    const n = Object.keys(data.entries).length; if (!confirm(`എല്ലാ ${n} എൻട്രിയും നറുക്കെടുപ്പ് ഫലവും മായ്ക്കട്ടെ? തിരിച്ചെടുക്കാൻ പറ്റില്ല. ക്ലബ്ബുകളുടെ ലിസ്റ്റ് നിൽക്കും.`)) return;
    if (C.live && prompt("ഉറപ്പാണെങ്കിൽ DELETE എന്ന് ടൈപ്പ് ചെയ്യുക") !== "DELETE") return;
    await store.reset(); await load();
  });
  $("#csv").onclick = () => {
    const cell = v => { v = String(v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
    const csv = [["Coupon", "Name", "WhatsApp", "Club", "Time", "Live draw", "Gift", "Given"], ...people(data).map(x => [showCode(x.code), x.name, "'" + x.phone, x.club.club, when(x.ts), x.won ? "won" : x.draw ? "absent" : "", x.gift, x.s.given ? "yes" : ""])].map(r => r.map(cell).join(",")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" })); a.download = "lucky-draw.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  // winners as a PDF: always from the newest list
  const savePdf = (b, only) => guard(async () => {
    const t = b.textContent; b.disabled = true; b.textContent = "തയ്യാറാക്കുന്നു…";
    try { data = await store.all(); const f = await window.winnersPdf(data, only), a = document.createElement("a"); a.href = URL.createObjectURL(f.blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    finally { b.textContent = t; b.disabled = false; draw(); }
  })();
  $("#pdfAll").onclick = e => savePdf(e.currentTarget);
  $("#clubRows").addEventListener("click", e => { const b = e.target.closest("[data-pdf]"); if (b) savePdf(b, +b.dataset.pdf); });
  $("#login").onsubmit = e => { e.preventDefault(); guard(async () => { await store.login($("#em").value.trim(), $("#pw").value); $("#pw").value = ""; if (location.hash) history.replaceState(null, "", location.pathname + location.search); pane(); await load(); })(); };
  $("#logout").onclick = () => { store.logout(); location.replace(location.pathname + location.search); };
  /* is this coupon real? The answer comes only from the list, never from how the picture looks */
  const check = guard(async () => {
    const code = ($("#ccode").value.match(/\d/g) || []).join(""), out = $("#verdict"); out.replaceChildren(); if (code.length !== 8) { out.append(html(`<div class="verdict bad"><h3>8 അക്കമുള്ള നമ്പർ നൽകുക</h3></div>`)); return; }
    data = await store.all(); draw();
    const x = people(data).find(p => p.code === code);
    if (!x) { out.append(html(`<div class="verdict bad"><h3>${C.live ? "വ്യാജ കൂപ്പൺ" : "ഈ ബ്രൗസറിന്റെ ടെസ്റ്റ് ലിസ്റ്റിൽ ഇല്ല"}</h3><p>${showCode(code)} ${C.live ? "എന്ന നമ്പർ ലിസ്റ്റിൽ ഇല്ല. സമ്മാനം കൊടുക്കരുത്." : ": ടെസ്റ്റിൽ മറ്റൊരു ഫോണിലോ ബ്രൗസറിലോ എടുത്ത കൂപ്പൺ ഇവിടെ കാണില്ല. യഥാർത്ഥത്തിൽ തുടങ്ങിയാൽ ഇവിടെ \"വ്യാജ കൂപ്പൺ\" എന്ന് കാണിക്കും."}</p></div>`)); return; }
    const used = x.won && x.s.given, [cls, title, text] = used ? ["bad", "സമ്മാനം നേരത്തെ കൊടുത്തു", "ഈ കൂപ്പണിന്റെ സമ്മാനം കൈമാറിക്കഴിഞ്ഞു. വീണ്ടും കൊടുക്കരുത്."] : x.won ? ["win", "ഒറിജിനൽ കൂപ്പൺ, സമ്മാനമുണ്ട്", `സമ്മാനം: ${x.gift}`] : x.draw ? ["real", "ഒറിജിനൽ കൂപ്പൺ ✓", "നറുക്ക് വീണപ്പോൾ ഹാജരില്ലായിരുന്നു. സമ്മാനമില്ല."] : ["real", "ഒറിജിനൽ കൂപ്പൺ ✓", "ഇതുവരെ നറുക്ക് വീണിട്ടില്ല."];
    const d = html(`<div class="verdict ${cls}"><h3>${title}</h3><p>${esc(text)}</p><dl><dt>കൂപ്പൺ</dt><dd>${showCode(esc(x.code))}</dd><dt>പേര്</dt><dd>${esc(x.name)}</dd><dt>WhatsApp</dt><dd>${x.dummy ? "ഡമ്മി" : "+" + esc(x.phone)}</dd><dt>ക്ലബ്ബ്</dt><dd>${esc(x.club.club)}</dd></dl><p>കൂപ്പണിലെ പേരും ക്ലബ്ബും ഇതുതന്നെയാണോ എന്ന് നോക്കുക. വ്യത്യാസമുണ്ടെങ്കിൽ അത് വ്യാജമാണ്.</p><div class="bar"></div></div>`), bar = d.querySelector(".bar");
    const add = (label, cls2, fn) => { const b = document.createElement("button"); b.className = "btn " + cls2; b.textContent = label; b.onclick = guard(async () => { b.disabled = true; try { await fn(); } finally { b.disabled = false; } }); bar.append(b); };
    if (x.won && !used) add("സമ്മാനം കൊടുത്തു", "on", async () => { await store.setStatus(x.phone, { given: true }); data = await store.all(); draw(); out.replaceChildren(html(`<div class="verdict win"><h3>സമ്മാനം കൊടുത്തതായി സേവ് ചെയ്തു ✓</h3><p>${esc(x.name)}, ${showCode(esc(x.code))}: ${esc(x.gift)}</p></div>`)); });
    add("കൂപ്പൺ ചിത്രം വീണ്ടും എടുക്കുക", "", async () => { const a = document.createElement("a"); a.href = URL.createObjectURL(await window.makeCoupon(x, data.stage)); a.download = `kottapadi-lucky-${x.code}.jpg`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); });
    out.append(d);
  });
  $("#checkForm").onsubmit = e => { e.preventDefault(); check(); };

  /* admin-only scanner: reads the barcode under the coupon number, then looks the number up like a typed one. The picture never leaves the phone. */
  let cam = null; const SCAN = $("#scan").textContent;
  const stopCam = () => { if (cam) cam.getTracks().forEach(t => t.stop()); cam = null; $("#cam").srcObject = null; $("#cam").hidden = $("#camHint").hidden = true; $("#scan").textContent = SCAN; };
  $("#scan").onclick = async () => {
    if (cam) return stopCam(); $("#verdict").replaceChildren(); $("#scan").disabled = true; const v = $("#cam"), cv = document.createElement("canvas"), x = cv.getContext("2d", { willReadFrequently: true });
    try { cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 960 } } }); v.srcObject = cam; v.hidden = $("#camHint").hidden = false; await v.play(); }
    catch (_) { stopCam(); $("#verdict").replaceChildren(html(`<div class="verdict bad"><h3>ക്യാമറ തുറക്കാൻ പറ്റിയില്ല</h3><p>ബ്രൗസറിൽ ക്യാമറയ്ക്ക് അനുവാദം നൽകുക, അല്ലെങ്കിൽ കൂപ്പൺ നമ്പർ അടിക്കുക.</p></div>`)); return; } finally { $("#scan").disabled = false; }
    $("#scan").textContent = "ക്യാമറ നിർത്തുക"; const mine = cam; let last = "";
    while (cam === mine) {
      if (v.videoWidth) { const k = Math.min(1, 1000 / v.videoWidth); cv.width = v.videoWidth * k; cv.height = v.videoHeight * k; x.drawImage(v, 0, 0, cv.width, cv.height); const c = window.Barcode.read(x.getImageData(0, 0, cv.width, cv.height));
        if (c && c === last) { stopCam(); if (navigator.vibrate) navigator.vibrate(80); $("#ccode").value = c; await check(); return; } if (c) last = c; }      // the same number twice in a row, so one bad frame can't decide
      await new Promise(r => setTimeout(r, 90));
    }
  };

  // menu: one section at a time; the address keeps it, so Back and refresh stay on the same section
  const pane = first => { const all = [...document.querySelectorAll("[data-pane]")], now = all.find(p => "#" + p.dataset.pane === location.hash) || all[0]; all.forEach(p => { p.hidden = p !== now; });
    document.querySelectorAll("#menu a").forEach(a => { if (a.hash === "#" + now.dataset.pane) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }); if (first !== true) scrollTo(0, 0); if (now.dataset.pane !== "check") stopCam(); };
  addEventListener("hashchange", pane); pane(true);
  $("#pwForm").hidden = !C.live;
  $("#pwForm").onsubmit = async e => {
    e.preventDefault(); const f = $("#pwForm"), b = f.querySelector("button"), say = (t, bad) => { $("#pwNote").textContent = t; $("#pwNote").className = bad ? "err" : "good"; }, old = $("#pwOld").value, a = $("#pwNew").value;
    if (a.length < 10) return say("പുതിയ പാസ്‌വേഡിന് 10 അക്ഷരമെങ്കിലും വേണം.", true); if (a !== $("#pwNew2").value) return say("പുതിയ പാസ്‌വേഡ് രണ്ടിടത്തും ഒന്നല്ല.", true); if (a === old) return say("പുതിയ പാസ്‌വേഡ് പഴയതിൽ നിന്ന് വ്യത്യസ്തമാകണം.", true);
    b.disabled = true; say("മാറ്റുന്നു…");
    try { await store.changePassword(old, a); f.reset(); say("പാസ്‌വേഡ് മാറ്റി. അടുത്ത തവണ പുതിയത് ഉപയോഗിക്കുക."); } catch (x) { say(x.code === "login" ? "ഇപ്പോഴത്തെ പാസ്‌വേഡ് തെറ്റാണ്." : MSG[x.code] || MSG.net, true); }
    b.disabled = false;
  };
  $("#badge").hidden = C.live && !C.testing; if (!C.live) { $("#testDoor").hidden = false; $("#login").querySelectorAll(".f").forEach(f => { f.hidden = true; }); }
  // what happens on stage shows up here by itself: only the small results lists are fetched again, not everyone's names
  if (C.live) setInterval(async () => { if (document.hidden || $("#board").hidden) return; try { const m = await store.marks(); if (JSON.stringify(m) !== JSON.stringify({ draws: data.draws, status: data.status })) { Object.assign(data, m); draw(); } } catch (_) {} }, 10000);
  guard(load)();
  if (!C.live) { $("#note").textContent = "ടെസ്റ്റ്: ഈ ബ്രൗസറിൽ ചെയ്യുന്നത് മാത്രമേ ഇവിടെ കാണൂ. മറ്റ് ഫോണുകളിലേക്ക് പോകില്ല."; addEventListener("storage", guard(load)); }
})();
