(() => {
  const { C, showCode, resultOf, store } = window.Lucky, $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  let data = { entries: {}, status: {}, open: true };
  const MSG = { login: "ഇമെയിൽ അല്ലെങ്കിൽ പാസ്‌വേഡ് തെറ്റാണ്.", denied: "അനുവാദമില്ല. വീണ്ടും ലോഗിൻ ചെയ്യുക.", net: "കണക്ഷൻ കിട്ടിയില്ല. വീണ്ടും ശ്രമിക്കുക." };
  const guard = fn => async (...a) => { $("#err").hidden = true; try { await fn(...a); } catch (x) { $("#err").textContent = MSG[x.code] || MSG.net; $("#err").hidden = false; if (x.code === "denied") { $("#login").hidden = false; $("#board").hidden = true; } } };
  const when = ts => new Date(ts).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const list = () => Object.entries(data.entries).map(([phone, e]) => ({ phone, ...e, r: resultOf(e.ts), s: data.status[phone] || {} })).sort((a, b) => b.ts - a.ts);

  function draw() {
    const all = list(), win = all.filter(x => x.r.win), prizes = C.slices.filter(s => s.win);
    $("#stats").innerHTML = [["ആകെ സ്പിൻ", all.length], ["ജയിച്ചവർ", win.length], ["ഉറപ്പിച്ചത്", win.filter(x => x.s.ok).length], ["കൊടുത്തത്", win.filter(x => x.s.given).length], ...prizes.map(p => [p.label, win.filter(x => x.r.id === p.id).length])].map(([l, n]) => `<span><b>${n}</b>${esc(l)}</span>`).join("");
    const q = $("#q").value.trim().toLowerCase(), dg = q.replace(/\D/g, ""), show = $("#show").value;
    const rows = all.filter(x => show === "all" || (x.r.win && (show === "win" || !x.s.given))).filter(x => !q || x.name.toLowerCase().includes(q) || (dg && ((x.r.win && x.code.includes(dg)) || x.phone.includes(dg))));
    $("#rows").innerHTML = rows.map(x => `<tr><td class="c">${x.r.win ? showCode(esc(x.code)) : "–"}</td><td>${esc(x.name)}</td><td class="n"><a href="https://wa.me/${esc(x.phone)}" target="_blank" rel="noopener">+${esc(x.phone)}</a></td><td>${esc(x.r.win ? x.r.label : "സമ്മാനമില്ല")}</td><td class="n">${when(x.ts)}</td>
      <td>${x.r.win ? `<div class="act"><button class="btn ${x.s.ok ? "on" : ""}" data-p="${esc(x.phone)}" data-k="ok" aria-pressed="${!!x.s.ok}">ഉറപ്പിച്ചു</button><button class="btn ${x.s.given ? "on" : ""}" data-p="${esc(x.phone)}" data-k="given" aria-pressed="${!!x.s.given}">കൊടുത്തു</button></div>` : ""}</td></tr>`).join("") || `<tr><td colspan="6" class="empty">ഒന്നുമില്ല</td></tr>`;
    $("#open").textContent = data.open ? "ഡ്രോ നിർത്തുക" : "ഡ്രോ തുറക്കുക";
  }
  const load = async () => { data = await store.all(); $("#login").hidden = true; $("#board").hidden = false; draw(); };

  $("#rows").addEventListener("click", guard(async e => { const b = e.target.closest("[data-k]"); if (!b) return; const { p, k } = b.dataset, s = { ...(data.status[p] || {}), [k]: !(data.status[p] || {})[k] }; await store.setStatus(p, s); data.status[p] = s; draw(); }));
  $("#q").oninput = draw; $("#show").onchange = draw; $("#reload").onclick = guard(load);
  $("#open").onclick = guard(async () => { await store.setOpen(!data.open); data.open = !data.open; draw(); });
  $("#clear").hidden = C.live; $("#clear").onclick = guard(async () => { if (confirm("ഈ ബ്രൗസറിലെ ടെസ്റ്റ് വിവരങ്ങൾ മായ്ക്കട്ടെ?")) { await store.clear(); localStorage.removeItem("kp_lucky_mine_test"); await load(); } });
  $("#csv").onclick = () => {
    const cell = v => { v = String(v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
    const csv = [["Coupon", "Name", "WhatsApp", "Result", "Time", "Verified", "Given"], ...list().map(x => [x.r.win ? showCode(x.code) : "", x.name, "'" + x.phone, x.r.win ? x.r.label : "-", when(x.ts), x.s.ok ? "yes" : "", x.s.given ? "yes" : ""])].map(r => r.map(cell).join(",")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" })); a.download = "lucky-draw.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $("#login").onsubmit = e => { e.preventDefault(); guard(async () => { await store.login($("#em").value.trim(), $("#pw").value); $("#pw").value = ""; await load(); })(); };
  $("#badge").hidden = C.live;
  if (C.live) $("#login").hidden = false;
  else { $("#note").textContent = "ടെസ്റ്റ് രീതി: ഈ ബ്രൗസറിൽ ചെയ്ത സ്പിന്നുകൾ മാത്രമേ ഇവിടെ കാണൂ."; guard(load)(); addEventListener("storage", guard(load)); }
})();
