/* Figures 11 to 15 */
(function () {
  "use strict";
  var L = window.LTA, H = L.H, C = L.C, D = L.D, reg = L.reg, seg = H.seg;

  /* ===================== FIGURE 11: the rollout engine ===================== */
  (function () {
    function durations(tail) {
      var rnd = H.rnd(23), d = [];
      for (var i = 0; i < 8; i++) { var u1 = Math.max(1e-6, rnd()), u2 = rnd(); d.push(Math.exp(Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2) * tail)); }
      return d;
    }
    var TR = 330;
    reg("fig-rollout", {
      n: 10, W: 900, H: 436,
      captions: [
        "Eight rollouts launched together, each one an agent talking to a real environment.",
        "They do not take the same time: trajectory lengths differ, and so do tool latencies.",
        "One of them is a forty-turn trajectory against a slow API.",
        "In a synchronous loop, the optimiser cannot start until the straggler lands.",
        "Everything shaded red is accelerator time paid for and not used.",
        "Utilisation is capped by the mean duration over the maximum, and heavy tails make that ratio small.",
        "Asynchronous rollout: each worker starts a new episode the moment it finishes one.",
        "Finished trajectories go into a queue instead of waiting at a barrier.",
        "The trainer consumes the queue continuously. The cost is staleness: the data came from older policy versions.",
        "So the update must correct for off-policy data, with importance ratios and a bounded staleness window k."
      ],
      params: [{ key: "tail", label: "Duration spread σ", min: 0.15, max: 1.3, step: 0.05, value: 0.7, fmt: function (v) { return H.fmt(v, 2); } }],
      panels: [
        { x: 0, y: 0, h: 300, draw: function (t, p) {
          var d = durations(p.tail), mx = Math.max.apply(null, d), mean = d.reduce(function (a, c) { return a + c; }, 0) / 8, sc = TR / mx;
          var b = D.head(0, 16, "SYNCHRONOUS BATCH");
          var grow = H.lerp(0.07, H.lerp(0.4, 1, seg(t, 2)), seg(t, 1)), a4 = seg(t, 4);
          for (var r = 0; r < 8; r++) {
            var y = 30 + r * 26, full = d[r] * sc, w = Math.min(full, TR * grow), strag = d[r] === mx;
            b += D.R(0, y, TR, 16, { fill: C.grid, r: 2 });
            b += D.R(0, y, w, 16, { fill: strag ? C.amber : C.blue, op: 0.75, r: 2 });
            if (!strag) b += D.R(full, y, TR - full, 16, { fill: C.red, op: 0.3 * a4, r: 2 });
            if (strag) b += D.T(TR + 8, y + 13, "straggler", { fill: C.amber, size: 13, op: seg(t, 2) });
          }
          var a3 = seg(t, 3);
          b += D.L(TR, 24, TR, 240, { stroke: C.red, sw: 1.6, dash: "4 3", op: a3 });
          b += D.T(TR, 258, "barrier, then the optimiser step", { anchor: "end", fill: C.red, size: 13, op: a3 });
          var a5 = seg(t, 5);
          b += D.T(0, 288, "utilisation ≤ E[T] / E[max T]", { mono: true, size: 13.5, fill: C.red, op: a5 });
          b += D.T(420, 288, "here " + Math.round(100 * mean / mx) + "%", { anchor: "end", fill: C.dim, size: 14, weight: 600, op: a5 });
          return b;
        } },
        { x: 480, y: 0, h: 300, draw: function (t, p) {
          var d = durations(p.tail), mx = Math.max.apply(null, d), sc = TR / mx;
          var a6 = seg(t, 6), a7 = seg(t, 7), a8 = seg(t, 8), b = D.head(0, 16, "ASYNCHRONOUS", { op: a6 });
          var flow = H.lerp(0.45, 1, seg(t, 7));
          for (var r = 0; r < 8; r++) {
            var y = 30 + r * 26, cur = 0, k = 0, rn = H.rnd(31 + r);
            b += D.R(0, y, TR, 16, { fill: C.grid, r: 2, op: a6 });
            while (cur < TR * flow && k < 9) {
              var u1 = Math.max(1e-6, rn()), u2 = rn(), dd = Math.exp(Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2) * p.tail) * sc;
              var ws = Math.min(dd - 3, TR * flow - cur);
              if (ws > 1) b += D.R(cur, y, ws, 16, { fill: C.green, op: 0.7 * a6, r: 2 });
              cur += dd; k++;
            }
          }
          b += D.R(348, 24, 72, 216, { fill: C.teal, fo: 0.1, stroke: C.teal, op: a7 });
          b += D.T(384, 44, "queue", { anchor: "middle", fill: C.teal, size: 13, op: a7 });
          for (var q = 0; q < 7; q++) b += D.R(358, 56 + q * 25, 52, 16, { fill: C.green, op: 0.55 * a7 * H.clamp(a7 * 3 - q * 0.25, 0, 1), r: 2 });
          b += D.T(0, 262, "trainer consumes continuously, no barrier", { fill: C.green, size: 13.5, op: a8 });
          b += D.T(0, 288, "policy versions in flight: θ(t−3) … θ(t)", { fill: C.amber, mono: true, size: 13, op: a8 });
          return b;
        } },
        { x: 0, y: 330, h: 106, draw: function (t) {
          var a = seg(t, 9);
          return D.T(0, 22, "∇J ≈ E[ (πθ / π_old) · A ],  age(τ) ≤ k", { mono: true, size: 14, fill: C.green, op: a }) +
            D.T(0, 52, "k = 0: synchronous and idle", { fill: C.dim, size: 13.5, op: a }) +
            D.T(0, 76, "large k: fast and unstable", { fill: C.dim, size: 13.5, op: a }) +
            D.T(0, 100, "most production stacks sit at small k", { fill: C.dim, size: 13.5, op: a });
        } }
      ]
    });
  })();

  /* ===================== FIGURE 12: context as a resource ===================== */
  (function () {
    var TURNS = [1, 2, 4, 12, 22, 22];
    reg("fig-context", {
      n: 10, W: 900, H: 410,
      captions: [
        "The context window at the start of an episode: the goal, one thought, one tool call and its result.",
        "Turn two. Notice which part is growing fastest.",
        "It is not the reasoning. It is the observations: page dumps, file contents, stack traces.",
        "By turn twelve, more than half the budget holds things the agent has finished using.",
        "Turn twenty. The window overflows and the oldest tokens go first, which is where the goal was written.",
        "The agent is now optimising a task it can no longer read. Long-horizon failure often looks like this.",
        "The alternative: run a sub-task in a branch with its own context, where it explores in private.",
        "Fold: discard the branch's transcript and keep only what the main thread needs. Then branch again.",
        "The main context stays small while the total work grows with the number of branches.",
        "Effective work scales like k branches times B tokens, while the resident context stays near B."
      ],
      panels: [
        { x: 0, y: 0, h: 330, draw: function (t) {
          var b = D.head(0, 16, "LINEAR CONTEXT");
          b += D.R(0, 28, 420, 250, { stroke: C.line });
          var a4 = seg(t, 4), a2 = seg(t, 2);
          b += D.R(8, 36, 404, 18, { fill: H.lerp(0, 1, a4) > 0.5 ? C.red : C.amber, op: 0.6, r: 2 });
          b += D.T(16, 50, a4 > 0.5 ? "goal (evicted)" : "goal", { fill: C.knock, size: 13, weight: 600 });
          var i = Math.min(5, H.stage(t)), fr = H.clamp(t - 1 - H.stage(t), 0, 1);
          var nT = Math.round(H.lerp(TURNS[i], TURNS[Math.min(5, i + 1)], H.smooth(fr)));
          var y = 60;
          for (var k = 0; k < nT; k++) {
            var ob = 10 + (k % 3) * 4;
            if (y + 7 + ob + 4 > 272) break;
            b += D.R(8, y, 220, 6, { fill: C.blue, op: 0.6, r: 2 }); y += 8;
            b += D.R(8, y, 404, ob, { fill: C.teal, op: 0.35 + 0.3 * a2, r: 2 }); y += ob + 4;
          }
          b += D.R(0, 28, 420, 250, { stroke: C.red, sw: 2, op: a4 });
          b += D.key(0, 302, "thought", C.blue) + D.key(110, 302, "observation", C.teal);
          b += D.T(420, 302, "observations dominate", { anchor: "end", fill: C.teal, size: 13, op: a2 });
          b += D.T(0, 326, "the goal was the oldest thing in the window", { fill: C.red, size: 13.5, op: seg(t, 5) });
          return b;
        } },
        { x: 480, y: 0, h: 330, draw: function (t) {
          var a6 = seg(t, 6), a7 = seg(t, 7), a8 = seg(t, 8);
          var b = D.head(0, 16, "BRANCH AND FOLD", { op: a6 });
          b += D.R(0, 28, 140, 250, { stroke: C.line, op: a6 });
          b += D.R(8, 36, 124, 18, { fill: C.amber, op: 0.6 * a6, r: 2 });
          b += D.T(16, 50, "goal", { fill: C.knock, size: 13, weight: 600, op: a6 });
          b += D.T(70, 270, "main", { anchor: "middle", fill: C.dim, size: 13, op: a6 });
          var open = [a6, a7, a8], fold = [a7, a8, a8];
          for (var br = 0; br < 3; br++) {
            var by = 34 + br * 82, o = open[br] * (1 - 0.65 * fold[br]);
            b += D.R(176, by, 244, 70, { fill: C.purple, fo: 0.06, stroke: C.purple, dash: "4 3", op: o });
            b += D.T(188, by + 20, "branch " + (br + 1), { fill: C.purple, size: 13, op: o });
            for (var q = 0; q < 3; q++) b += D.R(188, by + 30 + q * 11, 210 - q * 30, 7, { fill: C.teal, op: 0.45 * o, r: 2 });
            var ry = 64 + br * 30;
            b += D.A(174, by + 35, 144, ry + 10, C.green, { op: fold[br] });
            b += D.R(8, ry, 124, 22, { fill: C.green, op: 0.6 * fold[br], r: 2 });
            b += D.T(16, ry + 16, "result " + (br + 1), { fill: C.knock, size: 13, weight: 600, op: fold[br] });
          }
          b += D.T(420, 302, "branch transcripts are discarded", { anchor: "end", fill: C.purple, size: 13, op: a8 });
          return b;
        } },
        { x: 0, y: 350, h: 60, draw: function (t) {
          var a = seg(t, 9);
          return D.T(0, 22, "work ≈ k × B,   resident context ≈ B", { mono: true, size: 14, fill: C.green, op: a }) +
            D.T(0, 50, "as long as each fold keeps enough to act on", { fill: C.dim, size: 13.5, op: a });
        } }
      ]
    });
  })();

  /* ===================== FIGURE 13: irreversibility ===================== */
  (function () {
    var classes = [
      { n: "Reversible", rec: "no state change", c: C.green, acts: ["read_file()", "search(q)", "list_dir()"] },
      { n: "Locally undoable", rec: "sandbox or version control", c: C.teal, acts: ["write_file()", "git commit", "create_branch()"] },
      { n: "Externally undoable", rec: "possible, awkward, racy", c: C.amber, acts: ["update_row()", "deploy(staging)"] },
      { n: "Irreversible", rec: "no dependable inverse", c: C.red, acts: ["send_email()", "charge_card()", "merge_pr()", "drop_table()"] }
    ];
    reg("fig-irreversible", {
      n: 8, W: 900, H: 372,
      captions: [
        "A realistic action set for a working agent. Nothing exotic: read, write, call, send.",
        "Sort it by one property no reasoning benchmark has to think about: can the action be undone?",
        "Reads are free. Exploring here costs latency and nothing else.",
        "Local writes are cheap to undo. Sandboxes and version control give an exact inverse.",
        "External writes can be undone in principle and are awkward in practice.",
        "And some actions have no inverse at all. The email has been read; the payment has cleared.",
        "RL needs to try things. So a rollout that samples drop_table() cannot be repaired by calling reset().",
        "The fix is in the environment, not the policy: a twin to explore in, a staging layer, and a confirmation gate on the crossing."
      ],
      panels: [
        { x: 0, y: 0, h: 372, draw: function (t) {
          var b = D.head(0, 16, "ACTION SET"), a1 = seg(t, 1), y = 46;
          classes.forEach(function (cl, i) {
            var on = seg(t, 2 + i);
            b += D.T(0, y, cl.n, { fill: on > 0.5 ? cl.c : C.dim, size: 14, weight: 600, op: a1 });
            b += D.T(420, y, cl.rec, { anchor: "end", fill: C.faint, size: 13, op: on });
            var x = 0, cy = y + 10;
            cl.acts.forEach(function (a) {
              var w = a.length * 7.8 + 20;
              if (x + w > 420) { x = 0; cy += 36; }
              b += D.chip(x, cy, w, 28, a, on > 0.5 ? cl.c : C.faint, { mono: true, size: 13, fo: 0.1 * on });
              x += w + 8;
            });
            y = cy + 28 + 34;
          });
          return b;
        } },
        { x: 480, y: 0, h: 360, draw: function (t) {
          var a6 = seg(t, 6), a7 = seg(t, 7);
          var b = D.R(0, 24, 420, 116, { stroke: C.red, sw: 1.6, op: a6 });
          b += D.T(16, 50, "rollout 4 of 16", { fill: C.dim, size: 13, op: a6 });
          b += D.T(16, 78, "drop_table(“orders”)", { fill: C.red, mono: true, size: 15, op: a6 });
          b += D.T(16, 104, "env.reset()  →  cannot restore", { fill: C.red, mono: true, size: 13, op: a6 });
          b += D.T(16, 128, "the episode ended; the effect did not", { fill: C.dim, size: 13.5, op: a6 });
          b += D.head(0, 178, "MAKE THE ENVIRONMENT SAFE", { op: a7 });
          ["digital twin: explore in a copy", "staging layer: commit after scoring", "confirmation gate: a human approves"].forEach(function (s, i) {
            b += D.chip(0, 192 + i * 46, 420, 36, s, C.teal, { left: true, op: a7, fo: 0.08 });
          });
          b += D.T(0, 354, "no reset means no online RL", { fill: C.dim, size: 13.5, op: a7 });
          return b;
        } }
      ]
    });
  })();

  /* ===================== FIGURE 14: the horizon law ===================== */
  (function () {
    var X = function (h) { return 40 + (Math.log(Math.max(1, h)) / Math.log(3000)) * 376; }, Y = function (v) { return 276 - v * 240; };
    reg("fig-horizon", {
      n: 8, W: 900, H: 346,
      captions: [
        "Model a task as H independent steps, each done right with probability q.",
        "Then end-to-end success is q^H, an exponential decay in the number of steps.",
        "The horizon at which the agent succeeds half the time has a closed form.",
        "Move the slider. Reliability gains that look tiny per step move the horizon a long way.",
        "Doubling the horizon requires halving −ln q, which for q near one means roughly halving the per-step error.",
        "Empirically, the task length that frontier agents finish at fifty percent reliability has climbed on a roughly exponential trend.",
        "The same curve shows the eighty- and ninety-nine-percent horizons are much shorter, and shipping usually needs those.",
        "Treat this as a lens, not a law: real tasks have correlated failures, recoverable errors and steps that matter far more than others."
      ],
      params: [{ key: "q", label: "Per-step reliability q", min: 0.900, max: 0.9995, step: 0.0005, value: 0.985, fmt: function (v) { return H.fmt(v, 4); } }],
      panels: [
        { x: 0, y: 0, h: 346, draw: function (t, p) {
          var q = p.q, b = D.head(0, 16, "P(SUCCESS) = q^H");
          b += D.L(40, Y(0) + 2, 420, Y(0) + 2, { stroke: C.line }) + D.L(40, Y(1), 40, Y(0) + 2, { stroke: C.line });
          b += D.T(32, Y(1) + 5, "1", { anchor: "end", fill: C.faint, size: 13, mono: true }) + D.T(32, Y(0.5) + 5, ".5", { anchor: "end", fill: C.faint, size: 13, mono: true }) + D.T(32, Y(0) + 5, "0", { anchor: "end", fill: C.faint, size: 13, mono: true });
          b += D.wrap(70, 120, "H independent steps, each right with probability q", 300, 20, { fill: C.dim, size: 14, op: 1 - seg(t, 1) }).svg;
          var a1 = seg(t, 1), cur = [];
          for (var h = 1; h <= 3000; h *= 1.08) cur.push([X(h), Y(Math.pow(q, h))]);
          b += D.P(H.curve(cur.slice(0, Math.max(2, Math.round(cur.length * a1)))), { stroke: C.green, sw: 2.4, op: a1 });
          [[0.5, C.amber, "50%", 2], [0.8, C.blue, "80%", 6], [0.99, C.pink, "99%", 6]].forEach(function (lv) {
            var o = seg(t, lv[3]), hh = Math.log(lv[0]) / Math.log(q), xh = X(hh);
            b += D.L(40, Y(lv[0]), 420, Y(lv[0]), { stroke: lv[1], dash: "3 3", op: 0.7 * o });
            b += D.L(xh, Y(lv[0]), xh, Y(0), { stroke: lv[1], dash: "3 3", op: 0.7 * o });
            var lab = lv[2] + " at H = " + (hh < 10 ? H.fmt(hh, 1) : Math.round(hh)), right = xh + 8 + H.tw(lab, 13, false) < 420;
            b += D.T(right ? xh + 8 : xh - 8, Y(lv[0]) - 7, lab, { anchor: right ? "start" : "end", fill: lv[1], size: 13, weight: 600, op: o });
          });
          [1, 10, 100, 1000].forEach(function (h2) { b += D.T(X(h2), 298, String(h2), { anchor: h2 === 1 ? "start" : "middle", fill: C.faint, size: 13, mono: true }); });
          b += D.T(420, 334, "task length H, log scale", { anchor: "end", fill: C.faint, size: 13 });
          return b;
        } },
        { x: 480, y: 0, h: 150, draw: function (t, p) {
          var q = p.q, H50 = Math.log(0.5) / Math.log(q), H80 = Math.log(0.8) / Math.log(q), H99 = Math.log(0.99) / Math.log(q);
          return D.T(0, 22, "H50 = ln 0.5 / ln q = " + H.fmt(H50, 1) + " steps", { mono: true, size: 14, fill: C.green, op: seg(t, 2) }) +
            D.T(0, 50, "H80 = " + H.fmt(H80, 1) + "    H99 = " + H.fmt(H99, 1), { mono: true, size: 13, fill: C.dim, op: seg(t, 6) }) +
            D.T(0, 78, "q = " + H.fmt(q, 4) + "  →  per-step error " + H.fmt((1 - q) * 100, 2) + "%", { fill: C.amber, size: 13.5, op: seg(t, 3) }) +
            D.T(0, 104, "halving that error doubles H50", { fill: C.dim, size: 13.5, op: seg(t, 4) }) +
            D.T(0, 134, "a lens, not a law: errors can be recovered", { fill: C.faint, size: 13.5, op: seg(t, 7) });
        } },
        { x: 480, y: 180, h: 166, draw: function (t) {
          var a5 = seg(t, 5), b = D.head(0, 16, "SCHEMATIC: H50 OVER TIME", { op: a5 });
          b += D.T(0, 38, "log scale on the vertical axis", { fill: C.faint, size: 13, op: a5 });
          var tp = [];
          for (var u = 0; u <= 40; u++) tp.push([10 + (u / 40) * 400, 136 - (u / 40) * 80]);
          b += D.L(0, 140, 420, 140, { stroke: C.line, op: a5 });
          b += D.P(H.curve(tp), { stroke: C.blue, sw: 2.2, op: a5 });
          for (var d = 0; d < 5; d++) b += D.Ci(tp[d * 10][0], tp[d * 10][1], 3.8, { fill: C.blue, op: a5 });
          b += D.T(0, 160, "2019", { fill: C.faint, size: 13, mono: true, op: a5 }) + D.T(420, 160, "2026", { anchor: "end", fill: C.faint, size: 13, mono: true, op: a5 });
          return b;
        } }
      ]
    });
  })();

  /* ===================== FIGURE 15: the training stack ===================== */
  (function () {
    var rows = [
      ["base model", C.faint, "capability and format priors"], ["behavioural cloning", C.blue, "the shape of a trajectory"],
      ["early experience", C.teal, "consequences, before any reward"], ["environment suite", C.purple, "the dataset, in generator form"],
      ["verifiers and rewards", C.pink, "what counts as having succeeded"], ["online RL + curriculum", C.green, "learning on its own distribution"],
      ["step-level credit", C.amber, "resolution below the episode"], ["async rollout engine", C.blue, "throughput without a barrier"],
      ["outcome + process eval", C.teal, "what you are actually measuring"], ["deployment traces", C.green, "new environments from real failures"]
    ];
    function row(x, y, i, o) {
      var r = rows[i];
      return D.R(x, y, 300, 48, { fill: r[1], fo: 0.08, stroke: r[1], op: o }) +
        D.T(x + 12, y + 20, String(i + 1).padStart(2, "0") + "  " + r[0], { fill: r[1], size: 14, weight: 600, op: o }) +
        D.T(x + 12, y + 39, r[2], { fill: C.dim, size: 13, op: o });
    }
    reg("fig-stack", {
      n: 10,
      captions: [
        "Start from a capable base model. Nothing here trains an agent from scratch.",
        "Behavioural cloning on demonstrations installs the syntax: what an action looks like, how a tool call is shaped.",
        "Early experience adds the agent's own consequences as supervision, with no reward function required.",
        "The environment suite is the substrate. Everything downstream is bounded by what these worlds can express and check.",
        "Verifiers turn environment state into reward: tests, database queries, file diffs, and rubric judges where nothing executable exists.",
        "Online RL with a horizon curriculum and difficulty filtering, so batches keep carrying signal.",
        "A credit-assignment scheme finer than the trajectory, because outcome-only advantage is too noisy at this length.",
        "Asynchronous rollout infrastructure, because the environment is now on the critical path of every optimiser step.",
        "Evaluation on both outcome and process: success rate, but also steps, cost, recovery and safety violations.",
        "And deployment traces feed back into the environment suite. The flywheel is the point."
      ],
      custom: function (t, p, narrow) {
        var b = "", i, a9 = seg(t, 9);
        if (narrow) {
          for (i = 0; i < 10; i++) {
            var y = i * 60;
            b += row(0, y, i, seg(t, i));
            if (i > 0) b += D.A(24, y - 11, 24, y - 1, rows[i][1], { op: seg(t, i) * 0.8 });
          }
          b += D.P(H.poly([[300, 9 * 60 + 24], [404, 9 * 60 + 24], [404, 3 * 60 + 24]]), { stroke: C.green, sw: 1.6, dash: "5 4", op: a9 });
          b += D.A(404, 3 * 60 + 24, 304, 3 * 60 + 24, C.green, { op: a9, dash: "5 4" });
          return { W: 420, H: 9 * 60 + 48, body: b };
        }
        for (i = 0; i < 10; i++) {
          var col = i < 5 ? 0 : 1, x = col ? 480 : 0, yy = (i % 5) * 62;
          b += row(x, yy, i, seg(t, i));
          if (i % 5) b += D.A(x + 24, yy - 13, x + 24, yy - 1, rows[i][1], { op: seg(t, i) * 0.8 });
        }
        b += D.A(300, 4 * 62 + 24, 476, 24, rows[5][1], { op: seg(t, 5) * 0.6, dash: "3 4" });
        var yb = 4 * 62 + 48;
        b += D.P(H.poly([[780, 4 * 62 + 24], [884, 4 * 62 + 24], [884, yb + 26], [440, yb + 26], [440, 3 * 62 + 24]]), { stroke: C.green, sw: 1.6, dash: "5 4", op: a9 });
        b += D.A(440, 3 * 62 + 24, 304, 3 * 62 + 24, C.green, { op: a9, dash: "5 4" });
        return { W: 900, H: yb + 30, body: b };
      }
    });
  })();
})();
