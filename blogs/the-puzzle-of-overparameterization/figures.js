/* ==========================================================================
   The Puzzle of Overparameterization: figures and interactive labs.
   One Reel engine drives every animated figure (Previous / Play-Pause / Next,
   0.5x-1x-2x, a stage counter, autoplay only while on screen, a gentle resume
   after manual stepping, prefers-reduced-motion honoured). Each stage is a
   complete, settled frame; between stages the figure sweeps through the
   computed in-between frames during the last 30% of the stage.
   Colours are --fx-* custom properties written into inline styles, so the
   figures re-theme live with the site toggle. Narrow layouts below 600px.
   Every curve is computed in the browser from the small models below.
   ========================================================================== */
(() => {
  "use strict";
  const REDUCE = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const easeIO = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (t * 6 - 15) + 10));
  const seg = (u, a, b) => ease(clamp((u - a) / (b - a), 0, 1));
  const S = (f, a, b) => clamp((f - a) / (b - a), 0, 1);
  const E = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const R = n => Math.round(n * 100) / 100;

  /* ---------- theme-aware palette ---------- */
  const V = n => "var(--fx-" + n + ")";
  const C = {
    ink: V("txt"), dim: V("dim"), faint: V("faint"), axis: V("axis"), grid: V("grid"), track: V("track"), off: V("empty"),
    green: V("mint"), blue: V("sky"), amber: V("amber"), pink: V("rose"), purple: V("violet"), teal: V("teal")
  };
  const HUES = [C.green, C.blue, C.amber, C.purple, C.teal, C.pink];
  const SANS = "Geist, sans-serif", MONO = "Geist Mono, monospace";

  /* ---------- SVG string helpers (paint goes through style so var() resolves) ---------- */
  const paint = (fill, stroke, fo) => {
    let s = "";
    if (fill) s += "fill:" + fill + ";";
    if (stroke) s += "stroke:" + stroke + ";";
    if (fo != null) s += "fill-opacity:" + fo + ";";
    return ' style="' + s + '"';
  };
  const opa = o => (o.op != null ? ' opacity="' + R(o.op) + '"' : "") + (o.dash ? ' stroke-dasharray="' + o.dash + '"' : "");
  function rc(x, y, w, h, fill, o) {
    o = o || {};
    return '<rect x="' + R(x) + '" y="' + R(y) + '" width="' + R(Math.max(0, w)) + '" height="' + R(Math.max(0, h)) + '"' +
      (o.rx ? ' rx="' + o.rx + '"' : "") + ' stroke-width="' + (o.sw || 1) + '"' + opa(o) + paint(fill || "none", o.stroke || "none", o.fo) + "/>";
  }
  /* text: o = { s size, c colour, w weight, a anchor, m mono, op } */
  function tx(x, y, s, o) {
    o = o || {};
    return '<text x="' + R(x) + '" y="' + R(y) + '" font-family="' + (o.m ? MONO : SANS) + '" font-size="' + (o.s || 11.5) +
      '" font-weight="' + (o.w || 400) + '" text-anchor="' + (o.a || "start") + '"' + opa(o) +
      (o.halo ? ' style="fill:' + (o.c || C.dim) + ';stroke:var(--pm-bg, #fff);stroke-width:4px;stroke-linejoin:round;paint-order:stroke"' : paint(o.c || C.dim)) + ">" + s + "</text>";
  }
  /* wrapped text: returns [svg, lines used] */
  function wrap(x, y, s, maxW, o) {
    o = o || {};
    const size = o.s || 11.5, per = size * (o.m ? 0.6 : 0.53), lh = o.lh || Math.round(size * 1.4);
    const words = String(s).split(" "), out = []; let cur = "";
    const plain = t => t.replace(/<[^>]+>/g, "").replace(/&[a-z#0-9]+;/g, "x");
    words.forEach(w => { const t = cur ? cur + " " + w : w; if (cur && plain(t).length * per > maxW) { out.push(cur); cur = w; } else cur = t; });
    if (cur) out.push(cur);
    return [out.map((l, i) => tx(x, y + i * lh, l, o)).join(""), out.length];
  }
  function ln(x1, y1, x2, y2, c, w, o) {
    o = o || {};
    return '<line x1="' + R(x1) + '" y1="' + R(y1) + '" x2="' + R(x2) + '" y2="' + R(y2) + '" stroke-width="' + (w || 1) + '"' +
      (o.cap ? ' stroke-linecap="' + o.cap + '"' : "") + opa(o) + paint(null, c || C.axis) + "/>";
  }
  function pth(d, c, w, fill, o) {
    o = o || {};
    return '<path d="' + d + '" stroke-width="' + (w || 1) + '" stroke-linejoin="round"' + opa(o) + paint(fill || "none", c || "none", o.fo) + "/>";
  }
  function cir(x, y, r, fill, o) {
    o = o || {};
    return '<circle cx="' + R(x) + '" cy="' + R(y) + '" r="' + R(r) + '" stroke-width="' + (o.sw || 1) + '"' + opa(o) + paint(fill || "none", o.stroke || "none") + "/>";
  }
  function pl(pts, c, w, o) {
    if (!pts.length) return "";
    let d = "";
    for (let i = 0; i < pts.length; i++) d += (i ? " L" : "M") + R(pts[i][0]) + " " + R(pts[i][1]);
    return pth(d, c, w, "none", o);
  }
  /* a labelled bar: label above left, value above right */
  function meter(x, y, w, h, frac, col, label, value, s) {
    s = s || 11.5;
    let g = rc(x, y, w, h, C.track);
    g += rc(x, y, w * clamp(frac, 0, 1), h, col);
    if (label) g += tx(x, y - 7, label, { s, c: C.faint });
    if (value) g += tx(x + w, y - 7, value, { s, c: col, a: "end", w: 600, m: true });
    return g;
  }
  /* readouts: items [label, value, colour, size?, weight?]; laid out in a grid of `cols` */
  function rd(items, x, y, w, cols, o) {
    o = o || {};
    const cw = w / cols, rh = o.rh || 46, ls = o.ls || 11.5;
    let g = "";
    items.forEach((it, k) => {
      const cx = x + (k % cols) * cw, cy = y + Math.floor(k / cols) * rh;
      g += tx(cx, cy, it[0], { s: ls, c: C.faint });
      g += tx(cx, cy + 21, it[1], { s: it[3] || 15.5, c: it[2] || C.ink, w: 600, m: true });
    });
    return g;
  }
  /* left and bottom axis lines for a plot box */
  const axes = (x, y, w, h) => ln(x, y, x, y + h, C.axis, 1) + ln(x, y + h, x + w, y + h, C.axis, 1);
  /* a line through (cx, cy) along direction (dx, dy), clipped to a box */
  function lineInBox(cx, cy, dx, dy, b, c, w, o) {
    const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    const tA = Math.abs(dx) > 1e-9 ? Math.min((b.x + b.w - cx) / dx, (b.x - cx) / dx) : -Infinity;
    const tB = Math.abs(dx) > 1e-9 ? Math.max((b.x + b.w - cx) / dx, (b.x - cx) / dx) : Infinity;
    const tC = Math.abs(dy) > 1e-9 ? Math.min((b.y + b.h - cy) / dy, (b.y - cy) / dy) : -Infinity;
    const tD = Math.abs(dy) > 1e-9 ? Math.max((b.y + b.h - cy) / dy, (b.y - cy) / dy) : Infinity;
    const t0 = Math.max(tA, tC), t1 = Math.min(tB, tD);
    if (!(t1 > t0)) return "";
    return ln(cx + dx * t0, cy + dy * t0, cx + dx * t1, cy + dy * t1, c, w, o);
  }
  function fmt(v, k) {
    if (!isFinite(v)) return "inf";
    if (v === 0) return "0";
    const a = Math.abs(v);
    if (a >= 1e4 || a < 1e-3) return v.toExponential(k === undefined ? 1 : k);
    return v.toFixed(k === undefined ? 3 : k);
  }
  function si(v) {
    if (Math.abs(v) < 1000 && Number.isInteger(v)) return String(v);
    const u = ["", "K", "M", "B", "T", "P"]; let i = 0;
    while (Math.abs(v) >= 1000 && i < u.length - 1) { v /= 1000; i++; }
    return (v >= 100 ? v.toFixed(0) : v.toFixed(v >= 10 ? 1 : 2)) + u[i];
  }
  const tick = v => (v >= 1 ? String(v) : "0." + String(v).slice(2));

  /* ---------- numerics ---------- */
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function gauss(r) {
    let u = 0, v = 0;
    while (u === 0) u = r();
    while (v === 0) v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  /* Solve A z = b for symmetric positive definite A (Cholesky). */
  function solveSPD(A, b) {
    const n = b.length, L = [];
    let i, j, k, s;
    for (i = 0; i < n; i++) L.push(new Float64Array(n));
    for (i = 0; i < n; i++) for (j = 0; j <= i; j++) {
      s = A[i][j];
      for (k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) L[i][i] = Math.sqrt(Math.max(s, 1e-14)); else L[i][j] = s / L[j][j];
    }
    const y = new Float64Array(n);
    for (i = 0; i < n; i++) { s = b[i]; for (k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; }
    const z = new Float64Array(n);
    for (i = n - 1; i >= 0; i--) { s = y[i]; for (k = i + 1; k < n; k++) s -= L[k][i] * z[k]; z[i] = s / L[i][i]; }
    return z;
  }
  /* Jacobi eigendecomposition of a small symmetric matrix, sorted descending. */
  function jacobi(Ain, sweeps) {
    const n = Ain.length, A = [], Vv = [];
    let i, j, k, p, q;
    for (i = 0; i < n; i++) A.push(Float64Array.from(Ain[i]));
    for (i = 0; i < n; i++) { Vv.push(new Float64Array(n)); Vv[i][i] = 1; }
    for (let sweep = 0; sweep < (sweeps || 14); sweep++) {
      let off = 0;
      for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
      if (off < 1e-22) break;
      for (p = 0; p < n - 1; p++) for (q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-18) continue;
        const theta = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1), s2 = t * c;
        for (k = 0; k < n; k++) { const akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s2 * akq; A[k][q] = s2 * akp + c * akq; }
        for (k = 0; k < n; k++) { const apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s2 * aqk; A[q][k] = s2 * apk + c * aqk; }
        for (k = 0; k < n; k++) { const vkp = Vv[k][p], vkq = Vv[k][q]; Vv[k][p] = c * vkp - s2 * vkq; Vv[k][q] = s2 * vkp + c * vkq; }
      }
    }
    const val = [], vec = [];
    for (i = 0; i < n; i++) { val.push(A[i][i]); const col = new Float64Array(n); for (k = 0; k < n; k++) col[k] = Vv[k][i]; vec.push(col); }
    const order = val.map((v, ix) => ix).sort((a, b) => val[b] - val[a]);
    return { val: order.map(ix => val[ix]), vec: order.map(ix => vec[ix]) };
  }
  const nearest = (arr, key, target) => { let b = 0; arr.forEach((r, i) => { if (Math.abs(key(r) - target) < Math.abs(key(arr[b]) - target)) b = i; }); return b; };

  /* ==========================================================================
     Reel engine.
     spec = { frames, keys: [frame per stage], labels: [stage labels], dwell,
              size: N => [W, H], draw: (f, N) => svg children, note: i => html }
     ========================================================================== */
  const reels = [];
  class Reel {
    constructor(host, spec) {
      this.host = host; this.spec = spec; this.n = spec.keys.length;
      this.dwell = spec.dwell || 4200; this.phase = 0; this.speed = 1;
      this.wantPlay = !REDUCE; this.onScreen = false; this.tween = null; this.resumeAt = 0;
      this.lastTxt = ""; this.lastW = 0; this.cache = new Map(); this.keyA = ""; this.keyB = ""; this.noteOn = -1;
      this.stageEl = host.querySelector(".animation-stage");
      this.stageEl.style.position = "relative";
      this.A = document.createElement("div"); this.B = document.createElement("div");
      this.B.style.cssText = "position:absolute;left:0;top:0;width:100%;pointer-events:none;opacity:0";
      this.A.setAttribute("role", "img"); this.A.setAttribute("aria-label", host.getAttribute("aria-label") || "");
      this.B.setAttribute("aria-hidden", "true");
      this.stageEl.appendChild(this.A); this.stageEl.appendChild(this.B);
      this.notes = document.createElement("div"); this.notes.className = "fig-notes"; this.notes.setAttribute("aria-live", "polite");
      this.stageEl.insertAdjacentElement("afterend", this.notes);
      for (let i = 0; i < this.n; i++) { const p = document.createElement("p"); p.innerHTML = spec.note(i); this.notes.appendChild(p); }
      this.layout();
      this.buildControls();
      this.render();
      new ResizeObserver(() => { if (this.layout()) this.render(); }).observe(this.stageEl);
      io.observe(host);
      reels.push(this);
    }
    layout() {
      const w = this.stageEl.clientWidth || 900;
      if (Math.abs(w - this.lastW) < 0.5) return false;
      this.lastW = w;
      const N = w < 600;
      if (N !== this.narrow) { this.narrow = N; this.flush(); }
      return true;
    }
    flush() { this.cache.clear(); this.keyA = this.keyB = ""; }
    svg(f) {
      const key = f + "|" + (this.narrow ? 1 : 0);
      if (!this.cache.has(key)) {
        const sz = this.spec.size(this.narrow);
        this.cache.set(key, '<svg viewBox="0 0 ' + sz[0] + " " + sz[1] + '" xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:auto;overflow:visible">' +
          this.spec.draw(f, this.narrow) + "</svg>");
      }
      return [key, this.cache.get(key)];
    }
    buildControls() {
      const bar = document.createElement("div");
      bar.className = "animation-controls"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Animation controls");
      const mk = (label, attrs) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; for (const k in attrs) b.setAttribute(k, attrs[k]); bar.appendChild(b); return b; };
      this.prevBtn = mk("Previous", { "data-action": "previous", "aria-label": "Previous stage" });
      this.playBtn = mk(this.wantPlay ? "Pause" : "Play", { "data-action": "play-pause", "aria-label": this.wantPlay ? "Pause animation" : "Play animation", "aria-pressed": String(this.wantPlay) });
      this.nextBtn = mk("Next", { "data-action": "next", "aria-label": "Next stage" });
      this.speedBtns = [0.5, 1, 2].map(s => mk(s + "x", { "data-speed": String(s), "aria-label": "Play at " + s + " times speed", "aria-pressed": String(s === 1) }));
      this.status = document.createElement("span"); this.status.className = "animation-status"; this.status.setAttribute("aria-live", "polite");
      bar.appendChild(this.status);
      this.prevBtn.onclick = () => this.step(-1);
      this.nextBtn.onclick = () => this.step(1);
      this.playBtn.onclick = () => this.setPlay(!this.wantPlay);
      this.speedBtns.forEach(b => b.onclick = () => { this.speed = parseFloat(b.dataset.speed); this.speedBtns.forEach(o => o.setAttribute("aria-pressed", String(o === b))); });
      this.notes.insertAdjacentElement("afterend", bar);
    }
    setPlay(v) {
      this.wantPlay = v; this.resumeAt = 0;
      this.playBtn.textContent = v ? "Pause" : "Play";
      this.playBtn.setAttribute("aria-pressed", String(v));
      this.playBtn.setAttribute("aria-label", v ? "Pause animation" : "Play animation");
    }
    step(dir) {
      const was = this.wantPlay; this.setPlay(false);
      if (was) this.resumeAt = performance.now() + 14000;
      const cur = this.phase, target = dir > 0 ? Math.floor(cur + 1e-6) + 1 : Math.ceil(cur - 1e-6) - 1;
      if (REDUCE) { this.phase = ((target % this.n) + this.n) % this.n; this.tween = null; this.render(); }
      else this.tween = { from: cur, to: target, t: 0, dur: 620 };
    }
    advance(dt) {
      if (this.tween) {
        this.tween.t += dt;
        const k = easeIO(clamp(this.tween.t / this.tween.dur, 0, 1));
        this.phase = lerp(this.tween.from, this.tween.to, k);
        if (k >= 1) { this.phase = ((this.tween.to % this.n) + this.n) % this.n; this.tween = null; }
        this.render(); return;
      }
      if (!(this.wantPlay && this.onScreen)) { if (this.resumeAt && performance.now() > this.resumeAt) this.setPlay(true); return; }
      this.phase += (dt / this.dwell) * this.speed;
      while (this.phase >= this.n) this.phase -= this.n;
      this.render();
    }
    render() {
      const p = ((this.phase % this.n) + this.n) % this.n;
      const i = Math.floor(p), u = p - i, j = (i + 1) % this.n, K = this.spec.keys;
      let shown = i;
      if (j > i && !REDUCE) {
        /* sweep through the computed in-between frames at the end of the stage */
        const k = seg(u, 0.7, 1), f = Math.round(lerp(K[i], K[j], k));
        const a = this.svg(f);
        if (a[0] !== this.keyA) { this.A.innerHTML = a[1]; this.keyA = a[0]; }
        if (this.B.style.opacity !== "0") { this.B.style.opacity = "0"; this.A.style.opacity = "1"; }
        if (k > 0.5) shown = j;
      } else {
        /* wrap from the last stage to the first: a short cross-fade */
        const k = REDUCE ? 0 : seg(u, 0.82, 1);
        const a = this.svg(K[i]);
        if (a[0] !== this.keyA) { this.A.innerHTML = a[1]; this.keyA = a[0]; }
        if (k > 0) {
          const b = this.svg(K[j]);
          if (b[0] !== this.keyB) { this.B.innerHTML = b[1]; this.keyB = b[0]; }
          this.B.style.opacity = k.toFixed(3); this.A.style.opacity = (1 - k).toFixed(3);
        } else if (this.B.style.opacity !== "0") { this.B.style.opacity = "0"; this.A.style.opacity = "1"; }
        if (k > 0.5) shown = j;
      }
      if (shown !== this.noteOn) { [...this.notes.children].forEach((el, q) => el.classList.toggle("on", q === shown)); this.noteOn = shown; }
      const lab = this.spec.labels ? this.spec.labels[shown] : "";
      const txt = "Stage " + String(shown + 1).padStart(2, "0") + " / " + this.n + (lab ? " · " + lab : "");
      if (txt !== this.lastTxt) { this.status.textContent = txt; this.lastTxt = txt; }
    }
    rerender() { this.flush(); this.render(); }
  }
  const io = new IntersectionObserver(es => es.forEach(e => {
    const r = reels.find(x => x.host === e.target); if (r) r.onScreen = e.intersectionRatio > 0.25;
  }), { threshold: [0, 0.25, 0.6] });
  let prev = performance.now();
  (function loop(now) { const dt = Math.min(60, now - prev); prev = now; for (const r of reels) r.advance(dt); requestAnimationFrame(loop); })(prev);

  const SPECS = {}, LABS = {}, labRenders = [];

  /* ==========================================================================
     FIG 01: the bias-variance decomposition, computed on 20 redrawn samples
     ========================================================================== */
  const F1 = (() => {
    const N = 14, SIG = 0.24, REPS = 20, DMAX = 12;
    const g = x => Math.sin(2.3 * x) + 0.42 * x * x;
    const grid = []; for (let i = 0; i < 90; i++) grid.push(-1 + 2 * i / 89);
    const sets = [];
    for (let s = 0; s < REPS; s++) {
      const r = rng(101 + s * 7717), xs = [], ys = [];
      for (let k = 0; k < N; k++) { const x = -1 + 2 * (k + 0.5) / N; xs.push(x); ys.push(g(x) + SIG * gauss(r)); }
      sets.push({ x: xs, y: ys });
    }
    function polyfit(d, data) {
      const m = d + 1, A = [], b = new Float64Array(m);
      for (let i = 0; i < m; i++) A.push(new Float64Array(m));
      for (let k = 0; k < data.x.length; k++) {
        const pw = new Float64Array(m); pw[0] = 1;
        for (let i = 1; i < m; i++) pw[i] = pw[i - 1] * data.x[k];
        for (let i = 0; i < m; i++) { b[i] += pw[i] * data.y[k]; for (let j = 0; j < m; j++) A[i][j] += pw[i] * pw[j]; }
      }
      for (let i = 0; i < m; i++) A[i][i] += 1e-9;
      return solveSPD(A, b);
    }
    const evalPoly = (c, x) => { let s = 0; for (let i = c.length - 1; i >= 0; i--) s = s * x + c[i]; return s; };
    const byDeg = [];
    for (let d = 1; d <= DMAX; d++) {
      const curves = [], mean = new Float64Array(grid.length);
      for (let q = 0; q < REPS; q++) {
        const c = polyfit(d, sets[q]);
        const cv = grid.map(x => clamp(evalPoly(c, x), -6, 6));
        curves.push(cv);
        for (let t = 0; t < grid.length; t++) mean[t] += cv[t] / REPS;
      }
      let bias2 = 0, vari = 0;
      for (let t = 0; t < grid.length; t++) {
        bias2 += Math.pow(mean[t] - g(grid[t]), 2) / grid.length;
        for (let q = 0; q < REPS; q++) vari += Math.pow(curves[q][t] - mean[t], 2) / (REPS * grid.length);
      }
      byDeg.push({ d, curves, mean, bias2, vari, total: bias2 + vari + SIG * SIG });
    }
    let best = 0; byDeg.forEach((r, i) => { if (r.total < byDeg[best].total) best = i; });
    return { grid, g, sets, byDeg, SIG, DMAX, REPS, best };
  })();

  SPECS.biasvar = (() => {
    /* frame f: 0 = data only; then 5 sub-frames per degree (1, 2, 3 = more fits, 4 = all 20 + mean) */
    const frames = 1 + F1.DMAX * 4;
    const dOf = f => (f === 0 ? -1 : Math.floor((f - 1) / 4));
    const shownOf = f => (f === 0 ? 0 : Math.round(F1.REPS * (((f - 1) % 4) + 1) / 4));
    const keyOf = d => 1 + (d - 1) * 4 + 3;
    const keys = [0, keyOf(1), keyOf(F1.byDeg[F1.best].d), keyOf(7), keyOf(12)];
    function draw(f, N) {
      const W = N ? 360 : 720;
      const di = dOf(f), shown = shownOf(f), rec = di < 0 ? null : F1.byDeg[di];
      let g = "";
      const P = N ? { x: 14, y: 34, w: 332, h: 170 } : { x: 30, y: 38, w: 330, h: 214 };
      const Q = N ? { x: 50, y: 290, w: 296, h: 150 } : { x: 444, y: 38, w: 246, h: 214 };
      const X = x => P.x + (x + 1.15) / 2.3 * P.w;
      const Y = v => P.y + P.h / 2 - clamp(v, -2.2, 2.2) / 2.2 * (P.h / 2);
      for (let q = -2; q <= 2; q++) g += ln(P.x, Y(q), P.x + P.w, Y(q), C.grid, 1);
      g += ln(X(0), P.y, X(0), P.y + P.h, C.grid, 1);
      g += tx(P.x, P.y - 14, "Fits on 20 redrawn samples", { s: 12.5, c: C.ink, w: 600 });
      if (rec) {
        for (let c = 0; c < shown; c++) g += pl(F1.grid.map((x, ix) => [X(x), Y(rec.curves[c][ix])]), C.blue, 1, { op: 0.3 });
        if (shown >= F1.REPS) g += pl(F1.grid.map((x, ix) => [X(x), Y(rec.mean[ix])]), C.amber, 2.4);
      }
      g += pl(F1.grid.map(x => [X(x), Y(F1.g(x))]), C.ink, 1.6, { dash: "5 4", op: 0.85 });
      for (let i = 0; i < F1.sets[0].x.length; i++) g += cir(X(F1.sets[0].x[i]), Y(F1.sets[0].y[i]), 3, C.dim, { op: 0.9 });
      const ly = P.y + P.h + 22;
      g += tx(P.x, ly, "dashed: truth g(x)", { s: 11.5, c: C.faint });
      g += tx(P.x + (N ? 120 : 128), ly, "blue: 20 fits", { s: 11.5, c: C.blue });
      g += tx(P.x + (N ? 218 : 234), ly, "amber: mean fit", { s: 11.5, c: C.amber });

      /* risk curve */
      const rlo = 0.0004, rhi = 4;
      const CX = d => Q.x + (d - 1) / (F1.DMAX - 1) * Q.w;
      const CY = v => Q.y + Q.h - Math.log(clamp(v, rlo, rhi) / rlo) / Math.log(rhi / rlo) * Q.h;
      g += tx(Q.x - (N ? 36 : 0), Q.y - 14, "Risk over the domain, log scale", { s: 12.5, c: C.ink, w: 600 });
      for (let yv = -3; yv <= 0; yv++) { const lv = Math.pow(10, yv); g += ln(Q.x, CY(lv), Q.x + Q.w, CY(lv), C.grid, 1); g += tx(Q.x - 6, CY(lv) + 4, "1e" + yv, { s: 11, a: "end", c: C.faint, m: true }); }
      g += axes(Q.x, Q.y, Q.w, Q.h);
      g += ln(Q.x, CY(F1.SIG * F1.SIG), Q.x + Q.w, CY(F1.SIG * F1.SIG), C.faint, 1, { dash: "3 3" });
      g += tx(Q.x + Q.w - 4, CY(F1.SIG * F1.SIG) - 6, "irreducible noise", { s: 11, a: "end", c: C.faint });
      const bp = [], vp = [], tp = [];
      for (let k = 0; k <= di; k++) { const r = F1.byDeg[k]; bp.push([CX(r.d), CY(r.bias2)]); vp.push([CX(r.d), CY(r.vari)]); tp.push([CX(r.d), CY(r.total)]); }
      g += pl(bp, C.teal, 1.8) + pl(vp, C.pink, 1.8) + pl(tp, C.green, 2.4);
      if (rec) g += cir(CX(rec.d), CY(rec.total), 4.5, C.green);
      g += tx(Q.x + 8, Q.y + 16, "bias squared", { s: 11.5, c: C.teal });
      g += tx(Q.x + 8, Q.y + 31, "variance", { s: 11.5, c: C.pink });
      g += tx(Q.x + 8, Q.y + 46, "total risk", { s: 11.5, c: C.green });
      g += tx(Q.x, Q.y + Q.h + 17, "1", { s: 11, a: "middle", c: C.faint, m: true });
      g += tx(Q.x + Q.w, Q.y + Q.h + 17, "12", { s: 11, a: "middle", c: C.faint, m: true });
      g += tx(Q.x + Q.w / 2, Q.y + Q.h + 17, "polynomial degree", { s: 11.5, a: "middle", c: C.faint });

      let best = 99, bd = 0;
      for (let b = 0; b <= di; b++) if (F1.byDeg[b].total < best) { best = F1.byDeg[b].total; bd = F1.byDeg[b].d; }
      const items = [
        ["degree", rec ? String(rec.d) : "-", C.ink, 17],
        ["bias squared", rec ? fmt(rec.bias2) : "-", C.teal],
        ["variance", rec ? fmt(rec.vari) : "-", C.pink],
        ["total risk", rec ? fmt(rec.total) : "-", C.green],
        ["best so far", di < 0 ? "-" : "degree " + bd, C.amber]
      ];
      g += N ? rd(items, 14, 488, 332, 3) : rd(items, 30, 304, 660, 5);
      return g;
    }
    const note = i => {
      const r = i === 0 ? null : F1.byDeg[[0, 0, F1.best, 6, 11][i]];
      if (!r) return "Fourteen noisy samples from a fixed smooth function, redrawn twenty times. Nothing has been fitted yet.";
      if (r.d <= 2) return "Degree " + r.d + ". Every fit misses the truth in the same way, so the twenty curves lie almost on top of each other: <b>high bias, low variance</b>.";
      if (r.d <= 5) return "Degree " + r.d + ". The mean fit has caught up with the truth and the spread is still narrow. Total risk is at its lowest here.";
      if (r.d <= 9) return "Degree " + r.d + ". The bias is already gone. Each extra degree of freedom now chases the noise in its own sample.";
      return "Degree " + r.d + " with fourteen points. The fits fan out between the data, and <b>total risk is " + Math.round(r.total / F1.byDeg[F1.best].total) + " times its best value</b>, almost all of it variance.";
    };
    return { frames, keys, labels: ["the data", "degree 1", "degree " + F1.byDeg[F1.best].d, "degree 7", "degree 12"], dwell: 4400, size: N => (N ? [360, 580] : [720, 352]), draw, note };
  })();

  /* ==========================================================================
     FIG 02: turning the label-corruption dial
     ========================================================================== */
  const F2LAB = (() => { const r = rng(4242), a = []; for (let i = 0; i < 100; i++) a.push({ t: Math.floor(r() * 6), rnd: Math.floor(r() * 6), u: r() }); return a; })();
  SPECS.labels = (() => {
    const frames = 41, pc = f => f / 40;
    function draw(f, N) {
      const pcorr = pc(f), W = N ? 360 : 720;
      let g = tx(N ? 14 : 30, 20, "Label corruption: " + Math.round(pcorr * 100) + "%", { s: 13, c: C.ink, w: 600 });
      g += tx(N ? 14 : 690, N ? 40 : 20, "same architecture, optimizer and 100 examples", { s: 11.5, c: C.faint, a: N ? "start" : "end" });
      const gx = N ? 14 : 30, gy = N ? 62 : 46, cs = N ? 15 : 20;
      for (let i = 0; i < 100; i++) {
        const x = gx + (i % 10) * cs, y = gy + Math.floor(i / 10) * cs;
        const flipped = F2LAB[i].u < pcorr, lab = flipped ? F2LAB[i].rnd : F2LAB[i].t;
        g += rc(x, y, cs - 2, cs - 2, HUES[lab], { op: flipped ? 0.95 : 0.4 });
        if (flipped) g += rc(x + 0.5, y + 0.5, cs - 3, cs - 3, "none", { stroke: C.ink, sw: 1.2 });
      }
      const gb = gy + cs * 10;
      g += tx(gx, gb + 18, "faded: true label", { s: 11.5, c: C.faint });
      g += tx(gx, gb + 34, "outlined: randomized", { s: 11.5, c: C.ink });

      /* training curves */
      const T = N ? { x: 186, y: 76, w: 160, h: 124 } : { x: 280, y: 62, w: 200, h: 170 };
      g += tx(T.x, T.y - 12, "Training loss", { s: 12, c: C.ink, w: 600 });
      for (let s = 0; s <= 4; s++) g += ln(T.x, T.y + T.h * s / 4, T.x + T.w, T.y + T.h * s / 4, C.grid, 1);
      g += axes(T.x, T.y, T.w, T.h);
      [0, 0.25, 0.5, 0.75, 1].forEach(pl0 => {
        if (pl0 > pcorr + 0.001) return;
        const slow = 1 + 2.1 * pl0, pts = [];
        for (let k = 0; k <= 60; k++) { const tt = k / 60, loss = Math.exp(-5.2 * tt / slow) * (1 + 0.35 * pl0); pts.push([T.x + tt * T.w, T.y + T.h - (1 - clamp(loss, 0, 1.2) * 0.8) * T.h]); }
        const isCur = Math.abs(pl0 - pcorr) < 0.13;
        g += pl(pts, isCur ? C.pink : C.blue, isCur ? 2.2 : 1.1, isCur ? {} : { op: 0.45 });
      });
      g += tx(T.x, T.y + T.h + 17, "steps", { s: 11.5, c: C.faint });
      g += tx(T.x + T.w, T.y + T.h + 17, N ? "all reach zero" : "every curve reaches zero", { s: 11.5, a: "end", c: C.green });

      /* meters */
      const slowf = 1 + 2.1 * pcorr, terr = 0.06 + 0.84 * pcorr;
      const M = N ? { x: 14, y: 288, w: 332, gap: 60 } : { x: 520, y: 82, w: 170, gap: 64 };
      g += meter(M.x, M.y, M.w, 12, 1, C.green, "final training accuracy", "100%");
      g += tx(M.x, M.y + 28, "unchanged at every level", { s: 11.5, c: C.faint });
      g += meter(M.x, M.y + M.gap, M.w, 12, slowf / 3.5, C.amber, "steps to fit", slowf.toFixed(1) + "x");
      g += tx(M.x, M.y + M.gap + 28, "a constant factor, not a wall", { s: 11.5, c: C.faint });
      g += meter(M.x, M.y + 2 * M.gap, M.w, 12, terr, C.pink, "test error", Math.round(terr * 100) + "%");
      g += tx(M.x, M.y + 2 * M.gap + 28, "climbs to chance", { s: 11.5, c: C.faint });
      const gy2 = N ? 486 : 288;
      g += tx(M.x, gy2, "generalization gap", { s: 11.5, c: C.faint });
      g += tx(M.x, gy2 + 24, Math.round(terr * 100) + " points", { s: 18, c: C.ink, w: 600, m: true });
      return g;
    }
    const keys = [0, 10, 20, 30, 40];
    const note = i => {
      const p = keys[i] / 40, s = (1 + 2.1 * p).toFixed(1);
      if (p < 0.05) return "Clean labels. Training loss goes to zero, test error is 6%, and everything is as it should be.";
      if (p < 0.45) return Math.round(p * 100) + "% of labels randomized. Training loss still reaches zero; it takes " + s + " times as many steps.";
      if (p < 0.95) return "At " + Math.round(p * 100) + "% corruption the model memorizes the random labels outright and still fits the rest. Test error climbs; training error does not.";
      return "Every label random. Training accuracy 100%, test accuracy at chance. <b>Nothing about the model changed</b>, only the labels.";
    };
    return { frames, keys, labels: ["0%", "25%", "50%", "75%", "100%"], dwell: 4000, size: N => (N ? [360, 530] : [720, 330]), draw, note };
  })();

  /* ==========================================================================
     FIG 03: from one solution to a set of them
     ========================================================================== */
  SPECS.solset = (() => {
    const frames = 56;
    const stageOf = f => (f < 14 ? 0 : f < 28 ? 1 : f < 42 ? 2 : 3);
    const names = ["p = 2 &lt; n = 3", "p = 3 = n", "p = 4 &gt; n = 3", "p = 12, far above n = 3"];
    const titles = ["Overdetermined", "Exactly determined", "Underdetermined", "Massively underdetermined"];
    function draw(f, N) {
      const st = stageOf(f);
      let g = tx(N ? 14 : 30, 20, titles[st] + (N ? "" : ":  " + names[st]), { s: 13, c: C.ink, w: 600 });
      if (N) g += tx(14, 40, names[st], { s: 12, c: C.dim, m: true });
      else g += tx(690, 20, "three training points", { s: 11.5, c: C.faint, a: "end" });
      const Lb = N ? { x: 14, y: 72, w: 332, h: 200 } : { x: 30, y: 52, w: 316, h: 228 };
      const Rb = N ? { x: 14, y: 316, w: 332, h: 170 } : { x: 376, y: 52, w: 314, h: 228 };
      g += rc(Lb.x, Lb.y, Lb.w, Lb.h, "none", { stroke: C.grid });
      g += tx(Lb.x + 8, Lb.y + 18, "parameter space", { s: 11.5, c: C.faint });
      const cx = Lb.x + Lb.w / 2, cy = Lb.y + Lb.h / 2 - 6;
      const inner = { x: Lb.x + 4, y: Lb.y + 26, w: Lb.w - 8, h: Lb.h - 66 };
      [0.4, 1.9, 3.3].forEach((a, c) => {
        const off = st === 0 ? (c - 1) * 15 : 0;
        g += lineInBox(cx + off, cy + off * 0.4, Math.cos(a), Math.sin(a) * 0.75, inner, HUES[c], 1.3, { op: 0.8 });
      });
      let n1 = "", n2 = "";
      if (st === 0) {
        g += cir(cx, cy, 5, C.ink);
        g += tx(cx, cy + 24, "least-squares compromise", { s: 11.5, c: C.ink, a: "middle" });
        n2 = "the three constraints do not meet";
      } else if (st === 1) {
        g += cir(cx, cy, 5.5, C.green);
        g += tx(cx, cy + 24, "the unique interpolant", { s: 11.5, c: C.green, a: "middle" });
        n2 = "one solution, no freedom left";
      } else {
        const t = E(S(f, st === 2 ? 28 : 42, st === 2 ? 36 : 50));
        const len = (st === 2 ? 0.26 : 0.4) * Lb.w * t;
        g += ln(cx - len, cy + len * 0.42, cx + len, cy - len * 0.42, C.green, 2.6);
        if (st === 3) for (let b = 1; b <= 3; b++) {
          g += ln(cx - len + b * 9, cy + len * 0.42 + b * 14, cx + len + b * 9, cy - len * 0.42 + b * 14, C.green, 1.1, { op: 0.5 - b * 0.1 });
          g += ln(cx - len - b * 9, cy + len * 0.42 - b * 14, cx + len - b * 9, cy - len * 0.42 - b * 14, C.green, 1.1, { op: 0.5 - b * 0.1 });
        }
        g += cir(cx - 26, cy + 11, 5, C.amber);
        g += cir(cx + 44, cy - 19, 3.6, C.pink);
        g += cir(cx - 66, cy + 28, 3.6, C.pink);
        n1 = "amber: the minimum-norm point on the set";
        n2 = st === 2 ? "a line of exact fits: dimension p - n = 1" : "a 9-dimensional set, every point a perfect fit";
      }
      if (n1) g += tx(Lb.x + 8, Lb.y + Lb.h - 28, n1, { s: 11.5, c: C.amber });
      g += tx(Lb.x + 8, Lb.y + Lb.h - 11, n2, { s: 11.5, c: C.faint });

      /* function space */
      g += rc(Rb.x, Rb.y, Rb.w, Rb.h, "none", { stroke: C.grid });
      g += tx(Rb.x + 8, Rb.y + 18, "the same fits, as functions", { s: 11.5, c: C.faint });
      const px = [0.2, 0.5, 0.8], py = [0.62, 0.34, 0.58];
      const FX = u => Rb.x + 20 + u * (Rb.w - 40), FY = v => Rb.y + 28 + v * (Rb.h - 64);
      const nC = st <= 1 ? 1 : st === 2 ? 3 : 7;
      for (let q = 0; q < nC; q++) {
        const amp = st <= 1 ? 0 : (q - (nC - 1) / 2) * (st === 2 ? 0.11 : 0.085), kw = st === 3 ? 3 : 1, pts = [];
        for (let s = 0; s <= 140; s++) {
          const u = s / 140;
          /* the bump vanishes at the three training inputs, so every curve fits them exactly */
          let v = py[0] + (py[1] - py[0]) * (1 - Math.cos(Math.PI * clamp((u - 0.2) / 0.3, 0, 1))) / 2;
          if (u > 0.5) v = py[1] + (py[2] - py[1]) * (1 - Math.cos(Math.PI * clamp((u - 0.5) / 0.3, 0, 1))) / 2;
          if (u < 0.2) v = py[0] + (u - 0.2) * 0.5;
          if (u > 0.8) v = py[2] + (u - 0.8) * -0.4;
          const bump = st >= 2 && u >= 0.2 && u <= 0.8 ? amp * Math.sin(kw * Math.PI * (u - 0.2) / 0.3) : 0;
          pts.push([FX(u), FY(clamp(v + bump, 0.0, 1.0))]);
        }
        const isMin = q === Math.floor(nC / 2);
        g += pl(pts, st <= 1 ? (st ? C.green : C.ink) : (isMin ? C.amber : C.green), isMin || st <= 1 ? 2.2 : 1.2, isMin || st <= 1 ? {} : { op: 0.45 });
      }
      for (let d = 0; d < 3; d++) g += cir(FX(px[d]), FY(py[d]), 4.5, C.ink);
      g += tx(Rb.x + 8, Rb.y + Rb.h - 11, ["the fit misses every point a little", "hits all three, nothing left over", "identical on the data, different off it", "identical on the data, different off it"][st], { s: 11.5, c: C.faint });

      const items = [["training loss", st === 0 ? "> 0" : "0 for every curve", st === 0 ? C.amber : C.green, 14.5],
                     ["test loss", st <= 1 ? "fixed by the data" : "not fixed by the data", st <= 1 ? C.green : C.pink, 14.5]];
      g += N ? rd(items, 14, 516, 332, 1, { rh: 46 }) : rd(items, 30, 310, 660, 2);
      return g;
    }
    const notes = [
      "Fewer parameters than constraints. There is no exact fit, so least squares returns the single best compromise, and the data pins it down completely.",
      "Exactly as many parameters as points. One function threads all three, and it has no freedom left over.",
      "One extra parameter and the answer becomes a <b>line</b>. Every point on it fits the training data perfectly and disagrees everywhere else.",
      "With p far above n the solutions form a high-dimensional set. Training loss no longer picks one, so <b>something else has to</b>."
    ];
    return { frames, keys: [7, 21, 37, 51], labels: ["p < n", "p = n", "p > n", "p ≫ n"], dwell: 4400, size: N => (N ? [360, 610] : [720, 354]), draw, note: i => notes[i] };
  })();

  /* ==========================================================================
     FIG 04: the complete capacity curve (schematic)
     ========================================================================== */
  SPECS.ddcurve = (() => {
    /* the original schematic, three cubic segments in a 900 x 430 frame */
    const SEGS = [[[125, 120], [185, 155], [230, 275], [300, 265]], [[300, 265], [360, 255], [385, 96], [430, 92]], [[430, 92], [500, 92], [540, 220], [790, 275]]];
    const bez = (s, t) => { const u = 1 - t; return [0, 1].map(k => u * u * u * s[0][k] + 3 * u * u * t * s[1][k] + 3 * u * t * t * s[2][k] + t * t * t * s[3][k]); };
    const PTS = []; SEGS.forEach(s => { for (let i = 0; i <= 60; i++) PTS.push(bez(s, i / 60)); });
    const frames = 21, xmaxOf = f => (f <= 8 ? lerp(392, 452, f / 8) : lerp(452, 790, (f - 8) / 12));
    function draw(f, N) {
      const B = N ? { x: 40, y: 34, w: 304, h: 196 } : { x: 76, y: 34, w: 610, h: 224 };
      const X = x => B.x + (x - 100) / 725 * B.w, Y = y => B.y + (y - 55) / 295 * B.h;
      const xm = xmaxOf(f);
      let g = "";
      g += rc(X(100), B.y, X(430) - X(100), B.h, C.amber, { fo: 0.05 });
      if (xm >= 470) g += rc(X(430), B.y, X(825) - X(430), B.h, C.green, { fo: 0.06 * S(xm, 470, 600) });
      g += axes(B.x, B.y, B.w, B.h);
      g += tx(B.x - 8, B.y + 4, "test", { s: 11.5, c: C.faint, a: "end" });
      g += tx(B.x - 8, B.y + 19, "error", { s: 11.5, c: C.faint, a: "end" });
      g += tx(B.x + B.w, B.y + B.h + 20, "model capacity →", { s: 11.5, c: C.faint, a: "end" });
      g += tx(X(215), B.y + B.h - 12, "classical regime", { s: 12, c: C.amber, a: "middle" });
      g += pl(PTS.filter(p => p[0] <= xm).map(p => [X(p[0]), Y(p[1])]), C.ink, 2.6);
      const tip = PTS.filter(p => p[0] <= xm).pop();
      if (xm < 788) g += cir(X(tip[0]), Y(tip[1]), 3.5, C.ink);
      g += cir(X(300), Y(265), 6, C.amber);
      g += tx(X(300), Y(265) + 24, "classical sweet spot", { s: 11.5, c: C.amber, a: "middle", halo: 1 });
      if (xm >= 430) {
        g += ln(X(430), B.y + 8, X(430), B.y + B.h, C.pink, 1.2, { dash: "6 5" });
        g += cir(X(430), Y(92), 6, C.pink);
        g += tx(X(430) + 12, Y(92) - 8, "conditioning spike", { s: 11.5, c: C.pink });
        g += tx(X(430), B.y + B.h + 20, N ? "p = n" : "interpolation threshold: p = n", { s: 11.5, c: C.pink, a: "middle" });
      }
      if (xm >= 600) {
        g += tx(X(640), B.y + B.h - 12, "modern regime", { s: 12, c: C.green, a: "middle", op: S(xm, 600, 700) });
        if (xm >= 788) g += cir(X(790), Y(275), 6, C.green);
      }
      return g;
    }
    const notes = [
      "The textbook curve. Error falls, reaches a sweet spot, then rises as the model starts to fit noise. Most textbooks stop drawing here.",
      "At the interpolation threshold, where parameters equal samples, the fit is forced through every point and error spikes.",
      "Keep adding capacity and error comes back down, often to below the classical sweet spot. This second descent is the modern regime."
    ];
    return { frames, keys: [0, 8, 20], labels: ["classical", "threshold", "second descent"], dwell: 4400, size: N => (N ? [360, 268] : [720, 290]), draw, note: i => notes[i] };
  })();

  /* ==========================================================================
     The linear model behind Fig 05, 06, 07 and Lab 1.
       x ~ N(0, Sigma), Sigma = diag(1, 1/2, 1/3, ...);  y = <beta*, x> + sigma * eps
       fit the first p coordinates by ridge regression with a tiny lambda;
       excess risk = sum_j Sigma_j (beta_hat_j - beta*_j)^2
     ========================================================================== */
  const LM = (() => {
    const NMAX = 110, PMAX = 420, r = rng(20260904);
    const SPEC = new Float64Array(PMAX);
    for (let j = 0; j < PMAX; j++) SPEC[j] = 1 / (j + 1);
    const Z = [];
    for (let i = 0; i < NMAX; i++) { const row = new Float64Array(PMAX); for (let k = 0; k < PMAX; k++) row[k] = Math.sqrt(SPEC[k]) * gauss(r); Z.push(row); }
    const B = new Float64Array(PMAX); let nrm = 0;
    for (let q = 0; q < PMAX; q++) { B[q] = Math.pow(q + 1, -0.6); nrm += SPEC[q] * B[q] * B[q]; }
    nrm = Math.sqrt(nrm);
    for (let q = 0; q < PMAX; q++) B[q] /= nrm;
    const NOISE = []; for (let m = 0; m < NMAX; m++) NOISE.push(gauss(r));
    function labels(n, sigma) {
      const y = new Float64Array(n);
      for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < PMAX; j++) s += Z[i][j] * B[j]; y[i] = s + sigma * NOISE[i]; }
      return y;
    }
    function fit(n, p, sigma, lambda, y) {
      y = y || labels(n, sigma);
      let beta = new Float64Array(p);
      if (p <= n) {
        const A = [], b = new Float64Array(p);
        for (let i = 0; i < p; i++) A.push(new Float64Array(p));
        for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) { b[j] += Z[i][j] * y[i]; for (let k = 0; k < p; k++) A[j][k] += Z[i][j] * Z[i][k]; }
        for (let i = 0; i < p; i++) A[i][i] += lambda;
        beta = solveSPD(A, b);
      } else {
        const G = [];
        for (let i = 0; i < n; i++) { const g2 = new Float64Array(n); for (let k = 0; k < n; k++) { let s = 0; for (let j = 0; j < p; j++) s += Z[i][j] * Z[k][j]; g2[k] = s + (i === k ? lambda : 0); } G.push(g2); }
        const al = solveSPD(G, y);
        for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) beta[j] += al[i] * Z[i][j];
      }
      return beta;
    }
    function risk(beta) { const p = beta.length; let s = 0; for (let j = 0; j < PMAX; j++) { const bh = j < p ? beta[j] : 0; s += SPEC[j] * (bh - B[j]) * (bh - B[j]); } return s; }
    function trainMSE(beta, n, y) { const p = beta.length; let s = 0; for (let i = 0; i < n; i++) { let f = 0; for (let j = 0; j < p; j++) f += Z[i][j] * beta[j]; s += (f - y[i]) * (f - y[i]); } return s / n; }
    const norm = beta => { let s = 0; for (let j = 0; j < beta.length; j++) s += beta[j] * beta[j]; return Math.sqrt(s); };
    function heldout(beta, n, m) {
      const out = [], p = beta.length;
      for (let i = n; i < Math.min(NMAX, n + m); i++) { let f = 0, t = 0; for (let j = 0; j < PMAX; j++) { t += Z[i][j] * B[j]; if (j < p) f += Z[i][j] * beta[j]; } out.push([t, f]); }
      return out;
    }
    return { NMAX, PMAX, SPEC, Z, B, labels, fit, risk, trainMSE, norm, heldout };
  })();
  function pgrid(pmax, k) { const g = []; for (let i = 0; i <= k; i++) { const v = Math.round(2 * Math.pow(pmax / 2, i / k)); if (!g.length || v > g[g.length - 1]) g.push(v); } return g; }
  const logY = (B, lo, hi) => v => B.y + B.h - (Math.log(clamp(v, lo, hi) / lo) / Math.log(hi / lo)) * B.h;

  /* ==========================================================================
     FIG 05: model-wise double descent
     ========================================================================== */
  const F5 = (() => {
    const n = 40, sigma = 0.45, lambda = 1e-6, y = LM.labels(n, sigma), ps = pgrid(LM.PMAX, 46), rows = [];
    ps.forEach(p => { const beta = LM.fit(n, p, sigma, lambda, y); rows.push({ p, risk: LM.risk(beta), train: LM.trainMSE(beta, n, y), norm: LM.norm(beta), ho: LM.heldout(beta, n, 26) }); });
    let best = 0, bestU = 0;
    rows.forEach((r, i) => { if (r.p < n && r.risk < rows[best].risk) best = i; if (r.p > n && (rows[bestU].p <= n || r.risk < rows[bestU].risk)) bestU = i; });
    return { n, sigma, rows, best, bestU };
  })();
  SPECS.modelwise = (() => {
    const rows = F5.rows, frames = rows.length;
    const keys = [nearest(rows, r => r.p, 6), nearest(rows, r => r.p, 22), nearest(rows, r => r.p, 36), nearest(rows, r => r.p, 40), nearest(rows, r => r.p, 90), rows.length - 1];
    function draw(f, N) {
      const row = rows[f];
      let g = tx(N ? 14 : 30, 20, "Ridgeless least squares, n = 40 samples", { s: 13, c: C.ink, w: 600 });
      g += tx(N ? 14 : 690, N ? 40 : 20, "spectrum 1, 1/2, 1/3, ...; label noise 0.45", { s: 11.5, c: C.faint, a: N ? "start" : "end" });
      const H = N ? { x: 14, y: 64, w: 150, h: 150 } : { x: 30, y: 58, w: 220, h: 200 };
      const lim = 3.2;
      const HX = v => H.x + H.w / 2 + clamp(v, -lim, lim) / lim * (H.w / 2 - 12);
      const HY = v => H.y + H.h / 2 - clamp(v, -lim, lim) / lim * (H.h / 2 - 12);
      g += rc(H.x, H.y, H.w, H.h, "none", { stroke: C.grid });
      g += ln(HX(-lim), HY(-lim), HX(lim), HY(lim), C.axis, 1, { dash: "3 3" });
      row.ho.forEach(([t0, f0]) => {
        const off = Math.abs(f0 - t0) > 1.2;
        g += cir(HX(t0), HY(f0), 3.2, off ? C.pink : C.green, { op: 0.9 });
        if (Math.abs(f0) > lim) g += pth("M" + R(HX(t0) - 4) + " " + R(f0 > 0 ? H.y + 10 : H.y + H.h - 4) + " l8 0 l-4 " + (f0 > 0 ? "-6" : "6") + " z", C.pink, 1, C.pink);
      });
      if (N) {
        g += tx(178, 80, "Held-out points:", { s: 11.5, c: C.ink, w: 600 });
        g += tx(178, 97, "prediction against truth.", { s: 11.5, c: C.faint });
        g += tx(178, 114, "The dashed diagonal", { s: 11.5, c: C.faint });
        g += tx(178, 131, "is a perfect prediction.", { s: 11.5, c: C.faint });
        g += tx(178, 152, "pink: off by more than 1.2", { s: 11.5, c: C.pink });
        g += tx(178, 169, "arrows: off the chart", { s: 11.5, c: C.pink });
      } else {
        g += tx(H.x, H.y + H.h + 18, "held-out predictions against truth;", { s: 11.5, c: C.faint });
        g += tx(H.x, H.y + H.h + 33, "the diagonal is perfect", { s: 11.5, c: C.faint });
      }
      const B = N ? { x: 48, y: 268, w: 298, h: 170 } : { x: 310, y: 58, w: 380, h: 200 };
      const lo = 0.03, hi = 40;
      const CX = p => B.x + Math.log(p / 2) / Math.log(LM.PMAX / 2) * B.w, CY = logY(B, lo, hi);
      if (N) g += tx(14, B.y - 14, "Excess risk, log scale", { s: 12, c: C.ink, w: 600 });
      for (let d = -1; d <= 1; d++) { const lv = Math.pow(10, d); g += ln(B.x, CY(lv), B.x + B.w, CY(lv), C.grid, 1); g += tx(B.x - 6, CY(lv) + 4, tick(lv), { s: 11, a: "end", c: C.faint, m: true }); }
      [2, 10, 40, 100, 300].forEach(pv => { g += ln(CX(pv), B.y, CX(pv), B.y + B.h, C.grid, 1); g += tx(CX(pv), B.y + B.h + 16, String(pv), { s: 11, a: "middle", c: C.faint, m: true }); });
      g += axes(B.x, B.y, B.w, B.h);
      g += ln(CX(F5.n), B.y, CX(F5.n), B.y + B.h, C.pink, 1.2, { dash: "3 3" });
      g += tx(CX(F5.n) + 5, B.y + 14, "p = n", { s: 11.5, c: C.pink });
      const pts = [], trn = [];
      for (let i = 0; i <= f; i++) { pts.push([CX(rows[i].p), CY(rows[i].risk)]); trn.push([CX(rows[i].p), CY(Math.max(rows[i].train, lo))]); }
      g += pl(trn, C.blue, 1.5, { op: 0.7 }) + pl(pts, C.green, 2.4);
      g += cir(CX(row.p), CY(row.risk), 4.5, C.green);
      if (!N) g += tx(B.x + 8, B.y - 10, "Excess risk, log scale", { s: 12, c: C.ink, w: 600 });
      g += tx(B.x + B.w - 6, B.y + 34, "green: test error", { s: 11.5, c: C.green, a: "end", halo: 1 });
      g += tx(B.x + B.w - 6, B.y + 50, "blue: training error", { s: 11.5, c: C.blue, a: "end", halo: 1 });
      g += tx(B.x + B.w, B.y + B.h + 32, "parameters p, log axis", { s: 11.5, a: "end", c: C.faint });
      const items = [["p", String(row.p), C.ink, 17], ["p / n", (row.p / F5.n).toFixed(2), C.dim],
        ["training error", row.train < 1e-8 ? "0" : fmt(row.train), row.train < 1e-8 ? C.green : C.blue],
        ["excess risk", fmt(row.risk), row.risk > 1 ? C.pink : C.green], ["coefficient norm", row.norm.toFixed(1), row.norm > 8 ? C.pink : C.amber]];
      g += N ? rd(items, 14, 494, 332, 3) : rd(items, 30, 318, 660, 5);
      return g;
    }
    const note = i => {
      const row = rows[keys[i]];
      if (row.p < 10) return "p = " + row.p + ". Too few parameters to express the signal; the error is almost all bias.";
      if (row.p < F5.n * 0.7) return "p = " + row.p + ". The classical sweet spot (p = " + rows[F5.best].p + ") is behind us. Training error keeps falling and test error has started to climb.";
      if (row.p < F5.n * 0.98) return "p = " + row.p + ", close to the threshold. The coefficient norm is exploding as the system becomes nearly singular.";
      if (row.p <= F5.n * 1.15) return "<b>p = " + row.p + ", right at n = 40.</b> Just enough freedom to fit every point and none left over. Excess risk is " + fmt(row.risk, 1) + ", about " + Math.round(row.risk / rows[F5.best].risk) + " times the classical best.";
      if (row.p < 140) return "p = " + row.p + ". Past the threshold, the extra directions give the minimum-norm solution somewhere cheap to put the noise, and the norm collapses.";
      return "p = " + row.p + ", more than ten times n. Excess risk is " + fmt(row.risk) + ", against " + fmt(rows[F5.best].risk) + " at the classical sweet spot. <b>The second descent is real, and the minimum-norm choice does the work.</b>";
    };
    return { frames, keys, labels: keys.map(k => "p = " + rows[k].p), dwell: 4200, size: N => (N ? [360, 590] : [720, 364]), draw, note };
  })();

  /* ==========================================================================
     FIG 06: epoch-wise, gradient flow on a fixed model, solved exactly
     ========================================================================== */
  const F6 = (() => {
    const n = 40, p = 44, sigma = 0.45, y = LM.labels(n, sigma), G = [];
    for (let i = 0; i < n; i++) { const row = new Float64Array(n); for (let k = 0; k < n; k++) { let s = 0; for (let j = 0; j < p; j++) s += LM.Z[i][j] * LM.Z[k][j]; row[k] = s; } G.push(row); }
    const ev = jacobi(G, 22);
    const uy = ev.vec.map(v => { let t = 0; for (let m = 0; m < n; m++) t += v[m] * y[m]; return t; });
    const rows = [];
    for (let e = 0; e <= 52; e++) {
      const t = Math.pow(10, -2 + 6 * e / 52), al = new Float64Array(n);
      for (let a = 0; a < n; a++) { const lam = ev.val[a], c = lam > 1e-13 ? (1 - Math.exp(-lam * t)) / lam : t; for (let m = 0; m < n; m++) al[m] += c * uy[a] * ev.vec[a][m]; }
      const beta = new Float64Array(p);
      for (let q = 0; q < n; q++) for (let w = 0; w < p; w++) beta[w] += al[q] * LM.Z[q][w];
      let learned = 0; for (let z = 0; z < n; z++) if (ev.val[z] * t > 1) learned++;
      rows.push({ t, risk: LM.risk(beta), train: LM.trainMSE(beta, n, y), norm: LM.norm(beta), learned });
    }
    let best = 0; rows.forEach((r, i) => { if (r.risk < rows[best].risk) best = i; });
    return { n, p, ev, rows, best };
  })();
  SPECS.epochwise = (() => {
    const rows = F6.rows, frames = rows.length;
    const keys = [nearest(rows, r => Math.log10(r.t), Math.log10(0.05)), F6.best, nearest(rows, r => Math.log10(r.t), 1), nearest(rows, r => Math.log10(r.t), 3), rows.length - 1];
    function draw(f, N) {
      const row = rows[f];
      let g = tx(N ? 14 : 30, 20, "Gradient flow on a fixed model, n = 40, p = 44", { s: 13, c: C.ink, w: 600 });
      g += tx(N ? 14 : 690, N ? 40 : 20, "only the number of steps changes", { s: 11.5, c: C.faint, a: N ? "start" : "end" });
      /* eigenvalue ladder */
      if (N) {
        const bx = 14, base = 160, cw = 332 / F6.n;
        g += tx(14, 66, "The 40 directions, by eigenvalue", { s: 12, c: C.ink, w: 600 });
        for (let d = 0; d < F6.n; d++) {
          const frac = clamp((Math.log(F6.ev.val[d]) + 6) / 10, 0.04, 1), lit = F6.ev.val[d] * row.t > 1;
          g += rc(bx + d * cw + 1, base - frac * 80, cw - 2, frac * 80, lit ? (d > F6.n - 8 ? C.pink : C.green) : C.off);
        }
        g += tx(14, base + 18, "lit: already fitted", { s: 11.5, c: C.green });
        g += tx(346, base + 18, "pink: small, noisy", { s: 11.5, c: C.pink, a: "end" });
      } else {
        const L = { x: 30, y: 58, w: 190, h: 200 };
        g += tx(L.x, L.y - 6, "Directions, by eigenvalue", { s: 12, c: C.ink, w: 600 });
        for (let d = 0; d < F6.n; d++) {
          const yy = L.y + 8 + d * (L.h - 56) / F6.n, frac = clamp((Math.log(F6.ev.val[d]) + 6) / 10, 0.02, 1), lit = F6.ev.val[d] * row.t > 1;
          g += rc(L.x, yy, (L.w - 10) * frac, 3, lit ? (d > F6.n - 8 ? C.pink : C.green) : C.off);
        }
        g += tx(L.x, L.y + L.h - 28, "lit: already fitted", { s: 11.5, c: C.green });
        g += tx(L.x, L.y + L.h - 12, "pink: small ones, where noise lives", { s: 11.5, c: C.pink });
      }
      /* curves over log time */
      const B = N ? { x: 48, y: 230, w: 298, h: 160 } : { x: 290, y: 58, w: 400, h: 200 };
      const lo = 0.02, hi = 30, CX = t => B.x + (Math.log10(t) + 2) / 8 * B.w, CY = logY(B, lo, hi);
      g += tx(N ? 14 : B.x, B.y - (N ? 14 : 6), "Test and training error over time", { s: 12, c: C.ink, w: 600 });
      g += rc(CX(1e4), B.y, B.x + B.w - CX(1e4), B.h, C.amber, { fo: 0.07 });
      for (let q = -1; q <= 1; q++) { const lv = Math.pow(10, q); g += ln(B.x, CY(lv), B.x + B.w, CY(lv), C.grid, 1); g += tx(B.x - 6, CY(lv) + 4, tick(lv), { s: 11, a: "end", c: C.faint, m: true }); }
      for (let e = -2; e <= 6; e += 2) { g += ln(CX(Math.pow(10, e)), B.y, CX(Math.pow(10, e)), B.y + B.h, C.grid, 1); g += tx(CX(Math.pow(10, e)), B.y + B.h + 16, "1e" + e, { s: 11, a: "middle", c: C.faint, m: true }); }
      g += axes(B.x, B.y, B.w, B.h);
      const tp = [], rp = [];
      for (let i = 0; i <= f; i++) { rp.push([CX(rows[i].t), CY(rows[i].risk)]); tp.push([CX(rows[i].t), CY(Math.max(rows[i].train, lo))]); }
      g += pl(tp, C.blue, 1.6, { op: 0.75 }) + pl(rp, C.green, 2.4);
      g += cir(CX(row.t), CY(row.risk), 4.5, C.green);
      if (f >= rows.length - 1) {
        const sch = []; for (let s = 0; s <= 16; s++) { const uu = s / 16; sch.push([CX(1e4) + uu * (B.x + B.w - CX(1e4)), CY(7.5 * Math.pow(0.13, uu))]); }
        g += pl(sch, C.amber, 1.8, { dash: "4 3" });
      }
      if (N) g += tx(B.x + B.w - 4, B.y + 16, "?", { s: 13, c: C.amber, a: "end", w: 600 });
      else ["deep nets:", "a reported", "third phase,", "not produced", "by this model"].forEach((s, k) => { g += tx(CX(1e4) + 6, B.y + 16 + k * 15, s, { s: 11, c: k < 3 ? C.amber : C.faint }); });
      g += tx(B.x + 8, B.y + 16, "green: test error", { s: 11.5, c: C.green, halo: 1 });
      g += tx(B.x + 8, B.y + 32, "blue: training error", { s: 11.5, c: C.blue, halo: 1 });
      g += tx(B.x + B.w, B.y + B.h + 32, "time, log axis", { s: 11.5, a: "end", c: C.faint });
      if (N) g += tx(14, B.y + B.h + 50, "shaded: a third phase seen in deep nets, not here", { s: 11.5, c: C.amber });
      const items = [["time", row.t.toExponential(0), C.ink, 16], ["directions fitted", row.learned + " / " + F6.n, row.learned >= F6.n ? C.pink : C.green],
        ["training error", row.train < 1e-8 ? "0" : fmt(row.train), C.blue], ["test error", fmt(row.risk), row.risk > 0.3 ? C.pink : C.green], ["weight norm", row.norm.toFixed(1), C.amber]];
      g += N ? rd(items, 14, 470, 332, 3) : rd(items, 30, 304, 660, 5);
      g += meter(N ? 14 : 30, N ? 586 : 370, N ? 332 : 660, 10, row.learned / F6.n, row.learned >= F6.n ? C.pink : C.green, N ? "effective complexity" : "effective model complexity: directions actually fitted", row.learned + " of 40");
      return g;
    }
    const note = i => {
      const row = rows[keys[i]];
      if (row.t < 0.15) return "The first steps fit only the directions with the largest eigenvalues, which is where the signal is. Test error is already falling fast.";
      if (row.t < 0.7) return "<b>Best test error, " + fmt(row.risk) + "</b>, with only " + row.learned + " of 40 directions fitted. Training error is still well above zero. This is what early stopping buys.";
      if (row.t < 60) return "Now the small-eigenvalue directions are being fitted, and they carry noise rather than signal. Test error climbs while training error keeps falling.";
      if (row.t < 5e3) return "Training error has reached zero. Test error is " + Math.round(row.risk / rows[F6.best].risk) + " times its best. Training time has acted exactly like a capacity dial.";
      return "This exactly solvable model stops here: training time acts like an inverse ridge penalty, so it shows the descent and the rise but not the third phase reported for deep networks. <b>That part is deep-network behaviour this model does not explain.</b>";
    };
    return { frames, keys, labels: keys.map(k => "t = " + rows[k].t.toExponential(0)), dwell: 4200, size: N => (N ? [360, 600] : [720, 384]), draw, note };
  })();

  /* ==========================================================================
     FIG 07: sample-wise non-monotonicity
     ========================================================================== */
  const F7 = (() => {
    const p = 60, sigma = 0.45, lambda = 1e-6, rows = [];
    for (let n = 8; n <= 108; n += 2) { const y = LM.labels(n, sigma), beta = LM.fit(n, p, sigma, lambda, y); rows.push({ n, risk: LM.risk(beta), norm: LM.norm(beta) }); }
    return { p, rows };
  })();
  SPECS.samplewise = (() => {
    const rows = F7.rows, frames = rows.length, base = rows[16].risk;
    const keys = [nearest(rows, r => r.n, 20), nearest(rows, r => r.n, 44), nearest(rows, r => r.n, 60), nearest(rows, r => r.n, 76), nearest(rows, r => r.n, 100)];
    function draw(f, N) {
      const row = rows[f];
      let g = tx(N ? 14 : 30, 20, "Fixed model, p = 60; only the dataset grows", { s: 13, c: C.ink, w: 600 });
      g += tx(N ? 14 : 690, N ? 40 : 20, "the threshold moves towards the model", { s: 11.5, c: C.faint, a: N ? "start" : "end" });
      const B = N ? { x: 48, y: 82, w: 298, h: 180 } : { x: 70, y: 62, w: 620, h: 190 };
      const lo = 0.02, hi = 40, CX = n => B.x + (n - 8) / 100 * B.w, CY = logY(B, lo, hi);
      g += tx(N ? 14 : B.x, B.y - 10, "Excess risk as samples are added, log scale", { s: 12, c: C.ink, w: 600 });
      for (let d = -1; d <= 1; d++) { const lv = Math.pow(10, d); g += ln(B.x, CY(lv), B.x + B.w, CY(lv), C.grid, 1); g += tx(B.x - 6, CY(lv) + 4, tick(lv), { s: 11, a: "end", c: C.faint, m: true }); }
      [20, 40, 60, 80, 100].forEach(nv => { g += ln(CX(nv), B.y, CX(nv), B.y + B.h, C.grid, 1); g += tx(CX(nv), B.y + B.h + 16, String(nv), { s: 11, a: "middle", c: C.faint, m: true }); });
      g += axes(B.x, B.y, B.w, B.h);
      g += ln(CX(F7.p), B.y, CX(F7.p), B.y + B.h, C.pink, 1.2, { dash: "3 3" });
      g += tx(CX(F7.p) + 5, B.y + 14, "n = p = 60", { s: 11.5, c: C.pink });
      const pts = []; for (let i = 0; i <= f; i++) pts.push([CX(rows[i].n), CY(rows[i].risk)]);
      g += pl(pts, C.green, 2.4) + cir(CX(row.n), CY(row.risk), 4.5, C.green);
      g += tx(B.x + B.w, B.y + B.h + 32, "training samples n", { s: 11.5, a: "end", c: C.faint });
      /* regime strip */
      const sy = B.y + B.h + 46, thr = CX(F7.p);
      g += rc(B.x, sy, thr - B.x, 14, C.green, { fo: 0.3 }) + rc(thr, sy, B.x + B.w - thr, 14, C.blue, { fo: 0.25 });
      g += ln(CX(row.n), sy - 5, CX(row.n), sy + 19, C.ink, 1.6);
      if (N) { g += tx(B.x, sy + 32, "p > n: overparameterized", { s: 11.5, c: C.green }); g += tx(B.x + B.w, sy + 48, "n > p: underparameterized", { s: 11.5, c: C.blue, a: "end" }); }
      else { g += tx(B.x, sy + 30, "overparameterized: p > n", { s: 11.5, c: C.green }); g += tx(B.x + B.w, sy + 30, "underparameterized: n > p", { s: 11.5, c: C.blue, a: "end" }); }
      const rel = row.risk / base;
      const items = [["n", String(row.n), C.ink, 17], ["n / p", (row.n / F7.p).toFixed(2), C.dim], ["excess risk", fmt(row.risk), row.risk > 1 ? C.pink : C.green],
        ["vs n = 40", rel >= 1 ? rel.toFixed(1) + "x worse" : (1 / rel).toFixed(1) + "x better", rel >= 1 ? C.pink : C.green], ["coefficient norm", row.norm.toFixed(1), C.amber]];
      g += N ? rd(items, 14, 400, 332, 3) : rd(items, 30, 352, 660, 5);
      return g;
    }
    const note = i => {
      const row = rows[keys[i]];
      if (row.n < 30) return "n = " + row.n + ". Far more parameters than samples, and the minimum-norm solution is doing fine.";
      if (row.n < 54) return "n = " + row.n + ". Adding data has moved the threshold towards the model, and risk is rising. <b>More data is making this worse.</b>";
      if (row.n <= 66) return "n = " + row.n + ", right at the cliff. Excess risk is " + fmt(row.risk, 1) + ". Every extra sample here costs accuracy.";
      if (row.n < 88) return "n = " + row.n + ". Past the threshold and back in the classical regime, where data helps again.";
      return "n = " + row.n + ". Now clearly overdetermined, and the estimator behaves like an ordinary textbook regression.";
    };
    return { frames, keys, labels: keys.map(k => "n = " + rows[k].n), dwell: 4200, size: N => (N ? [360, 490] : [720, 398]), draw, note };
  })();

  /* ==========================================================================
     FIG 08: benign overfitting, where the absorbed noise goes
     ========================================================================== */
  const F8 = (() => {
    const NMAX = 40, PMAX = 460, HEAD = 6, TAIL = 0.05, n = 30, sigma = 0.4, r = rng(777);
    const SPEC = new Float64Array(PMAX); for (let j = 0; j < PMAX; j++) SPEC[j] = j < HEAD ? 1 : TAIL;
    const Z = []; for (let i = 0; i < NMAX; i++) { const row = new Float64Array(PMAX); for (let k = 0; k < PMAX; k++) row[k] = Math.sqrt(SPEC[k]) * gauss(r); Z.push(row); }
    const B = new Float64Array(PMAX), base = [1, -0.8, 0.6, -0.45, 0.35, -0.25]; let nn = 0;
    for (let q = 0; q < HEAD; q++) { B[q] = base[q]; nn += SPEC[q] * B[q] * B[q]; }
    nn = Math.sqrt(nn); for (let q = 0; q < HEAD; q++) B[q] /= nn;
    const NZ = []; for (let m = 0; m < NMAX; m++) NZ.push(gauss(r));
    const y = new Float64Array(n); for (let a = 0; a < n; a++) { let s = 0; for (let b = 0; b < PMAX; b++) s += Z[a][b] * B[b]; y[a] = s + sigma * NZ[a]; }
    const ps = [], rows = [];
    for (let e = 0; e <= 44; e++) { const v = Math.round(31 * Math.pow(PMAX / 31, e / 44)); if (!ps.length || v > ps[ps.length - 1]) ps.push(v); }
    ps.forEach(p => {
      const G = [];
      for (let i = 0; i < n; i++) { const g2 = new Float64Array(n); for (let k = 0; k < n; k++) { let s = 0; for (let j = 0; j < p; j++) s += Z[i][j] * Z[k][j]; g2[k] = s + (i === k ? 1e-9 : 0); } G.push(g2); }
      const al = solveSPD(G, y), beta = new Float64Array(p);
      for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) beta[j] += al[i] * Z[i][j];
      let head = 0, tail = 0, tmax = 0;
      for (let j = 0; j < PMAX; j++) { const bh = j < p ? beta[j] : 0, err = SPEC[j] * (bh - B[j]) * (bh - B[j]); if (j < HEAD) head += err; else { tail += err; tmax = Math.max(tmax, Math.abs(bh)); } }
      rows.push({ p, head, tail, risk: head + tail, tmax, coef: Array.prototype.slice.call(beta.slice(0, Math.min(p, 60))) });
    });
    return { HEAD, n, rows, B, PMAX };
  })();
  SPECS.benign = (() => {
    const rows = F8.rows, frames = rows.length;
    const keys = [0, nearest(rows, r => r.p, 50), nearest(rows, r => r.p, 120), rows.length - 1];
    function draw(f, N) {
      const row = rows[f];
      let g = tx(N ? 14 : 30, 20, "Minimum-norm interpolation, n = 30 noisy points", { s: 13, c: C.ink, w: 600 });
      g += tx(N ? 14 : 690, N ? 40 : 20, "6 signal directions (variance 1), flat tail (0.05)", { s: 11.5, c: C.faint, a: N ? "start" : "end" });
      const Bx = N ? { x: 14, y: 76, w: 332, h: 116 } : { x: 30, y: 62, w: 660, h: 124 };
      const cw = Bx.w / 60, mid = Bx.y + Bx.h * 0.55;
      const bar = v => Math.pow(clamp(Math.abs(v), 0, 3) / 3, 0.4) * (Bx.h * 0.42);
      for (let j = 0; j < row.coef.length; j++) {
        const v = row.coef[j], h = bar(v);
        g += rc(Bx.x + j * cw + (N ? 0.6 : 1), v >= 0 ? mid - h : mid, cw - (N ? 1.2 : 2), h, j < F8.HEAD ? C.green : C.amber, { op: 0.92 });
        if (j < F8.HEAD) { const ty = mid - Math.sign(F8.B[j]) * bar(F8.B[j]); g += ln(Bx.x + j * cw, ty, Bx.x + (j + 1) * cw, ty, C.ink, 2); }
      }
      g += ln(Bx.x, mid, Bx.x + Bx.w, mid, C.axis, 1);
      g += ln(Bx.x + F8.HEAD * cw, Bx.y, Bx.x + F8.HEAD * cw, Bx.y + Bx.h, C.axis, 1, { dash: "3 3" });
      g += tx(Bx.x, Bx.y - 2, "signal", { s: 11.5, c: C.green });
      g += tx(Bx.x + F8.HEAD * cw + 8, Bx.y - 2, (N ? "tail coefficients, first " : "fitted tail coefficients, first ") + Math.min(54, row.p - F8.HEAD) + " of " + (row.p - F8.HEAD), { s: 11.5, c: C.amber });
      if (!N) g += tx(Bx.x + Bx.w, Bx.y - 2, "ticks: the true signal", { s: 11.5, c: C.ink, a: "end" });
      else g += tx(Bx.x, Bx.y + Bx.h + 16, "ticks: the true signal", { s: 11.5, c: C.ink });
      /* risk split */
      const B = N ? { x: 48, y: 240, w: 298, h: 120 } : { x: 70, y: 226, w: 360, h: 112 };
      const lo = 0.01, hi = 40, CX = p => B.x + Math.log(p / 31) / Math.log(F8.PMAX / 31) * B.w, CY = logY(B, lo, hi);
      g += tx(N ? 14 : 30, B.y - 10, "Excess risk, split; log scale", { s: 12, c: C.ink, w: 600 });
      for (let d = -1; d <= 1; d++) { const lv = Math.pow(10, d); g += ln(B.x, CY(lv), B.x + B.w, CY(lv), C.grid, 1); g += tx(B.x - 6, CY(lv) + 4, tick(lv), { s: 11, a: "end", c: C.faint, m: true }); }
      g += axes(B.x, B.y, B.w, B.h);
      const tp = [], hp = [], ap = [];
      for (let i = 0; i <= f; i++) { const r = rows[i]; tp.push([CX(r.p), CY(r.tail)]); hp.push([CX(r.p), CY(r.head)]); ap.push([CX(r.p), CY(r.risk)]); }
      g += pl(tp, C.amber, 1.7) + pl(hp, C.teal, 1.7) + pl(ap, C.green, 2.4) + cir(CX(row.p), CY(row.risk), 4.5, C.green);
      g += tx(B.x + B.w - 4, B.y + 14, "green: total", { s: 11.5, c: C.green, a: "end" });
      g += tx(B.x + B.w - 4, B.y + 29, "amber: absorbed noise", { s: 11.5, c: C.amber, a: "end" });
      g += tx(B.x + B.w - 4, B.y + 44, "teal: signal error", { s: 11.5, c: C.teal, a: "end" });
      g += tx(B.x + B.w, B.y + B.h + 18, "total dimension p, log axis", { s: 11.5, a: "end", c: C.faint });
      const items = [["p", String(row.p), C.ink, 17], ["largest tail coefficient", row.tmax.toFixed(3), C.amber], ["risk from absorbed noise", fmt(row.tail), C.amber], ["training error", "0, always", C.green]];
      g += N ? rd(items, 14, 412, 332, 2, { rh: 48 }) : rd(items, 470, 236, 220, 1, { rh: 44 });
      return g;
    }
    const note = i => {
      const row = rows[keys[i]];
      if (row.p < 36) return "p = " + row.p + ", barely above n. There is almost nowhere to put the noise, so it lands on a few coordinates with huge weights. Excess risk " + fmt(row.risk, 1) + ".";
      if (row.p < 80) return "p = " + row.p + ". More tail directions, so each one absorbs a smaller share. The largest tail coefficient has fallen to " + row.tmax.toFixed(2) + ".";
      if (row.p < 200) return "p = " + row.p + ". <b>The noise costs " + fmt(row.tail) + ", down from " + fmt(rows[0].tail, 1) + "</b>, while the training points are still fitted exactly. This is benign overfitting.";
      return "p = " + row.p + ". The teal curve turns up: too much tail variance starts to dilute the signal directions too. The condition is a <b>range</b>, not a direction.";
    };
    return { frames, keys, labels: keys.map(k => "p = " + rows[k].p), dwell: 4400, size: N => (N ? [360, 512] : [720, 400]), draw, note };
  })();

  /* ==========================================================================
     Separable 2-D logistic regression, run for real (Fig 09 and Lab 2)
     ========================================================================== */
  function makeData(seed) {
    /* One class written as y_i * x_i, so a valid separator has <w, z_i> > 0.
       Informative along the first coordinate, weakly offset along the second,
       so the separators that different procedures select actually differ. */
    const r = rng(seed * 9176 + 13), z = [];
    for (let i = 0; i < 12; i++) { let a = 1.0 + gauss(r) * 0.55; const b = 0.35 + gauss(r) * 0.2; if (a < 0.35) a = 0.35 + Math.abs(gauss(r)) * 0.1; z.push([a, b]); }
    return z;
  }
  function maxMargin(z) {
    let best = -1, bang = 0;
    for (let a = 0; a < 3600; a++) {
      const th = a * Math.PI * 2 / 3600, u = [Math.cos(th), Math.sin(th)];
      let m = Infinity; for (let i = 0; i < z.length; i++) m = Math.min(m, u[0] * z[i][0] + u[1] * z[i][1]);
      if (m > best) { best = m; bang = th; }
    }
    return { ang: bang, margin: best };
  }
  function marginOf(w, z) { const den = Math.hypot(w[0], w[1]); if (den < 1e-12) return 0; let m = Infinity; for (let i = 0; i < z.length; i++) m = Math.min(m, (w[0] * z[i][0] + w[1] * z[i][1]) / den); return m; }
  function runDescent(z, snaps, eta, wd) {
    const w = [0, 0], out = [], total = snaps[snaps.length - 1]; let next = 0;
    for (let t = 1; t <= total; t++) {
      let g0 = 0, g1 = 0;
      for (let i = 0; i < z.length; i++) { const m = w[0] * z[i][0] + w[1] * z[i][1], s = 1 / (1 + Math.exp(clamp(m, -60, 60))); g0 += s * z[i][0]; g1 += s * z[i][1]; }
      w[0] += eta * (g0 - wd * w[0]); w[1] += eta * (g1 - wd * w[1]);
      while (next < snaps.length && t === snaps[next]) { out.push([w[0], w[1]]); next++; }
    }
    return out;
  }
  const SNAPS = (() => { const a = []; let last = 0; for (let i = 0; i <= 53; i++) { const v = Math.round(Math.pow(10, i / 10)); if (v > last) { a.push(v); last = v; } } return a; })();
  const angGap = (a, b) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  /* scatter panel shared by Fig 09 and Lab 2 */
  function scatter(B, z, seps, legend) {
    let maxA = 0.5; z.forEach(p => { maxA = Math.max(maxA, Math.abs(p[0]), Math.abs(p[1])); });
    const sc = Math.min(B.w / 2 - 14, B.h / 2 - 14) / maxA, cx = B.x + B.w / 2, cy = B.y + B.h / 2;
    const X = a => cx + a * sc, Y = b => cy - b * sc;
    let g = rc(B.x, B.y, B.w, B.h, "none", { stroke: C.grid });
    g += ln(B.x, cy, B.x + B.w, cy, C.grid, 1) + ln(cx, B.y, cx, B.y + B.h, C.grid, 1);
    seps.forEach(s => { if (s.half) [-1, 1].forEach(sg => { g += lineInBox(X(Math.cos(s.ang) * s.half * sg), Y(Math.sin(s.ang) * s.half * sg), -Math.sin(s.ang), -Math.cos(s.ang), B, s.c, 0.9, { op: 0.5 }); });
      g += lineInBox(cx, cy, -Math.sin(s.ang), -Math.cos(s.ang), B, s.c, s.w, s.o); });
    z.forEach(p => { g += cir(X(p[0]), Y(p[1]), 3.8, C.blue, { op: 0.95 }); g += cir(X(-p[0]), Y(-p[1]), 3.8, C.pink, { op: 0.6 }); });
    legend.forEach((l, k) => { g += tx(B.x + 8, B.y + 17 + k * 16, l[0], { s: 11.5, c: l[1], halo: 1 }); });
    return g;
  }
  /* note: in screen space the separator direction perpendicular to w = (cos a, sin a) is (-sin a, -cos a) after flipping y */

  /* ==========================================================================
     FIG 09: implicit bias of gradient descent
     ========================================================================== */
  const F9 = (() => {
    const z = makeData(3), mm = maxMargin(z), traj = runDescent(z, SNAPS, 0.25, 0);
    const rows = traj.map((w, i) => {
      const nrm = Math.hypot(w[0], w[1]), ang = Math.atan2(w[1], w[0]); let loss = 0;
      for (let k = 0; k < z.length; k++) { const m = w[0] * z[k][0] + w[1] * z[k][1]; loss += m > 30 ? Math.exp(-m) : Math.log(1 + Math.exp(-m)); }
      return { t: SNAPS[i], w, norm: nrm, ang, gap: angGap(ang, mm.ang), loss: loss / z.length, margin: marginOf(w, z) };
    });
    return { z, mm, rows };
  })();
  SPECS.implicit = (() => {
    const rows = F9.rows, frames = rows.length, lt = r => Math.log10(r.t);
    const keys = [nearest(rows, lt, Math.log10(5)), nearest(rows, lt, Math.log10(100)), nearest(rows, lt, Math.log10(5000)), rows.length - 1];
    function draw(f, N) {
      const row = rows[f];
      let g = tx(N ? 14 : 30, 20, "Unregularized logistic regression, run past zero training error", { s: N ? 12.5 : 13, c: C.ink, w: 600 });
      if (N) g = tx(14, 20, "Logistic regression, no penalty,", { s: 13, c: C.ink, w: 600 }) + tx(14, 38, "run past zero training error", { s: 13, c: C.ink, w: 600 });
      const L = N ? { x: 14, y: 54, w: 332, h: 236 } : { x: 30, y: 40, w: 300, h: 262 };
      g += scatter(L, F9.z, [{ ang: F9.mm.ang, c: C.amber, w: 1.5, o: { dash: "5 4" }, half: F9.mm.margin }, { ang: row.ang, c: C.green, w: 2.2 }],
        [["green: current separator", C.green], ["amber: max margin and its street", C.amber]]);
      g += tx(L.x + 8, L.y + L.h - 10, "12 points; faded: their mirror images", { s: 11.5, c: C.faint, halo: 1 });
      /* right: norm and angle over log t */
      const A = N ? { x: 48, y: 326, w: 298, h: 74 } : { x: 380, y: 58, w: 310, h: 92 };
      const G = N ? { x: 48, y: 432, w: 298, h: 74 } : { x: 380, y: 192, w: 310, h: 92 };
      const CXt = (b, t) => b.x + Math.log10(Math.max(t, 1)) / 5.3 * b.w;
      g += tx(N ? 14 : A.x, A.y - 10, "Weight norm: grows like log t", { s: 12, c: C.ink, w: 600 });
      g += axes(A.x, A.y, A.w, A.h);
      const maxN = rows[rows.length - 1].norm, maxG = rows[0].gap || 1;
      const np = [], gp = [];
      for (let k = 0; k <= f; k++) { np.push([CXt(A, rows[k].t), A.y + A.h - rows[k].norm / maxN * (A.h - 8)]); gp.push([CXt(G, rows[k].t), G.y + G.h - 6 - (rows[k].gap / maxG) * (G.h - 14)]); }
      g += pl(np, C.amber, 2.2) + cir(CXt(A, row.t), A.y + A.h - row.norm / maxN * (A.h - 8), 4, C.amber);
      g += tx(N ? 14 : G.x, G.y - 10, "Angle to the max-margin direction", { s: 12, c: C.ink, w: 600 });
      g += axes(G.x, G.y, G.w, G.h);
      g += pl(gp, C.green, 2.2) + cir(CXt(G, row.t), G.y + G.h - 6 - (row.gap / maxG) * (G.h - 14), 4, C.green);
      for (let e = 0; e <= 5; e++) { g += ln(CXt(G, Math.pow(10, e)), G.y, CXt(G, Math.pow(10, e)), G.y + G.h, C.grid, 1); g += tx(CXt(G, Math.pow(10, e)), G.y + G.h + 16, "1e" + e, { s: 11, a: "middle", c: C.faint, m: true }); }
      g += tx(G.x + G.w, G.y + G.h + 32, "gradient steps, log axis", { s: 11.5, a: "end", c: C.faint });
      const items = [["steps", si(row.t), C.ink, 16], ["training loss", row.loss < 1e-6 ? row.loss.toExponential(0) : fmt(row.loss), C.blue],
        ["weight norm", row.norm.toFixed(1), C.amber], ["angle off", (row.gap * 180 / Math.PI).toFixed(2) + "°", row.gap < 0.02 ? C.green : C.pink],
        ["margin vs best", (100 * row.margin / F9.mm.margin).toFixed(1) + "%", C.green]];
      g += N ? rd(items, 14, 562, 332, 3) : rd(items, 30, 340, 660, 5);
      return g;
    }
    const note = i => {
      const row = rows[keys[i]], pm = (100 * row.margin / F9.mm.margin), deg = row.gap * 180 / Math.PI;
      if (i === 0) return "Early steps. Every point is already on the right side, and the margin is " + pm.toFixed(0) + "% of the best available. The direction is still " + deg.toFixed(0) + " degrees off.";
      if (i === 1) return "After " + si(row.t) + " steps, training error is zero and the loss is still falling, so the weights keep growing. Nothing in the objective pushes back, and the direction keeps turning.";
      if (i === 2) return "The margin is now <b>" + pm.toFixed(1) + "% of the maximum</b>, and the direction is " + deg.toFixed(1) + " degrees off. No margin term appears anywhere in the objective.";
      return "After " + si(row.t) + " steps: <b>" + pm.toFixed(1) + "% of the maximum margin, and still " + deg.toFixed(1) + " degrees off.</b> That is the slow O(1/log t) rate.";
    };
    return { frames, keys, labels: keys.map(k => si(rows[k].t) + " steps"), dwell: 4400, size: N => (N ? [360, 660] : [720, 392]), draw, note };
  })();

  /* ==========================================================================
     FIG 10: many parameter vectors, one function
     ========================================================================== */
  SPECS.funcspace = (() => {
    const frames = 56, perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    const stageOf = f => (f < 18 ? 0 : f < 38 ? 1 : 2);
    const titles = ["Permuting hidden units", "Rescaling between layers", "Sharpness is not a property of the function"];
    function draw(f, N) {
      const st = stageOf(f);
      let g = tx(N ? 14 : 30, 20, titles[st], { s: 13, c: C.ink, w: 600 });
      g += tx(N ? 14 : 690, N ? 40 : 20, "a three-unit hidden layer; the function never changes", { s: 11.5, c: C.faint, a: N ? "start" : "end" });
      const L = N ? { x: 14, y: 56, w: 332, h: 210 } : { x: 30, y: 40, w: 330, h: 232 };
      const Rb = N ? { x: 14, y: 286, w: 332, h: 150 } : { x: 390, y: 40, w: 300, h: 232 };
      g += rc(L.x, L.y, L.w, L.h, "none", { stroke: C.grid });
      g += tx(L.x + 8, L.y + 18, "parameter space", { s: 11.5, c: C.faint });
      let bottom1 = "", bottom2 = "", b1c = C.ink;
      if (st === 0) {
        const pi = Math.min(5, Math.floor(S(f, 1, 17) * 5.99)), pm = perms[pi];
        const inp = [L.x + L.w * 0.14, L.y + L.h * 0.45], out = [L.x + L.w * 0.86, L.y + L.h * 0.45];
        for (let i = 0; i < 3; i++) {
          const src = pm[i], hy = L.y + L.h * (0.2 + i * 0.25), hx = L.x + L.w / 2;
          g += ln(inp[0] + 7, inp[1], hx - 16, hy, HUES[src], 1.6, { op: 0.85 });
          g += ln(hx + 16, hy, out[0] - 7, out[1], HUES[src], 1.6, { op: 0.85 });
          g += cir(hx, hy, 15, "none", { stroke: HUES[src], sw: 1.8 });
          g += tx(hx, hy + 4.5, "h" + (src + 1), { s: 12, a: "middle", c: HUES[src], w: 600, m: true });
        }
        g += cir(inp[0], inp[1], 7, C.dim) + cir(out[0], out[1], 7, C.dim);
        g += tx(inp[0], inp[1] + 24, "x", { s: 12, a: "middle", c: C.dim, m: true }) + tx(out[0], out[1] + 24, "f(x)", { s: 12, a: "middle", c: C.dim, m: true });
        bottom1 = "arrangement " + (pi + 1) + " of 3! = 6"; bottom2 = "a width-4096 layer has 4096! of these";
      } else if (st === 1) {
        const c = Math.pow(10, lerp(-1, 1, S(f, 18, 37)));
        g += tx(L.x + 16, L.y + 52, "layer 1 weights × c", { s: 12, c: C.blue });
        g += meter(L.x + 16, L.y + 64, L.w - 32, 12, (Math.log10(c) + 1) / 2, C.blue, "", "", 11.5) + tx(L.x + L.w - 16, L.y + 52, "c = " + c.toFixed(2), { s: 12, c: C.blue, a: "end", m: true });
        g += tx(L.x + 16, L.y + 112, "layer 2 weights ÷ c", { s: 12, c: C.amber });
        g += meter(L.x + 16, L.y + 124, L.w - 32, 12, 1 - (Math.log10(c) + 1) / 2, C.amber, "", "") + tx(L.x + L.w - 16, L.y + 112, "1/c = " + (1 / c).toFixed(2), { s: 12, c: C.amber, a: "end", m: true });
        bottom1 = "parameter norm: " + (Math.sqrt(c * c + 1 / (c * c)) * 3.1).toFixed(2); b1c = C.pink;
        bottom2 = "a continuous, unbounded family; one function";
      } else {
        const w = lerp(0.9, 0.11, E(S(f, 38, 55)));
        const bx = L.x + 24, by = L.y + 50, bw = L.w - 48, bh = L.h - 116;
        const curve = []; for (let s = 0; s <= 120; s++) { const u2 = -1 + 2 * s / 120, v = Math.min(1, (u2 * u2) / (w * w)); curve.push([bx + (u2 + 1) / 2 * bw, by + bh - v * bh]); }
        g += tx(bx, by - 10, "loss near the minimum, in these coordinates", { s: 11.5, c: C.faint });
        g += ln(bx, by + bh, bx + bw, by + bh, C.axis, 1);
        g += pl(curve, C.pink, 2.4) + cir(bx + bw / 2, by + bh, 5, C.green);
        bottom1 = w > 0.5 ? "a flat minimum" : "a sharp minimum"; b1c = C.pink;
        bottom2 = "reached only by rescaling; f(x) never moved";
      }
      g += tx(L.x + 8, L.y + L.h - 28, bottom1, { s: 12.5, c: b1c, w: 600 });
      g += tx(L.x + 8, L.y + L.h - 11, bottom2, { s: 11.5, c: C.faint });
      /* function space */
      g += rc(Rb.x, Rb.y, Rb.w, Rb.h, "none", { stroke: C.grid });
      g += tx(Rb.x + 8, Rb.y + 18, "function space", { s: 11.5, c: C.faint });
      const fp = [];
      for (let q = 0; q <= 120; q++) { const xx = -1 + 2 * q / 120, yv = 1.6 * Math.max(0, xx + 0.6) - 3.0 * Math.max(0, xx - 0.05) + 1.2 * Math.max(0, -xx - 0.4); fp.push([Rb.x + 24 + (xx + 1) / 2 * (Rb.w - 48), Rb.y + Rb.h * 0.52 - yv * Rb.h * 0.26]); }
      g += pl(fp, C.green, 2.6);
      g += tx(Rb.x + 8, Rb.y + Rb.h - 12, "f(x), identical in every stage", { s: 11.5, c: C.green });
      const items = [["parameter vectors shown", st === 0 ? "6" : "a continuum", C.pink], ["distinct functions", "1", C.green], ["what counting sees", "huge capacity", C.amber]];
      g += N ? rd(items, 14, 466, 332, 2, { rh: 48 }) : rd(items, 30, 306, 660, 3);
      return g;
    }
    const notes = [
      "Swap two hidden units, along with their incoming and outgoing weights, and the network computes exactly the same function.",
      "Every arrangement gives the same function. A layer of width <em>m</em> hides each solution among <b>m! identical copies</b>.",
      "In a ReLU network, multiply one layer's weights by c and divide the next layer's by c. The function does not change.",
      "Yet the parameter norm can be made as large as we like. Any norm-based measure of capacity has to survive this.",
      "The same trick reshapes the loss around a minimum. Here it is flat.",
      "Here it is sharp, for the identical function. <b>Sharpness in raw parameter coordinates is not a property of the learned function.</b>"
    ];
    return { frames, keys: [1, 12, 18, 37, 38, 55], labels: ["permute", "permute", "rescale", "rescale", "flat", "sharp"], dwell: 4000, size: N => (N ? [360, 560] : [720, 356]), draw, note: i => notes[i] };
  })();

  /* ==========================================================================
     FIG 11: lazy versus rich, trained for real
     f_alpha(x) = alpha * (h(theta, x) - h(theta_0, x)), step size eta / alpha^2.
     A large alpha holds the features at initialization; a small alpha forces them to move.
     ========================================================================== */
  const F11 = (() => {
    const M = 10, Nn = 48, STEPS = 12000, ETA = 0.06;
    const u1 = [Math.cos(0.5), Math.sin(0.5)], u2 = [Math.cos(2.4), Math.sin(2.4)], Xs = [], Ys = [];
    for (let i = 0; i < Nn; i++) { const th = 2 * Math.PI * i / Nn, x = [Math.cos(th), Math.sin(th)]; Xs.push(x); Ys.push(Math.max(0, u1[0] * x[0] + u1[1] * x[1]) + Math.max(0, u2[0] * x[0] + u2[1] * x[1])); }
    function train(alpha) {
      const r = rng(4242), w = [], a = [];
      for (let k = 0; k < M; k++) { const t2 = 2 * Math.PI * (k + 0.37) / M; w.push([Math.cos(t2), Math.sin(t2)]); a.push(r() < 0.5 ? 1 : -1); }
      const w0 = w.map(v => [v[0], v[1]]), a0 = a.slice();
      const h0 = Xs.map(x2 => { let s2 = 0; for (let kk = 0; kk < M; kk++) s2 += a0[kk] * Math.max(0, w0[kk][0] * x2[0] + w0[kk][1] * x2[1]); return s2; });
      const lr = ETA / (alpha * alpha), marks = [], snaps = []; let mi = 0;
      for (let s3 = 0; s3 <= 40; s3++) marks.push(Math.round(STEPS * Math.pow(s3 / 40, 1.7)));
      for (let t = 0; t <= STEPS; t++) {
        while (mi < marks.length && t === marks[mi]) {
          let Ls = 0;
          for (let q = 0; q < Nn; q++) { let hv = 0; for (let k = 0; k < M; k++) hv += a[k] * Math.max(0, w[k][0] * Xs[q][0] + w[k][1] * Xs[q][1]); const fv = alpha * (hv - h0[q]); Ls += (fv - Ys[q]) * (fv - Ys[q]); }
          snaps.push({ w: w.map(v => [v[0], v[1]]), loss: Ls / Nn }); mi++;
        }
        if (t === STEPS) break;
        const gw = [], ga = new Float64Array(M);
        for (let k = 0; k < M; k++) gw.push([0, 0]);
        for (let q = 0; q < Nn; q++) {
          let h = 0; const pre = [];
          for (let k = 0; k < M; k++) { const zz = w[k][0] * Xs[q][0] + w[k][1] * Xs[q][1]; pre.push(zz); h += a[k] * Math.max(0, zz); }
          const e = 2 * (alpha * (h - h0[q]) - Ys[q]) * alpha / Nn;
          for (let k = 0; k < M; k++) { if (pre[k] <= 0) continue; ga[k] += e * pre[k]; gw[k][0] += e * a[k] * Xs[q][0]; gw[k][1] += e * a[k] * Xs[q][1]; }
        }
        for (let k = 0; k < M; k++) { w[k][0] -= lr * gw[k][0]; w[k][1] -= lr * gw[k][1]; a[k] -= lr * ga[k]; }
      }
      return snaps;
    }
    return { rich: train(0.05), lazy: train(16), u1, u2, M };
  })();
  SPECS.lazyrich = (() => {
    const frames = F11.rich.length;
    function panel(b, title, sub, snaps, col, idx) {
      let s = rc(b.x, b.y, b.w, b.h, "none", { stroke: C.grid });
      s += tx(b.x + 10, b.y + 20, title, { s: 12.5, c: col, w: 600 });
      s += tx(b.x + 10, b.y + 37, sub, { s: 11.5, c: C.faint });
      const rad = Math.min(b.w * 0.24, (b.h - 84) / 2.3), cx = b.x + b.w / 2, cy = b.y + 52 + (b.h - 84) / 2;
      s += cir(cx, cy, rad, "none", { stroke: C.grid });
      [F11.u1, F11.u2].forEach(u => { s += ln(cx, cy, cx + u[0] * rad * 1.15, cy - u[1] * rad * 1.15, C.ink, 1.4, { dash: "4 3", op: 0.75 }); });
      s += tx(cx + F11.u1[0] * rad * 1.2 + 4, cy - F11.u1[1] * rad * 1.2, "teacher", { s: 11.5, c: C.ink });
      const snap = snaps[idx], init = snaps[0];
      let dw = 0, maxn = 0.001;
      for (let k = 0; k < F11.M; k++) maxn = Math.max(maxn, Math.hypot(snap.w[k][0], snap.w[k][1]));
      for (let m = 0; m < F11.M; m++) {
        const wa = init.w[m], wb = snap.w[m], na = Math.hypot(wa[0], wa[1]) || 1, nb = Math.hypot(wb[0], wb[1]) || 1;
        dw += Math.hypot(wb[0] - wa[0], wb[1] - wa[1]) / F11.M;
        s += ln(cx + wa[0] / na * rad * 0.88, cy - wa[1] / na * rad * 0.88, cx + wa[0] / na * rad, cy - wa[1] / na * rad, C.axis, 2.4);
        const len = clamp(nb / maxn, 0.16, 1) * rad;
        s += ln(cx, cy, cx + wb[0] / nb * len, cy - wb[1] / nb * len, col, 2.2, { op: 0.92, cap: "round" });
      }
      s += tx(b.x + 10, b.y + b.h - 12, "mean change in w: " + dw.toFixed(3), { s: 11.5, c: col, m: true });
      return { svg: s, dw, loss: snap.loss };
    }
    function draw(f, N) {
      let g = tx(N ? 14 : 30, 20, "Same network, same target, two output scales", { s: 13, c: C.ink, w: 600 });
      g += tx(N ? 14 : 690, N ? 40 : 20, "ten units; arrows: input directions; stubs: start", { s: 11.5, c: C.faint, a: N ? "start" : "end" });
      const bA = N ? { x: 14, y: 54, w: 332, h: 210 } : { x: 30, y: 38, w: 320, h: 252 };
      const bB = N ? { x: 14, y: 278, w: 332, h: 210 } : { x: 370, y: 38, w: 320, h: 252 };
      const A = panel(bA, "Lazy: output scale 16", "features stay where they started", F11.lazy, C.blue, f);
      const B = panel(bB, "Rich: output scale 0.05", "features rotate onto the teacher", F11.rich, C.green, f);
      g += A.svg + B.svg;
      const items = [["lazy: feature movement", A.dw.toFixed(3), C.blue], ["lazy: loss", fmt(A.loss), C.blue], ["rich: feature movement", B.dw.toFixed(3), C.green], ["rich: loss", fmt(B.loss), C.green]];
      g += N ? rd(items, 14, 516, 332, 2, { rh: 48 }) : rd(items, 30, 322, 660, 4);
      return g;
    }
    const keys = [0, 12, frames - 1];
    const note = i => {
      if (i === 0) return "Both start from the same ring of random directions, and both are asked to fit the same two-neuron teacher.";
      if (i === 1) return "The small-scale network is already swinging its units towards the teacher. The large-scale one fits mostly through its output weights and leaves its features where they were.";
      const last = F11.rich.length - 1, dwOf = s => { let d = 0; for (let m = 0; m < F11.M; m++) d += Math.hypot(s[last].w[m][0] - s[0].w[m][0], s[last].w[m][1] - s[0].w[m][1]) / F11.M; return d; };
      return "Both reach low loss. The rich network moved its features <b>" + Math.round(dwOf(F11.rich) / Math.max(dwOf(F11.lazy), 1e-6)) + " times further</b> than the lazy one. The lazy network solved the task without learning a feature, which is what the infinite-width kernel limit does.";
    };
    return { frames, keys, labels: ["start", "training", "end"], dwell: 4600, size: N => (N ? [360, 610] : [720, 372]), draw, note };
  })();

  /* ==========================================================================
     FIG 12: grokking, and the circuit competition underneath
     Published curve shapes, with the circuit-efficiency account drawn beneath.
     ========================================================================== */
  const F12 = (() => {
    const rows = [];
    for (let i = 0; i <= 60; i++) {
      const lg = 1 + 5 * i / 60, t = Math.pow(10, lg);
      const mem = 1 / (1 + Math.exp(-(lg - 2.05) / 0.16)), gen = 1 / (1 + Math.exp(-(lg - 4.42) / 0.11));
      rows.push({ t, lg, mem, gen, trainAcc: clamp(Math.max(mem, gen) * 1.001, 0, 1), valAcc: 0.008 + 0.985 * gen, norm: 1 + 5.2 * mem - 3.4 * gen, effMem: 1 / (1 + 3.4 * mem), effGen: 0.92 });
    }
    return rows;
  })();
  SPECS.grok = (() => {
    const rows = F12, frames = rows.length;
    function draw(f, N) {
      const row = rows[f];
      let g = tx(N ? 14 : 30, 20, "Modular addition, one-layer transformer, weight decay on", { s: N ? 12.5 : 13, c: C.ink, w: 600 });
      if (N) g = tx(14, 20, "Modular addition, small transformer,", { s: 13, c: C.ink, w: 600 }) + tx(14, 38, "weight decay on", { s: 13, c: C.ink, w: 600 });
      else g += tx(690, 20, "curve shapes from the published runs", { s: 11.5, c: C.faint, a: "end" });
      const A = N ? { x: 48, y: 76, w: 298, h: 120 } : { x: 76, y: 62, w: 614, h: 124 };
      const X = lg => A.x + (lg - 1) / 5 * A.w, Y = v => A.y + A.h - v * (A.h - 10);
      g += tx(N ? 14 : 30, A.y - 10, "Accuracy", { s: 12, c: C.ink, w: 600 });
      for (let q = 0; q <= 4; q++) { g += ln(A.x, Y(q / 4), A.x + A.w, Y(q / 4), C.grid, 1); if (q % 2 === 0) g += tx(A.x - 6, Y(q / 4) + 4, (q * 25) + "%", { s: 11, a: "end", c: C.faint, m: true }); }
      for (let e = 1; e <= 6; e++) { g += ln(X(e), A.y, X(e), A.y + A.h, C.grid, 1); g += tx(X(e), A.y + A.h + 16, "1e" + e, { s: 11, a: "middle", c: C.faint, m: true }); }
      g += axes(A.x, A.y, A.w, A.h);
      const trp = [], vap = [];
      for (let i = 0; i <= f; i++) { trp.push([X(rows[i].lg), Y(rows[i].trainAcc)]); vap.push([X(rows[i].lg), Y(rows[i].valAcc)]); }
      g += pl(trp, C.blue, 2) + pl(vap, C.green, 2.4) + cir(X(row.lg), Y(row.valAcc), 4.5, C.green);
      g += tx(A.x + A.w - 6, A.y + A.h - 26, "blue: training", { s: 11.5, c: C.blue, a: "end" });
      g += tx(A.x + A.w - 6, A.y + A.h - 10, "green: held out", { s: 11.5, c: C.green, a: "end" });
      if (row.lg > 2.4 && row.lg < 4.3) g += tx(X(3.35), A.y + A.h - 30, "the plateau", { s: 12, a: "middle", c: C.faint });
      /* phase strip */
      const sy = A.y + A.h + 32, b1 = X(2.3), b2 = X(4.3), ps = N ? 11 : 11.5;
      g += rc(A.x, sy, b1 - A.x, 18, C.pink, { fo: 0.22 }) + rc(b1, sy, b2 - b1, 18, C.amber, { fo: 0.22 }) + rc(b2, sy, A.x + A.w - b2, 18, C.green, { fo: 0.22 });
      g += tx(A.x + 5, sy + 13, "memorization", { s: ps, c: C.pink }) + tx(b1 + 6, sy + 13, "circuit formation", { s: ps, c: C.amber }) + tx(b2 + 6, sy + 13, "cleanup", { s: ps, c: C.green });
      g += ln(X(row.lg), sy - 5, X(row.lg), sy + 23, C.ink, 1.6);
      /* mechanism */
      const M = N ? { x: 48, y: 292, w: 298, h: 80 } : { x: 76, y: 280, w: 614, h: 76 };
      g += tx(N ? 14 : 30, M.y - 12, "The proposed mechanism", { s: 12, c: C.ink, w: 600 });
      if (!N) { g += tx(M.x + 200, M.y - 12, "pink: memorizing circuit", { s: 11.5, c: C.pink }); g += tx(M.x + 360, M.y - 12, "green: generalizing", { s: 11.5, c: C.green }); g += tx(M.x + M.w, M.y - 12, "amber: weight norm", { s: 11.5, c: C.amber, a: "end" }); }
      g += axes(M.x, M.y, M.w, M.h);
      const mp = [], gp = [], np = [];
      for (let k = 0; k <= f; k++) { const r = rows[k]; mp.push([X(r.lg), M.y + M.h - 6 - r.mem * (M.h - 14)]); gp.push([X(r.lg), M.y + M.h - 6 - r.gen * (M.h - 14)]); np.push([X(r.lg), M.y + M.h - 6 - clamp(r.norm / 6.5, 0, 1) * (M.h - 14)]); }
      g += pl(mp, C.pink, 2) + pl(gp, C.green, 2) + pl(np, C.amber, 1.6, { dash: "4 3" });
      if (N) { g += tx(14, M.y + M.h + 20, "pink: memorizing circuit", { s: 11.5, c: C.pink }); g += tx(346, M.y + M.h + 20, "green: generalizing", { s: 11.5, c: C.green, a: "end" }); g += tx(14, M.y + M.h + 36, "amber dashed: weight norm", { s: 11.5, c: C.amber }); }
      const items = [["steps", si(row.t), C.ink], ["training", (row.trainAcc * 100).toFixed(0) + "%", C.blue], ["held out", (row.valAcc * 100).toFixed(0) + "%", row.valAcc > 0.5 ? C.green : C.pink],
        ["logits/norm, memorizing", row.effMem.toFixed(2), C.pink], ["logits/norm, generalizing", row.effGen.toFixed(2), C.green]];
      if (N) g += rd(items.slice(0, 3), 14, 446, 332, 3) + rd(items.slice(3), 14, 494, 332, 1, { rh: 46 });
      else g += rd(items.slice(0, 3), 30, 390, 300, 3) + rd(items.slice(3), 360, 390, 330, 2);
      return g;
    }
    const keys = [8, 30, 41, 60];
    const note = i => {
      const lg = rows[keys[i]].lg;
      if (lg < 2.2) return "The memorizing circuit forms almost at once. Training accuracy heads to 100% and held-out accuracy stays at chance.";
      if (lg < 3.6) return "Nothing visible is happening. Underneath, the generalizing circuit is forming smoothly; we only see it if we measure that circuit directly.";
      if (lg < 4.6) return "<b>The transition.</b> The generalizing circuit is now strong enough that weight decay can afford to dismantle the memorizing one, and held-out accuracy follows.";
      return "Cleanup is complete. The network has replaced a lookup table with modular arithmetic built from Fourier components, at a lower weight norm than the table cost.";
    };
    return { frames, keys, labels: keys.map(k => si(rows[k].t) + " steps"), dwell: 4400, size: N => (N ? [360, 592] : [720, 436]), draw, note };
  })();

  /* ==========================================================================
     FIG 13: memorize until full, then generalize
     ========================================================================== */
  const F13 = (() => {
    const CAP = 1.0, rows = [];
    for (let i = 0; i <= 56; i++) {
      const lg = -1.4 + 3.2 * i / 56, D = Math.pow(10, lg), mem = CAP * (1 - Math.exp(-D / CAP * 1.15));
      rows.push({ lg, D, mem, perEx: mem / D, gen: 1 / (1 + Math.exp(-(lg - 0.15) / 0.42)) });
    }
    return { CAP, rows };
  })();
  SPECS.capacity = (() => {
    const rows = F13.rows, frames = rows.length;
    function draw(f, N) {
      const row = rows[f];
      let g = tx(N ? 14 : 30, 20, "What the weights hold as the corpus grows", { s: 13, c: C.ink, w: 600 });
      g += tx(N ? 14 : 690, N ? 40 : 20, "capacity fixed at about 3.6 bits per parameter", { s: 11.5, c: C.faint, a: N ? "start" : "end" });
      const T = N ? { x: 14, y: 62, w: 110, h: 150 } : { x: 30, y: 52, w: 150, h: 206 };
      const fill = clamp(row.mem / F13.CAP, 0, 1);
      g += rc(T.x, T.y, T.w, T.h, "none", { stroke: C.axis });
      g += rc(T.x + 2, T.y + T.h - 2 - fill * (T.h - 4), T.w - 4, fill * (T.h - 4), C.pink, { fo: 0.55 });
      g += ln(T.x, T.y + 2, T.x + T.w, T.y + 2, C.pink, 1.4, { dash: "4 3" });
      g += tx(T.x + 6, T.y + 18, "capacity", { s: 11.5, c: C.pink });
      g += tx(T.x + T.w / 2, T.y + T.h / 2 + 6, (fill * 100).toFixed(0) + "% full", { s: 15, a: "middle", c: C.ink, w: 600, m: true });
      g += wrap(T.x, T.y + T.h + 18, "verbatim storage of specific data", N ? 110 : 160, { s: 11.5, c: C.faint })[0];
      const B = N ? { x: 48, y: 292, w: 298, h: 150 } : { x: 236, y: 52, w: 454, h: 206 };
      const X = lg => B.x + (lg + 1.4) / 3.2 * B.w;
      for (let q = 0; q <= 4; q++) g += ln(B.x, B.y + B.h * q / 4, B.x + B.w, B.y + B.h * q / 4, C.grid, 1);
      g += axes(B.x, B.y, B.w, B.h);
      g += ln(X(0), B.y, X(0), B.y + B.h, C.pink, 1.2, { dash: "3 3" });
      g += tx(X(0) + 5, B.y + 14, "corpus = capacity", { s: 11.5, c: C.pink });
      if (N) g += tx(14, B.y - 12, "Per example memorized, and structure", { s: 12, c: C.ink, w: 600 });
      const mp = [], gp = [];
      for (let i = 0; i <= f; i++) { mp.push([X(rows[i].lg), B.y + B.h - 8 - clamp(rows[i].perEx, 0, 1) * (B.h - 22)]); gp.push([X(rows[i].lg), B.y + B.h - 8 - rows[i].gen * (B.h - 22)]); }
      g += pl(mp, C.pink, 2.4) + pl(gp, C.green, 2.4) + cir(X(row.lg), B.y + B.h - 8 - clamp(row.perEx, 0, 1) * (B.h - 22), 4.5, C.pink);
      if (N) { g += tx(14, B.y + B.h + 38, "pink: memorized per example", { s: 11.5, c: C.pink }); g += tx(14, B.y + B.h + 54, "green: general structure", { s: 11.5, c: C.green }); }
      else { g += tx(B.x + B.w - 6, B.y + B.h / 2 + 4, "pink: memorized per example", { s: 11.5, c: C.pink, a: "end" }); g += tx(B.x + B.w - 6, B.y + B.h / 2 + 20, "green: general structure", { s: 11.5, c: C.green, a: "end" }); }
      g += tx(B.x + B.w, B.y + B.h + 18, "corpus size relative to capacity, log", { s: 11.5, a: "end", c: C.faint });
      if (N) {
        g += tx(140, 80, "corpus / capacity", { s: 11.5, c: C.faint });
        g += tx(140, 101, row.D < 1 ? "1 / " + (1 / row.D).toFixed(1) : row.D.toFixed(1) + "x", { s: 16, c: C.ink, w: 600, m: true });
        g += tx(140, 132, "regime", { s: 11.5, c: C.faint });
        g += tx(140, 153, row.D < 0.6 ? "memorization" : row.D < 2 ? "the crossover" : "compression", { s: 15, c: row.D < 0.6 ? C.pink : row.D < 2 ? C.amber : C.green, w: 600 });
        g += tx(140, 184, "interpolation peak:", { s: 11.5, c: C.faint });
        g += tx(140, 202, "at the dashed line", { s: 12.5, c: C.amber, w: 600 });
      } else {
        const items = [["corpus / capacity", row.D < 1 ? "1 / " + (1 / row.D).toFixed(1) : row.D.toFixed(1) + "x", C.ink, 16],
          ["regime", row.D < 0.6 ? "memorization" : row.D < 2 ? "the crossover" : "compression", row.D < 0.6 ? C.pink : row.D < 2 ? C.amber : C.green],
          ["where the interpolation peak lives", "at the dashed line", C.amber, 14]];
        g += rd(items, 236, 312, 454, 3);
      }
      return g;
    }
    const keys = [7, 25, 37, frames - 1];
    const note = i => {
      const D = rows[keys[i]].D;
      if (D < 0.35) return "A corpus far smaller than the weights can hold. There is no pressure to find structure, so the model stores examples, and can leak them.";
      if (D < 1.6) return "The tank is filling. This is where the interpolation peak lives, and where fine-tuning a large model on a small dataset sits.";
      if (D < 12) return "Past capacity. Memorization per example falls because there is nowhere left to put it, and the only remaining way to reduce loss is structure.";
      return "Frontier pretraining sits here or further right: <b>corpus " + D.toFixed(0) + " times capacity</b>. Memorization is not a temptation the model resists; it is not an option at all.";
    };
    return { frames, keys, labels: ["small corpus", "filling", "past capacity", "pretraining"], dwell: 4400, size: N => (N ? [360, 520] : [720, 360]), draw, note };
  })();

  /* ==========================================================================
     FIG 14: the ladder from vacuous to non-vacuous (representative values)
     ========================================================================== */
  const F14 = [
    { n: "Parameter counting (VC)", v: 300, c: C.pink, note: "An 11M-parameter network on 50,000 images. True, but it says nothing." },
    { n: "Naive norm-based bounds", v: 40, c: C.pink, note: "Smaller, and still far above the trivial ceiling." },
    { n: "Best measured norm bounds", v: 4.5, c: C.amber, note: "Within an order of magnitude of meaning something." },
    { n: "PAC-Bayes + compression, images", v: 0.46, c: C.green, note: "The first non-vacuous bounds at ImageNet scale." },
    { n: "Compression bounds, LLMs", v: 0.68, c: C.green, note: "Non-vacuous in bits per token for compressed pretrained models. Larger models get better bounds." },
    { n: "What the model actually does", v: 0.09, c: C.blue, note: "The true value. Every bound has to sit above it, and even the good ones sit well above." }
  ];
  SPECS.bounds = (() => {
    const frames = 52;
    function draw(f, N) {
      const shown = clamp(Math.floor(S(f, 2, 44) * F14.length) + 1, 0, F14.length);
      let g = tx(N ? 14 : 30, 20, "How large is the guarantee?", { s: 13, c: C.ink, w: 600 });
      g += tx(N ? 14 : 690, N ? 40 : 20, "multiple of the trivial ceiling, log scale; representative", { s: 11.5, c: C.faint, a: N ? "start" : "end" });
      const BX = N ? 14 : 256, BW = N ? 290 : 380, lo = 0.05, hi = 500;
      const Xp = v => BX + Math.log(clamp(v, lo, hi) / lo) / Math.log(hi / lo) * BW;
      const y0 = N ? 82 : 66, rh = N ? 46 : 36, bh = N ? 14 : 18, yEnd = y0 + rh * F14.length;
      [0.1, 1, 10, 100].forEach(t => { g += ln(Xp(t), y0 - 6, Xp(t), yEnd, C.grid, 1); g += tx(Xp(t), yEnd + 16, t < 1 ? "0.1" : String(t), { s: 11, a: "middle", c: C.faint, m: true }); });
      g += ln(Xp(1), y0 - 14, Xp(1), yEnd + 2, C.ink, 1.4, { dash: "4 3" });
      g += tx(Xp(1) + 6, y0 - 10, N ? "ceiling: 1 or more says nothing" : "trivial ceiling: at or above 1 says nothing", { s: 11.5, c: C.ink });
      for (let i = 0; i < F14.length; i++) {
        const y = y0 + i * rh, nameY = N ? y + 12 : y + 13, barY = N ? y + 18 : y;
        if (i >= shown) { g += tx(N ? 14 : 30, nameY, F14[i].n, { s: 12, c: C.faint, op: 0.45 }); continue; }
        const grow = E(S(f, 2 + i * 7, 8 + i * 7));
        g += tx(N ? 14 : 30, nameY, F14[i].n, { s: 12, c: C.dim });
        g += rc(BX, barY, (Xp(F14[i].v) - BX) * grow, bh, F14[i].c, { op: 0.88 });
        if (grow > 0.85) g += tx(Xp(F14[i].v) + 6, barY + bh - 3, F14[i].v >= 1 ? String(F14[i].v) : F14[i].v.toFixed(2), { s: 12, c: F14[i].c, w: 600, m: true, halo: 1 });
      }
      const cur = F14[Math.max(0, shown - 1)];
      g += wrap(N ? 14 : 30, yEnd + 46, cur.note, N ? 332 : 660, { s: 12.5, c: C.dim })[0];
      return g;
    }
    const notes = [
      "The classical bound is not slightly loose. It exceeds the largest value the quantity can take by more than two orders of magnitude.",
      "Norm-based measures shrink the number a great deal and still land above the ceiling.",
      "The best norm-based numbers come within an order of magnitude, but still say nothing.",
      "Compression changes the picture. Describe the trained model in few enough bits, and a union bound over that finite set becomes a real guarantee.",
      "The same route works for language models, in bits per token, for compressed versions of the models.",
      "Note the gap that remains. <b>Non-vacuous is a much weaker word than tight</b>, and the bounds hold for compressed variants rather than the deployed weights."
    ];
    return { frames, keys: [8, 15, 22, 29, 36, 43], labels: ["VC", "norm", "best norm", "PAC-Bayes", "LLMs", "truth"], dwell: 4000, size: N => (N ? [360, 440] : [720, 364]), draw, note: i => notes[i] };
  })();

  /* ==========================================================================
     Labs (interactive, slider-driven)
     ========================================================================== */
  function labHost(id, size, render) {
    const el = document.getElementById(id); if (!el) return;
    const stage = el.querySelector(".animation-stage"), read = el.querySelector(".lab-readout");
    let N = null, pending = false;
    const go = () => {
      const w = stage.clientWidth || 900; N = w < 600;
      const sz = size(N), out = render(el, N);
      stage.innerHTML = '<svg viewBox="0 0 ' + sz[0] + " " + sz[1] + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + out[2].replace(/"/g, "") + '" style="display:block;width:100%;height:auto;overflow:visible">' + out[0] + "</svg>";
      read.innerHTML = out[1];
    };
    const schedule = () => { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; go(); }); };
    el.querySelectorAll("input").forEach(x => x.addEventListener("input", schedule));
    let lastN = null;
    new ResizeObserver(() => { const n = (stage.clientWidth || 900) < 600; if (n !== lastN) { lastN = n; schedule(); } }).observe(stage);
    go(); labRenders.push(go);
  }

  /* LAB 1: kill the peak */
  (() => {
    const PS = pgrid(LM.PMAX, 34), TUNE = [1e-6, 1e-3, 1e-2, 0.1, 1];
    labHost("lab-ridge", N => (N ? [360, 348] : [720, 300]), (el, N) => {
      const lamExp = parseFloat(el.querySelector("#ridge-lambda").value), lambda = Math.pow(10, lamExp);
      const sigma = parseFloat(el.querySelector("#ridge-noise").value), n = parseInt(el.querySelector("#ridge-n").value, 10);
      el.querySelector("#ridge-lambda-out").textContent = lamExp <= -9 ? "0 (ridgeless)" : lambda.toExponential(1);
      el.querySelector("#ridge-noise-out").textContent = sigma.toFixed(2);
      el.querySelector("#ridge-n-out").textContent = String(n);
      const y = LM.labels(n, sigma), cur = [], best = [];
      PS.forEach(p => {
        cur.push(LM.risk(LM.fit(n, p, sigma, Math.max(lambda, 1e-9), y)));
        let bv = Infinity; TUNE.forEach(t => { const v = LM.risk(LM.fit(n, p, sigma, t, y)); if (v < bv) bv = v; });
        best.push(bv);
      });
      const B = N ? { x: 48, y: 30, w: 298, h: 170 } : { x: 70, y: 30, w: 620, h: 180 };
      const lo = 0.02, hi = 60, CX = p => B.x + Math.log(p / 2) / Math.log(LM.PMAX / 2) * B.w, CY = logY(B, lo, hi);
      let g = tx(N ? 14 : B.x, 14, "Excess risk against model size, log scale", { s: 12, c: C.ink, w: 600 });
      for (let d = -1; d <= 1; d++) { const lv = Math.pow(10, d); g += ln(B.x, CY(lv), B.x + B.w, CY(lv), C.grid, 1); g += tx(B.x - 6, CY(lv) + 4, tick(lv), { s: 11, a: "end", c: C.faint, m: true }); }
      [2, 10, 40, 100, 300].forEach(pv => { g += ln(CX(pv), B.y, CX(pv), B.y + B.h, C.grid, 1); g += tx(CX(pv), B.y + B.h + 16, String(pv), { s: 11, a: "middle", c: C.faint, m: true }); });
      g += axes(B.x, B.y, B.w, B.h);
      g += ln(CX(n), B.y, CX(n), B.y + B.h, C.pink, 1.2, { dash: "3 3" }) + tx(CX(n) + 5, B.y + 14, "p = n = " + n, { s: 11.5, c: C.pink });
      g += pl(best.map((v, i) => [CX(PS[i]), CY(v)]), C.blue, 1.8, { dash: "4 3" }) + pl(cur.map((v, i) => [CX(PS[i]), CY(v)]), C.green, 2.4);
      g += tx(B.x + B.w - 6, B.y + 14 + (CX(n) > B.x + B.w - 170 ? 30 : 0), "green: your ridge", { s: 11.5, c: C.green, a: "end" });
      g += tx(B.x + B.w - 6, B.y + 30 + (CX(n) > B.x + B.w - 170 ? 30 : 0), "blue dashed: best ridge at each p", { s: 11.5, c: C.blue, a: "end" });
      g += tx(B.x + B.w, B.y + B.h + 32, "parameters p, log axis", { s: 11.5, a: "end", c: C.faint });
      let peak = 0, peakP = 0, floor = Infinity, bpeak = 0;
      cur.forEach((v, q) => { if (v > peak) { peak = v; peakP = PS[q]; } if (v < floor) floor = v; if (best[q] > bpeak) bpeak = best[q]; });
      const bfloor = Math.min.apply(null, best), r1 = peak / floor, r2 = bpeak / bfloor;
      if (N) { g += meter(14, 270, 332, 11, Math.log(r1) / Math.log(600), r1 > 12 ? C.pink : C.green, "peak above the floor", r1.toFixed(1) + "x"); g += meter(14, 324, 332, 11, Math.log(r2) / Math.log(600), C.blue, "same, with the ridge tuned", r2.toFixed(1) + "x"); }
      else { g += meter(70, 270, 290, 11, Math.log(r1) / Math.log(600), r1 > 12 ? C.pink : C.green, "peak height above the floor", r1.toFixed(1) + "x"); g += meter(400, 270, 290, 11, Math.log(r2) / Math.log(600), C.blue, "same, with the ridge tuned", r2.toFixed(1) + "x"); }
      let msg;
      if (r1 > 40) msg = "The peak at p = " + peakP + " is <b>" + r1.toFixed(0) + " times</b> the best risk on this curve. Now drag the ridge slider to the right.";
      else if (r1 > 6) msg = "The peak is " + r1.toFixed(1) + " times the floor. Still visible, already much smaller.";
      else if (sigma < 0.06) msg = "With almost no label noise there is barely a peak to remove. The spike was mostly the model straining to reproduce values that carried no signal.";
      else msg = "The peak is down to <b>" + r1.toFixed(1) + " times</b> the floor. The curve is close to monotone: the spike was an unregularized solve near a singular matrix.";
      return [g, msg, "Double descent curve with ridge " + el.querySelector("#ridge-lambda-out").textContent + ", noise " + sigma.toFixed(2) + ", n = " + n + ". Peak is " + r1.toFixed(1) + " times the floor; with a tuned ridge it is " + r2.toFixed(1) + " times."];
    });
  })();

  /* LAB 2: which zero-error separator does the procedure return? */
  (() => {
    const WDS = [0, 0.003, 0.01, 0.03, 0.1, 0.6, 3], cache = {};
    const runs = seed => { if (!cache[seed]) { const z = makeData(seed); cache[seed] = { z, mm: maxMargin(z), traj: WDS.map(wd => runDescent(z, SNAPS, 0.25, wd)) }; } return cache[seed]; };
    labHost("lab-margin", N => (N ? [360, 520] : [720, 300]), (el, N) => {
      const si2 = Math.min(SNAPS.length - 1, parseInt(el.querySelector("#margin-steps").value, 10));
      const wi = parseInt(el.querySelector("#margin-wd").value, 10), seed = parseInt(el.querySelector("#margin-seed").value, 10);
      const d = runs(seed), w = d.traj[wi][si2];
      el.querySelector("#margin-steps-out").textContent = SNAPS[si2].toLocaleString("en-US");
      el.querySelector("#margin-wd-out").textContent = WDS[wi] === 0 ? "0 (none)" : String(WDS[wi]);
      el.querySelector("#margin-seed-out").textContent = String(seed);
      const L = N ? { x: 14, y: 8, w: 332, h: 250 } : { x: 30, y: 10, w: 310, h: 278 };
      const others = WDS.map((wd, k) => k).filter(k => k !== wi).map(k => { const wk = d.traj[k][si2]; return { ang: Math.atan2(wk[1], wk[0]), c: C.axis, w: 1, o: { op: 0.8 } }; });
      let g = scatter(L, d.z, others.concat([{ ang: d.mm.ang, c: C.amber, w: 1.5, o: { dash: "5 4" } }, { ang: Math.atan2(w[1], w[0]), c: C.green, w: 2.6 }]),
        [["green: what this run returned", C.green], ["amber: maximum margin", C.amber], ["grey: the other weight decays", C.faint]]);
      const ang = Math.atan2(w[1], w[0]) * 180 / Math.PI, mmAng = d.mm.ang * 180 / Math.PI, mg = marginOf(w, d.z), nrm = Math.hypot(w[0], w[1]);
      let loss = 0, wrong = 0;
      d.z.forEach(p => { const m2 = w[0] * p[0] + w[1] * p[1]; loss += (m2 > 30 ? Math.exp(-m2) : Math.log(1 + Math.exp(-m2))) / d.z.length; if (m2 <= 0) wrong++; });
      const RX = N ? 14 : 380, RW = N ? 332 : 310, y0 = N ? 290 : 34;
      g += tx(RX, y0, "training error", { s: 11.5, c: C.faint });
      g += tx(RX, y0 + 22, wrong + " of 12 misclassified", { s: 15.5, c: wrong ? C.pink : C.green, w: 600, m: true });
      g += tx(RX, y0 + 40, "the same for every weight decay", { s: 11.5, c: C.faint });
      g += meter(RX, y0 + 76, RW, 11, mg / d.mm.margin, C.green, "margin, share of the best", (100 * mg / d.mm.margin).toFixed(1) + "%");
      g += rd([["separator angle", ang.toFixed(1) + "°", C.green], ["max-margin angle", mmAng.toFixed(1) + "°", C.amber], ["weight norm", nrm.toFixed(2), C.blue], ["training loss", loss < 1e-5 ? loss.toExponential(1) : loss.toFixed(5), C.blue]], RX, y0 + 112, RW, 2, { rh: 48 });
      if (!N) g += tx(RX, y0 + 228, "every setting reaches zero training error", { s: 11.5, c: C.faint }) + tx(RX, y0 + 244, "within a few hundred steps", { s: 11.5, c: C.faint });
      const gap = Math.abs(ang - mmAng);
      const msg = SNAPS[si2] < 30 ? "Too early to tell the settings apart. Every run is still looking for any separator at all."
        : "Zero training error, and the answer still depends on how we got there: this run sits <b>" + gap.toFixed(1) + " degrees</b> from the maximum-margin direction, at " + (100 * mg / d.mm.margin).toFixed(1) + "% of the best margin. Move the weight decay and watch the separator swing while training error stays at zero.";
      return [g, msg, "Separator at angle " + ang.toFixed(1) + " degrees after " + SNAPS[si2] + " steps with weight decay " + WDS[wi] + ", against a maximum-margin angle of " + mmAng.toFixed(1) + " degrees"];
    });
  })();

  /* LAB 3: capacity budget */
  labHost("lab-capacity", N => (N ? [360, 330] : [720, 236]), (el, N) => {
    const BITS = 3.6;
    const params = Math.pow(10, parseFloat(el.querySelector("#cap-params").value)), tokens = Math.pow(10, parseFloat(el.querySelector("#cap-tokens").value)), hpt = parseFloat(el.querySelector("#cap-entropy").value);
    el.querySelector("#cap-params-out").textContent = si(params);
    el.querySelector("#cap-tokens-out").textContent = si(tokens);
    el.querySelector("#cap-entropy-out").textContent = hpt.toFixed(1);
    const capBits = params * BITS, corpusBits = tokens * hpt, ratio = corpusBits / capBits;
    let g = tx(N ? 14 : 30, 18, "Can these weights hold this corpus?", { s: 13, c: C.ink, w: 600 });
    const BX = N ? 14 : 30, BW = N ? 332 : 660, lo = -4, hi = 6, by = 52;
    const bytes = b => { const u = ["B", "KB", "MB", "GB", "TB", "PB", "EB"]; let i = 0; while (b >= 1000 && i < u.length - 1) { b /= 1000; i++; } return (b >= 100 ? b.toFixed(0) : b.toFixed(b >= 10 ? 1 : 2)) + " " + u[i]; };
    const mid = BX + (0 - lo) / (hi - lo) * BW, mx = BX + (clamp(Math.log10(ratio), lo, hi) - lo) / (hi - lo) * BW;
    g += rc(BX, by, mid - BX, 26, C.pink, { fo: 0.16 }) + rc(mid, by, BX + BW - mid, 26, C.green, { fo: 0.16 });
    g += ln(mid, by - 6, mid, by + 32, C.ink, 1.2, { dash: "3 3" });
    g += tx(mid, by + 48, "corpus = capacity", { s: 11.5, a: "middle", c: C.faint });
    g += tx(BX, by - 8, "fits in the weights", { s: 11.5, c: C.pink });
    g += tx(BX + BW, by - 8, "cannot fit: must compress", { s: 11.5, a: "end", c: C.green });
    g += cir(mx, by + 13, 8, ratio > 1 ? C.green : C.pink, { stroke: "var(--pm-bg, #fff)", sw: 2 });
    const items = [["memorization capacity", si(capBits) + " bits", C.amber, 16], ["information in the corpus", si(corpusBits) + " bits", C.blue, 16], ["corpus / capacity", ratio >= 1 ? si(ratio) + "x" : "1 / " + si(1 / ratio), ratio > 1 ? C.green : C.pink, 18]];
    if (N) {
      g += rd(items.slice(0, 2), 14, 128, 332, 2, { rh: 60 });
      g += tx(14, 170, "= " + bytes(capBits / 8), { s: 11.5, c: C.faint, m: true }) + tx(180, 170, "= " + bytes(corpusBits / 8), { s: 11.5, c: C.faint, m: true });
      g += rd(items.slice(2), 14, 214, 332, 1);
      g += tx(14, 256, ratio >= 1 ? "compression is forced" : "memorization is affordable", { s: 11.5, c: ratio > 1 ? C.green : C.pink });
      g += wrap(14, 292, "capacity held at " + BITS + " bits per parameter, the measured figure for GPT-style models", 332, { s: 11.5, c: C.faint })[0];
    } else {
      g += rd(items, 30, 128, 660, 3);
      g += tx(30, 170, "= " + bytes(capBits / 8) + " of storage", { s: 11.5, c: C.faint, m: true }) + tx(250, 170, "= " + bytes(corpusBits / 8), { s: 11.5, c: C.faint, m: true });
      g += tx(470, 170, ratio >= 1 ? "compression is forced" : "memorization is affordable", { s: 11.5, c: ratio > 1 ? C.green : C.pink });
      g += tx(30, 214, "capacity held at " + BITS + " bits per parameter, the measured figure for GPT-style models", { s: 11.5, c: C.faint });
    }
    const msg = ratio > 20 ? "The corpus outweighs the weights by <b>" + si(ratio) + " times</b>. Storing it is not an option, so every bit of loss reduction has to come from structure."
      : ratio > 1.5 ? "Only <b>" + si(ratio) + " times</b> more corpus than capacity. Some verbatim storage is affordable here, and deduplication decides which parts get it."
      : "Capacity exceeds the corpus. The cheapest way to reduce the loss is now to <b>store the data</b>, which is why small datasets trained for many epochs leak, and why grokking experiments run here.";
    return [g, msg, "Capacity budget: " + si(params) + " parameters hold " + si(capBits) + " bits; a corpus of " + si(tokens) + " tokens at " + hpt.toFixed(1) + " bits each carries " + si(corpusBits) + " bits, a ratio of " + (ratio >= 1 ? si(ratio) : "1/" + si(1 / ratio))];
  });

  /* ---------- boot ---------- */
  document.querySelectorAll("[data-fig]").forEach(host => {
    const spec = SPECS[host.dataset.fig];
    if (spec) { try { new Reel(host, spec); } catch (err) { console.error(host.dataset.fig, err); } }
  });
  window.__overparamReels = reels;

  /* ---------- live re-theme: CSS variables resolve on their own; re-render to be safe ---------- */
  const rerender = () => { reels.forEach(r => r.rerender()); labRenders.forEach(f => f()); };
  const mo = new MutationObserver(rerender);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
})();
