/* Winners of each club as a PDF, made in the browser (nothing is uploaded).
   The pages are drawn as pictures, because PDF fonts break Malayalam letters. A4 at 150 dpi. */
(() => {
  const { C, people, showCode, total, when } = window.Lucky;
  const W = 1240, H = 1754, M = 70, TOP = 500, ROW = 62, PER = 18;
  const DISP = '"Anek Malayalam", "Noto Sans Malayalam", sans-serif', BODY = '"Manjari", "Noto Sans Malayalam", sans-serif';
  const image = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const mask = p => "+" + p.slice(0, -10) + " " + p.slice(-10, -8) + "••••••" + p.slice(-2);      // the file gets passed around, so never the full number
  const COLS = [["", 70, 50], ["പേര്", 125, 330], ["കൂപ്പൺ", 470, 150], ["WhatsApp", 635, 195], ["സമ്മാനം", 845, 175], ["സ്ഥിതി", 1035, 140]];

  // winners of a club: in the order of its gifts, then as drawn
  const winners = (all, c) => { const at = x => c.gifts.findIndex(g => g.id === x.draw.g); return all.filter(x => x.won && x.club === c).sort((a, b) => at(a) - at(b) || a.draw.at - b.draw.at); };

  function page(head, mark, c, list, no, pages) {
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d");
    const text = (s, l, y, weight, size, color, font = DISP, max = 0) => {
      let z = size; const set = () => { x.font = `${weight} ${z}px ${font}`; }; set(); while (max && x.measureText(s).width > max && z > size * .7) { z--; set(); }
      if (max && x.measureText(s).width > max) { const g = [...new Intl.Segmenter("ml").segment(s)].map(p => p.segment); while (g.length > 1 && x.measureText(g.join("") + "…").width > max) g.pop(); s = g.join("") + "…"; }
      x.fillStyle = color; x.fillText(s, l, y); };
    const fit = (i, l, t, w, h, left) => { const k = Math.min(w / i.width, h / i.height); x.drawImage(i, left ? l : l + (w - i.width * k) / 2, t + (h - i.height * k) / 2, i.width * k, i.height * k); };
    x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.fillStyle = "#1d0f38"; x.fillRect(0, 0, W, 230); x.fillStyle = "#ffcf4a"; x.fillRect(0, 230, W, 6);
    if (head) fit(head, M, 35, 420, 160, true);
    if (mark) fit(mark, W - M - 380, 35, 380, 160);
    if (!C.live || C.testing) { x.textAlign = "center"; text("ടെസ്റ്റ്", W / 2 + 20, 130, 700, 40, "#ffb060"); x.textAlign = "left"; }
    text(c.club, M, 310, 800, 50, "#1d0f38", DISP, W - 2 * M);
    text("ലക്കി ഡ്രോ വിജയികൾ", M, 360, 700, 32, "#a01257");
    text(`നറുക്കെടുപ്പ്: ${c.times.map(when).join("; ")}`, M, 404, 400, 26, "#3d3350", BODY, W - 2 * M);
    text(`ആകെ സമ്മാനം: ${total(c)}. നറുക്ക് വീണത്: ${list.length}. കൈമാറിയത്: ${list.filter(p => p.s.given).length}.`, M, 442, 400, 26, "#3d3350", BODY, W - 2 * M);
    x.fillStyle = "#efe9f7"; x.fillRect(M - 10, TOP - 32, W - 2 * M + 20, 50); COLS.forEach(([t, l]) => text(t, l, TOP + 3, 700, 25, "#1d0f38"));
    list.slice(no * PER, (no + 1) * PER).forEach((p, i) => {
      const y = TOP + 18 + ROW * (i + 1), b = y - 22, cell = (k, s, weight, color, font) => text(s, COLS[k][1], b, weight, 26, color || "#1c1430", font, COLS[k][2]);
      cell(0, String(no * PER + i + 1), 700, "#6b5a80"); cell(1, p.name, 700); cell(2, showCode(p.code), 700, "", "Consolas, Menlo, monospace"); cell(3, p.dummy ? "ഡമ്മി" : mask(p.phone), 400, "", "system-ui, Arial, sans-serif");
      cell(4, p.gift, 700, "#a01257"); cell(5, p.s.given ? "കൈമാറി ✓" : "കൈമാറിയില്ല", 700, p.s.given ? "#13743a" : "#a34a00");
      x.fillStyle = "#ddd5e8"; x.fillRect(M - 10, y, W - 2 * M + 20, 1.5);
    });
    text(`${C.sub} | kottapadithirunal.in`, M, H - 50, 400, 23, "#6b5a80", BODY); x.textAlign = "right"; text(`${when(Date.now())} | ${no + 1} / ${pages}`, W - M, H - 50, 400, 23, "#6b5a80", BODY);
    return new Promise((ok, no) => cv.toBlob(b => b ? b.arrayBuffer().then(a => ok(new Uint8Array(a)), no) : no(new Error("image")), "image/jpeg", .9));
  }

  // the smallest PDF that holds one full-page picture per page
  function pdf(jpgs) {
    const enc = new TextEncoder(), parts = [], at = []; let size = 0;
    const put = d => { const b = typeof d === "string" ? enc.encode(d) : d; parts.push(b); size += b.length; };
    const obj = (n, ...d) => { at[n] = size; put(`${n} 0 obj\n`); d.forEach(put); put("\nendobj\n"); };
    put("%PDF-1.4\n"); obj(1, "<</Type/Catalog/Pages 2 0 R>>"); obj(2, `<</Type/Pages/Count ${jpgs.length}/Kids[${jpgs.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}]>>`);
    jpgs.forEach((j, i) => { const n = 3 + i * 3, draw = "q 595 0 0 842 0 0 cm /I Do Q";
      obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${n + 1} 0 R>>>>/Contents ${n + 2} 0 R>>`);
      obj(n + 1, `<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>\nstream\n`, j, "\nendstream");
      obj(n + 2, `<</Length ${draw.length}>>\nstream\n${draw}\nendstream`); });
    const x = size; put(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map(o => String(o).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<</Size ${at.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
    return new Blob(parts, { type: "application/pdf" });
  }

  /* data = everything from the store; only = one club's place in the list, or nothing for all clubs that have winners */
  window.winnersPdf = async (data, only) => {
    const all = people(data), clubs = data.clubs.filter((c, i) => only === undefined ? winners(all, c).length : i === only), jpgs = [];
    const logo = c => (window.CLUBS || []).find(k => k.name === c.club) || {};
    await Promise.all([["800 50px", "Anek Malayalam"], ["700 32px", "Anek Malayalam"], ["400 26px", "Manjari"]].map(([w, f]) => document.fonts.load(`${w} "${f}"`, "കക്കി").catch(() => {})));
    const head = await image("../images/logos/kottapadi-thirunal-white.webp");
    for (const c of clubs) { const list = winners(all, c), src = logo(c).logo, mark = src ? await image("../" + src) : null, n = Math.max(1, Math.ceil(list.length / PER)); for (let i = 0; i < n; i++) jpgs.push(await page(head, mark, c, list, i, n)); }
    const name = only === undefined ? "all-clubs" : logo(clubs[0]).id || "club-" + (only + 1);
    return { blob: pdf(jpgs), name: `lucky-winners-${name}.pdf`, pages: jpgs.length };
  };
})();
