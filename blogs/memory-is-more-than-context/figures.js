/* =====================================================================
   Figures for "Memory Is More Than Context" (engine + figures 1-5).
   Each figure supplies frame(i, narrow, reel), which returns a complete SVG
   frame for stage i. The shared Reel engine holds each stage, then in the last
   30% of a stage blends to the next: marks that differ fade out during the
   first half of the blend and the new ones fade in during the second half, so
   text never cross-fades on top of other text. Colours are --fx-* custom
   properties written into style="", so every figure re-themes live with the
   site toggle. Below 640px of stage width each figure draws a narrow layout
   (text stays at 11px or more on a 390px phone).
   ===================================================================== */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var REDUCE = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var V = function (n) { return "var(--fx-" + n + ")"; };
  var C = {
    mint: V("mint"), sky: V("sky"), amber: V("amber"), rose: V("rose"), violet: V("violet"), teal: V("teal"),
    txt: V("txt"), dim: V("dim"), faint: V("faint"), grid: V("grid"), card: V("card"), line: V("card-line"),
    off: V("off"), track: V("track")
  };
  var DISP = "Geist, sans-serif", MONO = "Geist Mono, monospace";
  var NARROW_AT = 640;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeIO(t) { return t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (t * 6 - 15) + 10); }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function n1(v) { return String(Math.round(v * 10) / 10); }
  function fmt(n) { return Math.round(n).toLocaleString("en-US"); }

  /* ---------- SVG string helpers (every mark is one element) ---------- */
  function sty(o) {
    var s = [];
    if (o.fill) s.push("fill:" + o.fill);
    if (o.fo != null) s.push("fill-opacity:" + o.fo);
    if (o.stroke) s.push("stroke:" + o.stroke);
    if (o.so != null) s.push("stroke-opacity:" + o.so);
    return ' style="' + s.join(";") + '"';
  }
  function opa(o) { return o.op != null && o.op < 0.999 ? ' opacity="' + Math.round(o.op * 100) / 100 + '"' : ""; }
  function T(x, y, s, o) {
    o = o || {};
    if (o.op === 0 || s === "" || s == null) return "";
    return '<text x="' + n1(x) + '" y="' + n1(y) + '" font-family="' + (o.mono ? MONO : DISP) + '" font-size="' + (o.size || 14) + '"' +
      (o.weight ? ' font-weight="' + o.weight + '"' : "") + (o.anchor ? ' text-anchor="' + o.anchor + '"' : "") +
      (o.ls ? ' letter-spacing="' + o.ls + '"' : "") + opa(o) + sty({ fill: o.fill || C.txt }) + ">" + esc(s) + "</text>";
  }
  function R(x, y, w, h, o) {
    o = o || {};
    if (o.op === 0) return "";
    return '<rect x="' + n1(x) + '" y="' + n1(y) + '" width="' + n1(Math.max(0, w)) + '" height="' + n1(Math.max(0, h)) + '" rx="' + (o.rx == null ? 3 : o.rx) + '"' +
      sty({ fill: o.fill || "none", fo: o.fo, stroke: o.stroke, so: o.so }) + (o.stroke ? ' stroke-width="' + (o.sw || 1) + '"' : "") +
      (o.dash ? ' stroke-dasharray="' + o.dash + '"' : "") + opa(o) + "/>";
  }
  function L(x1, y1, x2, y2, o) {
    o = o || {};
    if (o.op === 0) return "";
    return '<line x1="' + n1(x1) + '" y1="' + n1(y1) + '" x2="' + n1(x2) + '" y2="' + n1(y2) + '"' + sty({ stroke: o.stroke || C.faint, so: o.so }) +
      ' stroke-width="' + (o.sw || 1.2) + '" stroke-linecap="round"' + (o.dash ? ' stroke-dasharray="' + o.dash + '"' : "") + opa(o) + "/>";
  }
  function P(d, o) {
    o = o || {};
    if (o.op === 0) return "";
    return '<path d="' + d + '"' + sty({ fill: o.fill || "none", fo: o.fo, stroke: o.stroke, so: o.so }) + (o.stroke ? ' stroke-width="' + (o.sw || 1.2) + '"' : "") +
      ' stroke-linecap="round" stroke-linejoin="round"' + (o.dash ? ' stroke-dasharray="' + o.dash + '"' : "") + opa(o) + "/>";
  }
  function Ci(cx, cy, r, o) {
    o = o || {};
    if (o.op === 0) return "";
    return '<circle cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + r + '"' + sty({ fill: o.fill || "none", fo: o.fo, stroke: o.stroke }) +
      (o.stroke ? ' stroke-width="' + (o.sw || 1.2) + '"' : "") + opa(o) + "/>";
  }
  function head(x, y, a, col, o) {
    var s = (o && o.hs) || 8;
    return P("M" + n1(x) + " " + n1(y) + " L" + n1(x - s * Math.cos(a - 0.42)) + " " + n1(y - s * Math.sin(a - 0.42)) +
      " L" + n1(x - s * Math.cos(a + 0.42)) + " " + n1(y - s * Math.sin(a + 0.42)) + " Z", { fill: col, op: o && o.op });
  }
  /* straight arrow */
  function AL(x1, y1, x2, y2, col, o) {
    o = o || {};
    var a = Math.atan2(y2 - y1, x2 - x1);
    return L(x1, y1, x2 - Math.cos(a) * 4, y2 - Math.sin(a) * 4, { stroke: col, sw: o.sw || 1.5, op: o.op, dash: o.dash }) + head(x2, y2, a, col, o);
  }
  /* polyline arrow through points [[x,y],...] */
  function AP(pts, col, o) {
    o = o || {};
    var d = "M" + pts.map(function (p) { return n1(p[0]) + " " + n1(p[1]); }).join(" L");
    var a = pts[pts.length - 1], b = pts[pts.length - 2];
    return P(d, { stroke: col, sw: o.sw || 1.5, op: o.op, dash: o.dash }) + head(a[0], a[1], Math.atan2(a[1] - b[1], a[0] - b[0]), col, o);
  }
  /* word wrap by estimated pixel width */
  function wrap(s, maxW, size, mono) {
    var cw = (size || 14) * (mono ? 0.61 : 0.56);
    var n = Math.max(6, Math.floor(maxW / cw));
    var w = String(s).split(" "), out = [], cur = "";
    for (var i = 0; i < w.length; i++) {
      if (cur && (cur + " " + w[i]).length > n) { out.push(cur); cur = w[i]; } else cur = cur ? cur + " " + w[i] : w[i];
    }
    if (cur) out.push(cur);
    return out;
  }
  /* wrapped text block; returns {svg, h} */
  function TW(x, y, s, maxW, lh, o) {
    o = o || {};
    var lines = wrap(s, maxW, o.size || 14, o.mono);
    var out = "";
    for (var k = 0; k < lines.length; k++) out += T(x, y + k * lh, lines[k], o);
    return { svg: out, h: lines.length * lh, n: lines.length };
  }
  function tw(x, y, s, maxW, lh, o) { return TW(x, y, s, maxW, lh, o).svg; }
  /* small uppercase label */
  function lab(x, y, s, o) {
    o = o || {};
    return T(x, y, s.toUpperCase(), { size: o.size || 12, fill: o.fill || C.faint, ls: "0.08em", anchor: o.anchor, weight: 500, op: o.op, mono: true });
  }
  var MARK = /<text\b[^>]*>[^<]*<\/text>|<(?:rect|line|path|circle)\b[^>]*\/>/g;

  /* ---------- shared reel engine ---------- */
  var reels = [];
  window.__memReels = reels;
  function blend(A, B, t) {
    var cb = new Map(), ca = new Map();
    B.forEach(function (s) { cb.set(s, (cb.get(s) || 0) + 1); });
    A.forEach(function (s) { ca.set(s, (ca.get(s) || 0) + 1); });
    function wrapOp(s, op) { return op <= 0.004 ? "" : '<g opacity="' + (Math.round(op * 1000) / 1000) + '">' + s + "</g>"; }
    var out = "", used = new Map();
    if (t < 0.5) {
      A.forEach(function (s) { var u = used.get(s) || 0; if (u < (cb.get(s) || 0)) { used.set(s, u + 1); out += s; } else out += wrapOp(s, 1 - 2 * t); });
    } else {
      B.forEach(function (s) { var u = used.get(s) || 0; if (u < (ca.get(s) || 0)) { used.set(s, u + 1); out += s; } else out += wrapOp(s, 2 * t - 1); });
    }
    return out;
  }
  function Reel(host, spec) {
    this.host = host; this.spec = spec; this.n = spec.stages.length;
    this.dwell = spec.dwell || 3600; this.phase = 0; this.speed = 1; this.state = {};
    this.wantPlay = !REDUCE; this.onScreen = false; this.tween = null; this.resumeAt = 0;
    this.lastTxt = ""; this.lastOut = null; this.lastCap = "";
    this.stageEl = host.querySelector(".animation-stage");
    this.svg = document.createElementNS(NS, "svg");
    this.svg.setAttribute("role", "img");
    this.svg.setAttribute("aria-label", host.getAttribute("aria-label") || "");
    this.stageEl.appendChild(this.svg);
    this.cap = document.createElement("p");
    this.cap.className = "stage-cap"; this.cap.setAttribute("aria-live", "polite");
    this.stageEl.insertAdjacentElement("afterend", this.cap);
    var after = this.cap;
    if (spec.lab) {
      var lb = document.createElement("div");
      lb.className = "lab";
      after.insertAdjacentElement("afterend", lb); after = lb;
      spec.lab(this, lb);
    }
    if (spec.init) spec.init(this);
    this.buildControls(after);
    this.render();
    io.observe(host);
    reels.push(this);
  }
  Reel.prototype.buildControls = function (after) {
    var self = this;
    var bar = document.createElement("div");
    bar.className = "animation-controls"; bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Animation controls");
    function mk(label, attrs) { var b = document.createElement("button"); b.type = "button"; b.textContent = label; for (var k in attrs) b.setAttribute(k, attrs[k]); bar.appendChild(b); return b; }
    this.prevBtn = mk("Previous", { "data-action": "previous", "aria-label": "Previous stage" });
    this.playBtn = mk(this.wantPlay ? "Pause" : "Play", { "data-action": "play-pause", "aria-label": this.wantPlay ? "Pause animation" : "Play animation", "aria-pressed": String(this.wantPlay) });
    this.nextBtn = mk("Next", { "data-action": "next", "aria-label": "Next stage" });
    this.speedBtns = [0.5, 1, 2].map(function (s) { return mk(s + "x", { "data-speed": String(s), "aria-label": "Play at " + s + " times speed", "aria-pressed": String(s === 1) }); });
    this.status = document.createElement("span");
    this.status.className = "animation-status"; this.status.setAttribute("aria-live", "polite");
    bar.appendChild(this.status);
    this.prevBtn.onclick = function () { self.step(-1); };
    this.nextBtn.onclick = function () { self.step(1); };
    this.playBtn.onclick = function () {
      if (!self.wantPlay) { var p = self.phase % 1; if (p > 0.7) self.phase = Math.ceil(self.phase) % self.n; }
      self.setPlay(!self.wantPlay);
      if (!self.wantPlay) { self.snap(); }
    };
    this.speedBtns.forEach(function (b) {
      b.onclick = function () {
        self.speed = parseFloat(b.dataset.speed);
        self.speedBtns.forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      };
    });
    after.insertAdjacentElement("afterend", bar);
  };
  Reel.prototype.setPlay = function (v) {
    this.wantPlay = v; this.resumeAt = 0;
    this.playBtn.textContent = v ? "Pause" : "Play";
    this.playBtn.setAttribute("aria-pressed", String(v));
    this.playBtn.setAttribute("aria-label", v ? "Pause animation" : "Play animation");
  };
  /* land on a complete frame: the nearest whole stage */
  Reel.prototype.snap = function () {
    var p = this.phase % 1;
    this.phase = p > 0.7 ? Math.ceil(this.phase) % this.n : Math.floor(this.phase);
    this.tween = null; this.render();
  };
  Reel.prototype.step = function (dir) {
    var was = this.wantPlay;
    this.setPlay(false);
    if (was) this.resumeAt = performance.now() + 14000;
    var cur = this.tween ? this.tween.to : this.phase;
    var target = dir > 0 ? Math.floor(cur + 1e-6) + 1 : Math.ceil(cur - 1e-6) - 1;
    if (REDUCE) { this.phase = ((target % this.n) + this.n) % this.n; this.tween = null; this.render(); }
    else {
      /* jump to the end of the current stage's hold, then blend into the target */
      var from = dir > 0 ? target - 1 + 0.7 : target;
      if (dir < 0) { this.phase = ((target % this.n) + this.n) % this.n; this.tween = null; this.render(); return; }
      this.tween = { from: from, to: target, t: 0, dur: 520 };
    }
  };
  Reel.prototype.advance = function (dt) {
    if (this.tween) {
      this.tween.t += dt;
      var k = clamp(this.tween.t / this.tween.dur, 0, 1);
      this.phase = lerp(this.tween.from, this.tween.to, k);
      if (k >= 1) { this.phase = ((this.tween.to % this.n) + this.n) % this.n; this.tween = null; }
      this.render(); return;
    }
    if (!(this.wantPlay && this.onScreen)) {
      if (this.resumeAt && performance.now() > this.resumeAt && this.onScreen) this.setPlay(true);
      return;
    }
    this.phase += (dt / this.dwell) * this.speed;
    while (this.phase >= this.n) this.phase -= this.n;
    this.render();
  };
  Reel.prototype.narrow = function () { return (this.stageEl.clientWidth || 900) < NARROW_AT; };
  Reel.prototype.render = function () {
    var p = ((this.phase % this.n) + this.n) % this.n;
    var i = Math.min(this.n - 1, Math.floor(p + 1e-9)), u = Math.max(0, p - i);
    var N = this.narrow();
    var sz = this.spec.size(N);
    var vb = "0 0 " + sz[0] + " " + sz[1];
    if (this.svg.getAttribute("viewBox") !== vb) this.svg.setAttribute("viewBox", vb);
    var A = this.spec.frame(i, N, this), out;
    if (!REDUCE && u > 0.7) {
      var t = easeIO((u - 0.7) / 0.3);
      var B = this.spec.frame((i + 1) % this.n, N, this);
      out = blend(A.match(MARK) || [], B.match(MARK) || [], t);
    } else out = A;
    if (out !== this.lastOut) { this.svg.innerHTML = out; this.lastOut = out; }
    var txt = "Stage " + String(i + 1).padStart(2, "0") + " / " + String(this.n).padStart(2, "0");
    if (txt !== this.lastTxt) { this.status.textContent = txt; this.lastTxt = txt; }
    var st = this.spec.stages[i];
    var c = typeof st.c === "function" ? st.c(this) : st.c;
    var cap = "<b>" + esc(st.t) + ".</b> " + esc(c);
    if (cap !== this.lastCap) { this.cap.innerHTML = cap; this.lastCap = cap; }
  };
  /* go straight to a stage (used by the checking scripts and sliders) */
  Reel.prototype.go = function (ph) { this.tween = null; this.phase = ph; this.render(); };

  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      for (var k = 0; k < reels.length; k++) if (reels[k].host === e.target) reels[k].onScreen = e.intersectionRatio > 0.2;
    });
  }, { threshold: [0, 0.2, 0.6] });
  var prevT = performance.now();
  function loop(now) { var dt = Math.min(60, now - prevT); prevT = now; for (var k = 0; k < reels.length; k++) reels[k].advance(dt); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
  /* live re-theme and responsive re-layout */
  function rerender() { reels.forEach(function (r) { r.lastOut = null; r.render(); }); }
  var mo = new MutationObserver(rerender);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  var rzT = null;
  window.addEventListener("resize", function () { clearTimeout(rzT); rzT = setTimeout(rerender, 120); });

  /* slider helper for lab controls */
  function slider(box, o, onChange) {
    var f = document.createElement("div"); f.className = "lab-field";
    var id = o.id;
    f.innerHTML = '<label for="' + id + '">' + o.label + '</label><input type="range" id="' + id + '" min="' + o.min + '" max="' + o.max + '" step="' + o.step + '" value="' + o.value + '" /><output for="' + id + '" id="' + id + '-out"></output>';
    box.appendChild(f);
    var inp = f.querySelector("input"), out = f.querySelector("output");
    function upd() { var v = parseFloat(inp.value); out.textContent = o.fmt ? o.fmt(v) : String(v); onChange(v); }
    inp.addEventListener("input", upd);
    out.textContent = o.fmt ? o.fmt(o.value) : String(o.value);
    return inp;
  }
  function toggles(box, o, onChange) {
    var f = document.createElement("div"); f.className = "lab-field";
    f.innerHTML = '<span class="lab-name" id="' + o.id + '-label">' + o.label + '</span><div class="lab-toggles" id="' + o.id + '" role="group" aria-labelledby="' + o.id + '-label"></div>';
    box.appendChild(f);
    var g = f.querySelector(".lab-toggles");
    var btns = o.opts.map(function (op) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = op[1]; b.dataset.v = op[0];
      b.setAttribute("aria-pressed", String(op[0] === o.value));
      b.onclick = function () { btns.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); onChange(op[0]); };
      g.appendChild(b); return b;
    });
  }

  var MF = window.__MemFig = {
    C: C, T: T, R: R, L: L, P: P, Ci: Ci, AL: AL, AP: AP, TW: TW, tw: tw, wrap: wrap, lab: lab, head: head,
    clamp: clamp, lerp: lerp, fmt: fmt, esc: esc, n1: n1, slider: slider, toggles: toggles,
    SPECS: {}, reg: function (id, spec) { MF.SPECS[id] = spec; },
    boot: function () {
      for (var id in MF.SPECS) {
        var host = document.getElementById(id);
        if (host) new Reel(host, MF.SPECS[id]);
      }
    }
  };
  var reg = MF.reg;

  /* =====================================================================
     FIG 01 - three substrates
     ===================================================================== */
  (function () {
    var TOKS = ["system policy", "tool schemas", "retrieved memory", "plan and state", "recent turns", "user request"];
    var CARDS = [
      { n: "Parametric", k: "θ", col: C.violet, rows: [["where", "in the weights"], ["size", "enormous"], ["token cost", "none"], ["editable", "not precisely"], ["attributable", "no"], ["forgettable", "no"]] },
      { n: "Contextual", k: "x₁:ₙ", col: C.sky, rows: [["where", "this forward pass"], ["size", "bounded by B"], ["token cost", "the whole bill"], ["editable", "completely"], ["attributable", "yes"], ["forgettable", "automatically"]] },
      { n: "External", k: "M", col: C.mint, rows: [["where", "outside the model"], ["size", "unbounded"], ["token cost", "only what you load"], ["editable", "yes, per record"], ["attributable", "yes, with provenance"], ["forgettable", "yes, on request"]] }
    ];
    var STORE = ["(user, prefers, long-form)", "ep 41: deploy failed, scope", "skill: rebuild_index()"];
    function geo(N) {
      if (!N) return { W: 960, H: 476, ctx: [20, 50, 290, 226], llm: [380, 80, 200, 170], out: [650, 80, 290, 170], st: [340, 340, 280, 112] };
      return { W: 360, H: 712, ctx: [10, 30, 340, 212], llm: [80, 284, 200, 92], out: [10, 418, 340, 96], st: [10, 574, 340, 112] };
    }
    function diagram(i, N) {
      var g = geo(N), s = "";
      var c = g.ctx, m = g.llm, o = g.out, st = g.st;
      var cold = i === 3 || i === 4; /* after return */
      var cActive = i === 2 || i === 5;
      // context window
      s += R(c[0], c[1], c[2], c[3], { fill: C.card, stroke: cActive ? C.sky : C.line, sw: cActive ? 2 : 1 });
      s += lab(c[0] + 14, c[1] + 24, i === 4 ? "context window, call t+1" : "context window xₜ", { fill: cActive ? C.sky : C.faint });
      var rowH = N ? 24 : 27;
      for (var k = 0; k < TOKS.length; k++) {
        var yy = c[1] + 38 + k * rowH;
        if (i === 4 && k !== 0 && k !== 1) {
          s += R(c[0] + 14, yy, c[2] - 28, rowH - 6, { fill: "none", stroke: C.line, dash: "3 3", rx: 2 });
          continue;
        }
        var memRow = k === 2 && i === 5;
        s += R(c[0] + 14, yy, c[2] - 28, rowH - 6, { fill: memRow ? C.mint : C.sky, fo: cold ? 0.06 : 0.16, rx: 2 });
        s += T(c[0] + 22, yy + rowH - 11, TOKS[k], { size: N ? 13 : 14, fill: cold ? C.faint : C.txt });
      }
      if (i === 3) s += T(c[0] + c[2] / 2, c[1] + c[3] - 8, "discarded when the call returns", { size: 13, fill: C.rose, anchor: "middle" });
      if (i === 4) s += T(c[0] + c[2] / 2, c[1] + c[3] - 8, "nothing carried over automatically", { size: 13, fill: C.amber, anchor: "middle" });
      // LLM
      var mA = i === 1;
      s += R(m[0], m[1], m[2], m[3], { fill: C.card, stroke: mA ? C.violet : C.line, sw: mA ? 2 : 1 });
      s += T(m[0] + m[2] / 2, m[1] + (N ? 34 : 44), "LLM", { size: N ? 22 : 26, weight: 600, anchor: "middle" });
      s += T(m[0] + m[2] / 2, m[1] + (N ? 62 : 80), "weights θ, frozen", { size: 14, fill: C.violet, anchor: "middle" });
      if (!N) for (var r = 0; r < 3; r++) for (var q = 0; q < 10; q++) {
        var v = ((r * 10 + q) * 37 % 11) / 11;
        s += R(m[0] + 28 + q * 15, m[1] + 98 + r * 15, 11, 10, { fill: C.violet, fo: 0.15 + v * 0.45, rx: 1 });
      }
      if (N) s += T(m[0] + m[2] / 2, m[1] + 82, "same input, same distribution", { size: 12, fill: C.faint, anchor: "middle" });
      else s += T(m[0] + m[2] / 2, m[1] + m[3] - 12, "same input, same output", { size: 12, fill: C.faint, anchor: "middle" });
      // output
      s += R(o[0], o[1], o[2], o[3], { fill: C.card, stroke: C.line });
      s += lab(o[0] + 14, o[1] + 24, "response yₜ");
      s += T(o[0] + 14, o[1] + 52, 'call deploy(env="staging")', { size: 13, mono: true });
      s += T(o[0] + 14, o[1] + 74, "401: missing scope", { size: 13, mono: true, fill: C.rose });
      // arrows between
      if (!N) {
        s += AL(c[0] + c[2] + 8, m[1] + m[3] / 2, m[0] - 8, m[1] + m[3] / 2, C.sky);
        s += T((c[0] + c[2] + m[0]) / 2, m[1] + m[3] / 2 - 12, "xₜ", { size: 15, anchor: "middle", fill: C.sky });
        s += AL(m[0] + m[2] + 8, m[1] + m[3] / 2, o[0] - 8, m[1] + m[3] / 2, C.sky);
        s += T((m[0] + m[2] + o[0]) / 2, m[1] + m[3] / 2 - 12, "yₜ", { size: 15, anchor: "middle", fill: C.sky });
      } else {
        s += AL(180, c[1] + c[3] + 6, 180, m[1] - 6, C.sky);
        s += T(194, (c[1] + c[3] + m[1]) / 2 + 5, "xₜ", { size: 15, fill: C.sky });
        s += AL(180, m[1] + m[3] + 6, 180, o[1] - 6, C.sky);
        s += T(194, (m[1] + m[3] + o[1]) / 2 + 5, "yₜ", { size: 15, fill: C.sky });
      }
      // store
      if (i < 5) {
        s += R(st[0], st[1], st[2], st[3], { fill: "none", stroke: C.line, dash: "5 4" });
        s += T(st[0] + st[2] / 2, st[1] + st[3] / 2 - 4, "no external store yet", { size: 14, anchor: "middle", fill: C.faint });
        s += T(st[0] + st[2] / 2, st[1] + st[3] / 2 + 18, "nothing persists between calls", { size: 13, anchor: "middle", fill: C.faint });
      }
      if (i >= 5) {
        s += R(st[0], st[1], st[2], st[3], { fill: C.card, stroke: C.mint, sw: 1.6 });
        s += lab(st[0] + 14, st[1] + 24, "external persistent store", { fill: C.mint });
        for (var z = 0; z < STORE.length; z++) {
          s += R(st[0] + 14, st[1] + 36 + z * 23, st[2] - 28, 18, { fill: C.mint, fo: 0.12, rx: 2 });
          s += T(st[0] + 20, st[1] + 50 + z * 23, STORE[z], { size: 12.5, mono: true });
        }
        if (!N) {
          s += AP([[o[0] + o[2] / 2, o[1] + o[3] + 6], [o[0] + o[2] / 2, st[1] + st[3] / 2], [st[0] + st[2] + 8, st[1] + st[3] / 2]], C.mint);
          s += T(o[0] + o[2] / 2 + 12, st[1] + st[3] / 2 - 12, "write", { size: 14, fill: C.mint });
        } else {
          s += AL(180, o[1] + o[3] + 6, 180, st[1] - 6, C.mint);
          s += T(194, (o[1] + o[3] + st[1]) / 2 + 5, "write", { size: 14, fill: C.mint });
        }
      }
      if (i >= 6) {
        if (!N) {
          s += AP([[st[0] - 8, st[1] + st[3] / 2], [c[0] + c[2] / 2, st[1] + st[3] / 2], [c[0] + c[2] / 2, c[1] + c[3] + 6]], C.sky);
          s += T(c[0] + c[2] / 2 - 12, st[1] + st[3] / 2 - 12, "read", { size: 14, fill: C.sky, anchor: "end" });
        } else {
          s += AP([[st[0] + st[2] - 4, st[1] - 2], [st[0] + st[2] - 4, st[1] - 14], [352, st[1] - 14], [352, c[1] + c[3] / 2], [c[0] + c[2] + 4, c[1] + c[3] / 2]], C.sky, { sw: 1.4 });
        }
      }
      if (i === 6) {
        var tx = N ? "the agent decides what crosses both arrows" : "the agent is the program that decides what crosses these two arrows";
        s += T(N ? 180 : 480, N ? 706 : 466, tx, { size: 13.5, fill: C.amber, anchor: "middle" });
      }
      return s;
    }
    function cards(i, N) {
      var s = "";
      if (!N) {
        for (var k = 0; k < 3; k++) {
          var x = 20 + k * 312, y = 16, w = 296, h = 396, hi = i === 8 && k === 2;
          s += R(x, y, w, h, { fill: C.card, stroke: hi ? CARDS[k].col : C.line, sw: hi ? 2 : 1 });
          s += T(x + 16, y + 32, CARDS[k].n + " memory", { size: 17, weight: 600, fill: CARDS[k].col });
          s += T(x + w - 16, y + 32, CARDS[k].k, { size: 16, anchor: "end", fill: C.dim });
          for (var r = 0; r < 6; r++) {
            var yy = y + 70 + r * 54;
            s += lab(x + 16, yy, CARDS[k].rows[r][0]);
            s += T(x + 16, yy + 22, CARDS[k].rows[r][1], { size: 15 });
            if (r < 5) s += L(x + 16, yy + 36, x + w - 16, yy + 36, { stroke: C.line });
          }
        }
        if (i === 8) s += T(480, 446, "durable, editable, attributable and deletable: only external memory has all four", { size: 14, fill: C.mint, anchor: "middle" });
        return s;
      }
      for (var k2 = 0; k2 < 3; k2++) {
        var y2 = 8 + k2 * 214, hi2 = i === 8 && k2 === 2;
        s += R(10, y2, 340, 200, { fill: C.card, stroke: hi2 ? CARDS[k2].col : C.line, sw: hi2 ? 2 : 1 });
        s += T(24, y2 + 26, CARDS[k2].n + " memory  " + CARDS[k2].k, { size: 15, weight: 600, fill: CARDS[k2].col });
        for (var r2 = 0; r2 < 6; r2++) {
          var yy2 = y2 + 54 + r2 * 24;
          s += T(24, yy2, CARDS[k2].rows[r2][0], { size: 12.5, fill: C.faint });
          s += T(130, yy2, CARDS[k2].rows[r2][1], { size: 13 });
        }
      }
      if (i === 8) s += T(180, 662, "only external memory has all four:", { size: 13, fill: C.mint, anchor: "middle" }) +
        T(180, 680, "durable, editable, attributable, deletable", { size: 13, fill: C.mint, anchor: "middle" });
      return s;
    }
    reg("fig-substrates", {
      size: function (N) { var g = geo(N); return [g.W, g.H]; },
      stages: [
        { t: "One call", c: "Tokens in, tokens out. The primitive is a pure function: the same input gives the same output distribution, and nothing survives the return." },
        { t: "Parametric memory", c: "Everything the model knows from training lives in θ. It is free at inference, and impossible to edit precisely, to attribute or to revoke." },
        { t: "Contextual memory", c: "The tokens present in this forward pass. Fresh, attributable and fully editable, and the only thing you actually pay for." },
        { t: "The call returns", c: "The context is gone. The KV cache is evicted, or reused only as a latency optimisation. It is not a state channel between calls." },
        { t: "Call t+1 starts empty", c: "Nothing from the previous call carries over automatically. If it matters later, some program outside the model has to put it back as tokens." },
        { t: "Write", c: "That program is the agent. It selects from the observation stream and commits records to an external store that outlives any single call." },
        { t: "Read", c: "On the next call it retrieves from that store into the fresh context window. The two arrows, write and read, are the whole subject of this post." },
        { t: "Compared", c: "Laid side by side, the three substrates differ on every property that matters in operation." },
        { t: "Why the third box exists", c: "Only external memory is durable, editable, attributable and deletable at once. It exists to bridge a frozen θ and a transient x." }
      ],
      frame: function (i, N) { return i >= 7 ? cards(i, N) : diagram(i, N); }
    });
  })();

  /* =====================================================================
     FIG 02 - assembling one context window
     ===================================================================== */
  (function () {
    var BUDGET = 32000;
    var B = [
      { k: "S", n: "system and policy", t: 1200, col: C.violet, note: "Stable across the whole session. Put it first so the prefix cache holds." },
      { k: "T", n: "tool definitions", t: 2600, col: C.teal, note: "Every unused schema is rent: nine tools you never call still cost 2,600 tokens." },
      { k: "F", n: "durable facts", t: 700, col: C.mint, note: "User and project facts that rarely change. Cheap and high density." },
      { k: "P", n: "plan and task state", t: 900, col: C.amber, note: "Rewritten in place each step, not appended: a plan, not a log." },
      { k: "M", n: "retrieved memories", t: 1800, col: C.sky, note: "The part you control most directly. 8 of 30 candidates survived selection." },
      { k: "H", n: "recent conversation", t: 5400, col: C.dim, note: "Grows without bound unless something compacts it." },
      { k: "O", n: "tool observations", t: 14200, col: C.rose, note: "The silent budget killer: one directory listing, one stack trace, one API dump." },
      { k: "U", n: "current user message", t: 260, col: C.txt, note: "The only block you did not choose." }
    ];
    function tok(k, i) { if (i === 10) { if (k === 6) return 900; if (k === 5) return 800; } return B[k].t; }
    reg("fig-assembly", {
      size: function (N) { return N ? [360, 560] : [960, 430]; },
      stages: [
        { t: "An empty budget", c: "One context window, 32,000 tokens wide. Every block that goes in displaces something else." },
        { t: "S, system and policy", c: "Standing instructions. Small, stable and first: everything before the first change is a prefix-cache hit." },
        { t: "T, tool definitions", c: "Schemas for the tools currently exposed. Twice the size of the system prompt, and paid on every step whether or not a tool is called." },
        { t: "F, durable facts", c: "The user and project facts that rarely change. The highest density in the window: 700 tokens that shape every decision." },
        { t: "P, plan and task state", c: "What we are doing, what is done, what is open. Rewritten each step rather than appended." },
        { t: "M, retrieved memories", c: "Eight memories survived from thirty candidates. This is the block that memory engineering controls." },
        { t: "H, recent conversation", c: "Turns since the last compaction. It grows until something summarises it." },
        { t: "O, tool observations", c: "Here is where the budget goes. Raw tool output is by far the largest block, and almost none of it matters after the first read." },
        { t: "U, the user message", c: "The only block you did not choose: 260 of 27,060 tokens, under one percent of what the model reads." },
        { t: "The real ratio", c: "The system chose 26,800 of the 27,060 tokens. Prompt engineering works on the last 1%; context engineering works on the rest." },
        { t: "Compaction", c: "Summarise the observations and compact the history, and the same step fits in 9,160 tokens: a 3× cut, entirely from the two blocks nobody writes prompts about." }
      ],
      frame: function (i, N) {
        var s = "", W = N ? 360 : 960, x0 = N ? 10 : 20, bw = W - 2 * x0;
        var nIn = Math.min(i, 8);
        var used = 0, kk;
        for (kk = 0; kk < nIn; kk++) used += tok(kk, i);
        // headline numbers
        s += lab(x0, 22, N ? "budget 32,000 tokens" : "context window, budget 32,000 tokens");
        s += T(x0 + bw, 24, fmt(used) + " used", { size: N ? 15 : 17, weight: 600, anchor: "end", fill: used > 20000 ? C.rose : C.txt });
        // the bar
        var by = 38, bh = N ? 30 : 38;
        s += R(x0, by, bw, bh, { fill: C.track, rx: 2 });
        var x = x0;
        for (kk = 0; kk < nIn; kk++) {
          var w = bw * tok(kk, i) / BUDGET;
          s += R(x, by, Math.max(1, w - 1), bh, { fill: B[kk].col, fo: kk === i - 1 ? 0.85 : 0.5, rx: 1 });
          if (w > 24) s += T(x + w / 2, by + bh / 2 + 5, B[kk].k, { size: 13, anchor: "middle", weight: 600, fill: C.txt });
          x += w;
        }
        // rows
        var ry = by + bh + (N ? 30 : 34), rh = N ? 27 : 28;
        var colW = N ? bw : 520;
        for (kk = 0; kk < 8; kk++) {
          var on = kk < nIn, cur = kk === i - 1 && i <= 8;
          var y = ry + kk * rh;
          s += R(x0, y - 15, 20, 20, { fill: B[kk].col, fo: on ? 0.6 : 0.12, rx: 2 });
          s += T(x0 + 10, y, B[kk].k, { size: 12.5, anchor: "middle", weight: 600, fill: C.txt, op: on ? 1 : 0.5 });
          s += T(x0 + 30, y, B[kk].n, { size: 14, fill: on ? C.txt : C.faint, weight: cur ? 600 : 400 });
          var tv = tok(kk, i);
          var tvs = fmt(tv) + (i === 10 && (kk === 5 || kk === 6) ? " (was " + fmt(B[kk].t) + ")" : "");
          s += T(x0 + colW, y, on ? tvs : "", { size: 13, mono: true, anchor: "end", fill: (i === 10 && (kk === 5 || kk === 6)) ? C.mint : C.dim });
        }
        // note area
        var nx = N ? x0 : 580, ny = N ? ry + 8 * rh + 10 : ry - 14, nw = N ? bw : W - 600;
        if (i >= 1 && i <= 8) {
          var b = B[i - 1];
          s += R(nx, ny, nw, N ? 92 : 120, { fill: C.card, stroke: b.col, sw: 1.4 });
          s += T(nx + 14, ny + 26, b.k + ": " + b.n, { size: 15, weight: 600, fill: b.col === C.txt ? C.txt : b.col });
          s += tw(nx + 14, ny + 50, b.note, nw - 28, 20, { size: 14, fill: C.dim });
        } else if (i === 0) {
          s += R(nx, ny, nw, N ? 92 : 120, { fill: "none", stroke: C.line, dash: "4 4" });
          s += tw(nx + 14, ny + 30, "Eight kinds of block compete for one budget. Only the last one is written by the user.", nw - 28, 20, { size: 14, fill: C.dim });
        } else if (i === 9) {
          s += R(nx, ny, nw, N ? 92 : 120, { fill: C.card, stroke: C.amber, sw: 1.4 });
          s += lab(nx + 14, ny + 24, "chosen by the system", { fill: C.amber });
          s += T(nx + 14, ny + 54, "26,800 tokens (99%)", { size: N ? 18 : 21, weight: 600 });
          s += T(nx + 14, ny + 78, "the user wrote 260 (about 1%)", { size: 14, fill: C.dim });
        } else {
          s += R(nx, ny, nw, N ? 92 : 120, { fill: C.card, stroke: C.mint, sw: 1.4 });
          s += lab(nx + 14, ny + 24, "after compaction", { fill: C.mint });
          s += T(nx + 14, ny + 54, "9,160 tokens", { size: N ? 18 : 21, weight: 600 });
          s += T(nx + 14, ny + 78, "observations extracted, history summarised", { size: 14, fill: C.dim });
        }
        return s;
      }
    });
  })();

  /* =====================================================================
     FIG 03 - a context budget filled three ways (lab)
     ===================================================================== */
  (function () {
    var ITEMS = [
      { n: "user prefers dark mode", u: 0.06, l: 20, tag: "trivia: cheap but idle" },
      { n: "project-x deploys via GitHub Actions", u: 0.85, l: 30, tag: "key fact" },
      { n: "deploys go through GH Actions (restated)", u: 0.84, l: 34, tag: "near-duplicate of #2" },
      { n: "project-x deploys via Jenkins (2025, stale)", u: 0.70, l: 32, tag: "contradicts #2" },
      { n: "deploy runbook §3, full text", u: 0.95, l: 2200, tag: "high value, awful density" },
      { n: "last deploy failed: missing scope read:user", u: 0.82, l: 42, tag: "episode" },
      { n: "fix: add read:user to the staging config", u: 0.68, l: 38, tag: "complements #6" },
      { n: "user Q2 travel plans", u: -0.15, l: 260, tag: "distractor: negative utility" },
      { n: "staging runners are on image v3", u: 0.45, l: 28, tag: "context" }
    ];
    function utility(set) {
      var s = 0; set.forEach(function (k) { s += ITEMS[k].u; });
      function has(k) { return set.indexOf(k) >= 0; }
      if (has(1) && has(2)) s -= 1.02 * Math.min(ITEMS[1].u, ITEMS[2].u);
      if (has(1) && has(3)) s -= 0.95;
      if (has(5) && has(6)) s += 0.28;
      return s;
    }
    function tokens(set) { var s = 0; set.forEach(function (k) { s += ITEMS[k].l; }); return s; }
    function selectBy(mode, Bd) {
      var chosen = [], rejected = {}, i;
      if (mode !== "marginal") {
        var order = ITEMS.map(function (_, k) { return k; }).sort(function (a, b) {
          return mode === "relevance" ? ITEMS[b].u - ITEMS[a].u : ITEMS[b].u / ITEMS[b].l - ITEMS[a].u / ITEMS[a].l;
        });
        order.forEach(function (c) { if (ITEMS[c].u > 0 && tokens(chosen) + ITEMS[c].l <= Bd) chosen.push(c); });
        return { chosen: chosen, rejected: rejected };
      }
      for (var guard = 0; guard < 24; guard++) {
        var best = -1, bestR = -1e9;
        for (i = 0; i < ITEMS.length; i++) {
          if (chosen.indexOf(i) >= 0 || tokens(chosen) + ITEMS[i].l > Bd) continue;
          var d = utility(chosen.concat([i])) - utility(chosen);
          if (d <= 0.0001) { if (rejected[i] == null) rejected[i] = { d: d, at: chosen.length }; continue; }
          if (d / ITEMS[i].l > bestR) { bestR = d / ITEMS[i].l; best = i; }
        }
        if (best < 0) break;
        chosen.push(best);
      }
      return { chosen: chosen, rejected: rejected };
    }
    var NAMES = { relevance: "top-k relevance", density: "density u/ℓ", marginal: "marginal gain Δ/ℓ" };
    var pickCap = [
      "Greedy selection begins. Watch which items are taken and which are passed over.",
      "Each pick is scored against what is already in the set, not in isolation.",
      "The complement pair is the interesting case: the fix is worth more once the failure episode is in.",
      "The near-duplicate has a marginal gain of about zero once its twin is in the set, so it is never selected.",
      "The contradicting stale fact has a negative marginal gain. Including it would make the context worse, not merely bigger."
    ];
    function shown(i, sel) { return i < 2 ? 0 : i >= 7 ? sel.chosen.length : Math.min(sel.chosen.length, i - 1); }
    reg("fig-knapsack", {
      size: function (N) { return N ? [360, 600] : [960, 400]; },
      lab: function (r, box) {
        r.state.B = 2300; r.state.mode = "marginal";
        MF.slider(box, { id: "knap-budget", label: "Context budget (tokens)", min: 600, max: 4800, step: 100, value: 2300, fmt: fmt }, function (v) { r.state.B = v; r.lastOut = null; r.render(); });
        MF.toggles(box, { id: "knap-strategy", label: "Selection strategy", value: "marginal", opts: [["relevance", "Top-k relevance"], ["density", "Density"], ["marginal", "Marginal gain"]] }, function (v) { r.state.mode = v; r.lastOut = null; r.render(); });
      },
      stages: [
        { t: "Nine candidates", c: "Everything retrieval put on the table. Each has a token cost and a utility for the current decision, and some of them interact." },
        { t: "Cost against utility", c: "Utility per token tells a different story. The runbook is the most useful single item and the worst buy: 2,200 tokens for one fact you could state in 30." },
        { t: "Pick 1", c: function (r) { return r.state.mode === "marginal" ? pickCap[0] : "Greedy selection under the " + NAMES[r.state.mode] + " rule begins."; } },
        { t: "Pick 2", c: function (r) { return r.state.mode === "marginal" ? pickCap[1] : "This rule scores each item on its own, ignoring what is already in the set."; } },
        { t: "Pick 3", c: function (r) { return r.state.mode === "marginal" ? pickCap[2] : "No interaction is visible to this rule: duplicates and contradictions look like ordinary items."; } },
        { t: "Pick 4", c: function (r) { return r.state.mode === "marginal" ? pickCap[3] : "Items keep going in in a fixed order until the budget runs out."; } },
        { t: "Pick 5", c: function (r) { return r.state.mode === "marginal" ? pickCap[4] : "Switch to marginal gain to see the interactions change the picks."; } },
        { t: "Budget spent", c: "No remaining item adds positive value within the budget. Change the budget slider and watch what falls out first." },
        { t: "Three rules compared", c: "Top-k relevance grabs the runbook and starves. Density does better. Marginal gain is the only rule that sees duplication, contradiction and complementarity at all." }
      ],
      frame: function (i, N, r) {
        var Bd = r.state.B, mode = r.state.mode;
        var sel = selectBy(mode, Bd), k = shown(i, sel), picked = sel.chosen.slice(0, k);
        var s = "", x0 = N ? 10 : 20, lw = N ? 340 : 540, rh = N ? 44 : 41;
        s += lab(x0, 20, N ? "budget " + fmt(Bd) + " · " + NAMES[mode] : "candidates, budget " + fmt(Bd) + " tokens, rule: " + NAMES[mode]);
        for (var j = 0; j < 9; j++) {
          var it = ITEMS[j], y = 34 + j * rh, on = picked.indexOf(j) >= 0;
          var rej = mode === "marginal" && !!sel.rejected[j] && ((j === 2 && i >= 5) || (j === 3 && i >= 6));
          var stroke = on ? C.mint : rej ? C.rose : C.line;
          s += R(x0, y, lw, rh - 6, { fill: C.card, stroke: stroke, sw: on || rej ? 1.5 : 1 });
          var nm = "#" + (j + 1) + "  " + it.n;
          s += T(x0 + 10, y + 16, nm, { size: N ? 12.5 : 13.5, weight: on ? 600 : 400 });
          var sub = on ? "selected" : rej ? (j === 2 ? "Δ ≈ 0, skipped" : "Δ < 0, excluded") : it.tag;
          var meta = fmt(it.l) + " tok · u " + it.u.toFixed(2) + (i === 1 ? " · u/ℓ " + (it.u / it.l * 1000).toFixed(1) + "‰" : "");
          if (N) {
            s += T(x0 + 10, y + 32, meta, { size: 12, mono: true, fill: C.dim });
            if (i !== 1) s += T(x0 + lw - 10, y + 32, sub, { size: 12, anchor: "end", fill: on ? C.mint : rej ? C.rose : C.faint });
          } else {
            s += T(x0 + lw - 10, y + 16, meta, { size: 12.5, mono: true, anchor: "end", fill: C.dim });
            s += T(x0 + 10, y + 31, sub, { size: 12, fill: on ? C.mint : rej ? C.rose : C.faint });
          }
        }
        // right / lower panel
        var px = N ? x0 : 590, py = N ? 34 + 9 * rh + 8 : 34, pw = N ? 340 : 350, ph = N ? 160 : 9 * rh - 6;
        s += R(px, py, pw, ph, { fill: "none", stroke: C.line });
        if (i < 2) {
          s += lab(px + 14, py + 24, i === 0 ? "the interactions" : "utility per token");
          var lines = i === 0 ? ["#3 restates #2: a duplicate", "#4 contradicts #2: harmful together", "#7 is worth more alongside #6", "#8 has negative utility"] :
            ["#2 key fact: 28.3‰ per token", "#6 episode: 19.5‰", "#5 runbook: 0.4‰", "#8 travel plans: below zero"];
          lines.forEach(function (ln, q) { s += T(px + 14, py + 52 + q * (N ? 24 : 28), ln, { size: N ? 13 : 14, fill: C.dim }); });
        } else if (i < 8) {
          s += lab(px + 14, py + 24, "selected context");
          var y2 = py + 46;
          picked.forEach(function (j2, q) {
            if (N && q > 3) return;
            var nm2 = "#" + (j2 + 1) + " " + ITEMS[j2].n;
            if (nm2.length > (N ? 34 : 45)) nm2 = nm2.slice(0, N ? 33 : 44) + "…";
            s += T(px + 14, y2 + q * (N ? 20 : 26), nm2, { size: N ? 12.5 : 13.5 });
          });
          if (N && picked.length > 4) s += T(px + 14, y2 + 4 * 20, "+ " + (picked.length - 4) + " more", { size: 12.5, fill: C.faint });
          s += T(px + 14, py + ph - 14, fmt(tokens(picked)) + " / " + fmt(Bd) + " tokens", { size: 13.5, mono: true, fill: C.dim });
          s += T(px + pw - 14, py + ph - 14, "U = " + utility(picked).toFixed(2), { size: 14, weight: 600, anchor: "end", fill: C.amber });
        } else {
          s += lab(px + 14, py + 24, "achieved utility at this budget");
          var modes = ["relevance", "density", "marginal"], bwid = pw - 28;
          modes.forEach(function (m, q) {
            var sl = selectBy(m, Bd), U = utility(sl.chosen), y3 = py + (N ? 44 : 60) + q * (N ? 38 : 78);
            s += T(px + 14, y3, NAMES[m], { size: 13.5, fill: m === mode ? C.txt : C.dim, weight: m === mode ? 600 : 400 });
            s += R(px + 14, y3 + 8, bwid, N ? 14 : 18, { fill: C.track, rx: 2 });
            s += R(px + 14, y3 + 8, bwid * clamp(U / 3.4, 0.01, 1), N ? 14 : 18, { fill: m === "marginal" ? C.mint : C.sky, fo: 0.7, rx: 2 });
            s += T(px + pw - 14, y3, "U = " + U.toFixed(2) + " · " + fmt(tokens(sl.chosen)) + " tok", { size: 12.5, mono: true, anchor: "end", fill: C.dim });
          });
        }
        return s;
      }
    });
  })();

  /* =====================================================================
     FIG 04 - position effects (schematic U curve)
     ===================================================================== */
  (function () {
    function util(x, n) {
      var depth = 0.20 + 0.30 * clamp((n - 4000) / 26000, 0, 1);
      var base = 0.94 - 0.16 * clamp((n - 4000) / 26000, 0, 1);
      var bowl = 1 - Math.exp(-Math.pow((x - 0.5) / 0.30, 2) * 1.6);
      return clamp(base - depth * (1 - bowl) + 0.05 * Math.pow(x, 6) * depth, 0.05, 1);
    }
    var POS = [0.02, 0.25, 0.5, 0.75, 0.98];
    reg("fig-position", {
      size: function (N) { return N ? [360, 420] : [960, 420]; },
      stages: [
        { t: "A short context", c: "Four thousand tokens and one relevant fact. Wherever it sits, the model finds it. Position is not yet a variable." },
        { t: "A long context, fact at the head", c: "Thirty thousand tokens now. At the very beginning, use is still high: the head of the context is well attended." },
        { t: "A quarter of the way in", c: "Already softer. Nothing changed about the fact, only where it sits relative to everything else." },
        { t: "The middle", c: "The dip. Same fact, same budget, same question, and the lowest chance of it being used. This is the effect Lost in the Middle named." },
        { t: "Three quarters", c: "Recovering as we approach the tail." },
        { t: "At the very end", c: "Back near the top. The two ends of the window are the two premium slots, and the region between them is where information is ignored." },
        { t: "The curve", c: "Sweeping the position gives a U. Its depth and asymmetry vary by model, task and length; the shape is the robust part, not the numbers." },
        { t: "Longer is worse everywhere", c: "Growing the context does not only move the dip, it lowers the whole curve. Capacity and use are different quantities." },
        { t: "The consequence", c: "Effective utility factorises into content and placement. Two contexts with identical information are not equally good, so building a context is sequencing, not only selection." }
      ],
      frame: function (i, N) {
        var s = "", W = N ? 360 : 960;
        var gx = N ? 44 : 80, gy = 124, gw = N ? 300 : 600, gh = N ? 200 : 240;
        var n = i === 0 ? 4000 : 30000;
        // context strip
        s += lab(N ? 10 : 20, 22, i === 0 ? "context: 4,000 tokens" : "context: 30,000 tokens");
        var sx = N ? 10 : 20, sw = N ? 340 : 920, sy = 34, sh = 26;
        var len = i === 0 ? sw * 0.25 : sw;
        s += R(sx, sy, len, sh, { fill: C.track, rx: 2 });
        var fp = i <= 5 ? POS[Math.max(0, i - 1)] : (i === 0 ? 0.5 : -1);
        if (i === 0) fp = 0.5;
        if (fp >= 0) {
          var fx = sx + fp * (len - 12);
          s += R(fx, sy - 3, 12, sh + 6, { fill: C.amber, rx: 2 });
          s += T(clamp(fx + 6, sx + 40, sx + sw - 40), sy + sh + 20, "the fact", { size: 13, anchor: "middle", fill: C.amber });
        }
        // axes
        s += L(gx, gy, gx, gy + gh, { stroke: C.faint });
        s += L(gx, gy + gh, gx + gw, gy + gh, { stroke: C.faint });
        s += T(gx - 8, gy + 5, "high", { size: 12, anchor: "end", fill: C.faint });
        s += T(gx - 8, gy + gh, "low", { size: 12, anchor: "end", fill: C.faint });
        s += T(gx, gy + gh + 20, "start", { size: 12, fill: C.faint });
        s += T(gx + gw / 2, gy + gh + 20, "position of the fact", { size: 12.5, fill: C.dim, anchor: "middle" });
        s += T(gx + gw, gy + gh + 20, "end", { size: 12, anchor: "end", fill: C.faint });
        s += T(gx, gy - 12, "chance the fact is used (schematic)", { size: 12.5, fill: C.dim });
        function curve(nn) {
          var d = "";
          for (var q = 0; q <= 60; q++) { var x = q / 60; d += (q ? " L" : "M") + n1(gx + x * gw) + " " + n1(gy + gh - util(x, nn) * gh); }
          return d;
        }
        if (i === 0) s += P(curve(4000), { stroke: C.mint, sw: 2.2 });
        if (i >= 6) s += P(curve(30000), { stroke: C.sky, sw: 2.2 });
        if (i >= 7) { s += P(curve(16000), { stroke: C.mint, sw: 1.6, dash: "5 4" }); s += P(curve(4000), { stroke: C.faint, sw: 1.4, dash: "2 4" }); }
        // dots up to current
        if (i >= 1 && i <= 6) {
          for (var q = 0; q < Math.min(i, 5); q++) {
            var x = POS[q], cur = q === i - 1 && i <= 5;
            s += Ci(gx + x * gw, gy + gh - util(x, 30000) * gh, cur ? 7 : 5, { fill: cur ? C.amber : C.sky });
          }
        }
        if (i === 0) s += Ci(gx + 0.5 * gw, gy + gh - util(0.5, 4000) * gh, 7, { fill: C.amber });
        // side panel
        var tx = N ? 10 : 710, ty = N ? gy + gh + 50 : 140;
        if (i >= 7 && i < 8) {
          var leg = [["4,000 tokens", C.faint], ["16,000 tokens", C.mint], ["30,000 tokens", C.sky]];
          leg.forEach(function (l2, k) {
            var lx = N ? tx + k * 118 : tx, ly = N ? ty : ty + k * 28;
            s += L(lx, ly - 5, lx + 22, ly - 5, { stroke: l2[1], sw: 2 });
            s += T(lx + 28, ly, l2[0], { size: N ? 12 : 14, fill: C.dim });
          });
        } else if (i === 8) {
          s += T(N ? 180 : tx, ty, "u_eff(c) = u(c) · φ(k, n)", { size: 15, mono: true, anchor: N ? "middle" : null });
          if (!N) s += tw(tx, ty + 34, "content times placement: the same item is worth less in the middle of a long context", 220, 20, { size: 14, fill: C.dim });
        } else if (!N && i >= 1 && i <= 5) {
          s += lab(tx, ty, "use at this position");
          s += T(tx, ty + 34, Math.round(util(POS[i - 1], 30000) * 100) + " in 100", { size: 22, weight: 600, fill: C.amber });
          s += T(tx, ty + 58, "schematic, not measured", { size: 12.5, fill: C.faint });
        } else if (!N && i === 0) {
          s += lab(tx, ty, "short context");
          s += tw(tx, ty + 28, "use is high at every position", 220, 20, { size: 14, fill: C.dim });
        }
        return s;
      }
    });
  })();

  /* =====================================================================
     FIG 05 - the agent memory loop
     ===================================================================== */
  (function () {
    var NODES = [
      { k: "Observe", d: "tool result, user turn, env event", ph: 0 },
      { k: "Write gate", d: "should this be remembered?", ph: 1 },
      { k: "Extract", d: "fact, episode, skill, reflection", ph: 1 },
      { k: "Store", d: "episodic, semantic, procedural", ph: 2 },
      { k: "Manage", d: "merge, supersede, expire, delete", ph: 2 },
      { k: "Retrieve", d: "build the query, then search", ph: 3 },
      { k: "Rank", d: "relevance, recency, importance, dedupe", ph: 3 },
      { k: "Construct", d: "order, compress, mark provenance", ph: 3 }
    ];
    var PHC = [C.sky, C.amber, C.mint, C.violet];
    function nodeBox(N, k) {
      if (N) return [40, 34 + k * 62, 310, 50];
      var a = (-90 + k * 45) * Math.PI / 180, cx = 480 + 330 * Math.cos(a), cy = 236 + 172 * Math.sin(a);
      return [cx - 105, cy - 29, 210, 58];
    }
    reg("fig-loop", {
      size: function (N) { return N ? [360, 640] : [960, 480]; },
      stages: [
        { t: "Three operations, not one", c: "Write decides what becomes a memory. Manage keeps the store true over time. Read decides what comes back and how it is arranged. A vector database is a slice of the third." },
        { t: "Observe", c: "Something happens: a tool returns, the user says something, the environment changes. This is the raw material, and most of it is not worth keeping." },
        { t: "Write gate", c: "The hardest decision in the system, made with the least information: you must judge future usefulness before the future query exists." },
        { t: "Extract", c: "If it survives the gate, in what form? An atomic fact, an episode with its outcome, a reusable procedure, or a reflection over several episodes." },
        { t: "Store", c: "Written with provenance, timestamp, confidence and scope, not as a bare string. The representation decides what will be retrievable and updatable." },
        { t: "Manage", c: "The tier everyone skips. Merge duplicates, close superseded facts with an end date, expire what has gone stale, honour deletions. Without this the store rots." },
        { t: "Retrieve", c: "Not an embedding lookup. First resolve what to ask: “can we do it like last time?” has to become a query with an entity, a filter and a time bound." },
        { t: "Rank", c: "Several signals combined, redundancy penalised, and a calibrated threshold so the system may come back with nothing." },
        { t: "Construct", c: "Order by volatility for the cache and by importance for attention, compress what must be compressed, and label every memory with where it came from." },
        { t: "Decide and act", c: "Only now does the model see anything. Everything above determined what it is looking at." },
        { t: "The loop closes", c: "The action changes the environment, which produces the next observation. The store is downstream of the agent’s own behaviour, which is what lets it poison itself." },
        { t: "Where the vector database sits", c: "Part of one box out of eight. Buying a vector database and calling memory solved leaves seven decisions unmade." }
      ],
      frame: function (i, N) {
        var s = "";
        var act = i >= 1 && i <= 8 ? i - 1 : -1;
        // legend of phases
        var leg = [["write", C.amber], ["manage", C.mint], ["read", C.violet]];
        leg.forEach(function (l2, k) {
          var lx = (N ? 40 : 20) + k * (N ? 92 : 96), ly = N ? 16 : 22;
          s += R(lx, ly - 10, 12, 12, { fill: l2[1], fo: i === 0 ? 0.9 : 0.5, rx: 2 });
          s += T(lx + 18, ly, l2[0], { size: 13, fill: i === 0 ? C.txt : C.dim, weight: i === 0 ? 600 : 400 });
        });
        // connections
        for (var k = 0; k < 8; k++) {
          var a = nodeBox(N, k), b = nodeBox(N, (k + 1) % 8);
          if (N) { if (k < 7) s += AL(a[0] + 30, a[1] + a[3] + 2, a[0] + 30, b[1] - 2, C.faint, { sw: 1.3, hs: 6 }); }
          else if (k < 7) {
            var ax = a[0] + a[2] / 2, ay = a[1] + a[3] / 2, bx = b[0] + b[2] / 2, by = b[1] + b[3] / 2;
            var dx = bx - ax, dy = by - ay, d = Math.sqrt(dx * dx + dy * dy);
            // shorten to box edges (approx)
            var t0 = Math.min(Math.abs(a[2] / 2 / (dx || 1e-6)), Math.abs(a[3] / 2 / (dy || 1e-6))), t1 = Math.min(Math.abs(b[2] / 2 / (dx || 1e-6)), Math.abs(b[3] / 2 / (dy || 1e-6)));
            s += AL(ax + dx * t0 + dx / d * 4, ay + dy * t0 + dy / d * 4, bx - dx * t1 - dx / d * 4, by - dy * t1 - dy / d * 4, C.faint, { sw: 1.3, hs: 6 });
          }
        }
        // nodes
        for (k = 0; k < 8; k++) {
          var nb = nodeBox(N, k), nd = NODES[k], col = PHC[nd.ph], on = act === k || (i === 0 && nd.ph > 0);
          var vdb = i === 11 && k === 5;
          s += R(nb[0], nb[1], nb[2], nb[3], { fill: C.card, stroke: vdb ? C.amber : on ? col : C.line, sw: on || vdb ? 1.8 : 1, dash: vdb ? "5 3" : null });
          s += R(nb[0], nb[1], 6, nb[3], { fill: col, fo: on || i === 0 ? 0.85 : 0.35, rx: 2 });
          s += T(nb[0] + 16, nb[1] + 21, (k + 1) + "  " + nd.k, { size: 14.5, weight: 600, fill: act === k ? col : C.txt });
          s += T(nb[0] + 16, nb[1] + 42, nd.d, { size: N ? 12.5 : 12.5, fill: C.dim });
        }
        // center model
        var mx = N ? 40 : 380, my = N ? 34 + 8 * 62 + 6 : 206, mw = N ? 310 : 200, mh = N ? 46 : 60;
        var mOn = i === 9 || i === 10;
        s += R(mx, my, mw, mh, { fill: C.card, stroke: mOn ? C.sky : C.line, sw: mOn ? 2 : 1 });
        s += T(mx + mw / 2, my + (N ? 28 : 26), "LLM decides and acts", { size: 15, weight: 600, anchor: "middle", fill: mOn ? C.sky : C.txt });
        if (!N) s += T(mx + mw / 2, my + 46, "sees only what Construct built", { size: 12, anchor: "middle", fill: C.faint });
        if (N) {
          var c7 = nodeBox(N, 7);
          s += AL(70, c7[1] + c7[3] + 2, 70, my - 2, mOn ? C.sky : C.faint, { sw: 1.3, hs: 6 });
          if (i >= 10) s += AP([[mx, my + mh / 2], [20, my + mh / 2], [20, 59], [36, 59]], C.amber, { sw: 1.8 });
        } else {
          var c8 = nodeBox(N, 7);
          s += AL(c8[0] + c8[2] / 2 + 40, c8[1] + c8[3] + 4, mx + 30, my - 4, mOn ? C.sky : C.faint, { sw: 1.3, hs: 6 });
          var o0 = nodeBox(N, 0);
          if (i >= 10) s += AP([[mx + mw / 2, my - 2], [mx + mw / 2, o0[1] + o0[3] + 30], [o0[0] + o0[2] / 2, o0[1] + o0[3] + 30], [o0[0] + o0[2] / 2, o0[1] + o0[3] + 4]], C.amber, { sw: 1.8 });
          if (i >= 10) s += T(mx + mw / 2 + 10, o0[1] + o0[3] + 46, "action → next observation", { size: 12.5, fill: C.amber });
        }
        if (i === 11) {
          var vb = nodeBox(N, 5);
          if (N) s += T(vb[0] + vb[2] - 10, vb[1] + 21, "vector DB", { size: 12.5, anchor: "end", fill: C.amber });
          else s += T(vb[0] + vb[2] / 2, vb[1] + vb[3] + 18, "a vector database: part of this box", { size: 12.5, anchor: "middle", fill: C.amber });
        }
        return s;
      }
    });
  })();
})();
