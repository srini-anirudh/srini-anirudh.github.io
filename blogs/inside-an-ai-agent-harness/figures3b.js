/* Figures: edit protocols, observation design, verification */
(function () {
  "use strict";
  var mk = window.__mkReel, G = window.__HG, C = G.C;

  /* ============ FIG 07 : edit-protocol lab ============ */
  (function () {
    var FORMATS = [
      { key: "whole",  name: "Whole file",       col: "blue" },
      { key: "sr",     name: "Search / replace", col: "green" },
      { key: "udiff",  name: "Unified diff",     col: "amber" },
      { key: "anchor", name: "Anchored patch",   col: "purple" }
    ];
    /* m = output tokens per attempt, p = schematic apply-success probability */
    function editCost(st) {
      var F = st.F, E = st.E, c = st.c / 100, tau = 11, ctxL = 6;
      var out = { whole: F * tau, sr: (2 * E + 4) * tau, udiff: (E + 2 * ctxL) * tau, anchor: (E + ctxL + 2) * tau };
      var p = {
        whole: Math.min(0.995, 0.90 + 0.09 * c) * Math.max(0.35, 1 - Math.max(0, F - 400) / 1600),
        sr: 0.52 + 0.45 * c,
        udiff: 0.36 + 0.58 * c,
        anchor: 0.46 + 0.50 * c
      };
      var res = {};
      FORMATS.forEach(function (f) {
        var pp = Math.min(0.995, Math.max(0.05, p[f.key]));
        res[f.key] = { out: out[f.key], p: pp, exp: out[f.key] / pp, retries: (1 / pp) - 1 };
      });
      return res;
    }
    function tok(n) { return Math.round(n).toLocaleString("en-US") + " tok"; }

    mk({
      id: "fig-edit", w: 900, h: 420, nw: 360, nh: 540, dur: 3.2, resume: false,
      aria: "An interactive comparison of four code-edit protocols, showing output tokens per attempt, schematic apply-success probability, and expected tokens per successfully applied edit.",
      stages: [
        { label: "A typical edit", preset: { F: 420, E: 9, c: 72 }, caption: "A 9-line change to a 420-line file, made by a fairly fluent model. The small formats win easily." },
        { label: "Small file, big edit", preset: { F: 40, E: 30, c: 40 }, caption: "When the file is tiny and the change is large, rewriting the whole file becomes the cheapest reliable option." },
        { label: "A shaky model", preset: { F: 420, E: 9, c: 10 }, caption: "A model that often botches diff syntax pays for every failed patch with a retry." },
        { label: "A large file", preset: { F: 1200, E: 9, c: 90 }, caption: "On a large file with a fluent model, the gap between rewriting and patching grows to two orders of magnitude." }
      ],
      knobs: [
        { key: "F", label: "File size", min: 40, max: 1200, value: 420, step: 10, fmt: function (v) { return Math.round(v) + " lines"; } },
        { key: "E", label: "Edit size", min: 1, max: 120, value: 9, step: 1, fmt: function (v) { return Math.round(v) + " lines"; } },
        { key: "c", label: "Model fluency in the format", min: 0, max: 100, value: 72, step: 1, fmt: function (v) { return Math.round(v) + "%"; } }
      ],
      labNote: "If an attempt costs m output tokens and applies cleanly with probability p, retries are geometric and one landed edit costs m / p tokens on average. Whole-file rewrites keep p high but m grows with the file; diffs keep m small but pay for it in p. The success probabilities are schematic, chosen to follow the direction of published ablations, not measured.",
      draw: function (ctx, si, t, st) {
        var N = G.narrow, r = editCost(st);
        var maxE = 0; FORMATS.forEach(function (f) { maxE = Math.max(maxE, r[f.key].exp); });
        var x0 = N ? 8 : 20, y0 = N ? 42 : 52, bw = N ? 220 : 440, rowH = N ? 76 : 84, bh = N ? 20 : 24;
        G.txt(ctx, N ? "Expected output tokens per landed edit" : "Expected output tokens per landed edit (one attempt plus expected retries)", x0, N ? 16 : 18, { size: 12.5, weight: 600, color: C.faint });
        FORMATS.forEach(function (f, i) {
          var d = r[f.key], y = y0 + i * rowH, col = C[f.col];
          var w = Math.max(2, bw * (d.exp / maxE)), wOut = Math.max(2, bw * (d.out / maxE));
          G.txt(ctx, f.name, x0, y, { size: 13.5, weight: 600, color: col });
          G.box(ctx, x0, y + 12, bw, bh, { fill: C.panel, stroke: C.line, lw: 1, r: 2 });
          G.box(ctx, x0, y + 12, w, bh, { fill: G.a(col, 0.32), r: 2 });
          G.box(ctx, x0, y + 12, wOut, bh, { fill: col, r: 2 });
          G.txt(ctx, tok(d.exp), x0 + bw + 10, y + 12 + bh / 2, { size: 12.5, weight: 600, color: col });
          var det = N ? "applies " + (100 * d.p).toFixed(0) + "%  ·  " + d.retries.toFixed(2) + " expected retries"
                      : "one attempt " + tok(d.out) + "  ·  applies " + (100 * d.p).toFixed(0) + "%  ·  " + d.retries.toFixed(2) + " expected retries";
          G.txt(ctx, det, x0, y + 12 + bh + 14, { size: 12, color: C.dim });
        });
        var legY = y0 + 4 * rowH - (N ? 6 : 8);
        G.box(ctx, x0, legY - 5, 14, 10, { fill: C.dim, r: 1 });
        G.txt(ctx, "one attempt", x0 + 20, legY, { size: 12, color: C.faint });
        G.box(ctx, x0 + 110, legY - 5, 14, 10, { fill: G.a(C.dim, 0.32), r: 1 });
        G.txt(ctx, "expected retries", x0 + 130, legY, { size: 12, color: C.faint });

        /* verdict */
        var best = FORMATS[0], worst = FORMATS[0];
        FORMATS.forEach(function (f) {
          if (r[f.key].exp < r[best.key].exp) best = f;
          if (r[f.key].exp > r[worst.key].exp) worst = f;
        });
        var msg = best.key === "whole"
          ? "On a small file, rewriting the whole file is often the cheapest reliable option. The diff machinery is pure overhead."
          : (st.c < 40
            ? "A model that is shaky on diff syntax pays for each failed patch with a retry. Give it the format it can actually emit."
            : "On a large file with a fluent model, anchored and search/replace edits win by an order of magnitude or more. That is why harnesses ship several formats.");
        var bx = N ? 8 : 590, by = N ? legY + 26 : 52, pw = N ? 344 : 290;
        if (!N) G.box(ctx, bx, by - 8, pw, 236, { fill: C.panel, stroke: C.line, r: 4 });
        var ix = N ? bx : bx + 16, rx = N ? bx + pw : bx + pw - 16, yy = N ? by : by + 16;
        G.txt(ctx, "At these settings", ix, yy, { size: 12.5, weight: 600, color: C.faint });
        G.txt(ctx, "cheapest", ix, yy + 26, { size: 13, color: C.dim });
        G.txt(ctx, best.name, rx, yy + 26, { size: 13, weight: 600, color: C[best.col], align: "right" });
        G.txt(ctx, "most expensive", ix, yy + 50, { size: 13, color: C.dim });
        G.txt(ctx, worst.name, rx, yy + 50, { size: 13, weight: 600, color: C[worst.col], align: "right" });
        G.txt(ctx, "spread", ix, yy + 74, { size: 13, color: C.dim });
        G.txt(ctx, (r[worst.key].exp / r[best.key].exp).toFixed(1) + "×", rx, yy + 74, { size: 15, weight: 600, color: C.amber, align: "right" });
        G.line(ctx, ix, yy + 92, rx, yy + 92, { color: C.line });
        G.wrap(ctx, msg, ix, yy + 112, rx - ix, 19, { size: 13, color: C.ink });
      }
    });
  })();

  /* ============ FIG 08 : observation funnel ============ */
  (function () {
    /* token counts are illustrative sizes for a ~20 MB grep output */
    var RAW = 5.2e6;
    var POLICIES = [
      { n: "Raw",            d: "paste everything",               tok: RAW,  needle: true,  blow: true },
      { n: "Head truncate",  d: "first 8 kB",                     tok: 2000, needle: false },
      { n: "Head and tail",  d: "first 4 kB, last 4 kB",          tok: 2000, needle: false },
      { n: "Structured",     d: "counts and paths, one line each", tok: 400,  needle: true },
      { n: "Spill to file",  d: "summary plus a handle to re-query", tok: 150, needle: true }
    ];
    function frac(n) { return Math.log(n) / Math.log(RAW); }

    mk({
      id: "fig-observe", w: 900, h: 436, nw: 360, nh: 720, dur: 2.6,
      aria: "A large tool output passing through five truncation policies, showing which ones keep the single line that actually mattered.",
      stages: [
        { label: "The raw output", caption: "One command, twenty megabytes of matches. Somewhere in there is the line that explains the bug." },
        { label: "Raw", caption: "Pasting it whole keeps the line and destroys the context window. OpenAI's harness caps tool output at 10,000 tokens by default for this reason." },
        { label: "Head", caption: "Keeping only the head is cheap and deterministic, and silently drops the answer whenever the answer comes late." },
        { label: "Head and tail", caption: "Head and tail suits stack traces and does nothing for grep. The failure mode did not go away; it moved." },
        { label: "Structured", caption: "Summarising into counts and paths costs the harness a parser and saves the model a context window." },
        { label: "Spill", caption: "Return a small summary plus a handle the agent can query again if it needs more." },
        { label: "The transform", caption: "The harness is not a pipe. It is a sensor pipeline, and its gain and clipping decide what the agent can perceive." }
      ],
      draw: function (ctx, si, t) {
        var N = G.narrow;
        /* source output */
        var sx = N ? 8 : 16, sy = N ? 8 : 34, sw = N ? 344 : 290, sh = N ? 196 : 262;
        G.box(ctx, sx, sy, sw, sh, { fill: C.panel, stroke: C.line, r: 4 });
        G.txt(ctx, "grep -rn TODO .", sx + 12, sy + 20, { size: 13, weight: 500, mono: true, color: C.ink });
        G.txt(ctx, "42,118 matches", sx + 12, sy + 42, { size: 12.5, color: C.dim });
        G.txt(ctx, "≈ 20 MB  ·  ≈ 5.2M tokens", sx + 12, sy + 60, { size: 12.5, weight: 600, color: C.red });
        var bars = 22, b0 = sy + 80, gap = N ? 4.6 : 6, needleI = 14;
        for (var i = 0; i < bars; i++) {
          var yy = b0 + i * gap, isN = i === needleI;
          G.box(ctx, sx + 12, yy, isN ? 110 : 30 + (i * 37) % 70, 3, { fill: isN ? C.amber : G.a(C.faint, 0.45), r: 1 });
        }
        G.txt(ctx, "← the line that matters", sx + 132, b0 + needleI * gap + 1.5, { size: 12, weight: 600, color: C.amber });

        /* policies */
        var px = N ? 8 : 330, pw = N ? 344 : 554, py = N ? 232 : 34, pitch = N ? 72 : 76, ph = 64;
        G.txt(ctx, "What reaches the context (tokens, log scale)", px, py - 14, { size: 12, weight: 600, color: C.faint });
        for (var p = 0; p < POLICIES.length; p++) {
          var a = G.av(si, t, p + 1, 0.05, 0.55);
          if (a <= 0.001) continue;
          var P = POLICIES[p], y = py + p * pitch;
          var okCol = P.needle && !P.blow ? C.green : C.red;
          ctx.save(); G.alpha(ctx, a);
          G.box(ctx, px, y, pw, ph, { fill: G.a(okCol, 0.06), stroke: okCol, r: 4 });
          var tl = (P.tok >= 1e6 ? (P.tok / 1e6).toFixed(1) + "M" : G.fmt(P.tok)) + " tok";
          var stat = P.needle ? "needle kept" : "needle lost";
          if (!N) {
            G.txt(ctx, P.n, px + 14, y + 18, { size: 13.5, weight: 600, color: C.ink });
            G.txt(ctx, P.d, px + 140, y + 18, { size: 12, color: C.dim });
            G.box(ctx, px + 14, y + 33, 260, 10, { fill: C.panel, stroke: C.line, lw: 1, r: 2 });
            G.box(ctx, px + 14, y + 33, 260 * frac(P.tok), 10, { fill: P.blow ? C.red : C.blue, r: 2 });
            G.txt(ctx, tl, px + 284, y + 38, { size: 12, color: C.dim });
            if (P.needle) G.tick(ctx, px + 404, y + 38, C.green, 1.1); else G.cross(ctx, px + 404, y + 38, C.red, 1.1);
            G.txt(ctx, stat, px + 416, y + 38, { size: 12.5, weight: 600, color: P.needle ? C.green : C.red });
            if (P.blow) G.txt(ctx, "context window exhausted", px + 284, y + 55, { size: 12, color: C.red });
          } else {
            G.txt(ctx, P.n, px + 12, y + 16, { size: 13.5, weight: 600, color: C.ink });
            var sW = G.measure(ctx, stat, { size: 12.5, weight: 600 });
            G.txt(ctx, stat, px + pw - 12, y + 16, { size: 12.5, weight: 600, color: P.needle ? C.green : C.red, align: "right" });
            if (P.needle) G.tick(ctx, px + pw - 22 - sW, y + 16, C.green, 1); else G.cross(ctx, px + pw - 22 - sW, y + 16, C.red, 1);
            G.txt(ctx, P.d, px + 12, y + 34, { size: 12, color: C.dim });
            G.box(ctx, px + 12, y + 47, 130, 8, { fill: C.panel, stroke: C.line, lw: 1, r: 2 });
            G.box(ctx, px + 12, y + 47, 130 * frac(P.tok), 8, { fill: P.blow ? C.red : C.blue, r: 2 });
            G.txt(ctx, P.blow ? tl + " · window exhausted" : tl, px + 150, y + 51, { size: 12, color: P.blow ? C.red : C.dim });
          }
          ctx.restore();
        }

        /* the transform */
        var fa = G.av(si, t, 6, 0.05, 0.55);
        if (fa > 0.001) {
          var fx = N ? 8 : 16, fy = N ? 600 : 310, fw = N ? 344 : 290, fh = N ? 112 : 116;
          ctx.save(); G.alpha(ctx, fa);
          G.box(ctx, fx, fy, fw, fh, { fill: G.a(C.green, 0.08), stroke: C.green, r: 5 });
          G.txt(ctx, "o_model = Φ(o_env)", fx + 14, fy + 20, { size: 14, weight: 500, mono: true, color: C.green });
          G.wrap(ctx, "Φ is chosen by the harness. Like the gain and clipping point of an instrument, it sets what the agent can notice at all.", fx + 14, fy + 46, fw - 28, 18, { size: 12.5, color: C.dim });
          ctx.restore();
        }
      }
    });
  })();

  /* ============ FIG 09 : verification closes the loop ============ */
  (function () {
    var LANES = [
      { name: "No verifier", col: "red", conf: [0.55, 0.68, 0.79, 0.86, 0.93], corr: [0.2, 0.2, 0.2, 0.2, 0.2] },
      { name: "Tests in the loop", col: "green", conf: [0.55, 0.62, 0.30, 0.50, 0.95], corr: [0.2, 0.2, 0.2, 0.6, 1.0] }
    ];
    var RING = ["edit", "lint", "test", "read failure", "repair"];

    mk({
      id: "fig-verify", w: 900, h: 474, nw: 360, nh: 640, dur: 2.6,
      aria: "Two agents attempt the same fix. One only reasons; the other runs the tests. Stated confidence and actual test results are tracked separately for each.",
      stages: [
        { label: "Two agents", caption: "Same model, same patch, five iterations. One harness offers a test runner; the other does not." },
        { label: "Iteration 1", caption: "Both write a plausible patch and are equally confident. Neither has checked anything yet." },
        { label: "Iteration 2", caption: "The unverified agent re-reads its own patch and finds it convincing. Confidence rises; correctness does not move." },
        { label: "Iteration 3", caption: "The verified agent gets two failures back. Its confidence falls, which is the right response to evidence." },
        { label: "Iteration 4", caption: "A failing assertion names the wrong assumption. That is information the weights did not contain." },
        { label: "Iteration 5", caption: "Green. Now confidence and correctness point at the same thing." },
        { label: "The gap", caption: "Without an executable check, stated confidence drifts upward whether or not the code works." },
        { label: "The service", caption: "So verification is not a tool the model may choose. It is a service the harness owes the loop." }
      ],
      draw: function (ctx, si, t) {
        var N = G.narrow;
        var x0 = N ? 36 : 44, pw = N ? 312 : 440, ph = N ? 100 : 120;
        var step = si <= 5 ? Math.max(0, si - 1) : 4;
        var fr = (si >= 2 && si <= 5) ? G.easeOut(G.fade(t, 0.05, 0.7)) : 1;
        LANES.forEach(function (Ln, li) {
          var col = C[Ln.col];
          var ny = N ? 10 + li * 170 : 18 + li * 188;
          var y = N ? ny + 32 : ny + 18;
          G.txt(ctx, Ln.name, N ? 8 : x0, ny, { size: 13.5, weight: 600, color: col });
          var lx = N ? 8 : x0 + 170, ly = N ? ny + 18 : ny;
          G.line(ctx, lx, ly, lx + 18, ly, { color: col, lw: 2.2, dash: [5, 4] });
          G.txt(ctx, "stated confidence", lx + 24, ly, { size: 12, color: C.dim });
          G.line(ctx, lx + 146, ly, lx + 164, ly, { color: C.blue, lw: 2.2 });
          G.txt(ctx, "tests passing", lx + 170, ly, { size: 12, color: C.dim });
          G.grid(ctx, x0, y, pw, ph, 4, 4);
          G.line(ctx, x0, y + ph, x0 + pw, y + ph, { color: C.axis });
          G.line(ctx, x0, y, x0, y + ph, { color: C.axis });
          G.txt(ctx, "1.0", x0 - 7, y + 6, { size: 12, color: C.faint, align: "right" });
          G.txt(ctx, "0", x0 - 7, y + ph - 4, { size: 12, color: C.faint, align: "right" });
          for (var k = 0; k < 5; k++) {
            ctx.save(); G.alpha(ctx, k <= step ? 1 : 0.35);
            G.txt(ctx, "it " + (k + 1), x0 + pw * k / 4, y + ph + 14, { size: 12, color: C.faint, align: k === 0 ? "left" : k === 4 ? "right" : "center" });
            ctx.restore();
          }
          function series(arr, c, dash) {
            var pts = [];
            for (var i = 0; i <= step; i++) {
              var v = arr[i];
              if (i === step && si >= 2 && si <= 5) v = G.lerp(arr[i - 1], arr[i], fr);
              var xx = i === step && si >= 2 && si <= 5 ? G.lerp(x0 + pw * (i - 1) / 4, x0 + pw * i / 4, fr) : x0 + pw * i / 4;
              pts.push([xx, y + ph - ph * v]);
            }
            if (pts.length > 1) G.curve(ctx, pts, { color: c, lw: 2.2, dash: dash });
            var last = pts[pts.length - 1];
            ctx.beginPath(); ctx.arc(last[0], last[1], 3.6, 0, 6.29); ctx.fillStyle = c; ctx.fill();
          }
          series(Ln.corr, C.blue, null);
          series(Ln.conf, col, [5, 4]);
        });

        /* the verify loop */
        var act = si >= 1 && si <= 5 ? si - 1 : -1;
        function chip(i, x, y, w, h) {
          var on = i === act;
          G.box(ctx, x, y, w, h, { fill: on ? G.a(C.green, 0.14) : C.panel, stroke: on ? C.green : C.line, lw: on ? 1.8 : 1.2, r: 3 });
          G.txt(ctx, RING[i], x + w / 2, y + h / 2, { size: 13, weight: on ? 600 : 400, color: on ? C.green : C.dim, align: "center" });
        }
        if (!N) {
          var rx = 600, ry = 50, rw = 180, rh = 32, rp = 44;
          G.txt(ctx, "The verify loop", rx, 18, { size: 12.5, weight: 600, color: C.faint });
          for (var i = 0; i < RING.length; i++) {
            chip(i, rx, ry + i * rp, rw, rh);
            if (i < RING.length - 1) G.arrow(ctx, rx + rw / 2, ry + i * rp + rh + 1, rx + rw / 2, ry + (i + 1) * rp - 2, { color: C.faint, head: 4 });
          }
          var top = ry + rh / 2, bot = ry + 4 * rp + rh / 2;
          ctx.beginPath(); ctx.moveTo(rx + rw, bot); ctx.bezierCurveTo(rx + rw + 56, bot, rx + rw + 56, top, rx + rw + 10, top);
          ctx.strokeStyle = C.faint; ctx.lineWidth = 1.3; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
          G.arrow(ctx, rx + rw + 10, top, rx + rw + 2, top, { color: C.faint, head: 5 });
        } else {
          var qy = 360, qh = 28;
          G.txt(ctx, "The verify loop", 8, qy - 14, { size: 12.5, weight: 600, color: C.faint });
          chip(0, 8, qy, 78, qh); chip(1, 108, qy, 78, qh); chip(2, 208, qy, 78, qh);
          chip(3, 178, qy + 50, 136, qh); chip(4, 8, qy + 50, 100, qh);
          G.arrow(ctx, 87, qy + qh / 2, 106, qy + qh / 2, { color: C.faint, head: 4 });
          G.arrow(ctx, 187, qy + qh / 2, 206, qy + qh / 2, { color: C.faint, head: 4 });
          G.arrow(ctx, 247, qy + qh + 1, 247, qy + 48, { color: C.faint, head: 4 });
          G.arrow(ctx, 177, qy + 50 + qh / 2, 110, qy + 50 + qh / 2, { color: C.faint, head: 4 });
          G.arrow(ctx, 47, qy + 49, 47, qy + qh + 2, { color: C.faint, head: 4, dash: [3, 3] });
        }

        /* the gap */
        var ga = G.av(si, t, 6, 0.05, 0.55);
        if (ga > 0.001) {
          var gx = N ? 8 : x0, gy = N ? 452 : 392, gw = N ? 344 : pw, gh = N ? 76 : 66;
          ctx.save(); G.alpha(ctx, ga);
          G.box(ctx, gx, gy, gw, gh, { fill: G.a(C.red, 0.07), stroke: C.red, r: 5 });
          G.wrap(ctx, "Action → observation → action: the arrow through the world is the only one that carries information the model did not already have.", gx + 14, gy + 20, gw - 28, 18, { size: 13, color: C.ink });
          ctx.restore();
        }
        /* the service */
        var sa = G.av(si, t, 7, 0.05, 0.55);
        if (sa > 0.001) {
          var vx = N ? 8 : 600, vy = N ? 540 : 290, vw = N ? 344 : 280, vh = N ? 92 : 112;
          ctx.save(); G.alpha(ctx, sa);
          G.box(ctx, vx, vy, vw, vh, { fill: G.a(C.green, 0.07), stroke: C.green, r: 5 });
          G.txt(ctx, "Normalise the verdict", vx + 14, vy + 18, { size: 12.5, weight: 600, color: C.green });
          if (!N) {
            G.txt(ctx, "{ passed: 418, failed: 2,", vx + 14, vy + 44, { size: 12.5, mono: true, color: C.ink });
            G.txt(ctx, "  failures: [ … ] }", vx + 14, vy + 64, { size: 12.5, mono: true, color: C.ink });
            G.txt(ctx, "not 8,000 lines of console output", vx + 14, vy + 90, { size: 12.5, color: C.dim });
          } else {
            G.txt(ctx, "{ passed: 418, failed: 2, failures: [ … ] }", vx + 14, vy + 42, { size: 12, mono: true, color: C.ink });
            G.txt(ctx, "not 8,000 lines of console output", vx + 14, vy + 68, { size: 12.5, color: C.dim });
          }
          ctx.restore();
        }
      }
    });
  })();
})();
