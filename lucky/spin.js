(() => {
  const { C, phoneOf, newCode, showCode, resultOf, store } = window.Lucky, $ = s => document.querySelector(s);
  const NS = "http://www.w3.org/2000/svg", total = C.slices.reduce((s, x) => s + x.w, 0);
  const MINE = C.live ? "kp_lucky_mine" : "kp_lucky_mine_test", get = () => { try { return JSON.parse(localStorage.getItem(MINE)); } catch (_) { return null; } };
  const put = v => { try { v ? localStorage.setItem(MINE, JSON.stringify(v)) : localStorage.removeItem(MINE); } catch (_) {} };
  $("#title").textContent = C.title; $("#badge").hidden = C.live;
  $("#cc").innerHTML = C.countries.map(([v, l]) => `<option value="${v}">${l}</option>`).join("");

  // wheel: the size of each slice is its real chance
  const pt = (f, r) => [Math.sin(f * 2 * Math.PI) * r, -Math.cos(f * 2 * Math.PI) * r].map(n => n.toFixed(2)).join(" ");
  let at = 0;
  C.slices.forEach(s => {
    const a = at / total, b = (at += s.w) / total, m = (a + b) / 2;
    const p = document.createElementNS(NS, "path"); p.setAttribute("d", `M0 0L${pt(a, 100)}A100 100 0 ${b - a > .5 ? 1 : 0} 1 ${pt(b, 100)}Z`); p.setAttribute("fill", s.color); p.setAttribute("stroke", "#0b0716"); p.setAttribute("stroke-width", "1"); $("#wheel").append(p);
    const t = document.createElementNS(NS, "text"); t.textContent = s.label; t.setAttribute("transform", `rotate(${m * 360 - 90}) translate(83 0)`); t.setAttribute("text-anchor", "end"); t.setAttribute("dominant-baseline", "middle");
    t.setAttribute("font-size", s.label.length > 9 ? "9" : "10.4"); t.setAttribute("font-weight", "700"); t.setAttribute("font-family", "Anek Malayalam, Noto Sans Malayalam, sans-serif"); t.setAttribute("fill", s.color === "#ffcf4a" ? "#2a1600" : "#fff"); $("#wheel").append(t);
  });
  const hub = document.createElementNS(NS, "circle"); hub.setAttribute("r", "10.4"); hub.setAttribute("fill", "#ffcf4a"); hub.setAttribute("stroke", "#0b0716"); hub.setAttribute("stroke-width", "3"); $("#wheel").append(hub);

  const MSG = {
    name: "പേര് എഴുതുക.", phone: "WhatsApp നമ്പർ ശരിയല്ല. ഒന്നുകൂടി നോക്കുക.", agree: "തുടരാൻ സമ്മതം ടിക്ക് ചെയ്യുക.",
    used: "ഈ നമ്പറിൽ നേരത്തെ സ്പിൻ ചെയ്തിട്ടുണ്ട്. ഒരു നമ്പറിന് ഒരു അവസരം മാത്രം.", closed: "ലക്കി ഡ്രോ ഇപ്പോൾ തുറന്നിട്ടില്ല.",
    net: "ഇന്റർനെറ്റ് കണക്ഷൻ നോക്കി വീണ്ടും ശ്രമിക്കുക. നിങ്ങളുടെ അവസരം നഷ്ടമാകില്ല.",
  };
  const err = k => { $("#err").hidden = !k; $("#err").textContent = k ? MSG[k] || MSG.net : ""; };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  function showResult(me, focus) {
    const r = resultOf(me.ts), box = $("#res"); $("#form").hidden = true; box.hidden = false; box.replaceChildren();
    const el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
    if (r.win) {
      const text = `ലക്കി ഡ്രോ കൂപ്പൺ: ${showCode(me.code)}\nസമ്മാനം: ${r.label}\nപേര്: ${me.name}\n${C.sub}`;
      const tk = el("div", "", "ticket"); tk.append(el("span", "കൂപ്പൺ നമ്പർ"), el("strong", showCode(me.code)));
      const wa = el("a", "കൂപ്പൺ WhatsApp-ൽ അയക്കുക", "btn wa"); wa.href = `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(text)}`; wa.target = "_blank"; wa.rel = "noopener";
      box.append(el("h2", `അഭിനന്ദനങ്ങൾ, ${me.name}!`), el("p", `നിങ്ങൾക്ക് ${r.label} കിട്ടി.`), tk, el("p", `സമ്മാനം ഉറപ്പിക്കാൻ +${me.phone} എന്ന WhatsApp-ൽ നിന്ന് ഈ കൂപ്പൺ ഞങ്ങൾക്ക് അയക്കുക. ആ മെസ്സേജ് നിങ്ങളുടെ ചാറ്റിലും ഉണ്ടാകും.`), wa);
    } else box.append(el("h2", "ഇത്തവണ സമ്മാനമില്ല"), el("p", `പങ്കെടുത്തതിന് നന്ദി, ${me.name}. തിരുനാളിൽ കാണാം!`));
    const again = el("button", "മറ്റൊരാളുടെ നമ്പറിൽ സ്പിൻ ചെയ്യുക", "link"); again.type = "button";
    again.onclick = () => { put(null); box.hidden = true; $("#form").reset(); $("#form").hidden = false; err(); $("#name").focus(); };
    box.append(again); if (focus) box.focus();
  }
  let turn = 0;
  async function spinTo(r, animate) {
    const w = $("#wheel"), target = 360 - r.mid * 360, quick = !animate || matchMedia("(prefers-reduced-motion:reduce)").matches;
    turn = Math.ceil(turn / 360) * 360 + (quick ? 0 : 2160) + target;
    if (quick) { w.style.transition = "none"; w.style.transform = `rotate(${turn}deg)`; w.getBoundingClientRect(); w.style.transition = ""; return; }
    $("#wheel").scrollIntoView({ behavior: "smooth", block: "center" });
    w.style.transform = `rotate(${turn}deg)`; await wait(5500);
  }

  async function finish(me) { put(me); await spinTo(resultOf(me.ts), true); showResult(me, true); }

  let busy = false;
  $("#form").addEventListener("submit", async e => {
    e.preventDefault(); if (busy) return; err();
    const name = $("#name").value.trim().replace(/\s+/g, " "), phone = phoneOf($("#cc").value, $("#phone").value);
    if (name.length < 2) { err("name"); return $("#name").focus(); }
    if (!phone) { err("phone"); return $("#phone").focus(); }
    if (!$("#agree").checked) { err("agree"); return $("#agree").focus(); }
    busy = true; $("#go").disabled = true; $("#go").textContent = "കാത്തിരിക്കുക…";
    try {
      // a try whose answer never arrived may still have been saved: look before asking again
      const old = get(); let me = null;
      if (old && !old.ts && old.phone === phone) { const ts = await store.stampOf(old.code); if (ts) me = { ...old, ts }; }
      if (!me) { const code = newCode(); put({ phone, name, code }); try { me = { phone, name, code, ts: await store.enter(phone, name, code) }; } catch (x) { if (x.code !== "net") put(null); throw x; } }
      if (!me.ts) throw { code: "net" };
      await finish(me);
    } catch (x) { err(x.code || "net"); }
    busy = false; $("#go").disabled = false; $("#go").textContent = "സ്പിൻ ചെയ്യുക";
  });

  const me = get(); if (me && me.ts) { spinTo(resultOf(me.ts), false); showResult(me, false); }
  else store.isOpen().then(o => { if (!o) { err("closed"); $("#go").disabled = true; } }).catch(() => {});
})();
