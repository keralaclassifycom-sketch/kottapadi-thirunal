/* The coupon as a picture (1080 × 1810), drawn in the browser: nothing is uploaded. */
(() => {
  const { C, giftText, showCode, when } = window.Lucky;
  const DISP = '"Anek Malayalam", "Noto Sans Malayalam", sans-serif', BODY = '"Manjari", "Noto Sans Malayalam", sans-serif';
  const image = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const logoOf = name => { const c = (window.CLUBS || []).find(c => c.name === name); return c && c.logo ? "../" + c.logo : ""; };

  /* The seal: rainbow foil whose lines and tiny print come from this coupon's own number, so a seal cut from another coupon doesn't fit.
     A picture can still be copied: the real proof is the number in the organisers' list (dashboard, "check"). */
  function seal(x, cx, cy, R, code, logo) {
    x.save(); x.translate(cx, cy);
    const n = [...code].map(Number), foil = x.createConicGradient(n[0] * .6, 0, 0), hue = n[1] * 36; for (let i = 0; i <= 12; i++) foil.addColorStop(i / 12, `hsl(${(hue + i * 60) % 360} 85% ${i % 2 ? 84 : 68}%)`);
    x.beginPath(); for (let i = 0; i <= 96; i++) { const a = i / 96 * 2 * Math.PI, r = R * (i % 2 ? .955 : 1); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fillStyle = foil; x.fill();
    x.lineWidth = 1.1; for (let k = 0; k < 7; k++) { x.beginPath(); for (let i = 0; i <= 360; i++) { const a = i / 180 * Math.PI, r = R * (.6 + .15 * Math.sin((n[2] + 7) * a + k * .9) + .035 * Math.sin((n[3] + 13) * a)); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.strokeStyle = k % 2 ? "rgba(255,255,255,.75)" : "rgba(60,20,110,.42)"; x.stroke(); }
    const ring = `${showCode(code)} • KOTTAPADI THIRUNAL • `.repeat(2), step = 2 * Math.PI / ring.length; x.fillStyle = "#2a1050"; x.font = "700 13px Arial, sans-serif"; x.textAlign = "center";
    [...ring].forEach((ch, i) => { x.save(); x.rotate(i * step); x.fillText(ch, 0, -R * .84); x.restore(); });
    x.beginPath(); x.arc(0, 0, R * .47, 0, 7); x.fillStyle = "rgba(255,255,255,.82)"; x.fill();
    if (logo) { const t = document.createElement("canvas"), k = Math.min(R * .82 / logo.width, R * .7 / logo.height); t.width = Math.ceil(logo.width * k); t.height = Math.ceil(logo.height * k); const y = t.getContext("2d"); y.drawImage(logo, 0, 0, t.width, t.height); y.globalCompositeOperation = "source-in"; y.fillStyle = "#4a1580"; y.fillRect(0, 0, t.width, t.height); x.drawImage(t, -t.width / 2, -t.height / 2); }
    x.restore();
  }

  window.makeCoupon = async (me, stage) => {
    const c = me.club, W = 1080, H = 1810, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const x = cv.getContext("2d"), logo = logoOf(c.club);
    const sponsors = (window.SPONSORS || []).filter(s => s.logo && !s.open).slice(0, 8);      // the site's own sponsor list
    const [head, mark, ads] = await Promise.all([image("../images/logos/kottapadi-thirunal-white.webp"), logo ? image(logo) : null, Promise.all(sponsors.map(s => image("../" + s.logo))),
      ...["800 60px", "700 40px"].map(f => document.fonts.load(`${f} "Anek Malayalam"`, "കക്കി").catch(() => {})), document.fonts.load('400 30px "Manjari"', "ക").catch(() => {})]);
    const box = (l, t, w, h, r) => { x.beginPath(); x.roundRect(l, t, w, h, r); };
    const fit = (img, l, t, w, h) => { const k = Math.min(w / img.width, h / img.height), a = img.width * k, b = img.height * k; x.drawImage(img, l + (w - a) / 2, t + (h - b) / 2, a, b); };
    // one centred line, made smaller until it fits; anything still too long is cut with …
    const line = (text, y, weight, size, color, font = DISP, max = 900, min = 26) => {
      let s = size; const set = () => { x.font = `${weight} ${s}px ${font}`; }; set(); while (x.measureText(text).width > max && s > min) { s -= 2; set(); }
      if (x.measureText(text).width > max) { const g = [...new Intl.Segmenter("ml").segment(text)].map(p => p.segment); while (g.length > 1 && x.measureText(g.join("") + "…").width > max) g.pop(); text = g.join("") + "…"; }
      x.fillStyle = color; x.fillText(text, W / 2, y); };
    x.textAlign = "center"; x.textBaseline = "alphabetic";

    let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#3b1556"); g.addColorStop(.55, "#1d0f38"); g.addColorStop(1, "#0b0716"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // strings of festival lights along the top and bottom
    const lamp = ["#ffcf4a", "#f59ac0", "#9be7b0", "#9cc8ff", "#ffb27a"];
    for (const [y, d] of [[18, 1], [H - 18, -1]]) for (let i = 0; i < 37; i++) { x.beginPath(); x.arc(18 + i * 29, y + d * Math.abs(Math.sin(i / 6 * Math.PI)) * 16, 6.5, 0, 7); x.fillStyle = lamp[i % 5]; x.fill(); }
    if (head) fit(head, 290, 62, 500, 190);
    line("ലക്കി ഡ്രോ കൂപ്പൺ", 330, 800, 66, "#ffcf4a");

    box(270, 370, 540, mark ? 250 : 330, 28); x.fillStyle = "#120a26"; x.fill(); x.strokeStyle = "#ffcf4a"; x.lineWidth = 4; x.stroke();
    if (mark) { x.save(); box(286, 386, 508, 218, 16); x.clip(); fit(mark, 286, 386, 508, 218); x.restore(); line(c.club, 690, 800, 50, "#fff8ec"); }
    else {                                              // no logo: the club's name fills the panel, in up to three lines
      x.font = `800 58px ${DISP}`; const rows = [""]; for (const w of c.club.split(" ")) { const t = (rows[rows.length - 1] + " " + w).trim(); if (rows[rows.length - 1] && x.measureText(t).width > 470 && rows.length < 3) rows.push(w); else rows[rows.length - 1] = t; }
      rows.forEach((r, i) => line(r, 535 + 20 + (i - (rows.length - 1) / 2) * 78, 800, 58, "#fff8ec", DISP, 480));
    }

    // ticket with a notch on each side
    box(90, 740, 900, 500, 30); x.fillStyle = "#fff6dc"; x.fill();
    x.fillStyle = "#1a0e33"; for (const l of [90, 990]) { x.beginPath(); x.arc(l, 885, 30, 0, 7); x.fill(); }
    line(me.name, 818, 700, 50, "#2a1642", DISP, 760);
    line("കൂപ്പൺ നമ്പർ", 868, 400, 32, "#6b5a80", BODY);
    x.fillStyle = "#a01257"; x.font = "700 118px ui-monospace, Consolas, Menlo, monospace"; x.fillText(showCode(me.code), W / 2, 985);
    x.strokeStyle = "#cdbb8c"; x.lineWidth = 3; x.setLineDash([10, 10]); x.beginPath(); x.moveTo(130, 1020); x.lineTo(950, 1020); x.stroke(); x.setLineDash([]);
    const qr = window.qrMatrix(`https://kottapadithirunal.in/lucky/admin.html#check=${me.code}`), q = 5; x.fillStyle = "#fff"; x.fillRect(135, 1035, 41 * q - 10, 41 * q - 10); x.fillStyle = "#000"; qr.forEach((r, i) => r.forEach((v, j) => { if (v) x.fillRect(150 + j * q, 1050 + i * q, q, q); }));
    seal(x, 850, 1132, 94, me.code, head);
    line("അസ്സൽ കൂപ്പൺ", 1110, 800, 44, "#2a1642", DISP, 380); line("സംഘാടകർ QR സ്കാൻ ചെയ്ത്", 1156, 400, 28, "#6b5a80", BODY, 390, 20); line("ഉറപ്പാക്കും", 1192, 400, 28, "#6b5a80", BODY, 390, 20);

    x.save(); x.translate(0, 210);
    line("ലൈവ് നറുക്കെടുപ്പ്", 1094, 700, 38, "#ffcf4a");
    const t = c.times.map(when), rows = t.length > 3 ? [t.slice(0, 2).join("  |  "), t.slice(2).join("  |  ")] : [t.join("  |  ")];
    rows.forEach((r, i) => line(r, 1144 + i * 44, 700, 36, "#fff8ec", DISP, 940, 22));
    const y = 1144 + rows.length * 46; if (stage) line(stage, y, 400, 32, "#d0c5e8", BODY);
    line(giftText(c), y + 48, 400, 30, "#d0c5e8", BODY, 940, 22);
    line("നറുക്കെടുക്കുന്ന സമയത്ത് സ്ഥലത്ത് ഉള്ളവർക്ക് മാത്രം സമ്മാനം.", y + 104, 700, 32, "#ffcf4a", DISP, 940);

    // the feast's sponsors, side by side
    const shown = ads.filter(Boolean);
    if (shown.length) {
      const gap = 28, w = Math.min(250, (920 - gap * (shown.length - 1)) / shown.length), left = (W - w * shown.length - gap * (shown.length - 1)) / 2;
      x.strokeStyle = "rgba(255,255,255,.22)"; x.lineWidth = 2; x.beginPath(); x.moveTo(90, 1352); x.lineTo(990, 1352); x.stroke();
      line("സ്പോൺസർമാർ", 1388, 400, 28, "#d0c5e8", BODY); shown.forEach((i, k) => fit(i, left + k * (w + gap), 1402, w, 100));
    }
    line("kottapadithirunal.in", 1544, 700, 32, "#ffcf4a", "system-ui, Arial, sans-serif"); x.restore();
    if (!C.live) { x.save(); x.translate(925, 150); x.rotate(.35); box(-105, -36, 210, 72, 36); x.fillStyle = "#ff8a00"; x.fill(); x.textAlign = "center"; x.fillStyle = "#1c0d00"; x.font = `700 38px ${DISP}`; x.fillText("ടെസ്റ്റ്", 0, 14); x.restore(); }
    return new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error("image")), "image/jpeg", .92));
  };
})();
