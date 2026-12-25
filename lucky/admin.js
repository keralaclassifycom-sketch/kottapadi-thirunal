(() => {
  const { C, showCode, people, when, store } = window.Lucky, $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  let data = { entries: {}, status: {}, draws: {}, clubs: [], open: false };
  const MSG = { login: "ഇമെയിൽ അല്ലെങ്കിൽ പാസ്‌വേഡ് തെറ്റാണ്.", denied: "അനുവാദമില്ല. വീണ്ടും ലോഗിൻ ചെയ്യുക.", net: "കണക്ഷൻ കിട്ടിയില്ല. വീണ്ടും ശ്രമിക്കുക." };
  const guard = fn => async (...a) => { $("#err").hidden = true; try { await fn(...a); } catch (x) { $("#err").textContent = MSG[x.code] || MSG.net; $("#err").hidden = false; if (x.code === "denied") { $("#login").hidden = false; $("#board").hidden = true; } } };
  const dummies = () => Object.values(data.entries).filter(e => e.dummy).length;

  function draw() {
    const all = data.clubs.length ? people(data) : [], won = all.filter(x => x.won), nd = dummies();
    $("#stats").innerHTML = [["ലിസ്റ്റിലുള്ളവർ", all.length], ["WhatsApp ഉറപ്പിച്ചത്", all.filter(x => x.s.ok).length], ["സമ്മാനം കിട്ടിയവർ", won.length], ["കൈമാറിയത്", won.filter(x => x.s.given).length]].map(([l, n]) => `<span><b>${n}</b>${esc(l)}</span>`).join("");
    $("#dummyNote").textContent = C.live ? "ടെസ്റ്റ് എൻട്രികൾ മായ്ച്ച് പുതുതായി തുടങ്ങാം." : `ഇതിൽ ${nd} ഡമ്മി, ${all.length - nd} യഥാർത്ഥ എൻട്രി.`;
    $("#addDummy").disabled = nd >= 5000; $("#delDummy").disabled = !nd; $("#reset").disabled = !all.length;
    const at = c => { const l = all.filter(x => x.club === c); return [l.length, l.filter(x => x.won).length]; };
    $("#clubRows").innerHTML = data.clubs.map(c => { const [n, w] = at(c); return `<tr><td>${esc(c.club)}</td><td>${esc(c.label)}: ${c.gifts}</td><td class="n">${c.at ? when(c.at) : ""}</td><td>${n}</td><td>${w} / ${c.gifts}</td></tr>`; }).join("");
    const cl = $("#club").value; $("#club").innerHTML = ["", ...new Set(data.clubs.map(c => c.club))].map(c => `<option value="${esc(c)}">${esc(c) || "എല്ലാ ക്ലബ്ബും"}</option>`).join(""); $("#club").value = cl; if ($("#club").selectedIndex < 0) $("#club").value = "";
    const q = $("#q").value.trim().toLowerCase(), dg = q.replace(/\D/g, ""), club = $("#club").value;
    const rows = { all, won, todo: won.filter(x => !x.s.given) }[$("#show").value].filter(x => !club || x.club.club === club).filter(x => !q || x.name.toLowerCase().includes(q) || (dg && (x.code.includes(dg) || x.phone.includes(dg))));
    const btn = (x, k, l) => `<button class="btn ${x.s[k] ? "on" : ""}" data-p="${esc(x.phone)}" data-k="${k}" aria-pressed="${!!x.s[k]}">${l}</button>`;
    $("#rows").innerHTML = rows.slice(0, 200).map(x => `<tr><td class="c">${showCode(esc(x.code))}</td><td>${esc(x.name)}</td><td class="n">${x.dummy ? "ഡമ്മി" : `<a href="https://wa.me/${esc(x.phone)}" target="_blank" rel="noopener">+${esc(x.phone)}</a>`}</td><td>${esc(x.club.club)}</td>
      <td>${x.won ? `<b>${esc(x.club.label)}</b>` : x.draw ? "ഹാജരില്ല" : ""}</td><td class="n">${when(x.ts)}</td><td><div class="act">${btn(x, "ok", "ഉറപ്പിച്ചു")}${x.won ? btn(x, "given", "കൈമാറി") : ""}</div></td></tr>`).join("")
      + (rows.length > 200 ? `<tr><td colspan="7" class="empty">ആദ്യത്തെ 200 മാത്രം (ആകെ ${rows.length}). ബാക്കി കാണാൻ തിരയുക അല്ലെങ്കിൽ Excel എടുക്കുക.</td></tr>` : "") || `<tr><td colspan="7" class="empty">ആരുമില്ല</td></tr>`;
    $("#open").textContent = data.open ? "സ്പിൻ നിർത്തുക" : "സ്പിൻ തുറക്കുക";
  }

  /* clubs, gifts, times */
  const lt = ms => { const d = new Date(ms); return new Date(ms - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
  let locked = false;
  const giftRow = (g = { club: "", label: "ഗിഫ്റ്റ്", gifts: 1, at: Date.parse($("#to").value) + 3600000 }) => {
    const d = document.createElement("div"); d.className = "gift";
    d.innerHTML = `<input class="gb" list="clubs" aria-label="ക്ലബ്ബ്" placeholder="ക്ലബ്ബ്" maxlength="40"><input class="gl" aria-label="സമ്മാനം" placeholder="സമ്മാനം" maxlength="40"><input class="gg" type="number" min="1" max="2000" aria-label="എണ്ണം"><input class="gt" type="datetime-local" aria-label="ലൈവ് സമയം"><button type="button" class="btn" aria-label="ഒഴിവാക്കുക">✕</button>`;
    const f = c => d.querySelector(c); f(".gb").value = g.club; f(".gl").value = g.label; f(".gg").value = g.gifts; f(".gt").value = g.at ? lt(g.at) : "";
    f(".gb").disabled = f("button").disabled = locked; f("button").onclick = () => { d.remove(); sum(); }; $("#gifts").append(d); sum(); return d;
  };
  const read = () => [...document.querySelectorAll("#gifts .gift")].map(d => { const v = c => d.querySelector(c).value.trim(); return { club: v(".gb"), label: v(".gl"), gifts: Math.floor(+v(".gg")) || 0, at: Date.parse(v(".gt")) || 0 }; });
  const sum = () => { const p = read(); $("#sum").textContent = `${p.length} ക്ലബ്ബ്, ആകെ ${p.reduce((n, x) => n + x.gifts, 0)} ഗിഫ്റ്റ്.`; $("#addGift").disabled = locked || p.length >= 40; };
  $("#gifts").addEventListener("input", sum);
  $("#clubs").innerHTML = (window.CLUBS || []).map(c => `<option value="${esc(c.name)}">`).join("");
  function fillPlan() {
    locked = Object.keys(data.entries).length > 0; const now = Date.now(), H = 3600000;
    $("#from").value = lt(data.start || now); $("#to").value = lt(data.end || now + 120 * H); $("#stage").value = data.stage || C.stage;
    $("#gifts").replaceChildren(); (data.clubs.length ? data.clubs : C.prizes.map(p => ({ ...p, at: now + 121 * H }))).forEach(g => giftRow(g));
    $("#planNote").textContent = locked ? "എൻട്രികൾ ഉള്ളതുകൊണ്ട് ക്ലബ്ബ് ചേർക്കാനോ ഒഴിവാക്കാനോ പറ്റില്ല. സമ്മാനവും എണ്ണവും സമയവും മാറ്റാം." : "";
  }
  $("#addGift").onclick = () => giftRow().querySelector(".gb").focus();
  $("#planForm").onsubmit = e => {
    e.preventDefault(); const clubs = read(), start = Date.parse($("#from").value), end = Date.parse($("#to").value);
    const names = clubs.map(c => c.club.toLowerCase());
    const bad = !clubs.length || clubs.some(c => !c.club || !c.label || c.gifts < 1 || !c.at) ? "എല്ലാ വരിയിലും ക്ലബ്ബ്, സമ്മാനം, എണ്ണം, ലൈവ് സമയം എന്നിവ നൽകുക." : new Set(names).size < names.length ? "ഒരേ ക്ലബ്ബ് രണ്ടു തവണ ഉണ്ട്. ഒരു വരിയിൽ മതി." : !(end > start) ? "സ്പിൻ അവസാനിക്കുന്ന സമയം തുടക്കത്തിന് ശേഷമാകണം." : clubs.some(c => c.at < end) ? "എല്ലാ ക്ലബ്ബിന്റെയും ലൈവ് സമയം സ്പിൻ അവസാനിച്ച ശേഷമാകണം." : "";
    if (bad) { $("#planNote").textContent = bad; $("#planNote").scrollIntoView({ block: "center" }); return; }
    guard(async () => { await store.setPlan({ clubs, start, end, stage: $("#stage").value.trim() }); await load(); $("#planNote").textContent = "സേവ് ചെയ്തു."; $("#planNote").scrollIntoView({ block: "center" }); })();
  };

  const load = async () => { data = await store.all(); $("#login").hidden = true; $("#board").hidden = false; draw(); fillPlan(); };
  $("#rows").addEventListener("click", guard(async e => { const b = e.target.closest("[data-k]"); if (!b) return; const { p, k } = b.dataset, s = { ...(data.status[p] || {}), [k]: !(data.status[p] || {})[k] }; await store.setStatus(p, s); data.status[p] = s; draw(); }));
  $("#q").oninput = draw; $("#show").onchange = draw; $("#club").onchange = draw; $("#reload").onclick = guard(load);
  $("#open").onclick = guard(async () => { await store.setOpen(!data.open); await load(); });
  $("#addDummy").hidden = $("#delDummy").hidden = C.live;
  $("#addDummy").onclick = guard(async () => { await store.addDummy(500); await load(); });
  $("#delDummy").onclick = guard(async () => { if (confirm(`${dummies()} ഡമ്മി എൻട്രി മായ്ക്കട്ടെ? യഥാർത്ഥ എൻട്രികൾ നിൽക്കും.`)) { await store.removeDummy(); await load(); } });
  $("#reset").onclick = guard(async () => {
    const n = Object.keys(data.entries).length; if (!confirm(`എല്ലാ ${n} എൻട്രിയും നറുക്കെടുപ്പ് ഫലവും മായ്ക്കട്ടെ? തിരിച്ചെടുക്കാൻ പറ്റില്ല. ക്ലബ്ബുകളുടെ ലിസ്റ്റ് നിൽക്കും.`)) return;
    if (C.live && prompt("ഉറപ്പാണെങ്കിൽ DELETE എന്ന് ടൈപ്പ് ചെയ്യുക") !== "DELETE") return;
    await store.reset(); await load();
  });
  $("#csv").onclick = () => {
    const cell = v => { v = String(v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
    const csv = [["Coupon", "Name", "WhatsApp", "Club", "Time", "Verified", "Live draw", "Gift", "Given"], ...people(data).map(x => [showCode(x.code), x.name, "'" + x.phone, x.club.club, when(x.ts), x.s.ok ? "yes" : "", x.won ? "won" : x.draw ? "absent" : "", x.won ? x.club.label : "", x.s.given ? "yes" : ""])].map(r => r.map(cell).join(",")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" })); a.download = "lucky-draw.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $("#login").onsubmit = e => { e.preventDefault(); guard(async () => { await store.login($("#em").value.trim(), $("#pw").value); $("#pw").value = ""; await load(); })(); };
  $("#badge").hidden = C.live;
  if (C.live) { if (store.hasLogin()) guard(load)(); else $("#login").hidden = false; }
  else { $("#note").textContent = "ടെസ്റ്റ്: ഈ ബ്രൗസറിൽ ചെയ്യുന്നത് മാത്രമേ ഇവിടെ കാണൂ. മറ്റ് ഫോണുകളിലേക്ക് പോകില്ല."; guard(load)(); addEventListener("storage", guard(load)); }
})();
