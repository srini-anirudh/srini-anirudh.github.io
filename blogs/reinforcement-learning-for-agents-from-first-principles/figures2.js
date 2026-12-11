/* Figures 1 to 5 */
(function () {
  "use strict";
  var L = window.LTA, H = L.H, C = L.C, D = L.D, reg = L.reg, seg = H.seg;

  /* ===================== FIGURE 1: one answer versus one loop ===================== */
  reg("fig-loop", {
    n: 9, W: 900, H: 384,
    captions: [
      "Reasoning RL. A prompt goes in, and the policy writes its whole answer without consulting anything outside itself.",
      "An answer comes out and a verifier scores it. The world below is exactly as it was before the episode began.",
      "Agent RL starts from a state, and there is a world attached to it.",
      "The first action lands and the world changes: a cell flips. The next state depends on what the policy just did.",
      "State s1 was not chosen by the policy. The world returned it.",
      "Second action, second change. The environment, not the decoder, decides what the policy sees next.",
      "Some changes cannot be taken back. The red cell is a write the policy cannot undo by sampling again.",
      "The rest of the trajectory could not have been planned at the start, because the states it visits did not exist yet.",
      "That is the whole difference: the next input is drawn by the world. Everything else in this post follows from it."
    ],
    panels: [
      { x: 0, y: 0, h: 310, draw: function (t) {
        var b = D.head(0, 16, "REASONING RL");
        b += D.chip(0, 32, 96, 40, "prompt", C.blue);
        for (var i = 0; i < 40; i++) b += D.R(110 + i * 7.7, 38, 5, 28, { fill: C.blue, op: 0.5, r: 1 });
        var a1 = seg(t, 1);
        b += D.chip(0, 96, 104, 40, "answer", C.green, { op: a1 });
        b += D.chip(118, 96, 80, 40, "r = 1", C.amber, { op: a1, mono: true });
        b += D.R(0, 164, 420, 104, { stroke: C.faint, dash: "4 4", op: 0.55 + 0.45 * a1 });
        for (var r = 0; r < 3; r++) for (var c = 0; c < 8; c++) b += D.R(10 + c * 51, 176 + r * 29, 44, 22, { fill: C.cell, op: 0.55, r: 2 });
        b += D.T(210, 294, "world: unchanged", { anchor: "middle", fill: C.faint, op: a1 });
        return b;
      } },
      { x: 480, y: 0, h: 384, draw: function (t) {
        var a2 = seg(t, 2), b = D.head(0, 16, "AGENT RL", { op: a2 });
        var acts = ["search(q)", "click(3)", "write(f)", "submit()"], actStage = [3, 5, 6, 7], nodeStage = [2, 3, 5, 6, 7];
        for (var n = 0; n < 5; n++) {
          var x = n * 92, av = seg(t, nodeStage[n]);
          b += D.chip(x, 54, 52, 36, "s" + n, n === 0 ? C.blue : C.purple, { op: av, mono: true });
          if (n < 4) {
            var au = seg(t, actStage[n]);
            b += D.A(x + 54, 72, x + 90, 72, C.amber, { op: au });
            b += D.T(x + 72, 42, acts[n], { anchor: "middle", fill: C.amber, mono: true, size: 13, op: au });
          }
        }
        /* s1 was returned, not chosen */
        var a4 = seg(t, 4);
        b += D.Ci(118, 72, 26, { stroke: C.purple, sw: 1.6, op: a4 * (1 - 0.6 * seg(t, 5)) });
        b += D.T(118, 116, "returned by the world", { anchor: "middle", fill: C.purple, size: 13, op: a4 });
        /* the unplannable future */
        var a7 = seg(t, 7);
        b += D.R(176, 49, 244, 46, { stroke: C.red, dash: "4 4", op: 0.8 * a7 });
        b += D.T(420, 116, "could not be planned at t = 0", { anchor: "end", fill: C.red, size: 13, op: a7 });
        /* the environment */
        b += D.head(0, 150, "ENVIRONMENT", { op: a2 });
        var flips = [[3, 3, C.green], [5, 9, C.blue], [6, 6, C.red], [7, 13, C.amber]];
        for (var k = 0; k < 20; k++) {
          var cx = (k % 5) * 86, cy = 162 + Math.floor(k / 5) * 34, col = C.cell, o = 0.55;
          flips.forEach(function (f) { if (f[1] === k) { var u = seg(t, f[0]); if (u > 0.02) { col = f[2]; o = 0.35 + 0.5 * u; } } });
          b += D.R(cx, cy, 76, 26, { fill: col, op: o * a2, r: 2 });
        }
        b += D.T(0, 318, "red: a write that cannot be undone", { fill: C.red, size: 13, op: seg(t, 6) });
        var a8 = seg(t, 8);
        b += D.T(0, 352, "s(t+1) ~ P( · | s(t), a(t) )", { mono: true, size: 15, fill: C.green, op: a8 });
        b += D.T(0, 376, "the next input is drawn by the world, not written by the policy", { fill: C.dim, size: 13, op: a8 });
        return b;
      } }
    ]
  });

  /* ===================== FIGURE 2: the observation problem ===================== */
  (function () {
    var rnd = H.rnd(7), cells = [];
    for (var i = 0; i < 60; i++) cells.push(rnd());
    var CW = 64, CH = 22, PX = 71.2, PY = 28, Y0 = 30;
    var cellAt = function (j) { return [(j % 6) * PX, Y0 + Math.floor(j / 6) * PY]; };
    function cellCol(j) { return cells[j] > 0.72 ? C.blue : (cells[j] > 0.45 ? C.cell : C.grid); }
    var vpRows = [0, 3, 6];
    function vpPos(t) { var v = vpRows[0]; v = H.lerp(v, vpRows[1], seg(t, 4)); v = H.lerp(v, vpRows[2], seg(t, 6)); return v; }
    reg("fig-pomdp", {
      n: 10, W: 900, H: 422,
      captions: [
        "The true environment state: a page with sixty elements. The agent will only ever see a fraction of it.",
        "Fog. The policy never receives the true state; it receives whatever the interface chooses to render.",
        "The viewport is the observation function: one scroll position gives one observation.",
        "From one observation, several world states remain possible. The belief is flat.",
        "Scroll. A second observation arrives, and it only makes sense relative to the first.",
        "The belief sharpens. This inference happens inside the context window.",
        "Open a menu. Some information is only reachable by acting, so exploring and perceiving are the same problem.",
        "Three observations in, two hypotheses are nearly ruled out.",
        "Then the world changes where the agent cannot see. The belief is now confidently wrong.",
        "So the policy must condition on the whole history of observations and actions. Memory is what makes it well defined."
      ],
      panels: [
        { x: 0, y: 0, h: 340, draw: function (t) {
          var b = D.head(0, 16, "TRUE STATE");
          var vpOp = seg(t, 2), lift = seg(t, 8), fog = seg(t, 1);
          b += D.T(420, 16, "viewport = O(o | s)", { anchor: "end", mono: true, size: 13, fill: C.green, op: vpOp });
          for (var j = 0; j < 60; j++) { var p = cellAt(j); b += D.R(p[0], p[1], CW, CH, { fill: j === 27 && lift > 0.3 ? C.red : cellCol(j), op: 0.6, r: 2 }); }
          b += D.R(-3, Y0 - 5, 426, 10 * PY + 4, { fill: C.knock, op: 0.9 * fog * (1 - 0.45 * lift), r: 4 });
          b += D.T(210, 174, "hidden from the policy", { anchor: "middle", fill: C.faint, size: 15, op: fog * (1 - vpOp) });
          var v = vpPos(t);
          for (var jj = 0; jj < 60; jj++) {
            var row = Math.floor(jj / 6), vis = H.clamp(1 - Math.max(0, v - row, row - (v + 2)), 0, 1);
            if (vis > 0.02) { var q = cellAt(jj); b += D.R(q[0], q[1], CW, CH, { fill: cellCol(jj), op: 0.75 * vis * vpOp, r: 2 }); }
          }
          b += D.R(-3, Y0 - 4 + v * PY, 426, 2 * PY + CH + 8, { stroke: C.green, sw: 1.8, op: vpOp });
          if (lift > 0.02) {
            var pf = cellAt(27);
            b += D.R(pf[0], pf[1], CW, CH, { fill: C.red, op: 0.85 * lift, r: 2 });
            b += D.R(pf[0] - 3, pf[1] - 3, CW + 6, CH + 6, { stroke: C.red, sw: 1.6, op: lift, r: 3 });
          }
          b += D.T(0, 332, "red: changed outside the viewport", { fill: C.red, size: 13, op: lift });
          return b;
        } },
        { x: 480, y: 0, h: 340, draw: function (t) {
          var b = D.head(0, 16, "WHAT THE POLICY GETS", { op: seg(t, 2) });
          var obs = ["o0  header, 6 links, “next”", "o1  table rows 12–17", "o2  menu: filters, export"];
          for (var m = 0; m < 3; m++) {
            var oo = seg(t, [2, 4, 6][m]);
            b += D.R(0, 28 + m * 36, 420, 28, { fill: C.green, fo: 0.08, stroke: C.green, op: oo, r: 2 });
            b += D.T(12, 47 + m * 36, obs[m], { fill: C.green, mono: true, size: 13, op: oo });
          }
          var a3 = seg(t, 3);
          b += D.head(0, 156, "BELIEF OVER WORLD STATES", { op: a3 });
          var hyp = ["h1  list view, page 2", "h2  list view, filtered", "h3  detail view", "h4  stale cache"];
          var bel = [[.25, .25, .25, .25], [.40, .30, .20, .10], [.52, .34, .09, .05], [.61, .33, .04, .02]];
          var bi = seg(t, 5) + seg(t, 7) + seg(t, 8), lo = Math.min(3, Math.floor(bi)), hi = Math.min(3, lo + 1), fr = bi - lo;
          for (var q = 0; q < 4; q++) {
            var v = H.lerp(bel[lo][q], bel[hi][q], fr), y = 182 + q * 38;
            b += D.T(0, y, hyp[q], { fill: C.dim, size: 13.5, op: a3 });
            b += D.T(420, y, H.fmt(v, 2), { anchor: "end", fill: C.dim, mono: true, size: 13, op: a3 });
            b += D.R(0, y + 7, 420, 9, { fill: C.grid, op: a3, r: 2 });
            b += D.R(0, y + 7, 420 * v, 9, { fill: q < 2 ? C.purple : C.faint, op: a3, r: 2 });
          }
          b += D.T(0, 332, "the world changed: the belief is confidently wrong", { fill: C.red, size: 13.5, op: seg(t, 8) });
          return b;
        } },
        { x: 0, y: 362, h: 60, draw: function (t) {
          var a = seg(t, 9);
          return D.T(0, 22, "πθ( a(t) | o(0..t), a(0..t−1) )", { mono: true, size: 15, fill: C.green, op: a }) +
            D.T(0, 50, "memory is what makes the policy well defined", { fill: C.dim, size: 13.5, op: a });
        } }
      ]
    });
  })();

  /* ===================== FIGURE 3: action granularity ===================== */
  (function () {
    var levels = [
      { name: "raw events", ex: "move_mouse(413, 271)", g: 1, A: 4, c: C.blue },
      { name: "keystrokes", ex: "keypress(\"a\"); click()", g: 4, A: 120, c: C.blue },
      { name: "UI operations", ex: "click(\"Submit order\")", g: 20, A: 900, c: C.teal },
      { name: "tool and API calls", ex: "send_email(to, subj, body)", g: 160, A: 12000, c: C.green },
      { name: "workflows", ex: "process_refund(order_id)", g: 900, A: 400000, c: C.amber }
    ];
    function state(t, p) {
      var lv = H.clamp(t - 1, 0, 4), lo = Math.floor(lv), hi = Math.min(4, lo + 1), fr = lv - lo;
      var g = Math.exp(H.lerp(Math.log(levels[lo].g), Math.log(levels[hi].g), fr));
      var A = Math.exp(H.lerp(Math.log(levels[lo].A), Math.log(levels[hi].A), fr));
      return { lv: lv, g: g, A: A, Hh: Math.max(2, p.N / g) };
    }
    reg("fig-granularity", {
      n: 6, W: 900, H: 570, dwell: 3800,
      captions: [
        "Level 1: raw input events. The action space is tiny and fully general, and one task costs thousands of decisions.",
        "Level 2: keystrokes and clicks on coordinates. Still generic, still an enormous horizon.",
        "Level 3: semantic UI operations, such as clicking the element with this label or typing into this field.",
        "Level 4: API and tool calls. One decision moves the world a long way, but the arguments must be exactly right.",
        "Level 5: whole workflows. Two decisions per task, and almost all the difficulty has moved inside a single action.",
        "Both costs are real. Credit gets harder as the horizon grows, and arguments get harder as actions get coarser. The interface has an optimum."
      ],
      params: [{ key: "N", label: "Atomic operations in the task", min: 200, max: 6000, step: 100, value: 1800, fmt: function (v) { return String(v); } }],
      panels: [
        { x: 0, y: 0, h: 292, draw: function (t, p) {
          var s = state(t, p), b = D.head(0, 16, "ACTION GRANULARITY");
          for (var i = 0; i < 5; i++) {
            var on = Math.abs(i - s.lv) < 0.5 ? 1 : 0.35, y = 30 + i * 54, c = levels[i].c;
            b += D.R(0, y, 420, 46, { fill: c, fo: 0.1 * on, stroke: c, op: on });
            b += D.T(12, y + 20, "L" + (i + 1) + "  " + levels[i].name, { fill: c, size: 13.5, weight: 600, op: on });
            b += D.T(12, y + 38, levels[i].ex, { fill: C.dim, mono: true, size: 13, op: on });
          }
          return b;
        } },
        { x: 480, y: 0, h: 260, draw: function (t, p) {
          var s = state(t, p), b = D.head(0, 16, "HORIZON  H = N / g");
          b += D.T(0, 46, Math.round(s.Hh) + " decisions", { fill: C.green, size: 22, weight: 600 });
          if (s.Hh > 90) b += D.T(420, 46, "first 90 shown", { anchor: "end", fill: C.faint, size: 13 });
          var shown = Math.min(90, Math.round(s.Hh));
          for (var k = 0; k < shown; k++) b += D.R((k % 30) * 14, 58 + Math.floor(k / 30) * 12, 10, 7, { fill: C.green, op: 0.6, r: 1 });
          b += D.head(0, 122, "ACTION SPACE  |A|");
          b += D.T(0, 148, s.A >= 1000 ? Math.round(s.A / 1000) + "k distinct actions" : Math.round(s.A) + " distinct actions", { fill: C.amber, size: 17, weight: 600 });
          b += D.R(0, 158, 420, 9, { fill: C.grid, r: 2 });
          b += D.R(0, 158, 420 * H.clamp(Math.log(s.A) / Math.log(400000), 0, 1), 9, { fill: C.amber, r: 2 });
          var cred = Math.log(s.Hh) / Math.log(2), argc = Math.log(s.A) / Math.log(2) / 3;
          b += D.T(0, 198, "credit-assignment cost ∝ log H", { fill: C.blue, size: 13.5 });
          b += D.R(0, 206, 420, 9, { fill: C.grid, r: 2 });
          b += D.R(0, 206, 420 * H.clamp(cred / 12, 0, 1), 9, { fill: C.blue, r: 2 });
          b += D.T(0, 238, "specification cost ∝ log |A|", { fill: C.pink, size: 13.5 });
          b += D.R(0, 246, 420, 9, { fill: C.grid, r: 2 });
          b += D.R(0, 246, 420 * H.clamp(argc / 6.5, 0, 1), 9, { fill: C.pink, r: 2 });
          return b;
        } },
        { x: 0, y: 320, h: 250, draw: function (t, p) {
          var s = state(t, p), b = D.head(0, 16, "TOTAL DIFFICULTY, SCHEMATIC");
          b += D.key(0, 42, "convex sum: an optimum", C.green) + D.key(222, 42, "linear sum: none", C.faint, { dash: "5 4" });
          b += D.key(0, 64, "credit term", C.blue, { dash: "3 3" }) + D.key(222, 64, "specification term", C.pink, { dash: "3 3" });
          var y0 = 222, hgt = 130, pts = [], p0 = [], p1 = [], p2 = [];
          for (var u = 0; u <= 40; u++) {
            var lv = u / 10, gg = Math.exp(H.lerp(0, Math.log(900), lv / 4)), HH = Math.max(2, p.N / gg);
            var AA = Math.exp(H.lerp(Math.log(4), Math.log(400000), lv / 4));
            var c1 = Math.log(HH) / Math.log(2) / 12, c2 = Math.log(AA) / Math.log(2) / 19, xx = 6 + (u / 40) * 408;
            p1.push([xx, y0 - c1 * hgt]); p2.push([xx, y0 - c2 * hgt]); p0.push([xx, y0 - (c1 + c2) * 0.5 * hgt]);
            pts.push([xx, y0 - H.clamp(c1 * c1 + c2 * c2, 0, 1) * hgt]);
          }
          b += D.L(0, y0 + 2, 420, y0 + 2, { stroke: C.line });
          b += D.P(H.curve(p1), { stroke: C.blue, sw: 1.3, dash: "3 3", op: 0.7 });
          b += D.P(H.curve(p2), { stroke: C.pink, sw: 1.3, dash: "3 3", op: 0.7 });
          b += D.P(H.curve(p0), { stroke: C.faint, sw: 1.4, dash: "5 4" });
          b += D.P(H.curve(pts), { stroke: C.green, sw: 2.4 });
          var mk = pts[Math.round(H.clamp(s.lv / 4, 0, 1) * 40)];
          b += D.Ci(mk[0], mk[1], 5.5, { fill: C.amber });
          b += D.T(0, 244, "fine actions", { fill: C.faint, size: 13 }) + D.T(420, 244, "coarse actions", { anchor: "end", fill: C.faint, size: 13 });
          return b;
        } },
        { x: 480, y: 320, h: 110, draw: function (t) {
          var a = seg(t, 5);
          return D.T(0, 22, "difficulty(g) ≈ α·log(N/g) + β·log|A(g)|", { mono: true, size: 13.5, fill: C.green, op: a }) +
            D.wrap(0, 52, "The two logs nearly cancel, so a linear cost model has no sweet spot. Practitioners reliably find one, so some cost must be convex.", 410, 21, { fill: C.dim, size: 13.5, op: a }).svg;
        } }
      ]
    });
  })();

  /* ===================== FIGURE 4: compounding error ===================== */
  (function () {
    var rib = [];
    for (var i = 0; i <= 60; i++) rib.push([6 + i * 6.8, 132 + Math.sin(i * 0.16) * 30]);
    var BR = 26;
    reg("fig-compounding", {
      n: 9, W: 900, H: 330,
      captions: [
        "The expert ribbon: the states a demonstrator visits, and the only states cloning ever trains on.",
        "Roll out the cloned policy. It tracks the demonstration closely, but at every step it has a small chance ε of a different action.",
        "Here it slips. Not a catastrophic action, just a slightly wrong one.",
        "The next state is off the ribbon, and nothing in the training set describes it.",
        "Errors on unfamiliar states are larger, which pushes the policy further out.",
        "So a slip does not cost ε. It costs the rest of the horizon, because once the policy leaves it keeps leaving.",
        "Summing over the step at which the first slip happens gives a regret that is quadratic in T.",
        "Training on the learner's own states removes one factor of T.",
        "At T = 50 the gap between εT² and εT is fifty-fold. That is the case for training agents by interaction."
      ],
      params: [{ key: "eps", label: "Per-step error ε", min: 0.002, max: 0.09, step: 0.002, value: 0.03, fmt: function (v) { return H.fmt(v, 3); } }],
      panels: [
        { x: 0, y: 0, h: 330, draw: function (t) {
          var b = D.head(0, 16, "EXPERT STATES  dπ*", { fill: C.blue });
          b += D.T(0, 40, "no training data covers these states", { fill: C.red, size: 13.5, op: seg(t, 3) });
          b += D.P(H.curve(rib), { stroke: C.blue, sw: 18, op: 0.13 });
          b += D.P(H.curve(rib), { stroke: C.blue, sw: 1.8 });
          for (var j = 0; j <= 60; j += 4) b += D.Ci(rib[j][0], rib[j][1], 2.8, { fill: C.blue, op: 0.8 });
          var prog = H.clamp(seg(t, 1) * 0.4 + seg(t, 2) * 0.1 + seg(t, 3) * 0.17 + seg(t, 4) * 0.33, 0, 1);
          var upTo = Math.round(prog * 60), lp = [];
          for (var q = 0; q <= upTo; q++) lp.push([rib[q][0], rib[q][1] + (q <= BR ? 0 : Math.min(96, Math.pow(q - BR, 1.45) * 1.05))]);
          if (lp.length > 1) {
            b += D.P(H.curve(lp), { stroke: C.amber, sw: 2.2 });
            var tip = lp[lp.length - 1];
            b += D.Ci(tip[0], tip[1], 5, { fill: C.amber });
          }
          var a2 = seg(t, 2), bp = rib[BR];
          b += D.Ci(bp[0], bp[1], 9, { stroke: C.red, sw: 1.8, op: a2 });
          b += D.T(bp[0] + 14, bp[1] - 18, "slip, probability ε", { fill: C.red, size: 13, op: a2 });
          var a5 = seg(t, 5);
          for (var c = BR; c <= 60; c += 3) { var hgt = 3 + (c - BR) * 1.5; b += D.R(rib[c][0] - 2.5, 300 - hgt, 5, hgt, { fill: C.red, op: 0.6 * a5, r: 1 }); }
          b += D.L(0, 301, 420, 301, { stroke: C.line, op: a5 });
          b += D.T(0, 322, "cost per step after the slip", { fill: C.red, size: 13, op: a5 });
          return b;
        } },
        { x: 480, y: 0, h: 320, draw: function (t, p) {
          var a6 = seg(t, 6), a7 = seg(t, 7), a8 = seg(t, 8), eps = p.eps;
          var b = D.head(0, 16, "REGRET AGAINST HORIZON T", { op: Math.max(a6, 0.0) });
          b += D.key(0, 42, "cloning: O(εT²)", C.red, { op: a6 }) + D.key(222, 42, "interaction: O(εT)", C.green, { op: a7 });
          var y0 = 210, hh = 148, q1 = [], l1 = [];
          for (var T = 0; T <= 60; T++) {
            var xx = 4 + (T / 60) * 412, sc = eps * 3600;
            q1.push([xx, y0 - H.clamp(eps * T * T / sc, 0, 1) * hh]);
            l1.push([xx, y0 - H.clamp(eps * T / sc, 0, 1) * hh]);
          }
          b += D.L(0, y0 + 2, 420, y0 + 2, { stroke: C.line, op: a6 });
          b += D.P(H.curve(q1), { stroke: C.red, sw: 2.2, op: a6 });
          b += D.P(H.curve(l1), { stroke: C.green, sw: 2.2, op: a7 });
          b += D.T(420, 230, "T", { anchor: "end", fill: C.faint, size: 13, op: a6 });
          b += D.T(0, 258, "with ε = " + H.fmt(eps, 3) + " and T = 50:", { fill: C.dim, size: 13.5, op: a8 });
          b += D.T(0, 284, "cloning regret ≈ " + H.fmt(eps * 2500, 1), { fill: C.red, size: 15, mono: true, op: a8 });
          b += D.T(0, 310, "interactive regret ≈ " + H.fmt(eps * 50, 1), { fill: C.green, size: 15, mono: true, op: a8 });
          b += D.T(420, 284, "ratio = T = 50×", { anchor: "end", fill: C.amber, size: 15, weight: 600, op: a8 });
          return b;
        } }
      ]
    });
  })();

  /* ===================== FIGURE 5: environments as the dataset ===================== */
  (function () {
    var nodes = [
      { c: 0, r: 0, l: "reset()", col: C.blue, s: 0 }, { c: 1, r: 0, l: "observe()", col: C.teal, s: 0 },
      { c: 1, r: 1, l: "πθ(a | o)", col: C.green, s: 1 }, { c: 0, r: 1, l: "step(a)", col: C.amber, s: 2 },
      { c: 0, r: 2, l: "reward()", col: C.pink, s: 3 }, { c: 1, r: 2, l: "done", col: C.purple, s: 3 }
    ];
    var NX = [12, 238], NY = [34, 118, 202], NW = 170, NH = 42;
    function xv(n) { return 4 + (Math.log(Math.max(1, n)) / Math.log(1000)) * 412; }
    reg("fig-envscale", {
      n: 10, W: 900, H: 450,
      captions: [
        "reset() produces an initial state and a task, and observe() returns what the policy may see. This is where a training example used to come from.",
        "The policy proposes an action.",
        "step(a) applies it, and the environment's internal state changes. A static dataset cannot do this.",
        "reward() scores the transition or waits until the end, and done tells the loop when to stop.",
        "Six functions make a data generator. Everything the policy will learn from is produced here.",
        "So the scaling question changes shape: not how many documents, but how many worlds.",
        "Ten environments. The agent gets very good at ten environments.",
        "A hundred. The in-domain curve barely moves; the held-out curve moves a lot.",
        "Five hundred and beyond, gains keep coming, as recent synthetic-environment pipelines report.",
        "Curating worlds is the new curating of a corpus, and it is as much a software-engineering problem as a research one."
      ],
      params: [{ key: "envs", label: "Training environments", min: 1, max: 1000, step: 1, value: 500, fmt: function (v) { return String(Math.round(v)); } }],
      panels: [
        { x: 0, y: 0, h: 300, draw: function (t) {
          var b = "", a4 = seg(t, 4);
          nodes.forEach(function (n) { b += D.chip(NX[n.c], NY[n.r], NW, NH, n.l, n.col, { op: seg(t, n.s), mono: true }); });
          var links = [[0, 1, 0], [1, 2, 1], [2, 3, 2], [3, 4, 3], [4, 5, 3]];
          links.forEach(function (e) {
            var A = nodes[e[0]], B = nodes[e[1]], o = seg(t, e[2]) * 0.8;
            if (A.r === B.r) { var y = NY[A.r] + NH / 2, xa = NX[A.c] + (B.c > A.c ? NW : 0), xb = NX[B.c] + (B.c > A.c ? 0 : NW); b += D.A(xa, y, xb, y, C.dim, { op: o }); }
            else { var x = NX[A.c] + NW / 2; b += D.A(x, NY[A.r] + NH, x, NY[B.r], C.dim, { op: o }); }
          });
          b += D.P(H.poly([[NX[1] + NW, NY[2] + NH / 2], [414, NY[2] + NH / 2], [414, NY[0] + NH / 2]]), { stroke: C.purple, sw: 1.4, dash: "4 3", op: 0.85 * a4 });
          b += D.A(414, NY[0] + NH / 2, NX[1] + NW + 2, NY[0] + NH / 2, C.purple, { op: 0.85 * a4 });
          b += D.R(0, 22, 420, 236, { stroke: C.green, dash: "4 4", op: 0.6 * a4 });
          b += D.T(210, 288, "one environment = one data generator", { anchor: "middle", fill: C.green, size: 14, op: a4 });
          return b;
        } },
        { x: 480, y: 0, h: 336, draw: function (t, p) {
          var a5 = seg(t, 5), b = D.head(0, 16, "ENVIRONMENT COUNT", { op: a5 });
          var reach = H.lerp(1, H.lerp(10, H.lerp(100, 1000, seg(t, 8)), seg(t, 7)), seg(t, 6));
          var shownN = Math.min(p.envs, reach), tiles = Math.min(120, Math.round(p.envs <= 120 ? shownN : shownN / (p.envs / 120)));
          for (var k = 0; k < tiles; k++) b += D.R((k % 24) * 17.5, 28 + Math.floor(k / 24) * 15, 13, 11, { fill: C.teal, op: (0.25 + 0.45 * ((k * 37 % 11) / 11)) * a5, r: 1 });
          b += D.T(0, 124, Math.round(shownN) + (Math.round(shownN) === 1 ? " environment" : " environments"), { fill: C.teal, size: 15, weight: 600, op: a5 });
          var a6 = seg(t, 6);
          b += D.key(0, 156, "held-out environments", C.green, { op: a6 }) + D.key(232, 156, "in-domain", C.faint, { op: a6, dash: "4 3" });
          var yv = function (v) { return 290 - v * 110; }, inD = [], outD = [];
          for (var n = 1; n <= 1000.01; n *= 1.12) {
            if (n > reach * 1.001) break;
            var ln = Math.log(n) / Math.log(1000);
            inD.push([xv(n), yv(0.30 + 0.55 * Math.pow(ln, 0.35))]); outD.push([xv(n), yv(0.06 + 0.62 * Math.pow(ln, 0.8))]);
          }
          b += D.L(0, 292, 420, 292, { stroke: C.line, op: a5 });
          if (inD.length > 1) { b += D.P(H.curve(inD), { stroke: C.faint, sw: 1.8, dash: "4 3", op: a6 }); b += D.P(H.curve(outD), { stroke: C.green, sw: 2.4, op: a6 }); }
          var mx = xv(shownN);
          b += D.L(mx, 176, mx, 290, { stroke: C.amber, dash: "3 3", op: a6 });
          [["1", "start"], ["10", "middle"], ["100", "middle"], ["1000", "end"]].forEach(function (lab) {
            var v = parseFloat(lab[0]), x = lab[1] === "start" ? 0 : lab[1] === "end" ? 420 : xv(v);
            b += D.T(x, 312, lab[0], { anchor: lab[1], fill: C.faint, size: 13, mono: true, op: a5 });
          });
          b += D.T(210, 332, "environments, log scale (schematic)", { anchor: "middle", fill: C.faint, size: 13, op: a5 });
          return b;
        } },
        { x: 0, y: 354, h: 96, draw: function (t) {
          var a = seg(t, 9);
          return D.T(0, 20, "pretraining  → curate documents", { mono: true, size: 13, fill: C.dim, op: a }) +
            D.T(0, 46, "SFT          → curate demonstrations", { mono: true, size: 13, fill: C.dim, op: a }) +
            D.T(0, 76, "agent RL     → curate worlds", { mono: true, size: 15, weight: 600, fill: C.green, op: a });
        } }
      ]
    });
  })();
})();
