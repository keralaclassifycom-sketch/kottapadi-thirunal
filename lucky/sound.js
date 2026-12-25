/* Wheel sounds, made by the browser itself (no sound files to download): a tick for every slice that passes the pointer, then a chime. */
(() => {
  const KEY = "kp_lucky_sound"; let ctx = null, on = true; try { on = localStorage.getItem(KEY) !== "off"; } catch (_) {}
  const note = (t, freq, len, vol, type, to) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len); };
  /* moments (0–1) at which slice edges pass, for the same slowing-down curve the wheel's CSS uses: cubic-bezier(.12,.7,.08,1) */
  function ticks(degrees, slices, seconds) {
    const step = 360 / slices, out = []; let next = step, last = -1;
    for (let i = 1; i <= 4000; i++) { const s = i / 4000, r = 1 - s, x = 3 * r * r * s * .12 + 3 * r * s * s * .08 + s * s * s, y = 3 * r * r * s * .7 + 3 * r * s * s + s * s * s;
      if (y * degrees >= next) { while (next <= y * degrees) next += step; if (x * seconds - last >= .045) { last = x * seconds; out.push(last); } } }      // faster than 22 a second is only a buzz
    return out;
  }
  window.WheelSound = {
    get on() { return on; }, ticks,
    toggle() { on = !on; try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (_) {} if (!on && ctx) { ctx.close(); ctx = null; } return on; },
    unlock() { if (!on) return; try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== "running") ctx.resume(); } catch (_) { ctx = null; } },      // phones allow sound only from a tap
    spin(degrees, slices, seconds) { if (!on || !ctx) return; const t0 = ctx.currentTime + .02; ticks(degrees, slices, seconds).forEach(t => note(t0 + t, 1500, .035, .22, "triangle", 500)); },
    win() { if (!on || !ctx) return; const t = ctx.currentTime + .02; [523, 659, 784, 1047].forEach((f, i) => { note(t + i * .13, f, .7, .2, "triangle"); note(t + i * .13, f * 2, .5, .06, "sine"); }); },
  };
})();
