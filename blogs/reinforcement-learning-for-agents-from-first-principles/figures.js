/* Reinforcement Learning for Agents From First Principles: figure engine.

   A figure registers a spec with LTA.reg(id, spec):
     { n, captions[], dwell, params[], panels[] | custom(t, p, narrow), W, H, label }
   render functions receive a continuous position t where stage k is complete
   at t = k + 1 (H.seg(t, k) = 1). The Reel maps (stage i, local u) to
   t = i + 1 + seg(u, 0.72, 1), so every stage is fully drawn at u = 0 and the
   transition into the next stage happens at the end of the dwell.

   Layout: each figure is a set of panels, 420 units wide. On wide screens the
   panels sit at their (x, y) inside a 900-unit frame; below NARROW_AT pixels the
   same panels stack in one column, so no figure text renders below ~11 px.

   Colours are CSS custom properties (--fx-* on :root for light, html.dark-mode
   body for dark) applied through style attributes, so figures re-theme live. */
(function () {
  "use strict";

  var REDUCE = false;
  try { REDUCE = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { REDUCE = false; }
  var NARROW_AT = 740, PW = 420, GAP = 30;
  var SPECS = {};

  /* ---------- theme-aware palette ---------- */
  var V = function (n) { return "var(--fx-" + n + ")"; };
  var C = {
    ink: V("txt"), dim: V("dim"), faint: V("faint"), grid: V("grid"), line: V("line"), cell: V("cell"),
    tint: V("tint"), knock: V("knock"),
    green: V("mint"), blue: V("sky"), amber: V("amber"), red: V("rose"), purple: V("violet"), teal: V("teal"), pink: V("pink")
  };
  var SANS = "Geist, sans-serif", MONO = "Geist Mono, monospace";

  /* ---------- maths helpers ---------- */
  var H = {
    clamp: function (v, a, b) { return v < a ? a : (v > b ? b : v); },
    lerp: function (a, b, u) { return a + (b - a) * u; },
    smooth: function (u) { u = H.clamp(u, 0, 1); return u * u * (3 - 2 * u); },
    /* 0 before stage k, eased 0..1 while stage k arrives, 1 once stage k is shown */
    seg: function (t, k) { return H.smooth(t - k); },
    /* 1 while stage k is current or past, fading out as stage j arrives */
    span: function (t, k, j) { return Math.min(H.seg(t, k), 1 - H.seg(t, j)); },
    /* the stage whose content is fully shown (snaps at the end of a transition) */
    stage: function (t) { return Math.max(0, Math.floor(t - 1 + 1e-6)); },
    fmt: function (v, d) { return (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d); },
    esc: function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); },
    poly: function (pts) { return pts.map(function (p, i) { return (i ? "L" : "M") + H.fmt(p[0], 2) + " " + H.fmt(p[1], 2); }).join(""); },
    curve: function (pts) {
      if (pts.length < 3) return H.poly(pts);
      var d = "M" + H.fmt(pts[0][0], 2) + " " + H.fmt(pts[0][1], 2);
      for (var i = 1; i < pts.length; i++) {
        var p0 = pts[i - 1], p1 = pts[i], mx = (p0[0] + p1[0]) / 2;
        d += "C" + H.fmt(mx, 2) + " " + H.fmt(p0[1], 2) + " " + H.fmt(mx, 2) + " " + H.fmt(p1[1], 2) + " " + H.fmt(p1[0], 2) + " " + H.fmt(p1[1], 2);
      }
      return d;
    },
    rnd: function (seed) {
      var s = seed % 2147483647; if (s <= 0) s += 2147483646;
      return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    },
    /* rough text width in user units, for layout decisions */
    tw: function (s, size, mono) { return String(s).length * size * (mono ? 0.6 : 0.54); }
  };

  /* ---------- SVG string builders (paint goes through style) ---------- */
  function op(o) { return o.op === undefined ? 1 : o.op; }
  function paint(o, defFill, defStroke) {
    var f = o.fill === undefined ? defFill : o.fill, s = o.stroke === undefined ? defStroke : o.stroke;
    return 'style="fill:' + (f || "none") + ";stroke:" + (s || "none") + '"';
  }
  var D = {
    T: function (x, y, s, o) {
      o = o || {}; var a = op(o); if (a <= 0.01) return "";
      return '<text x="' + H.fmt(x, 1) + '" y="' + H.fmt(y, 1) + '" font-size="' + Math.max(13.2, o.size || 13.5) + '" font-family="' + (o.mono ? MONO : SANS) +
        '" text-anchor="' + (o.anchor || "start") + '"' + (o.weight ? ' font-weight="' + o.weight + '"' : "") +
        (o.ls ? ' letter-spacing="' + o.ls + '"' : "") + (a < 1 ? ' opacity="' + H.fmt(a, 3) + '"' : "") +
        ' style="fill:' + (o.fill || C.ink) + '">' + H.esc(s) + "</text>";
    },
    /* panel heading: small mono capitals */
    head: function (x, y, s, o) {
      o = o || {};
      return D.T(x, y, s, { size: 13, mono: true, ls: 0.8, fill: o.fill || C.dim, op: o.op, anchor: o.anchor });
    },
    R: function (x, y, w, h, o) {
      o = o || {}; var a = op(o); if (a <= 0.01 || w <= 0 || h <= 0) return "";
      return '<rect x="' + H.fmt(x, 1) + '" y="' + H.fmt(y, 1) + '" width="' + H.fmt(w, 1) + '" height="' + H.fmt(h, 1) + '" rx="' + (o.r === undefined ? 3 : o.r) + '"' +
        (o.sw ? ' stroke-width="' + o.sw + '"' : "") + (o.dash ? ' stroke-dasharray="' + o.dash + '"' : "") +
        (o.fo !== undefined ? ' fill-opacity="' + o.fo + '"' : "") + (a < 1 ? ' opacity="' + H.fmt(a, 3) + '"' : "") + " " + paint(o, "none", "none") + "/>";
    },
    L: function (x1, y1, x2, y2, o) {
      o = o || {}; var a = op(o); if (a <= 0.01) return "";
      return '<path d="M' + H.fmt(x1, 1) + " " + H.fmt(y1, 1) + "L" + H.fmt(x2, 1) + " " + H.fmt(y2, 1) + '" stroke-width="' + (o.sw || 1.2) + '"' +
        (o.dash ? ' stroke-dasharray="' + o.dash + '"' : "") + (a < 1 ? ' opacity="' + H.fmt(a, 3) + '"' : "") + " " + paint({ stroke: o.stroke || C.line }, "none", C.line) + "/>";
    },
    P: function (d, o) {
      o = o || {}; var a = op(o); if (a <= 0.01) return "";
      return '<path d="' + d + '" stroke-width="' + (o.sw || 1.6) + '" stroke-linecap="round" stroke-linejoin="round"' +
        (o.dash ? ' stroke-dasharray="' + o.dash + '"' : "") + (o.fo !== undefined ? ' fill-opacity="' + o.fo + '"' : "") +
        (a < 1 ? ' opacity="' + H.fmt(a, 3) + '"' : "") + " " + paint(o, "none", C.ink) + "/>";
    },
    Ci: function (cx, cy, r, o) {
      o = o || {}; var a = op(o); if (a <= 0.01) return "";
      return '<circle cx="' + H.fmt(cx, 1) + '" cy="' + H.fmt(cy, 1) + '" r="' + H.fmt(r, 1) + '"' + (o.sw ? ' stroke-width="' + o.sw + '"' : "") +
        (o.fo !== undefined ? ' fill-opacity="' + o.fo + '"' : "") + (a < 1 ? ' opacity="' + H.fmt(a, 3) + '"' : "") + " " + paint(o, "none", "none") + "/>";
    },
    A: function (x1, y1, x2, y2, col, o) {
      o = o || {}; var a = op(o); if (a <= 0.01) return "";
      var ang = Math.atan2(y2 - y1, x2 - x1), k = 7;
      var head = [[x2, y2], [x2 - Math.cos(ang - 0.45) * k, y2 - Math.sin(ang - 0.45) * k], [x2 - Math.cos(ang + 0.45) * k, y2 - Math.sin(ang + 0.45) * k]];
      return D.P(H.poly([[x1, y1], [x2 - Math.cos(ang) * 3, y2 - Math.sin(ang) * 3]]), { stroke: col, sw: o.sw || 1.4, op: a, dash: o.dash }) +
        D.P(H.poly(head) + "Z", { fill: col, stroke: "none", op: a });
    },
    chip: function (x, y, w, h, label, col, o) {
      o = o || {}; var a = op(o);
      return D.R(x, y, w, h, { fill: col, fo: o.fo === undefined ? 0.12 : o.fo, stroke: col, op: a, sw: o.sw || 1.2, dash: o.dash }) +
        (label ? D.T(o.left ? x + 12 : x + w / 2, y + h / 2 + (o.size || 13.5) * 0.36, label, { anchor: o.left ? "start" : "middle", fill: o.tfill || col, size: o.size || 13.5, mono: o.mono, op: a, weight: o.weight }) : "");
    },
    /* a legend entry: a short line swatch and a label */
    key: function (x, y, label, col, o) {
      o = o || {};
      return D.L(x, y - 4.5, x + 18, y - 4.5, { stroke: col, sw: 2.4, dash: o.dash, op: o.op }) + D.T(x + 26, y, label, { fill: o.tfill || col, size: 13.5, op: o.op });
    },
    /* greedy word wrap by estimated width; returns {svg, lines} */
    wrap: function (x, y, s, maxW, lh, o) {
      o = o || {}; var size = o.size || 13.5, words = String(s).split(" "), lines = [], cur = "";
      words.forEach(function (w) { var tr = cur ? cur + " " + w : w; if (H.tw(tr, size, o.mono) > maxW && cur) { lines.push(cur); cur = w; } else cur = tr; });
      if (cur) lines.push(cur);
      return { svg: lines.map(function (l, i) { return D.T(x, y + i * lh, l, o); }).join(""), lines: lines.length };
    }
  };

  /* ---------- the reel ---------- */
  var reels = [];
  function Reel(host, spec) {
    this.host = host; this.spec = spec; this.n = spec.n;
    this.dwell = spec.dwell || 3600; this.phase = 0; this.speed = 1;
    this.wantPlay = !REDUCE; this.onScreen = false; this.tween = null; this.resumeAt = 0;
    this.params = {}; var self = this;
    (spec.params || []).forEach(function (p) { self.params[p.key] = p.value; });
    this.stage = host.querySelector(".animation-stage");
    this.cap = host.querySelector(".stage-cap");
    this.narrow = null;
    this.buildControls();
    this.layout();
    this.render();
    if (window.ResizeObserver) new ResizeObserver(function () { if (self.layout()) self.render(); }).observe(this.stage);
    io.observe(host);
    reels.push(this);
  }
  Reel.prototype.layout = function () {
    var w = this.stage.clientWidth || 900, nar = w < NARROW_AT;
    if (nar === this.narrow) return false;
    this.narrow = nar; this.stage.classList.toggle("is-narrow", nar); return true;
  };
  Reel.prototype.buildControls = function () {
    var self = this, spec = this.spec, host = this.host;
    var anchor = host.querySelector("figcaption");
    if (spec.params && spec.params.length) {
      var lab = document.createElement("div"); lab.className = "lab";
      spec.params.forEach(function (p) {
        var f = document.createElement("div"); f.className = "lab-field";
        var id = host.getAttribute("data-fig") + "-" + p.key;
        var l = document.createElement("label"); l.setAttribute("for", id); l.textContent = p.label;
        var inp = document.createElement("input"); inp.type = "range"; inp.id = id;
        inp.min = p.min; inp.max = p.max; inp.step = p.step; inp.value = p.value;
        var out = document.createElement("output"); out.setAttribute("for", id); out.textContent = p.fmt ? p.fmt(p.value) : p.value;
        inp.addEventListener("input", function () {
          self.params[p.key] = parseFloat(inp.value);
          out.textContent = p.fmt ? p.fmt(self.params[p.key]) : self.params[p.key];
          self.setPlay(false); self.render();
        });
        f.appendChild(l); f.appendChild(inp); f.appendChild(out); lab.appendChild(f);
      });
      host.insertBefore(lab, anchor);
    }
    var bar = document.createElement("div");
    bar.className = "animation-controls"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Animation controls");
    var mk = function (label, attrs) { var b = document.createElement("button"); b.type = "button"; b.textContent = label; for (var k in attrs) b.setAttribute(k, attrs[k]); bar.appendChild(b); return b; };
    this.prevBtn = mk("Previous", { "data-action": "previous", "aria-label": "Previous stage" });
    this.playBtn = mk(this.wantPlay ? "Pause" : "Play", { "data-action": "play-pause", "aria-label": this.wantPlay ? "Pause animation" : "Play animation", "aria-pressed": String(this.wantPlay) });
    this.nextBtn = mk("Next", { "data-action": "next", "aria-label": "Next stage" });
    this.speedBtns = [0.5, 1, 2].map(function (s) { return mk(s + "x", { "data-speed": String(s), "aria-label": "Play at " + s + " times speed", "aria-pressed": String(s === 1) }); });
    this.status = document.createElement("span"); this.status.className = "animation-status"; this.status.setAttribute("aria-live", "polite");
    bar.appendChild(this.status);
    this.prevBtn.onclick = function () { self.step(-1); };
    this.nextBtn.onclick = function () { self.step(1); };
    this.playBtn.onclick = function () { self.setPlay(!self.wantPlay); };
    this.speedBtns.forEach(function (b) {
      b.onclick = function () { self.speed = parseFloat(b.getAttribute("data-speed")); self.speedBtns.forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); }); };
    });
    host.insertBefore(bar, anchor);
  };
  Reel.prototype.setPlay = function (v) {
    this.wantPlay = v; this.resumeAt = 0;
    this.playBtn.textContent = v ? "Pause" : "Play";
    this.playBtn.setAttribute("aria-pressed", String(v));
    this.playBtn.setAttribute("aria-label", v ? "Pause animation" : "Play animation");
  };
  Reel.prototype.step = function (dir) {
    var was = this.wantPlay; this.setPlay(false);
    if (was) this.resumeAt = performance.now() + 14000;
    var cur = this.phase, target = dir > 0 ? Math.floor(cur + 1e-6) + 1 : Math.ceil(cur - 1e-6) - 1;
    if (REDUCE) { this.phase = ((target % this.n) + this.n) % this.n; this.tween = null; this.render(); }
    else this.tween = { from: cur, to: target, t: 0, dur: 560 };
  };
  Reel.prototype.advance = function (dt) {
    if (this.tween) {
      this.tween.t += dt;
      var k = H.smooth(this.tween.t / this.tween.dur);
      this.phase = H.lerp(this.tween.from, this.tween.to, k);
      if (k >= 1) { this.phase = ((this.tween.to % this.n) + this.n) % this.n; this.tween = null; }
      if (this.phase < 0) this.phase += this.n;
      this.render(); return;
    }
    if (!(this.wantPlay && this.onScreen)) {
      if (this.resumeAt && performance.now() > this.resumeAt) this.setPlay(true);
      return;
    }
    this.phase += (dt / this.dwell) * this.speed;
    while (this.phase >= this.n) this.phase -= this.n;
    this.render();
  };
  /* map (stage, u) to the continuous render position */
  Reel.prototype.tOf = function (phase) {
    var p = ((phase % this.n) + this.n) % this.n, i = Math.floor(p), u = p - i;
    return i + 1 + (i < this.n - 1 ? H.smooth((u - 0.72) / 0.28) : 0);
  };
  Reel.prototype.render = function () {
    var spec = this.spec, t = this.tOf(this.phase), p = this.params, nar = this.narrow, body = "", W, Hh;
    if (spec.custom) {
      var c = spec.custom(t, p, nar); W = c.W; Hh = c.H; body = c.body;
    } else if (nar) {
      var y = 0;
      spec.panels.forEach(function (pn) { body += '<g transform="translate(0 ' + y + ')">' + pn.draw(t, p, true) + "</g>"; y += pn.h + GAP; });
      W = PW; Hh = y - GAP;
    } else {
      spec.panels.forEach(function (pn) { body += '<g transform="translate(' + pn.x + " " + pn.y + ')">' + pn.draw(t, p, false) + "</g>"; });
      W = spec.W || 900; Hh = spec.H;
    }
    var pad = 4;
    this.stage.innerHTML = '<svg viewBox="' + (-pad) + " " + (-pad) + " " + (W + 2 * pad) + " " + (Hh + 2 * pad) + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" data-w="' + (W + 2 * pad) + '">' + body + "</svg>";
    var i = Math.floor(((this.phase % this.n) + this.n) % this.n);
    var txt = "Stage " + String(i + 1).padStart(2, "0") + " / " + String(this.n).padStart(2, "0");
    if (this.status.textContent !== txt) this.status.textContent = txt;
    if (this.cap && spec.captions) { var cp = spec.captions[i] || ""; if (this.cap.textContent !== cp) this.cap.textContent = cp; }
  };
  Reel.prototype.setPhase = function (x) { this.tween = null; this.phase = x; this.render(); };

  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { var r = reels.find(function (x) { return x.host === e.target; }); if (r) r.onScreen = e.intersectionRatio > 0.25; });
  }, { threshold: [0, 0.25, 0.6] });
  var prev = performance.now();
  (function loop(now) { var dt = Math.min(60, now - prev); prev = now; for (var i = 0; i < reels.length; i++) reels[i].advance(dt); requestAnimationFrame(loop); })(prev);

  function boot() {
    document.querySelectorAll("[data-fig]").forEach(function (host) {
      var spec = SPECS[host.getAttribute("data-fig")];
      if (spec) { try { new Reel(host, spec); } catch (err) { console.error(host.getAttribute("data-fig"), err); } }
    });
    /* SVG paint follows the CSS variables already; re-render keeps everything in sync on a theme toggle. */
    var rerender = function () { reels.forEach(function (r) { r.render(); }); };
    var mo = new MutationObserver(rerender);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else setTimeout(boot, 0);

  window.__rlaReels = reels;
  window.LTA = { reg: function (id, spec) { SPECS[id] = spec; }, H: H, C: C, D: D, PW: PW, reduced: REDUCE };
})();
