/* ECE Daire Seçici v3 — sinematik efekt motoru (Canvas2D, bağımlılık yok).
   v2'den fark: kıvılcım, titreme ve saçılan halkalar yok.
   Dalga: düzenli ızgara üzerinde ince, yavaş, eşmerkezli bir cephe;
   noktalar geçişte yumuşakça parlar ve söner. Seçili bölge: yalnız yavaş nefes alan kontur.
   Ortam tozu ve bokeh kapalı. Reduced-motion: canvas ve kamera kapalı. */
(function () {
'use strict';
const RMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
const MOBILE = () => window.innerWidth <= 700 || window.matchMedia('(pointer:coarse)').matches;
const FX = { enabled: !RMQ.matches, level: 2, fps: 0, attached: false };
RMQ.addEventListener && RMQ.addEventListener('change', e => { FX.enabled = !e.matches; if (A) { if (!FX.enabled) teardownVisual(); } });

/* Düşük doygunluklu şampanya altını / ılık gümüş — kıvılcım hissi vermeyen palet */
const CHAMP = [201, 184, 152], SILVER = [198, 196, 190];
const sprites = {};
function sprite(c) {
  const k = c.join(',');
  if (sprites[k]) return sprites[k];
  const s = document.createElement('canvas'); s.width = s.height = 48;
  const g = s.getContext('2d'), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  gr.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},1)`);
  gr.addColorStop(.22, `rgba(${c[0]},${c[1]},${c[2]},.55)`);
  gr.addColorStop(.48, `rgba(${c[0]},${c[1]},${c[2]},.12)`);
  gr.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 48, 48);
  return sprites[k] = s;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

let A = null;
const cam = { s: 1, x: 0, y: 0, vs: 0, vx: 0, vy: 0, omega: 5.2, px: 0, py: 0, tpx: 0, tpy: 0, applied: '' };
let focusId = null, hoverId = null, lastHoverTrig = 0, kbUntil = 0;
const waves = [];
const zonesCache = {};

function parsePts(str) { return str.trim().split(/\s+/).map(p => p.split(',').map(Number)); }
function inPoly(x, y, P) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const xi = P[i][0], yi = P[i][1], xj = P[j][0], yj = P[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function makeZone(id, pts) {
  const P = parsePts(pts);
  const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cy = P.reduce((s, p) => s + p[1], 0) / P.length;
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  return { id, P, cx, cy, minx: Math.min(...xs), maxx: Math.max(...xs), miny: Math.min(...ys), maxy: Math.max(...ys), lat: null, latStep: 0, hA: 0, sA: 0 };
}
function lattice(z) {
  /* Düzenli altıgen ızgara: titreşim, rastgele sapma, rastgele boyut yok. */
  const step = FX.level >= 2 ? (MOBILE() ? 11 : 8.5) : 14;
  if (z.lat && z.latStep === step) return z.lat;
  const out = []; let row = 0;
  for (let y = z.miny + step / 2; y < z.maxy; y += step * 0.866, row++) {
    for (let x = z.minx + (row % 2 ? step / 2 : 0); x < z.maxx; x += step) {
      if (!inPoly(x, y, z.P)) continue;
      const dx = x - z.cx, dy = (y - z.cy) * 1.55;
      out.push({ x, y, d: Math.hypot(dx, dy), c: (row + Math.round(x / step)) % 2 });
    }
  }
  z.lat = out; z.latStep = step;
  return z.lat;
}

/* ---------- bağlama ---------- */
FX.attach = function (o) {
  teardownVisual(true);
  A = { root: o.root, inner: o.inner, scroller: o.scroller, canvas: o.canvas, vb: o.viewBox, zones: {}, W: 0, H: 0 };
  o.zones.forEach(z => { A.zones[z.id] = zonesCache[z.id + z.pts] || (zonesCache[z.id + z.pts] = makeZone(z.id, z.pts)); });
  Object.values(A.zones).forEach(z => { z.hA = z.id === hoverId ? 1 : 0; z.sA = z.id === focusId ? 1 : 0; });
  FX.attached = true;
  if (!FX.enabled) { A.canvas && (A.canvas.style.display = 'none'); return; }
  A.ctx = A.canvas.getContext('2d');
  A.ro = new ResizeObserver(resize); A.ro.observe(A.inner); resize();
  A.onMove = e => {
    if (e.pointerType === 'touch' || MOBILE() || focusId) return;
    const r = A.root.getBoundingClientRect();
    cam.tpx = -((e.clientX - r.left) / r.width - .5) * 16; cam.tpy = -((e.clientY - r.top) / r.height - .5) * 9;
  };
  A.onLeave = () => { cam.tpx = 0; cam.tpy = 0; };
  A.root.addEventListener('pointermove', A.onMove); A.root.addEventListener('pointerleave', A.onLeave);
  applyCamera(true);
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
};
function teardownVisual(keepState) {
  if (A) {
    A.ro && A.ro.disconnect();
    A.root && A.onMove && A.root.removeEventListener('pointermove', A.onMove);
    A.root && A.onLeave && A.root.removeEventListener('pointerleave', A.onLeave);
  }
  if (!keepState && A && A.inner) A.inner.style.transform = '';
  A = keepState ? null : A;
  if (!keepState) { FX.attached = false; }
}
function resize() {
  if (!A || !A.canvas) return;
  const w = A.inner.offsetWidth, h = A.inner.offsetHeight; if (!w || !h) return;
  const dpr = window.devicePixelRatio || 1;
  const q = MOBILE() ? Math.min(dpr * 1.15, 1.7) : Math.min(dpr * 1.35, 2.1);
  const f = FX.level >= 2 ? q : q * .75;
  A.canvas.width = Math.round(w * f); A.canvas.height = Math.round(h * f); A.W = A.canvas.width; A.H = A.canvas.height;
}

/* ---------- olaylar ---------- */
function addWave(id, str, delay) {
  const z = A && A.zones[id]; if (!z) return;
  const now = performance.now() / 1000;
  if (waves.length > 8) waves.shift();
  waves.push({ id, t0: now + (delay || 0), str: str || 1 });
}
FX.hover = function (id) {
  if (!FX.enabled) return;
  const prev = hoverId; hoverId = id || null;
  if (id && id !== prev && A && A.zones[id]) {
    const now = performance.now();
    if (now - lastHoverTrig > 280) { addWave(id, .85); lastHoverTrig = now; }
  }
};
FX.select = function (id, opts) {
  opts = opts || {};
  focusId = id || null;
  if (!A) return;
  if (A.root) {
    A.root.classList.toggle('is-focus', !!id && FX.enabled);
    const rb = A.root.querySelector('.facade__reset'); if (rb) rb.hidden = !id || !FX.enabled;
  }
  if (!FX.enabled) return;
  cam.omega = id ? 4.6 : 4.2;
  if (id && A.zones[id] && !opts.silent) addWave(id, 1);
  if (opts.instant) applyCamera(true, true);
};
FX.ripple = function (ids, o) {
  if (!FX.enabled || !A) return; o = o || {};
  ids.slice(0, 14).forEach((id, i) => addWave(id, o.str || .55, i * (o.stagger || .07)));
};
FX.kb = function () {
  if (!FX.enabled || !A) return;
  const t = target(1.17 * restScale()); cam.s = t.s; cam.x = t.x; cam.y = t.y; cam.vs = cam.vx = cam.vy = 0;
  cam.omega = 1.05; kbUntil = performance.now() + 5200; applyCamera(true, true);
};
const restScale = () => (MOBILE() ? 1 : 1.035);

/* ---------- kamera ---------- */
function target(sOverride) {
  const inW = A.inner.offsetWidth, inH = A.inner.offsetHeight, vw = A.scroller.clientWidth, vh = A.scroller.clientHeight || inH, sl = A.scroller.scrollLeft;
  let s, x, y;
  const z = focusId && A.zones[focusId];
  if (z && !sOverride) {
    s = MOBILE() ? 1.5 : 1.75;
    const cx = z.cx / A.vb[0] * inW, cy = z.cy / A.vb[1] * inH;
    x = vw / 2 + sl - s * cx; y = vh * .47 - s * cy;
  } else {
    s = sOverride || restScale();
    x = (vw / 2 + sl) * (1 - s) + cam.px; y = (vh / 2) * (1 - s) + cam.py;
  }
  x = clamp(x, sl + vw - s * inW, sl); y = clamp(y, vh - s * inH, 0);
  return { s, x, y };
}
function applyCamera(force, snap) {
  if (!A) return;
  if (snap && !force) return;
  const str = `translate3d(${cam.x.toFixed(2)}px,${cam.y.toFixed(2)}px,0) scale(${cam.s.toFixed(4)})`;
  if (force || str !== cam.applied) { A.inner.style.transform = str; cam.applied = str; }
}
function stepCamera(dt) {
  const t = target(performance.now() < kbUntil ? 1.0 * restScale() : 0);
  if (performance.now() >= kbUntil && cam.omega < 2) cam.omega = 4.4;
  cam.px += (cam.tpx - cam.px) * (1 - Math.exp(-dt * 3.2)); cam.py += (cam.tpy - cam.py) * (1 - Math.exp(-dt * 3.2));
  const n = Math.max(1, Math.ceil(dt / .016)), h = dt / n, w = cam.omega;
  for (let i = 0; i < n; i++) {
    cam.vs += (w * w * (t.s - cam.s) - 2 * w * cam.vs) * h; cam.s += cam.vs * h;
    cam.vx += (w * w * (t.x - cam.x) - 2 * w * cam.vx) * h; cam.x += cam.vx * h;
    cam.vy += (w * w * (t.y - cam.y) - 2 * w * cam.vy) * h; cam.y += cam.vy * h;
  }
  applyCamera(false);
}

/* ---------- çizim ---------- */
let raf = 0, last = 0, ema = 16.7, slow = 0, frames = 0, fpsT = 0;
function loop(now) {
  raf = requestAnimationFrame(loop);
  if (document.hidden || !A || !A.ctx || !document.body.contains(A.canvas)) { last = now; return; }
  let dt = (now - last) / 1000; last = now; dt = Math.min(dt, .05);
  ema += ((dt * 1000) - ema) * .05;
  frames++; if (now - fpsT > 1000) { FX.fps = frames * 1000 / (now - fpsT); frames = 0; fpsT = now; }
  if (ema > 27) { if (++slow > 150 && FX.level > 0) { FX.level--; slow = 0; ema = 16.7; resize(); if (document.body) document.body.dataset.fxlevel = FX.level; } } else slow = Math.max(0, slow - 1);
  stepCamera(dt);
  draw(now / 1000, dt);
}
function dot(ctx, c, x, y, size, a) {
  if (a <= .004) return;
  ctx.globalAlpha = a > 1 ? 1 : a;
  ctx.drawImage(sprite(c), x - size, y - size, size * 2, size * 2);
}
function pathZone(ctx, z) { ctx.beginPath(); z.P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); }
function draw(t, dt) {
  const { ctx, W, H } = A; if (!W) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
  ctx.setTransform(W / A.vb[0], 0, 0, H / A.vb[1], 0, 0);
  ctx.globalCompositeOperation = 'source-over';

  /* bölgeler: hover / seçili — yalnız sakin, nefes alan kontur (titreyen nokta yok) */
  for (const id in A.zones) {
    const z = A.zones[id];
    const th = id === hoverId ? 1 : 0, ts = id === focusId ? 1 : 0;
    z.hA += (th - z.hA) * (1 - Math.exp(-dt * (th ? 7 : 4)));
    z.sA += (ts - z.sA) * (1 - Math.exp(-dt * 2.6));
    if (z.hA > .01 || z.sA > .01) {
      const breath = z.sA > .01 ? .5 + .5 * Math.sin(t * 0.85) : 1;   /* ~7.4 sn periyot, yavaş */
      const a = Math.max(z.hA * .42, z.sA * (.55 + .22 * breath));
      pathZone(ctx, z); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const gcol = z.sA > .2 ? '201,184,152' : '198,196,190';
      ctx.strokeStyle = `rgba(${gcol},${(a * .16).toFixed(3)})`; ctx.lineWidth = 7; ctx.stroke();
      ctx.strokeStyle = `rgba(${gcol},${(a * .42).toFixed(3)})`; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.strokeStyle = `rgba(232,224,208,${(a * .7).toFixed(3)})`; ctx.lineWidth = 0.85; ctx.stroke();
    }
  }

  /* Dalga: düzenli ızgara noktaları, ince eşmerkezli cephe, yumuşak yükseliş ve sönüş.
     Serbest saçılan halka, kıvılcım, titreme yok. */
  ctx.globalCompositeOperation = 'lighter';
  /* İnce eşmerkezli cephe: yalnız dalga bandındaki düzenli noktalar parlar, sonra söner. */
  const SPEED = 72, BAND = 11, DOT = 2.15, LIFE = 3.6;
  for (let wi = waves.length - 1; wi >= 0; wi--) {
    const w = waves[wi], age = t - w.t0;
    if (age < 0) continue;
    if (age > LIFE) { waves.splice(wi, 1); continue; }
    const z = A.zones[w.id]; if (!z) continue;
    const lat = lattice(z);
    const r = age * SPEED;
    const env = Math.min(1, age * 3.2) * (1 - Math.pow(age / LIFE, 1.4)); /* yumuşak giriş-çıkış */
    for (let i = 0; i < lat.length; i++) {
      const d = lat[i], dist = d.d - r;          /* <0: cephe geçti */
      if (dist > BAND * 2.2) continue;           /* henüz ulaşmadı */
      const ahead = dist > 0 ? Math.exp(-0.5 * (dist / BAND) * (dist / BAND)) : 0;
      const behind = dist <= 0 ? Math.exp(dist / 9) : 0;   /* kısa kuyruk: ince cephe */
      const b = (ahead * 1.0 + behind * 0.22) * env * w.str;
      if (b < .03) continue;
      dot(ctx, d.c ? SILVER : CHAMP, d.x, d.y, DOT, Math.min(0.9, b * 0.88));
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
window.ECEFX = FX;
})();
