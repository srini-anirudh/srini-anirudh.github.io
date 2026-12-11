/* =====================================================================
   Figure engine for "Inside an AI Agent Harness".
   Canvas reels with a fixed frame (no camera moves), theme-aware colours,
   a narrow layout for phones, HTML stage captions and full a11y controls.

   cfg = { id, w, h, nw, nh, dur, autoplay, resume, aria,
           stages: [{ label, caption, preset: {knob: value} }],
           knobs: [{ key, label, min, max, step, value, fmt }], labNote,
           draw(ctx, si, t, state, G) }
   G.narrow / G.W / G.H describe the current layout. Each stage must be
   complete at t = 1 (stepping lands there); transitions run on t in [0, 1].
   ===================================================================== */
(function () {
  "use strict";

  var REDUCED = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var NARROW_AT = 620;

  /* ---------- theme-aware palette ----------
     Values live in CSS (--fx-* on :root for light, html.dark-mode body for dark).
     C.<name> always returns the colour resolved for the current theme. */
  var TOK = {
    ink: "txt", dim: "dim", faint: "faint", grid: "grid", line: "line", panel: "panel", axis: "axis",
    green: "mint", blue: "sky", amber: "amber", red: "rose", purple: "violet", teal: "teal",
    onAccent: "on-accent", page: "page"
  };
  var cache = {};
  function refreshTheme() {
    var cs = getComputedStyle(document.body || document.documentElement);
    Object.keys(TOK).forEach(function (k) { cache[k] = cs.getPropertyValue("--fx-" + TOK[k]).trim() || "#888888"; });
  }
  var C = {};
  Object.keys(TOK).forEach(function (k) {
    Object.defineProperty(C, k, { enumerable: true, get: function () { return cache[k]; } });
  });

  function hexRGB(h) {
    h = String(h).trim();
    var m = h.match(/^rgba?\(([^)]+)\)$/);
    if (m) return m[1].split(",").slice(0, 3).map(function (v) { return parseFloat(v); });
    h = h.replace("#", "");
    if (h.length === 3) h = h.replace(/./g, "$&$&");
    return [0, 2, 4].map(function (k) { return parseInt(h.substr(k, 2), 16); });
  }

  var SANS = "Geist, sans-serif", MONO = "'Geist Mono', monospace";

  /* ---------- drawing helpers ---------- */
  var G = {
    narrow: false, W: 1000, H: 600,
    clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    ease: function (t) { t = G.clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
    easeOut: function (t) { t = G.clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); },
    fade: function (t, a, b) { return G.clamp((t - a) / Math.max(1e-6, b - a), 0, 1); },
    /* appear-in helper: 0 before stage k, eased 0..1 during stage k (over t in [a, b]), 1 after */
    av: function (si, t, k, a, b) { return si > k ? 1 : si === k ? G.easeOut(G.fade(t, a == null ? 0 : a, b == null ? 0.6 : b)) : 0; },
    alpha: function (ctx, v) { ctx.globalAlpha = G.clamp(v, 0, 1); },
    a: function (col, al) { var c = hexRGB(col); return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + al + ")"; },
    rr: function (ctx, x, y, w, h, r) {
      r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    },
    box: function (ctx, x, y, w, h, o) {
      o = o || {};
      G.rr(ctx, x, y, w, h, o.r == null ? 4 : o.r);
      if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
      if (o.stroke) {
        ctx.strokeStyle = o.stroke; ctx.lineWidth = o.lw || 1.3;
        if (o.dash) ctx.setLineDash(o.dash);
        ctx.stroke(); ctx.setLineDash([]);
      }
    },
    font: function (o) {
      o = o || {};
      return (o.weight || 400) + " " + (o.size || 13) + "px " + (o.mono ? MONO : SANS);
    },
    measure: function (ctx, s, o) { ctx.font = G.font(o); return ctx.measureText(s).width; },
    txt: function (ctx, s, x, y, o) {
      o = o || {};
      s = String(s);
      ctx.font = G.font(o);
      ctx.fillStyle = o.color || C.ink;
      ctx.textAlign = o.align || "left";
      ctx.textBaseline = o.baseline || "middle";
      ctx.fillText(s, x, y);
      if (G._log && ctx.globalAlpha > 0.06) {
        var w = ctx.measureText(s).width, size = o.size || 13;
        var lx = o.align === "center" ? x - w / 2 : o.align === "right" ? x - w : x;
        var ty = (o.baseline === "top") ? y : (o.baseline === "bottom" || o.baseline === "alphabetic") ? y - size : y - size / 2;
        var m = ctx.getTransform(), k = G._px;
        var p1 = { x: m.a * lx + m.c * ty + m.e, y: m.b * lx + m.d * ty + m.f };
        var p2 = { x: m.a * (lx + w) + m.c * (ty + size) + m.e, y: m.b * (lx + w) + m.d * (ty + size) + m.f };
        G._log.push({ s: s, l: Math.min(p1.x, p2.x) / k, r: Math.max(p1.x, p2.x) / k, t: Math.min(p1.y, p2.y) / k, b: Math.max(p1.y, p2.y) / k,
          fs: size * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) / k, a: ctx.globalAlpha });
      }
    },
    /* word-wrapped text; returns the number of lines drawn */
    wrap: function (ctx, s, x, y, maxW, lh, o) {
      o = o || {};
      ctx.font = G.font(o);
      var words = String(s).split(" "), lines = [], cur = "";
      for (var i = 0; i < words.length; i++) {
        var trial = cur ? cur + " " + words[i] : words[i];
        if (ctx.measureText(trial).width > maxW && cur) { lines.push(cur); cur = words[i]; } else cur = trial;
      }
      if (cur) lines.push(cur);
      for (var j = 0; j < lines.length; j++) G.txt(ctx, lines[j], x, y + j * lh, o);
      return lines.length;
    },
    line: function (ctx, x1, y1, x2, y2, o) {
      o = o || {};
      ctx.beginPath();
      ctx.setLineDash(o.dash || []);
      ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
      ctx.strokeStyle = o.color || C.line; ctx.lineWidth = o.lw || 1.3; ctx.stroke();
      ctx.setLineDash([]);
    },
    arrow: function (ctx, x1, y1, x2, y2, o) {
      o = o || {};
      var col = o.color || C.faint, hs = o.head || 6;
      G.line(ctx, x1, y1, x2, y2, { color: col, lw: o.lw || 1.4, dash: o.dash });
      var a = Math.atan2(y2 - y1, x2 - x1);
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - hs * Math.cos(a - 0.42), y2 - hs * Math.sin(a - 0.42));
      ctx.lineTo(x2 - hs * Math.cos(a + 0.42), y2 - hs * Math.sin(a + 0.42));
      ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    },
    curve: function (ctx, pts, o) {
      o = o || {};
      if (!pts || pts.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.strokeStyle = o.color || C.green; ctx.lineWidth = o.lw || 2;
      ctx.setLineDash(o.dash || []);
      ctx.stroke(); ctx.setLineDash([]);
    },
    grid: function (ctx, x, y, w, h, nx, ny) {
      for (var i = 0; i <= nx; i++) G.line(ctx, x + w * i / nx, y, x + w * i / nx, y + h, { color: C.grid, lw: 1 });
      for (var j = 0; j <= ny; j++) G.line(ctx, x, y + h * j / ny, x + w, y + h * j / ny, { color: C.grid, lw: 1 });
    },
    tick: function (ctx, x, y, col, sc) {
      sc = sc || 1;
      ctx.beginPath();
      ctx.moveTo(x - 4 * sc, y); ctx.lineTo(x - 1 * sc, y + 3.5 * sc); ctx.lineTo(x + 4.5 * sc, y - 4 * sc);
      ctx.strokeStyle = col || C.green; ctx.lineWidth = 2 * sc; ctx.lineCap = "round"; ctx.stroke();
      ctx.lineCap = "butt";
    },
    cross: function (ctx, x, y, col, sc) {
      sc = sc || 1;
      ctx.beginPath();
      ctx.moveTo(x - 4 * sc, y - 4 * sc); ctx.lineTo(x + 4 * sc, y + 4 * sc);
      ctx.moveTo(x + 4 * sc, y - 4 * sc); ctx.lineTo(x - 4 * sc, y + 4 * sc);
      ctx.strokeStyle = col || C.red; ctx.lineWidth = 2 * sc; ctx.lineCap = "round"; ctx.stroke();
      ctx.lineCap = "butt";
    },
    fmt: function (n) {
      if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
      if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 1 : 2) + "M";
      if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + "k";
      return "" + Math.round(n);
    },
    C: C
  };
  window.__HG = G;

  var reels = [];
  window.__harnessReels = reels;

  /* ---------- reel factory ---------- */
  function mkReel(cfg) {
    var root = document.getElementById(cfg.id);
    if (!root) return null;
    var stage = root.querySelector(".animation-stage");
    var canvas = document.createElement("canvas");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", cfg.aria || "Animated figure");
    stage.appendChild(canvas);
    var ctx = canvas.getContext("2d");

    var state = {};
    if (cfg.knobs) cfg.knobs.forEach(function (k) { state[k.key] = k.value; });

    var N = cfg.stages.length;
    var si = 0, ti = 1, playing = false, speed = 1, raf = null, last = 0;
    var visible = false, userHeld = false, holdTimer = null;
    var W = cfg.w || 1000, H = cfg.h || 600, narrow = false, cssW = 0, px = 1;
    var tweenFrom = null;

    /* stage caption + controls, inserted after the canvas host */
    var after = stage;
    var capEl = null;
    if (N > 1 || cfg.stages[0].caption) {
      capEl = document.createElement("p");
      capEl.className = "stage-cap";
      capEl.setAttribute("aria-live", "polite");
      after.insertAdjacentElement("afterend", capEl); after = capEl;
    }
    var bar = document.createElement("div");
    bar.className = "animation-controls"; bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Animation controls");
    function mkB(label, attrs) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = label;
      for (var k in attrs) b.setAttribute(k, attrs[k]);
      bar.appendChild(b); return b;
    }
    var btnPrev = mkB("Previous", { "data-action": "previous", "aria-label": "Previous stage" });
    var btnPlay = mkB("Play", { "data-action": "play-pause", "aria-label": "Play animation", "aria-pressed": "false" });
    var btnNext = mkB("Next", { "data-action": "next", "aria-label": "Next stage" });
    var speedBtns = [0.5, 1, 2].map(function (s) {
      return mkB(s + "x", { "data-speed": String(s), "aria-label": "Play at " + s + " times speed", "aria-pressed": String(s === 1) });
    });
    var statusEl = document.createElement("span");
    statusEl.className = "animation-status";
    bar.appendChild(statusEl);
    after.insertAdjacentElement("afterend", bar); after = bar;

    function layout() {
      var cw = stage.clientWidth || 900;
      var n = cw < NARROW_AT && !!cfg.nw;
      narrow = n;
      W = n ? cfg.nw : (cfg.w || 1000);
      H = n ? cfg.nh : (cfg.h || 600);
      cssW = cw;
      var dpr = Math.min(window.devicePixelRatio || 1, 3);
      px = dpr;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(cw * H / W * dpr);
      canvas.style.width = cw + "px";
      canvas.style.height = (cw * H / W) + "px";
    }

    function applyPreset(t) {
      var p = cfg.stages[si].preset;
      if (!p || !tweenFrom) return;
      var e = G.ease(G.fade(t, 0, 0.7));
      for (var k in p) state[k] = G.lerp(tweenFrom[k], p[k], e);
      syncKnobs();
    }

    function render(log) {
      if (!cssW) layout();
      var k = cssW / W * px;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(k, 0, 0, k, 0, 0);
      G.narrow = narrow; G.W = W; G.H = H; G._px = px;
      G._log = log || null;
      var t = REDUCED ? 1 : ti;
      applyPreset(t);
      ctx.save();
      try { cfg.draw(ctx, si, t, state, G); }
      catch (e) { if (window.console) console.error("[fig " + cfg.id + "]", e); }
      ctx.restore();
      G._log = null;
    }

    function updateStatus() {
      statusEl.textContent = "Stage " + String(si + 1).padStart(2, "0") + " / " + String(N).padStart(2, "0");
      if (capEl) {
        var s = cfg.stages[si];
        capEl.innerHTML = (N > 1 ? "<b>" + s.label + ".</b> " : "") + (s.caption || "");
      }
    }

    function enterStage() {
      if (cfg.stages[si].preset) {
        tweenFrom = {};
        for (var k in cfg.stages[si].preset) tweenFrom[k] = state[k];
      } else tweenFrom = null;
    }

    function frame(now) {
      raf = null;
      if (!playing) return;
      var dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      var dur = (cfg.stages[si].dur || cfg.dur || 2.4) / speed;
      ti += dt / dur;
      if (ti >= 1) {
        if (N === 1) { ti = 1; render(); pause(); return; }
        ti = 0;
        si = (si + 1) % N;
        enterStage();
        updateStatus();
      }
      render();
      raf = requestAnimationFrame(frame);
    }

    function setPlayUI(p) {
      btnPlay.textContent = p ? "Pause" : "Play";
      btnPlay.setAttribute("aria-pressed", String(p));
      btnPlay.setAttribute("aria-label", p ? "Pause animation" : "Play animation");
    }
    function play() {
      if (playing || N === 1) return;
      playing = true; last = 0;
      setPlayUI(true);
      raf = requestAnimationFrame(frame);
    }
    function pause() {
      playing = false;
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      setPlayUI(false);
    }
    function go(i, t) {
      si = ((i % N) + N) % N;
      enterStage();
      ti = t == null ? 1 : t;
      if (ti >= 1 && tweenFrom) { applyPreset(1); tweenFrom = null; }
      updateStatus(); render();
    }
    function step(d) { go(si + d, 1); }
    function hold() {
      userHeld = true;
      pause();
      if (holdTimer) clearTimeout(holdTimer);
      if (!REDUCED && cfg.resume !== false) {
        holdTimer = setTimeout(function () { userHeld = false; if (visible) play(); }, 14000);
      }
    }

    btnPrev.addEventListener("click", function () { hold(); step(-1); });
    btnNext.addEventListener("click", function () { hold(); step(1); });
    btnPlay.addEventListener("click", function () {
      if (playing) { userHeld = true; pause(); }
      else { userHeld = false; if (holdTimer) clearTimeout(holdTimer); if (ti >= 1 && N > 1) { si = (si + 1) % N; ti = 0; enterStage(); updateStatus(); } play(); }
    });
    speedBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        speed = parseFloat(b.getAttribute("data-speed"));
        speedBtns.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
      });
    });
    if (N === 1) { btnPrev.disabled = btnNext.disabled = btnPlay.disabled = true; speedBtns.forEach(function (b) { b.disabled = true; }); }

    /* knobs */
    var knobEls = [];
    function syncKnobs() {
      knobEls.forEach(function (o) {
        var v = state[o.k.key];
        if (document.activeElement !== o.inp) o.inp.value = v;
        o.out.textContent = o.k.fmt ? o.k.fmt(v, state) : v;
      });
    }
    if (cfg.knobs && cfg.knobs.length) {
      var lab = document.createElement("div");
      lab.className = "lab";
      cfg.knobs.forEach(function (k) {
        var f = document.createElement("div");
        f.className = "lab-field";
        var uid = cfg.id + "-" + k.key;
        f.innerHTML = '<label for="' + uid + '">' + k.label + '</label>' +
          '<input id="' + uid + '" type="range" min="' + k.min + '" max="' + k.max + '" step="' + (k.step || 1) + '" value="' + k.value + '" />' +
          '<output for="' + uid + '"></output>';
        lab.appendChild(f);
        var inp = f.querySelector("input"), out = f.querySelector("output");
        knobEls.push({ k: k, inp: inp, out: out });
        inp.addEventListener("input", function () {
          hold(); tweenFrom = null; ti = 1;
          state[k.key] = parseFloat(inp.value);
          out.textContent = k.fmt ? k.fmt(state[k.key], state) : state[k.key];
          render();
        });
      });
      if (cfg.labNote) {
        var nd = document.createElement("p");
        nd.className = "lab-note";
        nd.innerHTML = cfg.labNote;
        lab.appendChild(nd);
      }
      after.insertAdjacentElement("afterend", lab);
    }

    if (cfg.stages[0].preset) { for (var pk in cfg.stages[0].preset) state[pk] = cfg.stages[0].preset[pk]; }
    syncKnobs();
    layout();
    updateStatus();
    render();

    if ("ResizeObserver" in window) {
      var lastW = stage.clientWidth;
      new ResizeObserver(function () {
        if (stage.clientWidth !== lastW) { lastW = stage.clientWidth; layout(); render(); }
      }).observe(stage);
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (ents) {
        ents.forEach(function (e) {
          visible = e.isIntersecting;
          if (visible && !REDUCED && !userHeld && cfg.autoplay !== false) play();
          else if (!visible) pause();
        });
      }, { threshold: 0.25 });
      io.observe(root);
    }

    var api = {
      id: cfg.id, n: N, host: root, render: render, state: state,
      set: function (i, t) { pause(); userHeld = true; go(i, t); },
      log: function (i, t) { pause(); userHeld = true; go(i, t); var L = []; render(L); return { w: W, h: H, css: cssW, items: L }; }
    };
    reels.push(api);
    return api;
  }
  window.__mkReel = mkReel;

  /* re-theme live when the site toggle flips the class on <html> or <body> */
  refreshTheme();
  function rerender() { refreshTheme(); reels.forEach(function (r) { r.render(); }); }
  var mo = new MutationObserver(rerender);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { reels.forEach(function (r) { r.render(); }); });
})();
