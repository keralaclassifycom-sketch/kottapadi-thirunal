(() => {
  const { C, phoneOf, newCode, showCode, store } = window.Lucky, $ = s => document.querySelector(s);
  const NS = "http://www.w3.org/2000/svg";
  const MINE = C.live ? "kp_lucky_mine" : "kp_lucky_mine_test2", get = () => { try { return JSON.parse(localStorage.getItem(MINE)); } catch (_) { return null; } };
  const put = v => { try { v ? localStorage.setItem(MINE, JSON.stringify(v)) : localStorage.removeItem(MINE); } catch (_) {} };
  $("#title").textContent = C.title; $("#badge").hidden = C.live;
  $("#cc").innerHTML = C.countries.map(([v, l]) => `<option value="${v}">${l}</option>`).join("");

  // wheel: one slice per gift with a "no gift" slice after each. The slices are only a picture; how many can win is the gift count.
  const pt = (f, r) => [Math.sin(f * 2 * Math.PI) * r, -Math.cos(f * 2 * Math.PI) * r].map(n => n.toFixed(2)).join(" ");
  let slices = [], prizes = [];
  function drawWheel(list) {
    prizes = list; const few = list.length < 3 ? [...list, ...list] : list;
    slices = few.flatMap((g, i) => [{ id: g.id, label: g.label, color: C.colors[list.indexOf(g) % C.colors.length] }, { id: "", label: "അടുത്ത തവണ", color: i % 2 ? "#1d2f6f" : "#2b1c55" }]);
    const w = $("#wheel"), n = slices.length; w.replaceChildren();
    const add = (tag, at, text) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text) e.textContent = text; w.append(e); };
    slices.forEach((s, i) => {
      add("path", { d: `M0 0L${pt(i / n, 100)}A100 100 0 ${n < 2 ? 1 : 0} 1 ${pt((i + 1) / n, 100)}Z`, fill: s.color, stroke: "#0b0716" });
      const len = [...new Intl.Segmenter("ml").segment(s.label)].length, txt = len > 13 ? [...new Intl.Segmenter("ml").segment(s.label)].slice(0, 12).map(x => x.segment).join("") + "…" : s.label;
      add("text", { transform: `rotate(${(i + .5) / n * 360 - 90}) translate(84 0)`, "text-anchor": "end", "dominant-baseline": "middle", "font-size": len > 9 ? 7 : len > 6 ? 8.6 : 10, "font-weight": 700, "font-family": "Anek Malayalam, Noto Sans Malayalam, sans-serif", fill: s.color === "#ffcf4a" ? "#2a1600" : "#fff" }, txt);
    });
    add("circle", { r: 11, fill: "#ffcf4a", stroke: "#0b0716", "stroke-width": 3 });
  }
  const MSG = {
    name: "പേര് എഴുതുക.", phone: "WhatsApp നമ്പർ ശരിയല്ല. ഒന്നുകൂടി നോക്കുക.", agree: "തുടരാൻ സമ്മതം ടിക്ക് ചെയ്യുക.",
    used: "ഈ നമ്പറിൽ നേരത്തെ സ്പിൻ ചെയ്തിട്ടുണ്ട്. ഒരു നമ്പറിന് ഒരു അവസരം മാത്രം.", closed: "ലക്കി ഡ്രോ ഇപ്പോൾ തുറന്നിട്ടില്ല.", over: "എല്ലാ സമ്മാനങ്ങളും കൊടുത്തുകഴിഞ്ഞു. പങ്കെടുക്കാൻ വന്നതിന് നന്ദി!",
    net: "ഇന്റർനെറ്റ് കണക്ഷൻ നോക്കി വീണ്ടും ശ്രമിക്കുക. നിങ്ങളുടെ അവസരം നഷ്ടമാകില്ല.",
  };
  const err = k => { $("#err").hidden = !k; $("#err").textContent = k ? MSG[k] || MSG.net : ""; };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  function showResult(me, focus) {
    const r = { win: !!me.prize, label: me.label }, box = $("#res"); $("#form").hidden = true; box.hidden = false; box.replaceChildren();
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
  async function spinTo(me, animate) {
    const fit = slices.map((s, i) => i).filter(i => slices[i].id === (me.prize || "")), at = fit.length ? fit[me.ts % fit.length] : 0;
    const w = $("#wheel"), target = 360 - (at + .5) / slices.length * 360, quick = !animate || matchMedia("(prefers-reduced-motion:reduce)").matches;
    turn = Math.ceil(turn / 360) * 360 + (quick ? 0 : 2160) + target;
    if (quick) { w.style.transition = "none"; w.style.transform = `rotate(${turn}deg)`; w.getBoundingClientRect(); w.style.transition = ""; return; }
    $("#wheel").scrollIntoView({ behavior: "smooth", block: "center" });
    w.style.transform = `rotate(${turn}deg)`; await wait(5500);
  }

  /* the spin is already saved; now ask whether a gift is due. Safe to repeat if the connection drops. */
  async function finish(me) {
    put(me); me.prize = await store.claim(me.code) || ""; me.label = (prizes.find(x => x.id === me.prize) || {}).label || ""; me.done = true;
    put(me); await spinTo(me, true); showResult(me, true);
  }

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
      if (old && !old.done && old.phone === phone) { const ts = old.ts || await store.stampOf(old.code); if (ts) me = { ...old, ts }; }
      if (!me) { const code = newCode(); put({ phone, name, code }); try { me = { phone, name, code, ts: await store.enter(phone, name, code) }; } catch (x) { if (x.code !== "net") put(null); throw x; } }
      if (!me.ts) throw { code: "net" };
      await finish(me);
    } catch (x) { err(x.code || "net"); }
    busy = false; $("#go").disabled = false; $("#go").textContent = "സ്പിൻ ചെയ്യുക";
  });

  $("#go").disabled = true;
  store.state().catch(() => null).then(async s => {
    if (s && s.prizes.length) drawWheel(s.prizes); else drawWheel(C.prizes.map((x, i) => ({ id: "p" + (i + 1), ...x })));
    const me = get(); $("#go").disabled = false;
    if (me && me.done) { if (me.prize && !prizes.some(x => x.id === me.prize)) me.prize = ""; spinTo(me, false); return showResult(me, false); }
    if (me && me.ts) { try { return await finish(me); } catch (_) { $("#name").value = me.name; return err("net"); } }
    if (!s) return err("net");
    if (s.over || !s.open) { err(s.over ? "over" : "closed"); $("#go").disabled = true; }
  });
})();
