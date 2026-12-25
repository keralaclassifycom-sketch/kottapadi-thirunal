/* A small QR maker: always version 4 (33 × 33), level L, up to 78 letters. Enough for a coupon's check link. */
window.qrMatrix = text => {
  const N = 33, DATA = 80, EC = 20, bytes = [...new TextEncoder().encode(text)]; if (bytes.length > 78) throw new Error("too long for this QR");
  // data: mode, length, bytes, padding
  let bits = "0100" + bytes.length.toString(2).padStart(8, "0") + bytes.map(b => b.toString(2).padStart(8, "0")).join("");
  bits += "0".repeat(Math.min(4, DATA * 8 - bits.length)); while (bits.length % 8) bits += "0";
  const data = bits.match(/.{8}/g).map(b => parseInt(b, 2)); for (let i = 0; data.length < DATA; i++) data.push(i % 2 ? 17 : 236);
  // Reed–Solomon error correction
  const exp = [], log = []; for (let i = 0, v = 1; i < 255; i++) { exp[i] = v; log[v] = i; v <<= 1; if (v > 255) v ^= 285; }
  const mul = (a, b) => a && b ? exp[(log[a] + log[b]) % 255] : 0;
  let gen = [1]; for (let i = 0; i < EC; i++) { const g = Array(gen.length + 1).fill(0); gen.forEach((c, k) => { g[k] ^= c; g[k + 1] ^= mul(c, exp[i]); }); gen = g; }
  const rem = [...data, ...Array(EC).fill(0)]; for (let i = 0; i < DATA; i++) { const f = rem[i]; if (f) gen.forEach((c, k) => { rem[i + k] ^= mul(c, f); }); }
  const stream = [...data, ...rem.slice(DATA)].map(b => b.toString(2).padStart(8, "0")).join("");
  // fixed patterns
  const m = Array.from({ length: N }, () => Array(N).fill(null)), put = (r, c, v) => { if (r >= 0 && c >= 0 && r < N && c < N) m[r][c] = v ? 1 : 0; };
  for (const [R, C] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++) { const e = Math.max(Math.abs(r - 3), Math.abs(c - 3)); put(R + r, C + c, e !== 2 && e < 4); }
  for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) put(26 + r, 26 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  for (let i = 8; i < N - 8; i++) { put(6, i, i % 2 === 0); put(i, 6, i % 2 === 0); }
  // format: level L, mask 0
  let f = 8, d = f << 10; for (let i = 14; i > 9; i--) if (d >> i & 1) d ^= 0x537 << (i - 10); const fmt = (f << 10 | d) ^ 0x5412;
  for (let i = 0; i < 15; i++) { const v = fmt >> i & 1; put(i < 6 ? i : i < 8 ? i + 1 : N - 15 + i, 8, v); put(8, i < 8 ? N - 1 - i : i < 9 ? 7 : 14 - i, v); }
  put(N - 8, 8, 1);
  // the data, in the zigzag
  let k = 0, up = true; for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (const x of [c, c - 1]) if (m[r][x] === null) { m[r][x] = +(stream[k++] || 0) ^ ((r + x) % 2 === 0 ? 1 : 0); } } up = !up; }
  return m;
};
