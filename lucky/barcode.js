/* The coupon number as an ordinary ticket barcode (Code 128 C), and a reader for it that works from the camera on any phone.
   It holds only the 8 digits, no link: scanning it with another app opens nothing. */
(() => {
  const T = ("212222222122222221121223121322131222122213122312132212221213221312231212112232122132122231113222123122123221223211221132221231213212223112312131311222321122321221312212322112322211212123212321232121111323131123131321112313132113132311211313231113231311112133112331132131113123113321133121313121211331231131213113213311213131311123311321331121312113312311332111314111221411431111111224111422121124121421141122141221112214112412122114122411142112142211241211221114413111241112134111111242121142121241114212124112124211411212421112421211212141214121412121111143111341131141114113114311411113411311113141114131311141411131211412211214211232").match(/.{6}/g), START = 105;

  /* widths of the bars and gaps, one after the other, starting with a bar; 79 units in all */
  const bars = code => { const v = code.match(/../g).map(Number), sum = v.reduce((s, x, i) => s + x * (i + 1), START) % 103; return [...[START, ...v, sum].map(i => T[i]).join("") + "2331112"].map(Number); };

  const P = T.map(t => [...t].map(Number));
  function symbol(r, i) {               // the best match for six runs, judged edge to edge so that a blurred (fatter) bar doesn't matter
    let s = 0; for (let k = 0; k < 6; k++) s += r[i + k]; const u = s / 11; let best = -1, err = 9, second = 9;
    for (let c = 0; c < 106; c++) { const p = P[c]; let e = 0; for (let k = 0; k < 5; k++) e += Math.abs((r[i + k] + r[i + k + 1]) / u - p[k] - p[k + 1]); for (let k = 0; k < 6; k++) e += .3 * Math.abs(r[i + k] / u - p[k]); if (e < err) { second = err; err = e; best = c; } else if (e < second) second = e; }
    return err < 2.6 && second - err > .15 ? [best, s] : null;
  }
  function decode(r, first) {           // r = run lengths; first = where the first dark run is
    for (let i = first; i + 43 <= r.length; i += 2) {
      const a = symbol(r, i); if (!a || a[0] !== START) continue; const v = []; let ok = true;
      for (let k = 1; k <= 5; k++) { const b = symbol(r, i + k * 6); if (!b || b[0] > 102 || Math.abs(b[1] / a[1] - 1) > .3) { ok = false; break; } v.push(b[0]); }
      if (!ok || v[4] !== (START + v[0] + 2 * v[1] + 3 * v[2] + 4 * v[3]) % 103) continue;
      const u = a[1] / 11, end = [2, 3, 3, 1, 1, 1, 2]; if (end.some((w, k) => Math.abs(r[i + 36 + k] / u - w) > 1.1)) continue;
      const code = v.slice(0, 4).map(x => String(x).padStart(2, "0")).join(""); if (/^[1-9]/.test(code)) return code;
    }
    return null;
  }
  /* px = ImageData. Tries lines across the picture at several heights and tilts, in both directions. */
  function read({ data, width: W, height: H }) {
    const line = new Float32Array(W), sum = new Float32Array(W + 1);
    for (const tilt of [0, .07, -.07, .16, -.16, .28, -.28]) for (let n = 1; n < 24; n++) {
      const mid = H * ((n % 2 ? 12 + (n >> 1) : 12 - (n >> 1)) / 24);
      for (let x = 0; x < W; x++) { const y = Math.round(mid + (x - W / 2) * tilt), q = y < 0 || y >= H ? -1 : (y * W + x) * 4; line[x] = q < 0 ? 255 : data[q] * .3 + data[q + 1] * .59 + data[q + 2] * .11; sum[x + 1] = sum[x] + line[x]; }
      for (const part of [10, 20]) {
        const h = Math.max(6, W / part | 0), r = []; let dark = null, len = 0, first = 0;
        for (let x = 0; x < W; x++) { const a = Math.max(0, x - h), b = Math.min(W, x + h + 1), d = line[x] < (sum[b] - sum[a]) / (b - a) - 4; if (d === dark) len++; else { if (dark !== null) r.push(len); else first = d ? 0 : 1; dark = d; len = 1; } } r.push(len);
        const c = decode(r, first) || decode(r.slice().reverse(), (r.length - 1 - first) % 2 ? 1 : 0); if (c) return c;
      }
    }
    return null;
  }
  window.Barcode = { bars, read };
})();
