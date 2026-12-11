/* Figures: turn budgets, failure fingerprints, the harness effect, the moving frontier */
(function () {
  "use strict";
  var mk = window.__mkReel, G = window.__HG, C = G.C;

  /* rotated axis label */
  function vtxt(ctx, s, x, y, o) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-Math.PI / 2);
    G.txt(ctx, s, 0, 0, o); ctx.restore();
  }

  /* ============ FIG 13 : turn length and a turn cap ============ */
  mk({
    id: "fig-budget", w: 900, h: 410, nw: 360, nh: 584, dur: 3, autoplay: true,
    aria: "An interactive geometric model of loop length: the expected number of steps grows sharply as the per-step continuation probability approaches one, and a turn cap bounds the tail.",
    stages: [
      { label: "A ten-step mean", preset: { q: 90, B: 40 }, caption: "If the model asks for another tool call with probability q = 0.90 at every step, the mean turn is 10 steps and a 40-step cap almost never binds." },
      { label: "A small drift", preset: { q: 98, B: 40 }, caption: "Drift to q = 0.98 and the mean turn is 50 steps, five times longer. The same cap now ends about 45% of turns." },
      { label: "Raise the cap", preset: { q: 98, B: 150 }, caption: "A cap of 150 lets most turns finish, but the worst-case bill is nearly four times larger. The cap bounds cost; it does not decide when the work is done." }
    ],
    knobs: [
      { key: "q", label: "P(the model asks for another tool call)", min: 70, max: 99, value: 90, step: 1, fmt: function (v) { return (v / 100).toFixed(2); } },
      { key: "B", label: "Turn cap", min: 5, max: 150, value: 40, step: 5, fmt: function (v) { return Math.round(v) + " steps"; } },
      { key: "cps", label: "Cost per step", min: 2, max: 60, value: 18, step: 1, fmt: function (v) { return "$" + (v / 100).toFixed(2); } }
    ],
    labNote: "With continuation probability q, P(L = n) = (1 − q)q^(n − 1), so the mean is 1/(1 − q) and the chance of passing a cap of B steps is q^B. A cap turns an unbounded expectation into a bounded one. It is a harness primitive, not a request you make of the model.",
    draw: function (ctx, si, t, st) {
      var N = G.narrow;
      var q = st.q / 100, B = Math.round(st.B), cps = st.cps / 100;
      var mean = 1 / (1 - q), capped = (1 - Math.pow(q, B)) / (1 - q), pOver = Math.pow(q, B);
      var px = N ? 30 : 66, py = N ? 18 : 22, pw = N ? 310 : 500, ph = N ? 180 : 270, NMAX = 150;
      G.grid(ctx, px, py, pw, ph, 10, 5);
      G.line(ctx, px, py + ph, px + pw, py + ph, { color: C.axis });
      G.line(ctx, px, py, px, py + ph, { color: C.axis });
      var pmax = 1 - q, w = pw / NMAX;
      for (var n = 1; n <= NMAX; n++) {
        var p = (1 - q) * Math.pow(q, n - 1);
        var x = px + pw * (n - 1) / NMAX;
        var h = ph * (p / pmax);
        G.box(ctx, x, py + ph - h, Math.max(1.2, w - 0.6), h, { fill: n > B ? G.a(C.red, 0.7) : G.a(C.green, 0.55), r: 0 });
      }
      /* cap and mean markers; each label sits on the side away from the other line, inside the plot */
      var bx = px + pw * (B - 0.5) / NMAX, mx = px + pw * (mean - 0.5) / NMAX, showM = mean <= NMAX;
      var capLeft = showM ? mx > bx : bx > px + pw * 0.6;
      if (capLeft && bx - 66 < px) capLeft = false;
      if (!capLeft && bx + 66 > px + pw) capLeft = true;
      G.line(ctx, bx, py, bx, py + ph, { color: C.amber, lw: 2 });
      G.txt(ctx, "turn cap", bx + (capLeft ? -7 : 7), py + 12, { size: 12, weight: 600, color: C.amber, align: capLeft ? "right" : "left" });
      if (showM) {
        var mLeft = mx < bx;
        if (mLeft && mx - 80 < px) mLeft = false;
        if (!mLeft && mx + 80 > px + pw) mLeft = true;
        G.line(ctx, mx, py, mx, py + ph, { color: C.blue, dash: [4, 4], lw: 1.5 });
        G.txt(ctx, "mean " + mean.toFixed(1), mx + (mLeft ? -7 : 7), py + 32, { size: 12, weight: 600, color: C.blue, align: mLeft ? "right" : "left" });
      }
      for (var g = 0; g <= 5; g++) G.txt(ctx, Math.round(NMAX * g / 5), px + pw * g / 5, py + ph + 14, { size: 12, color: C.faint, align: "center" });
      G.txt(ctx, "steps in the turn", px + pw / 2, py + ph + 34, { size: 12.5, color: C.dim, align: "center" });
      vtxt(ctx, "probability", px - (N ? 14 : 22), py + ph / 2, { size: 12.5, color: C.dim, align: "center" });

      /* readout panel */
      var ox = N ? 10 : 600, oy = N ? 262 : 22, ow = N ? 340 : 280, rowH = N ? 24 : 30;
      var rows = [
        ["Mean steps, no cap", mean.toFixed(1), "red"],
        ["Mean steps, capped", capped.toFixed(1), "green"],
        ["P(turn hits the cap)", (100 * pOver).toFixed(1) + "%", pOver > 0.25 ? "amber" : "dim"],
        ["Mean cost, no cap", "$" + (mean * cps).toFixed(2), "red"],
        ["Mean cost, capped", "$" + (capped * cps).toFixed(2), "green"],
        ["Worst case, capped", "$" + (B * cps).toFixed(2), "ink"]
      ];
      var ph2 = 46 + rows.length * rowH + 44;
      G.box(ctx, ox, oy, ow, ph2, { fill: C.panel, stroke: C.line, r: 4 });
      G.txt(ctx, "What the cap buys", ox + 14, oy + 22, { size: 12.5, weight: 600, color: C.faint });
      rows.forEach(function (r, i) {
        var y = oy + 52 + i * rowH;
        G.txt(ctx, r[0], ox + 14, y, { size: 13, color: C.dim });
        G.txt(ctx, r[1], ox + ow - 14, y, { size: 14, weight: 600, color: C[r[2]], align: "right" });
      });
      var ny = oy + 52 + rows.length * rowH;
      G.line(ctx, ox + 14, ny - 10, ox + ow - 14, ny - 10, { color: C.line });
      G.wrap(ctx, pOver > 0.25 ? "Many turns die at the cap: you are truncating real work." : "The cap rarely binds here: it is insurance, not a constraint.",
        ox + 14, ny + 6, ow - 28, 16, { size: 12, color: C.faint });

      var by = N ? oy + ph2 + 26 : py + ph + 70;
      G.wrap(ctx, "A cap bounds the bill. Whether the work is done is a separate question, and the model's own “I'm finished” is only one input to it.",
        N ? 10 : 66, by, N ? 340 : 814, N ? 17 : 18, { size: N ? 12.5 : 13.5, color: C.ink });
    }
  });

  /* ============ FIG 15 : failure fingerprints (real data) ============ */
  var CATS = [
    { k: "solved", c: "green" },
    { k: "stopped early", c: "blue" },
    { k: "claimed done, tests failed", c: "red" },
    { k: "wall-clock timeout", c: "amber" },
    { k: "hit turn cap", c: "purple" },
    { k: "crashed", c: "teal" },
    { k: "infra error", c: "axis" }
  ];
  var FP = [
    { n: "Goose", v: [40, 35, 0, 10, 9, 4, 2], note: "Goose stops cleanly when stuck and never claims a wrong fix." },
    { n: "OpenCode", v: [47, 31, 0, 15, 0, 5, 2], note: "OpenCode exposes no turn budget, so it runs out the clock instead." },
    { n: "OpenHands-SDK", v: [46, 4, 14, 11, 12, 11, 2], note: "OpenHands-SDK pushes to closure: 14 false finishes, 12 turn-cap stops." }
  ];
  mk({
    id: "fig-fingerprint", w: 900, h: 500, nw: 360, nh: 470, dur: 2.6,
    aria: "Stacked bars of trial outcomes for three open-source harnesses, pooled over two models, showing harness-specific failure fingerprints.",
    stages: [
      { label: "Three harnesses", caption: "One hundred trials per harness, pooled over two models, on the same fifty tasks. Only the solved share is shown first." },
      { label: "Pass rates", caption: "Solve rates land within a few points of each other, close enough that most pairwise differences are inside the noise." },
      { label: "The failures", caption: "The failures are not interchangeable. Each harness fails in its own characteristic way." },
      { label: "Goose", caption: "Goose stops voluntarily when stuck. You get an honest “I can't do this” rather than a plausible wrong patch." },
      { label: "OpenCode", caption: "OpenCode never declares victory on a failing suite, but with no turn cap it burns the clock instead." },
      { label: "OpenHands-SDK", caption: "OpenHands-SDK drives toward closure and, 14 times in 100, declares done while the verifier disagrees." },
      { label: "Replication", caption: "The fingerprint replicates across both models. It is a property of the scaffold, not of the weights." },
      { label: "Oversight", caption: "So each harness implies a different review discipline for the human sitting next to it." }
    ],
    draw: function (ctx, si, t) {
      var N = G.narrow;
      FP.forEach(function (f, fi) {
        var focus = (si >= 3 && si <= 5 && si !== 3 + fi) ? 0.3 : 1;
        ctx.save(); G.alpha(ctx, focus);
        var bx, by, bw, bh;
        if (N) { bx = 14; bw = 332; bh = 32; by = 54 + fi * 72; G.txt(ctx, f.n, bx, by - 12, { size: 13, weight: 600, color: C.ink }); }
        else { bw = 180; bh = 240; bx = 110 + fi * 250; by = 70; G.txt(ctx, f.n, bx + bw / 2, by - 20, { size: 14, weight: 600, color: C.ink, align: "center" }); }
        var acc = 0;
        for (var i = 0; i < CATS.length; i++) {
          if (si < 2 && i > 0) break;
          var val = f.v[i];
          var a = (si === 2 && i > 0) ? G.easeOut(G.fade(t, 0.05 + i * 0.07, 0.3 + i * 0.07)) : 1;
          var len = (N ? bw : bh) * val / 100;
          ctx.save(); G.alpha(ctx, focus * a);
          var col = C[CATS[i].c];
          if (N) G.box(ctx, bx + acc, by, len, bh, { fill: col, r: 0 });
          else G.box(ctx, bx, by + acc, bw, len, { fill: col, r: 0 });
          if (val > 0 && len >= (N ? 22 : 17) && i < 6) {
            if (N) G.txt(ctx, val, bx + acc + len / 2, by + bh / 2, { size: 12, weight: 600, color: C.onAccent, align: "center" });
            else G.txt(ctx, val, bx + bw / 2, by + acc + len / 2, { size: 12, weight: 600, color: C.onAccent, align: "center" });
          }
          ctx.restore();
          acc += len;
        }
        G.box(ctx, bx, by, bw, bh, { stroke: C.line, lw: 1, r: 0 });
        if (si >= 1) {
          ctx.save(); G.alpha(ctx, focus * (si === 1 ? G.easeOut(G.fade(t, 0.05, 0.6)) : 1));
          if (N) G.txt(ctx, f.v[0] + "% solved", bx + bw, by - 12, { size: 12.5, weight: 600, color: C.green, align: "right" });
          else G.txt(ctx, f.v[0] + "% solved", bx + bw / 2, by + bh + 20, { size: 13, weight: 600, color: C.green, align: "center" });
          ctx.restore();
        }
        ctx.restore();
      });
      /* one note at a time, under the bars */
      if (si >= 3 && si <= 5) {
        ctx.save(); G.alpha(ctx, G.easeOut(G.fade(t, 0.1, 0.5)));
        if (N) G.wrap(ctx, FP[si - 3].note, 14, 262, 332, 16, { size: 12.5, color: C.amber });
        else G.txt(ctx, FP[si - 3].note, 450, 356, { size: 13, color: C.amber, align: "center" });
        ctx.restore();
      }
      /* legend */
      if (si >= 2) {
        ctx.save(); G.alpha(ctx, si === 2 ? G.easeOut(G.fade(t, 0, 0.5)) : 1);
        CATS.forEach(function (c, i) {
          var lx = N ? 14 + (i % 2) * 176 : 110 + (i % 4) * 190, ly = N ? 312 + Math.floor(i / 2) * 22 : 396 + Math.floor(i / 4) * 24;
          G.box(ctx, lx, ly - 6, 12, 12, { fill: C[c.c], r: 2 });
          G.txt(ctx, c.k, lx + 18, ly, { size: 12, color: C.dim });
        });
        ctx.restore();
      }
      if (si >= 6) {
        ctx.save(); G.alpha(ctx, si === 6 ? G.easeOut(G.fade(t, 0.05, 0.5)) : 1);
        G.txt(ctx, N ? "Same three shapes under both models." : "The same three shapes appear under both models tested.", N ? 14 : 450, N ? 12 : 16, { size: 12.5, weight: 600, color: C.blue, align: N ? "left" : "center" });
        ctx.restore();
      }
      if (si >= 7) {
        ctx.save(); G.alpha(ctx, si === 7 ? G.easeOut(G.fade(t, 0.05, 0.5)) : 1);
        G.wrap(ctx, "“Claimed done” and “stopped early” ask opposite things of a reviewer: verify the output, or go and finish the task yourself.",
          N ? 14 : 110, N ? 412 : 456, N ? 332 : 680, 18, { size: 13, color: C.ink });
        ctx.restore();
      }
    }
  });

  /* ============ FIG 14 : the harness effect, measured ============ */
  var PTS = [
    { h: "Goose", m: "Qwen 3.6 Plus", pass: 48.0, tok: 28142, c: "green" },
    { h: "Goose", m: "MiniMax M2.5", pass: 38.0, tok: 36950, c: "green" },
    { h: "OpenHands-SDK", m: "Qwen 3.6 Plus", pass: 50.0, tok: 841201, c: "blue" },
    { h: "OpenHands-SDK", m: "MiniMax M2.5", pass: 46.0, tok: 843286, c: "blue" },
    { h: "OpenCode", m: "Qwen 3.6 Plus", pass: 50.0, tok: 1147740, c: "amber" },
    { h: "OpenCode", m: "MiniMax M2.5", pass: 46.0, tok: 1546977, c: "amber" }
  ];
  /* idle turns per task, mean of the two models for each harness */
  var IDLE = [["Goose", 0.25, "green"], ["OpenHands-SDK", 0.69, "blue"], ["OpenCode", 2.08, "amber"]];
  mk({
    id: "fig-effect", w: 900, h: 450, nw: 360, nh: 684, dur: 3, autoplay: true,
    aria: "An interactive plot of pass rate against tokens per solved task for three harnesses and two models, with an adjustable token budget.",
    stages: [
      { label: "A tight budget", preset: { budget: 4.5, which: 0 }, caption: "At about 32k tokens per solved task only Goose with Qwen 3.6 Plus fits, and it passes 48% of tasks." },
      { label: "A larger budget", preset: { budget: 5.95, which: 0 }, caption: "Allow about 900k tokens and OpenHands-SDK becomes affordable. The best pass rate rises two points, to 50%." },
      { label: "Everything affordable", preset: { budget: 6.3, which: 0 }, caption: "With every pair affordable the best pass rate is still 50%. The two-point gain over Goose costs about 30 times the tokens." },
      { label: "MiniMax M2.5 only", preset: { budget: 6.3, which: 2 }, caption: "With MiniMax M2.5 the gap is eight points, bought with about 23 to 42 times the tokens." }
    ],
    knobs: [
      { key: "budget", label: "Your budget per solved task", min: 4.3, max: 6.3, value: 4.5, step: 0.05, fmt: function (v) { return G.fmt(Math.pow(10, v)) + " tokens"; } },
      { key: "which", label: "Show", min: 0, max: 2, value: 0, fmt: function (v) { return ["both models", "Qwen 3.6 Plus", "MiniMax M2.5"][Math.round(v)]; } }
    ],
    labNote: "Data from a controlled 300-trial study of three open-source harnesses and two models on a stratified fifty-task subset of Terminal-Bench Pro. Within a model, pass rates differ by 2 to 8 points; tokens per solved task differ by about 40 times.",
    draw: function (ctx, si, t, st) {
      var N = G.narrow;
      var px = N ? 44 : 78, py = N ? 30 : 24, pw = N ? 300 : 480, ph = N ? 210 : 290;
      var lo = 4.3, hi = 6.3;
      function X(tok) { return px + pw * (Math.log(tok) / Math.LN10 - lo) / (hi - lo); }
      function Y(p) { return py + ph - ph * (p - 30) / 30; }
      G.grid(ctx, px, py, pw, ph, 8, 6);
      G.line(ctx, px, py + ph, px + pw, py + ph, { color: C.axis });
      G.line(ctx, px, py, px, py + ph, { color: C.axis });
      [4.5, 5, 5.5, 6].forEach(function (L) {
        G.txt(ctx, G.fmt(Math.pow(10, L)), X(Math.pow(10, L)), py + ph + 14, { size: 12, color: C.faint, align: "center" });
      });
      [30, 40, 50, 60].forEach(function (v) { G.txt(ctx, v + "%", px - 7, Y(v), { size: 12, color: C.faint, align: "right" }); });
      G.txt(ctx, "tokens per solved task (log scale)", px + pw / 2, py + ph + 34, { size: 12.5, color: C.dim, align: "center" });
      if (N) G.txt(ctx, "pass rate", 4, py - 18, { size: 12.5, color: C.dim });
      else vtxt(ctx, "pass rate", px - 50, py + ph / 2, { size: 12.5, color: C.dim, align: "center" });

      var bud = Math.pow(10, st.budget), bxv = X(bud);
      G.box(ctx, px, py, Math.max(0, bxv - px), ph, { fill: G.a(C.green, 0.1), r: 0 });
      G.line(ctx, bxv, py, bxv, py + ph, { color: C.green, dash: [5, 4], lw: 1.6 });
      G.txt(ctx, "budget", bxv - 6, py + 12, { size: 12, weight: 600, color: C.green, align: "right" });

      var which = Math.round(st.which), best = [], nAfford = 0, bestPass = -1;
      PTS.forEach(function (P) {
        if (which === 1 && P.m !== "Qwen 3.6 Plus") return;
        if (which === 2 && P.m !== "MiniMax M2.5") return;
        var x = X(P.tok), y = Y(P.pass), afford = P.tok <= bud * 1.0001;
        if (afford) {
          nAfford++;
          if (P.pass > bestPass) { bestPass = P.pass; best = [P.h]; } else if (P.pass === bestPass && best.indexOf(P.h) < 0) best.push(P.h);
        }
        ctx.save(); G.alpha(ctx, afford ? 1 : 0.3);
        ctx.beginPath(); ctx.arc(x, y, 7, 0, 6.29);
        if (P.m === "Qwen 3.6 Plus") { ctx.fillStyle = C[P.c]; ctx.fill(); }
        else { ctx.fillStyle = C.page; ctx.fill(); ctx.strokeStyle = C[P.c]; ctx.lineWidth = 2.4; ctx.stroke(); }
        ctx.restore();
      });
      /* one label per harness cluster */
      var lab = [["Goose", X(32000) + 14, Y(43), "left", "green"],
                 ["OpenHands-SDK", X(842000) - 13, Y(48), "right", "blue"],
                 ["OpenCode", X(1340000), Y(50) - 22, "center", "amber"]];
      lab.forEach(function (l) { G.txt(ctx, l[0], l[1], l[2], { size: 12.5, weight: 600, color: C[l[4]], align: l[3] }); });
      /* model legend */
      var ly = py + ph + 58, lx = N ? 44 : px;
      ctx.beginPath(); ctx.arc(lx + 6, ly, 6, 0, 6.29); ctx.fillStyle = C.dim; ctx.fill();
      G.txt(ctx, "Qwen 3.6 Plus", lx + 18, ly, { size: 12.5, color: C.dim });
      ctx.beginPath(); ctx.arc(lx + 140, ly, 6, 0, 6.29); ctx.strokeStyle = C.dim; ctx.lineWidth = 2.2; ctx.stroke();
      G.txt(ctx, "MiniMax M2.5", lx + 152, ly, { size: 12.5, color: C.dim });

      /* readout */
      var ox = N ? 10 : 600, oy = N ? ly + 28 : 24, ow = N ? 340 : 280, r = N ? 24 : 28;
      G.box(ctx, ox, oy, ow, 30 + 5 * r + 8, { fill: C.panel, stroke: C.line, r: 4 });
      G.txt(ctx, "At this budget", ox + 14, oy + 20, { size: 12.5, weight: 600, color: C.faint });
      var y1 = oy + 30 + r / 2;
      G.txt(ctx, "Affordable pairs", ox + 14, y1, { size: 13, color: C.dim });
      G.txt(ctx, nAfford + " of " + (which === 0 ? 6 : 3), ox + ow - 14, y1, { size: 14, weight: 600, color: C.ink, align: "right" });
      G.txt(ctx, "Best pass rate", ox + 14, y1 + r, { size: 13, color: C.dim });
      G.txt(ctx, best.length ? bestPass.toFixed(0) + "%" : "nothing fits", ox + ow - 14, y1 + r, { size: 14, weight: 600, color: best.length ? C.ink : C.red, align: "right" });
      G.txt(ctx, best.length ? best.join(", ") : "—", ox + ow - 14, y1 + 2 * r, { size: 13, weight: 600, color: best.length === 1 ? C[PTS.filter(function (p) { return p.h === best[0]; })[0].c] : C.dim, align: "right" });
      G.txt(ctx, "Token spread, same model", ox + 14, y1 + 3 * r, { size: 13, color: C.dim });
      G.txt(ctx, "41× / 42×", ox + ow - 14, y1 + 3 * r, { size: 14, weight: 600, color: C.amber, align: "right" });
      G.txt(ctx, "Pass-rate spread, same model", ox + 14, y1 + 4 * r, { size: 13, color: C.dim });
      G.txt(ctx, "2 / 8 pts", ox + ow - 14, y1 + 4 * r, { size: 14, weight: 600, color: C.blue, align: "right" });

      var iy = oy + 30 + 5 * r + 22, ih = 30 + 3 * 22 + 8;
      G.box(ctx, ox, iy, ow, ih, { fill: C.panel, stroke: C.line, r: 4 });
      G.txt(ctx, "Idle turns per task", ox + 14, iy + 20, { size: 12.5, weight: 600, color: C.faint });
      IDLE.forEach(function (d, i) {
        var yy = iy + 44 + i * 22;
        G.txt(ctx, d[0], ox + 14, yy, { size: 12.5, color: C.dim });
        G.box(ctx, ox + 130, yy - 5, (ow - 200) * d[1] / 2.2, 10, { fill: C[d[2]], r: 2 });
        G.txt(ctx, d[1].toFixed(2), ox + ow - 14, yy, { size: 12.5, color: C.dim, align: "right" });
      });

      if (!N) G.txt(ctx, "A leaderboard row that names only the model reports one argument of Q = f(model, harness, tools, environment).", 78, 430, { size: 13, color: C.ink });
      else G.wrap(ctx, "A leaderboard row that names only the model reports one argument of Q = f(model, harness, tools, environment).", 10, iy + ih + 24, 340, 17, { size: 12.5, color: C.ink });
    }
  });

  /* ============ FIG 16 : the moving frontier (schematic) ============ */
  var RESP = [
    { n: "line-numbered file viewer", s: "file viewer", v: [0.95, 0.55, 0.25] },
    { n: "search-result shaping", s: "search shaping", v: [0.9, 0.7, 0.5] },
    { n: "edit-format scaffolding", s: "edit scaffolding", v: [0.95, 0.65, 0.4] },
    { n: "retry and repair prompting", s: "retry prompting", v: [0.85, 0.5, 0.3] },
    { n: "plan tracking", s: "plan tracking", v: [0.7, 0.55, 0.45] },
    { n: "context compaction", s: "compaction", v: [0.2, 0.6, 0.9] },
    { n: "permissions and approval", s: "permissions", v: [0.25, 0.6, 0.95] },
    { n: "sandbox and egress control", s: "sandbox, egress", v: [0.35, 0.7, 1.0] },
    { n: "event log and resumability", s: "event log", v: [0.1, 0.45, 0.9] },
    { n: "budgets and termination", s: "budgets, stopping", v: [0.2, 0.55, 0.9] },
    { n: "verification services", s: "verification", v: [0.4, 0.6, 0.85] },
    { n: "tracing and audit", s: "tracing, audit", v: [0.1, 0.4, 0.85] }
  ];
  mk({
    id: "fig-frontier", w: 900, h: 520, nw: 360, nh: 560, dur: 2.6,
    aria: "A schematic heat grid of twelve harness responsibilities across three years, showing the interface-teaching half of the harness shrinking while the governance half grows.",
    stages: [
      { label: "2024", caption: "A purpose-built interface was the difference between 3.8% and 12.5% on SWE-bench. Teaching the model to use a computer was most of the work." },
      { label: "2025", caption: "Models absorb the interface. A hundred-line agent with nothing but bash clears over 74% of SWE-bench Verified." },
      { label: "2026", caption: "The interface half keeps fading, the governance half keeps growing, and every frontier lab now ships its own harness." },
      { label: "Two halves", caption: "Split the rows and the pattern is clean: what teaches the model to act is being absorbed into the weights." },
      { label: "What stays", caption: "What bounds, records or pays for the agent is not. No amount of capability makes a model its own sandbox." },
      { label: "Where to build", caption: "So spend engineering on what keeps working as models improve: containment, budgets, logs and verification." }
    ],
    draw: function (ctx, si, t) {
      var N = G.narrow;
      var x0 = N ? 128 : 270, y0 = N ? 40 : 56, cw = N ? 74 : 120, rh = N ? 25 : 30;
      var upto = si >= 2 ? 3 : si + 1;
      ["2024", "2025", "2026"].forEach(function (y, i) {
        var a = i < upto ? (i === si && si < 3 ? G.easeOut(G.fade(t, 0.05, 0.5)) : 1) : 0;
        ctx.save(); G.alpha(ctx, Math.max(a, 0.25));
        G.txt(ctx, y, x0 + i * cw + cw / 2, y0 - 18, { size: 13, weight: 600, color: i === upto - 1 ? C.ink : C.faint, align: "center" });
        ctx.restore();
      });
      RESP.forEach(function (R, ri) {
        var y = y0 + ri * rh + (ri >= 5 ? 8 : 0);
        var gov = ri >= 5, col = gov ? C.green : C.amber;
        var dim = (si === 3 && gov) || (si === 4 && !gov) ? 0.25 : 1;
        ctx.save(); G.alpha(ctx, dim);
        G.txt(ctx, N ? R.s : R.n, x0 - 10, y + rh / 2, { size: N ? 12 : 13, color: C.dim, align: "right" });
        for (var i = 0; i < 3; i++) {
          var cx = x0 + i * cw + 4, w = cw - 8;
          if (i >= upto) { G.box(ctx, cx, y + 3, w, rh - 6, { stroke: C.grid, r: 3 }); continue; }
          var a = (i === si && si < 3) ? G.easeOut(G.fade(t, 0.1, 0.6)) : 1, v = R.v[i];
          ctx.save(); G.alpha(ctx, dim * a);
          G.box(ctx, cx, y + 3, w, rh - 6, { fill: G.a(col, 0.1 + 0.75 * v), r: 3 });
          G.txt(ctx, Math.round(v * 100), cx + w / 2, y + rh / 2, { size: 12, weight: 600, color: v >= 0.7 ? C.onAccent : C.ink, align: "center" });
          ctx.restore();
        }
        ctx.restore();
      });
      var gy = y0 + 12 * rh + 8;
      G.txt(ctx, N ? "harness must supply (0–100), schematic" : "how much the harness must supply (0–100). Schematic: trend directions follow the record; values are illustrative.",
        N ? 4 : x0 + 1.5 * cw, gy + 18, { size: 12, color: C.faint, align: N ? "left" : "center" });
      var sepY = y0 + 5 * rh + 4;
      var a3 = si >= 3 ? (si === 3 ? G.easeOut(G.fade(t, 0.05, 0.5)) : 1) : 0;
      if (a3 > 0.001) {
        ctx.save(); G.alpha(ctx, a3);
        G.line(ctx, N ? 4 : 40, sepY, N ? 356 : 870, sepY, { color: C.axis, dash: [6, 5] });
        if (N) { G.txt(ctx, "Amber: teaching the model to act,", 4, gy + 48, { size: 12.5, weight: 600, color: C.amber }); G.txt(ctx, "absorbed into the weights", 4, gy + 66, { size: 12.5, color: C.faint }); }
        else { G.txt(ctx, "teaching the model to act", 650, y0 + 2 * rh, { size: 13, weight: 600, color: C.amber }); G.txt(ctx, "↓ absorbed into the weights", 650, y0 + 2 * rh + 20, { size: 12.5, color: C.faint }); }
        ctx.restore();
      }
      var a4 = si >= 4 ? (si === 4 ? G.easeOut(G.fade(t, 0.05, 0.5)) : 1) : 0;
      if (a4 > 0.001) {
        ctx.save(); G.alpha(ctx, a4);
        if (N) { G.txt(ctx, "Green: governing what it does,", 4, gy + 92, { size: 12.5, weight: 600, color: C.green }); G.txt(ctx, "growing, and not going anywhere", 4, gy + 110, { size: 12.5, color: C.faint }); }
        else { G.txt(ctx, "governing what it does", 650, y0 + 8 * rh + 8, { size: 13, weight: 600, color: C.green }); G.txt(ctx, "↑ growing, and not going anywhere", 650, y0 + 8 * rh + 28, { size: 12.5, color: C.faint }); }
        ctx.restore();
      }
      var a5 = si >= 5 ? (si === 5 ? G.easeOut(G.fade(t, 0.05, 0.5)) : 1) : 0;
      if (a5 > 0.001) {
        ctx.save(); G.alpha(ctx, a5);
        G.wrap(ctx, "Build what keeps working when the model gets better: containment, budgets, event logs and verification.",
          N ? 4 : 40, N ? gy + 138 : gy + 52, N ? 352 : 820, 17, { size: 13, weight: 600, color: C.ink });
        ctx.restore();
      }
    }
  });
})();
