(() => {
  const { C, people, showCode, rnd, total, nextTime, when, store } = window.Lucky, $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms));
  const MSG = { login: "ഇമെയിൽ അല്ലെങ്കിൽ പാസ്‌വേഡ് തെറ്റാണ്.", denied: "അനുവാദമില്ല. വീണ്ടും ലോഗിൻ ചെയ്യുക.", net: "കണക്ഷൻ കിട്ടിയില്ല. വീണ്ടും അമർത്തുക.", picked: "ഈ ആളെ മറ്റൊരു സ്ക്രീനിൽ നിന്ന് എടുത്തുകഴിഞ്ഞു. വീണ്ടും അമർത്തുക." };
  let data = null, last = null, busy = false, gid = "";
  const mask = p => "+" + p.slice(0, -10) + " " + p.slice(-10, -8) + "••••••" + p.slice(-2);      // the full number never goes on the big screen
  const fail = x => { $("#err").textContent = MSG[x.code] || MSG.net; $("#err").hidden = false; if (x.code === "denied") { $("#login").hidden = false; $("#show").hidden = true; } };
  const club = () => data.clubs[+$("#gift").value];
  const wonOf = (all, c) => all.filter(x => x.won && x.club === c);
  const poolOf = (all, c) => all.filter(x => x.club === c && !x.draw);           // drawn once (even if absent) = never again

  function paint() {
    const all = data.clubs.length ? people(data) : [], sel = $("#gift").value;
    const order = data.clubs.map((c, i) => i).sort((a, b) => nextTime(data.clubs[a]) - nextTime(data.clubs[b]));
    $("#gift").replaceChildren(...order.map(i => { const c = data.clubs[i], o = document.createElement("option"); o.value = i; o.textContent = `${when(nextTime(c))} | ${c.club} (${wonOf(all, c).length}/${total(c)})`; return o; }));
    if (sel !== "") $("#gift").value = sel; else { const next = order.find(i => wonOf(all, data.clubs[i]).length < total(data.clubs[i])); if (next !== undefined) $("#gift").value = next; }
    const c = club(); if (!c) { $("#gname").textContent = "ആദ്യം ഡാഷ്ബോർഡിൽ ക്ലബ്ബുകൾ സേവ് ചെയ്യുക"; $("#draw").disabled = true; return; }
    const won = wonOf(all, c).sort((a, b) => a.draw.at - b.draw.at), leftOf = g => g.n - won.filter(x => x.draw.g === g.id).length;
    let g = c.gifts.find(x => x.id === gid && leftOf(x) > 0) || c.gifts.find(x => leftOf(x) > 0); gid = g ? g.id : "";
    const left = total(c) - won.length, pool = poolOf(all, c).length;
    $("#gname").textContent = c.club;
    $("#count").textContent = left <= 0 ? `എല്ലാ ${total(c)} സമ്മാനവും കൊടുത്തു.` : `${g.label}: ബാക്കി ${leftOf(g)}. നറുക്കിലുള്ളവർ: ${pool}.`;
    $("#chips").replaceChildren(...(c.gifts.length > 1 ? c.gifts : []).map(x => { const b = document.createElement("button"); b.className = "btn" + (x.id === gid ? " main" : ""); b.textContent = `${x.label} (${x.n - leftOf(x)}/${x.n})`; b.disabled = busy || leftOf(x) <= 0; b.setAttribute("aria-pressed", x.id === gid); b.onclick = () => { gid = x.id; paint(); }; return b; }));
    $("#draw").disabled = busy || left <= 0 || !pool;
    $("#absent").hidden = busy || !last;
    $("#winners").replaceChildren(...won.map(x => { const li = document.createElement("li"), b = document.createElement("b"); b.textContent = x.name; li.append(b, ` ${showCode(x.code)}` + (c.gifts.length > 1 ? ` | ${x.gift}` : "")); return li; }));
  }
  const load = async () => { data = await store.all(); $("#login").hidden = true; $("#show").hidden = false; $("#err").hidden = true; paint(); };
  const clear = () => { last = null; $("#who").textContent = "?"; $("#det").textContent = ""; $("#reel").className = "reel"; paint(); };

  $("#draw").onclick = async () => {
    if (busy) return; busy = true; $("#err").hidden = true; $("#draw").disabled = $("#gift").disabled = true; $("#chips").querySelectorAll("button").forEach(b => b.disabled = true); $("#absent").hidden = true;
    try {
      data = await store.all();                                   // latest list, in case another phone picked someone
      const all = people(data), c = club(), pool = poolOf(all, c), g = c.gifts.find(x => x.id === gid);
      if (pool.length && g && wonOf(all, c).filter(x => x.draw.g === g.id).length < g.n) {
        const x = pool[Math.floor(rnd() * pool.length)];
        await store.pick(x.phone, g);               // saved before the names roll, so a power cut can't change the result
        const reel = $("#reel"); reel.className = "reel roll"; $("#det").textContent = "";
        if (!matchMedia("(prefers-reduced-motion:reduce)").matches) for (let i = 0, t = 55; i < 34; i++) { $("#who").textContent = pool[Math.floor(Math.random() * pool.length)].name; await wait(t); if (i > 18) t *= 1.13; }
        reel.className = "reel done"; $("#who").textContent = x.name; $("#det").textContent = `${g.label}\nകൂപ്പൺ ${showCode(x.code)}   ${x.dummy ? "ഡമ്മി" : mask(x.phone)}`;
        last = { phone: x.phone }; data = await store.all();
      }
    } catch (x) { fail(x); }
    busy = false; $("#gift").disabled = false; if (data) paint();
  };
  $("#absent").onclick = async () => { if (!last || !confirm(`${$("#who").textContent}: ഹാജരില്ല എന്ന് രേഖപ്പെടുത്തട്ടെ? ഇവരെ പിന്നെ എടുക്കില്ല.`)) return; try { await store.setAbsent(last.phone, true); data = await store.all(); clear(); } catch (x) { fail(x); } };
  $("#gift").onchange = () => { gid = ""; clear(); };
  $("#full").onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
  $("#login").onsubmit = async e => { e.preventDefault(); try { await store.login($("#em").value.trim(), $("#pw").value); $("#pw").value = ""; await load(); } catch (x) { fail(x); } };
  $("#badge").hidden = C.live;
  if (C.live && !store.hasLogin()) $("#login").hidden = false; else load().catch(fail);
})();
