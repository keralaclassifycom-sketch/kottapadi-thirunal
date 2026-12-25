(() => {
  const { C, phoneOf, newCode, showCode, clubOf, onWheel, giftText, nextTime, when, store } = window.Lucky, $ = s => document.querySelector(s);
  const NS = "http://www.w3.org/2000/svg";
  const MINE = C.live ? "kp_lucky_mine" : "kp_lucky_mine_test7", get = () => { try { return JSON.parse(localStorage.getItem(MINE)); } catch (_) { return null; } };
  const put = v => { try { v ? localStorage.setItem(MINE, JSON.stringify(v)) : localStorage.removeItem(MINE); } catch (_) {} };
  $("#title").textContent = C.title; $("#badge").hidden = C.live && !C.testing;
  $("#cc").innerHTML = C.countries.map(([v, l]) => `<option value="${v}">${l}</option>`).join("");

  // wheel: one equal slice per club; the size of a slice is the real chance
  const pt = (f, r) => [Math.sin(f * 2 * Math.PI) * r, -Math.cos(f * 2 * Math.PI) * r].map(n => n.toFixed(2)).join(" ");
  let slices = [], stage = "";
  function drawWheel(clubs) {
    const pastel = i => `hsl(${Math.round(i * 137.5 + 340) % 360} 78% ${i % 2 ? 84 : 76}%)`;
    const short = c => c.replace(/\s*(kott?app?adi|കോട്ടപ്പടി)$/i, "") || c;
    slices = clubs.map((c, i) => ({ club: c.club, label: short(c.club), color: pastel(i) }));
    const w = $("#wheel"), n = slices.length, room = 64; w.replaceChildren();
    const add = (tag, at, text) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text) e.textContent = text; w.append(e); return e; };
    slices.forEach((s, i) => {
      add("path", { d: n === 1 ? "M0 -100A100 100 0 1 1 -.1 -100Z" : `M0 0L${pt(i / n, 100)}A100 100 0 0 1 ${pt((i + 1) / n, 100)}Z`, fill: s.color, stroke: "#4a3a66", "stroke-width": .6 });
      const t = add("text", { transform: `rotate(${(i + .5) / n * 360 - 90}) translate(82 0)`, "text-anchor": "end", "dominant-baseline": "middle", "font-size": 10, "font-weight": 700, "font-family": "Anek Malayalam, Noto Sans Malayalam, sans-serif", fill: "#2a1642" }, s.label);
      // fit the name between the rim and the hub; shorten it only if it would get too small to read
      const size = () => Math.min(10, 330 / n, room / (t.getComputedTextLength() / 10 || 1));
      const g = [...new Intl.Segmenter("ml").segment(s.label)].map(x => x.segment); while (size() < 5.6 && g.length > 4) { g.pop(); t.textContent = g.join("").trim() + "…"; }
      t.setAttribute("font-size", size().toFixed(2));
    });
    add("circle", { r: 11, fill: "#ffcf4a", stroke: "#0b0716", "stroke-width": 3 });
  }
  // the same hour on several days of a month is one line: "26, 27, 28 Dec, 6:00 pm"
  const dayLines = times => { const by = new Map(); times.map(when).forEach(w => { const [, d, rest] = w.match(/^(\d+)\s+(.*)$/) || [, w, ""]; by.set(rest, [...(by.get(rest) || []), d]); }); return [...by].map(([rest, d]) => `${d.join(", ")} ${rest}`.trim()); };
  // one card per club: logo, gifts, draw times
  function clubCard(c) {
    const info = (window.CLUBS || []).find(x => x.name === c.club) || {};
    const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
    const face = el("div", "face"), mono = () => { const m = el("span", "", info.mono || [...new Intl.Segmenter("ml").segment(c.club)][0].segment); if (info.color) m.style.color = info.color; face.replaceChildren(m); };
    if (info.logo) {
      const img = new Image(); img.alt = ""; img.loading = "lazy"; img.decoding = "async"; img.onerror = mono;
      // a logo with its own solid background: carry that colour to the edges of the panel
      img.onload = () => { try { const k = document.createElement("canvas"); k.width = 2; k.height = 1; const x = k.getContext("2d"); x.drawImage(img, 3, 3, 1, 1, 0, 0, 1, 1); x.drawImage(img, img.naturalWidth - 4, img.naturalHeight - 4, 1, 1, 1, 0, 1, 1); const [r, g, b, al, r2, g2, b2] = x.getImageData(0, 0, 2, 1).data; if (al === 255) { face.style.background = `rgb(${r},${g},${b})`; face.classList.toggle("photo", Math.abs(r - r2) + Math.abs(g - g2) + Math.abs(b - b2) > 60); } } catch (_) {} };
      img.src = "../" + info.logo; face.append(img);
    } else mono();
    const gifts = el("ul", "gifts", ...c.gifts.map(g => el("li", "", el("span", "", g.label), el("b", "", String(g.n)))));
    return el("li", "", face, el("div", "txt", el("h3", "", c.club), ...(c.gifts.length ? [gifts, el("p", "times", ...dayLines(c.times).map(t => el("span", "", t)))] : [el("p", "soon", "ഗിഫ്റ്റും സമയവും ഉടൻ അറിയിക്കും")])));
  }
  const MSG = {
    name: "പേര് എഴുതുക.", phone: "WhatsApp നമ്പർ ശരിയല്ല. ഒന്നുകൂടി നോക്കുക.", agree: "തുടരാൻ സമ്മതം ടിക്ക് ചെയ്യുക.",
    used: "ഈ നമ്പറിൽ നേരത്തെ സ്പിൻ ചെയ്തിട്ടുണ്ട്. ഒരു നമ്പറിന് ഒരു അവസരം മാത്രം.", closed: "ലക്കി ഡ്രോ ഇപ്പോൾ തുറന്നിട്ടില്ല.", paused: "ലക്കി ഡ്രോ താൽക്കാലികമായി നിർത്തിയിരിക്കുന്നു. അൽപസമയം കഴിഞ്ഞ് നോക്കുക.", ended: "ലക്കി ഡ്രോ അവസാനിച്ചു. പങ്കെടുത്ത എല്ലാവർക്കും നന്ദി!",
    net: "ഇന്റർനെറ്റ് കണക്ഷൻ നോക്കി വീണ്ടും ശ്രമിക്കുക. നിങ്ങളുടെ അവസരം നഷ്ടമാകില്ല.",
  };
  const err = k => { $("#err").hidden = !k; $("#err").textContent = k ? MSG[k] || MSG.net : ""; };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  function showResult(me, focus) {
    const c = me.club, box = $("#res"); $("#form").hidden = true; box.hidden = false; box.replaceChildren();
    const el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
    const tk = el("div", "", "ticket"); tk.append(el("span", "കൂപ്പൺ നമ്പർ"), el("strong", showCode(me.code)));
    box.append(el("h2", `${me.name}, നിങ്ങൾ ലിസ്റ്റിലുണ്ട്!`), el("p", `${c.club}: ഇവരുടെ ലൈവ് നറുക്കെടുപ്പിലാണ് നിങ്ങളുടെ പേര്. ${giftText(c)}.`), tk);
    box.append(el("p", `നറുക്കെടുപ്പ്: ${c.times.map(when).join("; ")}${stage ? ". സ്ഥലം: " + stage : ""}. ആ സമയത്ത് സ്ഥലത്ത് ഉള്ളവർക്ക് മാത്രമാണ് സമ്മാനം.`));
    // the coupon as a picture: made ahead, so the share sheet opens at once on a tap
    const pic = el("div", "", "coupon"); box.append(pic);
    window.makeCoupon(me, stage).then(blob => {
      const file = new File([blob], `kottapadi-lucky-${me.code}.jpg`, { type: "image/jpeg" }), url = URL.createObjectURL(blob);
      const img = new Image(1080, 1570); img.src = url; img.alt = `കൂപ്പൺ ${showCode(me.code)}, ${c.club}`;
      const save = el("a", "കൂപ്പൺ ചിത്രം സേവ് ചെയ്യുക", "btn go save"); save.insertAdjacentHTML("afterbegin", '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/></svg>'); save.href = url; save.download = file.name;
      const card = el("div", "", "card"); card.append(img, el("i", "", "holo")); pic.append(card, save);
      if (navigator.canShare && navigator.canShare({ files: [file] })) { const sh = el("button", "ചിത്രം ഷെയർ ചെയ്യുക", "btn wa"); sh.type = "button"; sh.onclick = () => navigator.share({ files: [file], text: `${C.sub} ലക്കി ഡ്രോ: ${location.origin}/lucky/` }).catch(() => {}); pic.append(sh); }
    }).catch(() => {});                      // no picture: the coupon number above is still there
    if (focus) box.focus();                  // no "spin again": a phone that has taken part keeps showing its own coupon
  }
  let turn = 0;
  async function spinTo(me, animate) {
    const at = Math.max(0, slices.findIndex(s => s.club === me.club.club));
    const w = $("#wheel"), target = 360 - (at + .5) / slices.length * 360, quick = !animate || matchMedia("(prefers-reduced-motion:reduce)").matches;
    const from = turn; turn = Math.ceil(turn / 360) * 360 + (quick ? 0 : 2160) + target;
    if (quick) { w.style.transition = "none"; w.style.transform = `rotate(${turn}deg)`; w.getBoundingClientRect(); w.style.transition = ""; return; }
    $("#wheel").scrollIntoView({ behavior: "smooth", block: "center" });
    w.style.transform = `rotate(${turn}deg)`; WheelSound.spin(turn - from, slices.length, 5.2); await wait(5250); WheelSound.win(); await wait(250);
  }

  let clubs = [];
  async function finish(me) { me.club = clubOf(me.ts, clubs); drawWheel(onWheel(clubs, me.ts)); me.done = true; put(me); await spinTo(me, true); showResult(me, true); }

  /* as soon as the number is complete, say whether it has been used already */
  let asked = 0, known = "";
  const numberNote = (text, cls) => { $("#phoneNote").textContent = text; $("#phoneNote").className = "hint " + (cls || ""); };
  const PLAIN = $("#phoneNote").textContent;
  const checkNumber = () => {
    const phone = phoneOf($("#cc").value, $("#phone").value), my = ++asked; if (phone === known) return; known = phone || ""; numberNote(PLAIN); if (!phone) return;
    setTimeout(async () => { if (my !== asked) return; const u = await store.used(phone); if (my !== asked) return; if (u) numberNote("ഈ നമ്പർ നേരത്തെ ഉപയോഗിച്ചതാണ്. വീണ്ടും സ്പിൻ ചെയ്യാൻ പറ്റില്ല.", "bad"); else if (u === false) numberNote("ഈ നമ്പർ ഉപയോഗിക്കാം ✓", "good"); }, 350);
  };
  $("#phone").addEventListener("input", checkNumber); $("#cc").addEventListener("change", checkNumber);

  let busy = false;
  $("#form").addEventListener("submit", async e => {
    e.preventDefault(); if (busy) return; WheelSound.unlock(); err();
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

  const soundLabel = () => { $("#sound").textContent = WheelSound.on ? "ശബ്ദം ഓൺ" : "ശബ്ദം ഓഫ്"; $("#sound").setAttribute("aria-pressed", WheelSound.on); };
  $("#sound").onclick = () => { WheelSound.toggle(); soundLabel(); }; soundLabel();

  $("#go").disabled = true;
  Promise.all([store.state().catch(() => null), Promise.race([document.fonts.load("700 10px 'Anek Malayalam'", "ക"), wait(2500)]).catch(() => {})]).then(async ([s]) => {
    if (!s) { drawWheel(C.prizes); return err("net"); }
    stage = s.stage; clubs = s.clubs; { const live = onWheel(clubs, Date.now()); drawWheel(live.length ? live : C.prizes); }
    // before the organisers save the real gifts and times, the clubs are still shown, but without any made-up numbers
    const shown = clubs.length ? clubs : C.prizes.map(p => ({ club: p.club, gifts: [], times: [] }));
    $("#givers").replaceChildren(...[...shown].sort((a, b) => nextTime(a) - nextTime(b)).map(clubCard));
    $("#giversBox").hidden = !shown.length;
    if (s.end) $("#until").textContent = `${when(s.start)} മുതൽ ${when(s.end)} വരെ.`;
    $("#go").disabled = false;
    let me = get();
    if (me && me.ts && clubs.length && await store.stampOf(me.code).catch(() => 1)) { me.club = clubOf(me.ts, clubs); drawWheel(onWheel(clubs, me.ts)); spinTo(me, false); return showResult(me, false); }
    if (me && me.ts) put(null);                                   // the list was cleared and started again
    if (s.why) { MSG.early = `ലക്കി ഡ്രോ ${when(s.start)}-ന് തുടങ്ങും.`; err(s.why); $("#go").disabled = true;
      // left open while closed: look again now and then, and open by itself as soon as the organisers start it
      if (s.why !== "ended") { const again = async () => { if (document.hidden) return; const n = await store.state().catch(() => null); if (n && !n.why) location.reload(); }; setInterval(again, 15000); document.addEventListener("visibilitychange", again); } }
  });
})();
