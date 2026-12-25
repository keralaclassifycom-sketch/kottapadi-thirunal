(() => {
  const { C, people, showCode, rnd, total, nextTime, when, store } = window.Lucky, $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms));
  const MSG = { login: "യൂസർനെയിം അല്ലെങ്കിൽ പാസ്‌വേഡ് തെറ്റാണ്.", denied: "അനുവാദമില്ല. വീണ്ടും ലോഗിൻ ചെയ്യുക.", net: "കണക്ഷൻ കിട്ടിയില്ല. വീണ്ടും അമർത്തുക.", picked: "ഈ ആളെ മറ്റൊരു സ്ക്രീനിൽ നിന്ന് എടുത്തുകഴിഞ്ഞു. വീണ്ടും അമർത്തുക." };
  let data = null, busy = false, gid = "";
  const mask = p => "+" + p.slice(0, -10) + " " + p.slice(-10, -8) + "••••••" + p.slice(-2);      // the full number never goes on the big screen
  const fail = x => { $("#err").textContent = MSG[x.code] || MSG.net; $("#err").hidden = false; if (x.code === "denied") { $("#login").hidden = false; $("#show").hidden = true; } };
  const club = () => data.clubs[+$("#gift").value];
  const wonOf = (all, c) => all.filter(x => x.won && x.club === c);
  const poolOf = (all, c) => all.filter(x => x.club === c && !x.draw);           // drawn once (even if absent) = never again

  // drawn, but nobody has pressed "given" or "absent" yet. It comes from the saved list, so a refresh or a power cut doesn't lose it.
  const waiting = (all, c) => wonOf(all, c).filter(x => !x.s.given).sort((a, b) => a.draw.at - b.draw.at)[0];
  const reel = (x, given) => { $("#reel").className = "reel" + (x ? given ? " done given" : " done" : ""); $("#who").textContent = x ? x.name : "?"; $("#det").textContent = x ? `${x.gift}\nകൂപ്പൺ ${showCode(x.code)}   ${x.dummy ? "ഡമ്മി" : mask(x.phone)}${given ? "\n✓ സമ്മാനം കൊടുത്തു" : ""}` : ""; };

  function paint() {
    const all = data.clubs.length ? people(data) : [], sel = $("#gift").value;
    const order = data.clubs.map((c, i) => i).sort((a, b) => nextTime(data.clubs[a]) - nextTime(data.clubs[b]));
    $("#gift").replaceChildren(...order.map(i => { const c = data.clubs[i], o = document.createElement("option"); o.value = i; o.textContent = `${when(nextTime(c))} | ${c.club} (${wonOf(all, c).length}/${total(c)})`; return o; }));
    if (sel !== "") $("#gift").value = sel; else { const next = order.find(i => wonOf(all, data.clubs[i]).length < total(data.clubs[i])); if (next !== undefined) $("#gift").value = next; }
    const c = club(); if (!c) { $("#gname").textContent = "ആദ്യം ഡാഷ്ബോർഡിൽ ക്ലബ്ബുകൾ സേവ് ചെയ്യുക"; $("#draw").disabled = true; return; }
    const won = wonOf(all, c).sort((a, b) => a.draw.at - b.draw.at), leftOf = g => g.n - won.filter(x => x.draw.g === g.id).length;
    let g = c.gifts.find(x => x.id === gid && leftOf(x) > 0) || c.gifts.find(x => leftOf(x) > 0); gid = g ? g.id : "";
    const left = total(c) - won.length, pool = poolOf(all, c).length, wait4 = waiting(all, c);
    $("#gname").textContent = c.club;
    $("#count").textContent = left <= 0 ? wait4 ? `എല്ലാ ${total(c)} പേരെയും തിരഞ്ഞെടുത്തു.` : `എല്ലാ ${total(c)} സമ്മാനവും കൊടുത്തു.${pool ? "" : " ലിസ്റ്റിൽ ഇനി ആരുമില്ല."}` : `${g.label}: ബാക്കി ${leftOf(g)}. നറുക്കിലുള്ളവർ: ${pool}.`;
    $("#chips").replaceChildren(...(c.gifts.length > 1 ? c.gifts : []).map(x => { const b = document.createElement("button"); b.className = "btn" + (x.id === gid ? " main" : ""); b.textContent = `${x.label} (${x.n - leftOf(x)}/${x.n})`; b.disabled = busy || !!wait4 || leftOf(x) <= 0; b.setAttribute("aria-pressed", x.id === gid); b.onclick = () => { gid = x.id; paint(); }; return b; }));
    $("#draw").disabled = busy || left <= 0 || !pool;
    const over = left <= 0 && !wait4;                          // every planned gift is given: more can still be added, one at a time
    $("#draw").hidden = !busy && (!!wait4 || over); $("#more").hidden = busy || !over; $("#more").disabled = !pool; $("#given").hidden = $("#absent").hidden = busy || !wait4;
    $("#winners").replaceChildren(...won.map(x => { const li = document.createElement("li"), b = document.createElement("b"); b.textContent = x.name; li.append(b, ` ${showCode(x.code)}` + (c.gifts.length > 1 ? ` | ${x.gift}` : "") + (x.s.given ? " ✓" : "")); return li; }));
  }
  const load = async () => { data = await store.all(); $("#login").hidden = true; $("#show").hidden = false; $("#err").hidden = true; clear(); };
  const clear = () => { paint(); if (club()) reel(waiting(people(data), club())); };

  const drawOne = async () => {
    if (busy) return; busy = true; $("#err").hidden = true; $("#draw").disabled = $("#gift").disabled = true; $("#chips").querySelectorAll("button").forEach(b => b.disabled = true); $("#given").hidden = $("#absent").hidden = true;
    try {
      data = await store.all();                                   // latest list, in case another phone picked someone
      const all = people(data), c = club(), pool = poolOf(all, c), g = c.gifts.find(x => x.id === gid);
      if (waiting(all, c)) reel(waiting(all, c));                  // another screen has just drawn someone: finish that first
      else if (pool.length && g && wonOf(all, c).filter(x => x.draw.g === g.id).length < g.n) {
        const x = pool[Math.floor(rnd() * pool.length)];
        await store.pick(x.phone, g);               // saved before the names roll, so a power cut can't change the result
        $("#reel").className = "reel roll"; $("#det").textContent = "";
        if (!matchMedia("(prefers-reduced-motion:reduce)").matches) for (let i = 0, t = 55; i < 34; i++) { $("#who").textContent = pool[Math.floor(Math.random() * pool.length)].name; await wait(t); if (i > 18) t *= 1.13; }
        data = await store.all(); reel({ ...x, gift: g.label });
      }
    } catch (x) { fail(x); }
    busy = false; $("#gift").disabled = false; if (data) paint();
  };
  $("#draw").onclick = drawOne;
  /* the club brought more gifts than it had said: raise its count by one and draw. With 1st/2nd/3rd gifts the additional ones get their own row. */
  $("#more").onclick = async () => {
    if (busy) return; busy = true; $("#more").disabled = true; $("#err").hidden = true; let go = false;
    try {
      data = await store.all(); const i = +$("#gift").value, c = data.clubs[i], all = people(data);
      if (!waiting(all, c) && poolOf(all, c).length) {
        if (wonOf(all, c).length >= total(c)) {
          const gifts = c.gifts.map(g => ({ ...g })), extra = gifts.length === 1 ? gifts[0] : gifts.find(g => g.id === "extra");
          if (extra) extra.n++; else gifts.push({ id: "extra", label: "അധിക സമ്മാനം", n: 1 });
          await store.setGifts(i, gifts); data = await store.all(); gid = (extra || { id: "extra" }).id;
        }
        go = true;
      }
    } catch (x) { fail(x); }
    busy = false; if ($("#show").hidden) return; paint(); if (go) await drawOne();
  };

  // given = the person came up and has the gift; absent = the gift goes back for another draw. Only then can the next name be drawn.
  const settle = fn => async () => {
    const x = data && !busy && waiting(people(data), club()); if (!x) return; busy = true; $("#given").disabled = $("#absent").disabled = true; $("#err").hidden = true;
    try { if (await fn(x) !== false) { data = await store.all(); await wait(700); } } catch (e) { fail(e); }       // the pause: a double tap must not start the next draw
    busy = false; $("#given").disabled = $("#absent").disabled = false; if (!$("#show").hidden) paint();
  };
  $("#given").onclick = settle(async x => { await store.setStatus(x.phone, { given: true }); reel(x, true); });
  $("#absent").onclick = settle(async x => { if (!confirm(`${x.name}: ഹാജരില്ല എന്ന് രേഖപ്പെടുത്തട്ടെ? ഇവരെ പിന്നെ എടുക്കില്ല.`)) return false; await store.setAbsent(x.phone, true); reel(null); });
  $("#gift").onchange = () => { gid = ""; clear(); };
  $("#full").onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
  $("#login").onsubmit = async e => { e.preventDefault(); try { await store.login($("#em").value.trim(), $("#pw").value); $("#pw").value = ""; await load(); } catch (x) { fail(x); } };
  $("#badge").hidden = C.live && !C.testing; if (!C.live) { $("#testDoor").hidden = false; $("#login").querySelectorAll(".f").forEach(f => { f.hidden = true; }); }
  if (!store.hasLogin()) $("#login").hidden = false; else load().catch(fail);
})();
