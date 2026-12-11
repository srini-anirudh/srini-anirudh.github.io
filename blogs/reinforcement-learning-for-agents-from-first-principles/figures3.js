/* Figures 6 to 10 */
(function () {
  "use strict";
  var L = window.LTA, H = L.H, C = L.C, D = L.D, reg = L.reg, seg = H.seg;

  /* ===================== FIGURE 6: what the reward buys ===================== */
  (function () {
    var ms = ["find order", "open form", "enter amount", "confirm", "done"];
    var MX = [8, 109, 210, 311, 412];
    reg("fig-reward", {
      n: 12, W: 900, H: 440,
      captions: [
        "One task, five checkpoints: find the order, open the refund form, enter the amount, confirm, and reach the done state.",
        "Sparse outcome reward. The agent acts for forty steps and learns exactly one bit at the end.",
        "Across a batch, almost every rollout returns zero. The signal is real but thin.",
        "Dense reward: pay something at each checkpoint, so the return becomes a staircase.",
        "Now a trajectory that failed at the last step is no longer identical to one that never started.",
        "But shaping is a promise about what is valuable, and the policy reads it literally.",
        "Opening the form is worth +0.1. The agent opens the form.",
        "Closing it costs nothing, so it opens the form again.",
        "And again. The return climbs while task success stays at zero. This is not a bug in the agent; it is the optimum of the reward we wrote.",
        "Potential-based shaping is the one construction guaranteed to leave the optimal policy unchanged: a cycle earns nothing.",
        "The alternative is to make the outcome itself checkable: run the tests, query the database, diff the filesystem.",
        "A reward function is a contract with the policy. Anything the contract does not forbid is allowed."
      ],
      panels: [
        { x: 0, y: 0, h: 340, draw: function (t) {
          var b = D.head(0, 16, "TASK RAIL");
          b += D.L(MX[0], 54, MX[4], 54, { stroke: C.line, sw: 2 });
          for (var i = 0; i < 5; i++) {
            b += D.Ci(MX[i], 54, 6.5, { fill: C.knock, stroke: C.dim, sw: 1.6 });
            var up = i % 2 === 0, anc = i === 0 ? "start" : i === 4 ? "end" : "middle", x = i === 0 ? 0 : i === 4 ? 420 : MX[i];
            b += D.T(x, up ? 38 : 80, ms[i], { anchor: anc, fill: C.dim, size: 13.5 });
          }
          var a1 = seg(t, 1), a2 = seg(t, 2);
          b += D.head(0, 114, "SPARSE OUTCOME", { fill: C.blue, op: a1 });
          var sp = [];
          for (var s = 0; s <= 40; s++) sp.push([s * 10, s < 40 ? 150 : 126]);
          var nSp = Math.max(2, Math.round(41 * a1));
          b += D.P(H.poly(sp.slice(0, nSp)), { stroke: C.blue, sw: 2, op: a1 });
          b += D.T(420, 120, "r = 1", { anchor: "end", fill: C.blue, size: 13, mono: true, op: a1 });
          for (var k = 0; k < 24; k++) b += D.R(k * 12, 162, 8, 8, { fill: (k === 7 || k === 19) ? C.blue : C.cell, op: a2, r: 1 });
          b += D.T(0, 196, "2 of 24 rollouts get a non-zero reward", { fill: C.dim, size: 13.5, op: a2 });
          var a3 = seg(t, 3);
          b += D.head(0, 228, "DENSE, SHAPED", { fill: C.green, op: a3 });
          var dn = [], lvl = 0, jumps = { 6: 0.1, 15: 0.1, 24: 0.1, 32: 0.1, 39: 1 };
          for (var s2 = 0; s2 <= 40; s2++) { if (jumps[s2]) { dn.push([s2 * 10, 312 - lvl * 50]); lvl += jumps[s2]; } dn.push([s2 * 10, 312 - lvl * 50]); }
          var nDn = Math.max(2, Math.round(dn.length * a3));
          b += D.P(H.poly(dn.slice(0, nDn)), { stroke: C.green, sw: 2, op: a3 });
          [[60, 0.1], [150, 0.2], [240, 0.3], [320, 0.4]].forEach(function (j) { b += D.T(j[0] - 4, 312 - j[1] * 50 - 10, "+0.1", { anchor: "end", fill: C.green, size: 13, mono: true, op: a3 }); });
          b += D.T(382, 312 - 1.4 * 50 - 2, "+1", { anchor: "end", fill: C.green, size: 13, mono: true, op: a3 });
          b += D.T(0, 336, "a near-miss and a no-start now differ", { fill: C.dim, size: 13.5, op: seg(t, 4) });
          return b;
        } },
        { x: 480, y: 0, h: 204, draw: function (t) {
          var a5 = seg(t, 5), b = D.head(0, 16, "WHAT THE POLICY OPTIMISES", { fill: C.amber, op: a5 });
          var loopsF = seg(t, 6) + seg(t, 7) + 7 * seg(t, 8), loops = Math.floor(loopsF + 1e-6);
          var pts = [[0, 176]];
          for (var l = 0; l < loops; l++) pts.push([30 + l * 44, 176 - l * 8]);
          if (pts.length > 1) b += D.P(H.poly(pts), { stroke: C.amber, sw: 2 });
          for (var l2 = 0; l2 < loops; l2++) b += D.Ci(30 + l2 * 44, 164 - l2 * 8, 12, { stroke: C.amber, sw: 1.4, op: 0.75 });
          b += D.T(420, 46, "return: " + H.fmt(loops * 0.1, 1), { anchor: "end", fill: C.amber, size: 15, mono: true, op: seg(t, 6) });
          b += D.T(420, 70, "task success: 0", { anchor: "end", fill: C.red, size: 15, mono: true, op: seg(t, 8) });
          b += D.T(0, 200, "open_form() → close() → open_form() …", { fill: C.amber, mono: true, size: 13, op: seg(t, 6) });
          return b;
        } },
        { x: 480, y: 228, h: 212, draw: function (t) {
          var a9 = seg(t, 9), a10 = seg(t, 10), a11 = seg(t, 11);
          var b = D.T(0, 20, "F(s, a, s′) = γ·Φ(s′) − Φ(s)", { mono: true, size: 15, fill: C.teal, op: a9 });
          b += D.T(0, 46, "leaves the optimal policies unchanged;", { fill: C.dim, size: 13.5, op: a9 });
          b += D.T(0, 66, "a cycle earns exactly zero", { fill: C.dim, size: 13.5, op: a9 });
          b += D.head(0, 104, "VERIFIABLE OUTCOME", { op: a10 });
          ["pytest -q  →  12 passed", "SELECT status  →  'refunded'", "git diff  →  3 files changed"].forEach(function (line, i) {
            b += D.T(0, 128 + i * 22, line, { fill: C.green, mono: true, size: 13, op: a10 });
          });
          b += D.T(0, 204, "The reward is a contract the policy reads literally.", { fill: C.ink, size: 14, weight: 600, op: a11 });
          return b;
        } }
      ]
    });
  })();

  /* ===================== FIGURE 7: credit assignment ===================== */
  (function () {
    var RY = [62, 124, 186, 248], wins = [1, 0, 1, 0], lens = [7, 6, 7, 5], AN = 2;
    var NX = function (i) { return 40 + i * 40; };
    reg("fig-credit", {
      n: 10, W: 900, H: 300,
      captions: [
        "Four rollouts from the same task and the same initial state.",
        "Two reach the goal and two do not. That is the entire reward signal.",
        "Trajectory-level advantage: normalise the four returns and you get one number per rollout.",
        "That number is attached to every action inside the rollout.",
        "So this redundant page reload, inside a winning rollout, is reinforced.",
        "And this correct, necessary step, inside a losing rollout, is punished.",
        "But three of the four rollouts pass through the same environment state: an anchor.",
        "Group the actions taken at that anchor state across rollouts. They are directly comparable.",
        "Compute a local advantage inside that group. The redundant reload now goes negative even though its rollout won.",
        "Combine the two levels: an episode term for direction and a step term for resolution."
      ],
      panels: [
        { x: 0, y: 0, h: 290, draw: function (t) {
          var b = D.head(0, 16, "FOUR ROLLOUTS, ONE TASK");
          var traj = seg(t, 3), local = seg(t, 8);
          for (var r = 0; r < 4; r++) {
            var y = RY[r];
            b += D.T(0, y + 5, "τ" + (r + 1), { fill: C.dim, size: 14, mono: true });
            b += D.L(NX(0), y, NX(lens[r] - 1), y, { stroke: C.faint, sw: 1.4 });
            for (var i = 0; i < lens[r]; i++) {
              var col = wins[r] ? C.green : C.red, o = traj, rr = 7;
              if (i === AN && r < 3 && local > 0.02) { col = r === 0 ? C.red : C.green; o = 1; rr = 7 + 2 * local; }
              b += D.Ci(NX(i), y, rr, { fill: C.knock, stroke: C.faint, sw: 1.4 });
              b += D.Ci(NX(i), y, rr, { fill: col, fo: 0.35, stroke: col, sw: 1.5, op: o });
            }
            b += D.T(300, y + 5, wins[r] ? "R = 1" : "R = 0", { fill: wins[r] ? C.green : C.red, size: 13, mono: true, op: seg(t, 1) });
            b += D.T(420, y + 5, wins[r] ? "A = +1.0" : "A = −1.0", { anchor: "end", fill: wins[r] ? C.green : C.red, size: 13, mono: true, op: seg(t, 2) });
          }
          var a4 = seg(t, 4), a5 = seg(t, 5), a6 = seg(t, 6);
          b += D.Ci(NX(AN), RY[0], 15, { stroke: C.amber, sw: 1.8, op: a4 * (1 - 0.7 * local) });
          b += D.T(150, 96, "reload() here is reinforced", { fill: C.amber, size: 13, op: a4 * (1 - H.clamp(2 * local, 0, 1)) });
          b += D.T(150, 96, "reload() here: local A < 0", { fill: C.red, size: 13, op: H.clamp(2 * local - 1, 0, 1) });
          b += D.Ci(NX(AN), RY[3], 15, { stroke: C.amber, sw: 1.8, op: a5 });
          b += D.T(150, 282, "correct step here is punished", { fill: C.amber, size: 13, op: a5 });
          b += D.R(NX(AN) - 21, RY[0] - 21, 42, RY[2] - RY[0] + 42, { stroke: C.purple, dash: "4 3", sw: 1.5, op: a6 });
          b += D.T(NX(AN), 36, "anchor state", { anchor: "middle", fill: C.purple, size: 13, op: a6 });
          return b;
        } },
        { x: 480, y: 0, h: 244, draw: function (t) {
          var a7 = seg(t, 7), a8 = seg(t, 8), a9 = seg(t, 9);
          var b = D.head(0, 16, "ACTIONS TAKEN AT THE ANCHOR", { fill: C.purple, op: a7 });
          [["τ1  reload()", "−0.67", 0], ["τ2  open(\"orders\")", "+0.33", 1], ["τ3  open(\"orders\")", "+0.33", 1]].forEach(function (e, i) {
            var y = 46 + i * 28, col = e[2] ? C.green : C.red;
            b += D.T(0, y, e[0], { fill: C.dim, mono: true, size: 13.5, op: a7 * (1 - a8) });
            b += D.T(0, y, e[0], { fill: col, mono: true, size: 13.5, op: a8 });
            b += D.T(420, y, e[1], { anchor: "end", fill: col, mono: true, size: 13.5, op: a8 });
          });
          b += D.T(0, 134, "outcomes compared at one shared state", { fill: C.faint, size: 13, op: a8 });
          b += D.T(0, 184, "A(s, a) = A_episode(τ) + λ·A_step(s, a)", { mono: true, size: 14, fill: C.green, op: a9 });
          b += D.T(0, 212, "direction from the outcome,", { fill: C.dim, size: 13.5, op: a9 });
          b += D.T(0, 234, "resolution from the shared state", { fill: C.dim, size: 13.5, op: a9 });
          return b;
        } }
      ]
    });
  })();

  /* ===================== FIGURE 8: the group-signal lab ===================== */
  (function () {
    function calc(pm) {
      var q = pm.q, Hh = Math.round(pm.Hh), G = Math.round(pm.G), p = Math.pow(q, Hh);
      return { q: q, Hh: Hh, G: G, p: p, P: 1 - Math.pow(p, G) - Math.pow(1 - p, G) };
    }
    function plot(b, pts, x0, y0, w, h, col, a) {
      return D.L(0, y0 + 2, 420, y0 + 2, { stroke: C.line, op: a }) + D.P(H.curve(pts), { stroke: col, sw: 2.2, op: a });
    }
    reg("fig-groupsignal", {
      n: 8, W: 900, H: 520, dwell: 4000,
      captions: [
        "A group of G rollouts on one task. Here every one of them fails.",
        "Their returns are identical, so every normalised advantage is zero. This group contributes nothing.",
        "The same holds when every rollout succeeds. Only disagreement inside the group carries gradient.",
        "So the probability that a group is informative is one minus the two all-the-same cases.",
        "Plotted against task success p, that curve peaks at one half and dies at both ends.",
        "Now connect it to the horizon. If a task needs H decisions, each right with probability q, then p = q^H.",
        "Success collapses geometrically with the horizon, so the share of useful groups collapses with it.",
        "Long-horizon agent RL spends most of its compute on batches that teach nothing, which is why filtering, curricula and finer credit are not optional."
      ],
      params: [
        { key: "q", label: "Per-step reliability q", min: 0.80, max: 0.995, step: 0.005, value: 0.93, fmt: function (v) { return H.fmt(v, 3); } },
        { key: "Hh", label: "Horizon H", min: 1, max: 60, step: 1, value: 12, fmt: function (v) { return String(Math.round(v)); } },
        { key: "G", label: "Group size G", min: 4, max: 32, step: 1, value: 8, fmt: function (v) { return String(Math.round(v)); } }
      ],
      panels: [
        { x: 0, y: 0, h: 270, draw: function (t, pm) {
          var c = calc(pm), st = H.stage(t), G = c.G, b = D.head(0, 16, "ONE GROUP OF G ROLLOUTS");
          var k = st <= 1 ? 0 : st === 2 ? G : Math.round(c.p * G);
          var pitch = Math.min(26, 190 / G), bh = Math.max(3, pitch - 6), showLab = pitch >= 18;
          for (var i = 0; i < G; i++) {
            var y = 30 + i * pitch, ok = i < k, col = ok ? C.green : C.red;
            b += D.R(0, y, 260 * (0.55 + 0.45 * ((i * 29 % 7) / 7)), bh, { fill: col, op: 0.4, r: 2 });
            if (showLab) b += D.T(290, y + bh - 3, ok ? "R = 1" : "R = 0", { fill: col, size: 13, mono: true });
          }
          var degen = (k === 0 || k === G);
          if (st >= 1 && degen) b += D.T(0, 246, "all the same: zero variance, zero gradient", { fill: C.faint, size: 13.5, op: st === 1 || st === 2 ? seg(t, 1) : 1 });
          else if (!degen) b += D.T(0, 246, k + " of " + G + " succeed: this group has signal", { fill: C.green, size: 13.5 });
          b += D.T(0, 268, "G = " + G + "   p = " + (st >= 3 ? H.fmt(c.p, 3) : (st === 2 ? "1" : "0")), { fill: C.dim, size: 13, mono: true });
          return b;
        } },
        { x: 480, y: 0, h: 270, draw: function (t, pm) {
          var c = calc(pm), a3 = seg(t, 3), a5 = seg(t, 5), a7 = seg(t, 7);
          var b = D.head(0, 16, "P(GROUP IS INFORMATIVE)", { op: a3 });
          b += D.T(0, 46, "= 1 − p^G − (1 − p)^G", { mono: true, size: 16, fill: C.green, op: a3 });
          b += D.T(0, 76, "p = " + (c.p < 0.001 ? c.p.toExponential(1) : H.fmt(c.p, 4)), { mono: true, size: 14, fill: C.amber, op: a3 });
          b += D.T(220, 76, "P = " + H.fmt(c.P, 4), { mono: true, size: 14, fill: C.green, op: a3 });
          b += D.T(0, 102, "useful groups per 64: " + H.fmt(64 * c.P, 1), { fill: C.dim, size: 13.5, op: a3 });
          b += D.head(0, 142, "FROM THE HORIZON", { op: a5 });
          b += D.T(0, 170, "p = q^H = " + H.fmt(c.q, 3) + "^" + c.Hh, { mono: true, size: 14, fill: C.blue, op: a5 });
          b += D.T(0, 196, "H50 = ln 0.5 / ln q = " + H.fmt(Math.log(0.5) / Math.log(c.q), 1) + " steps", { fill: C.dim, size: 13.5, op: a5 });
          b += D.T(0, 238, "long horizon ⇒ p → 0 ⇒ P ≈ G·p → 0", { mono: true, size: 13.5, fill: C.amber, op: a7 });
          b += D.T(0, 264, "the batch is not wrong, it is empty", { fill: C.dim, size: 13.5, op: a7 });
          return b;
        } },
        { x: 0, y: 300, h: 220, draw: function (t, pm) {
          var c = calc(pm), a4 = seg(t, 4), b = D.head(0, 16, "P AGAINST TASK SUCCESS p", { op: a4 });
          var y0 = 186, hh = 140, pts = [];
          for (var u = 0; u <= 60; u++) { var pp = u / 60; pts.push([4 + (u / 60) * 412, y0 - (1 - Math.pow(pp, c.G) - Math.pow(1 - pp, c.G)) * hh]); }
          b += plot(b, pts, 0, y0, 420, hh, C.green, a4);
          b += D.Ci(4 + c.p * 412, y0 - c.P * hh, 5.5, { fill: C.amber, op: a4 });
          b += D.T(0, 210, "0", { fill: C.faint, size: 13, mono: true, op: a4 }) + D.T(210, 210, "0.5", { anchor: "middle", fill: C.faint, size: 13, mono: true, op: a4 }) + D.T(420, 210, "1", { anchor: "end", fill: C.faint, size: 13, mono: true, op: a4 });
          return b;
        } },
        { x: 480, y: 300, h: 220, draw: function (t, pm) {
          var c = calc(pm), a6 = seg(t, 6), b = D.head(0, 16, "P AGAINST HORIZON H", { op: a6 });
          var y0 = 186, hh = 140, pts = [];
          for (var h = 1; h <= 60; h++) { var pq = Math.pow(c.q, h); pts.push([4 + ((h - 1) / 59) * 412, y0 - (1 - Math.pow(pq, c.G) - Math.pow(1 - pq, c.G)) * hh]); }
          b += plot(b, pts, 0, y0, 420, hh, C.blue, a6);
          var mx = 4 + ((c.Hh - 1) / 59) * 412;
          b += D.L(mx, 30, mx, y0, { stroke: C.amber, dash: "3 3", op: a6 });
          b += D.T(0, 210, "1", { fill: C.faint, size: 13, mono: true, op: a6 }) + D.T(210, 210, "30", { anchor: "middle", fill: C.faint, size: 13, mono: true, op: a6 }) + D.T(420, 210, "60", { anchor: "end", fill: C.faint, size: 13, mono: true, op: a6 });
          return b;
        } }
      ]
    });
  })();

  /* ===================== FIGURE 9: the echo trap ===================== */
  (function () {
    var X = function (s) { return 4 + (s / 100) * 412; }, Y = function (v) { return 290 - v * 200; }, CL = 58;
    var series = [
      { f: function (s) { var v = 0.12 + 0.5 * (1 - Math.exp(-s / 26)); if (s > CL + 6) v -= 0.0075 * (s - CL - 6); return H.clamp(v, 0.05, 0.95); }, c: C.green, s: 0, l: "mean reward", lx: 0, ly: 14 },
      { f: function (s) { return H.clamp(0.86 * Math.exp(-s / 44) + 0.06, 0, 1); }, c: C.blue, s: 1, l: "policy entropy", lx: 222, ly: 14 },
      { f: function (s) { var v = 0.52 * Math.exp(-s / 40); if (s > CL) v *= Math.exp(-(s - CL) / 4); return H.clamp(v + 0.02, 0, 1); }, c: C.amber, s: 2, l: "reward std", lx: 0, ly: 36 },
      { f: function (s) { return H.clamp(0.12 + 0.85 * Math.exp(-Math.pow((s - CL - 2) / 4.2, 2)), 0, 1); }, c: C.red, s: 4, l: "gradient norm", lx: 222, ly: 36 }
    ];
    reg("fig-echotrap", {
      n: 9, W: 900, H: 460,
      captions: [
        "Mean reward during multi-turn agent RL. Early training looks healthy: it climbs.",
        "Policy entropy falls, which is expected: the policy is committing to something.",
        "But the spread of rewards inside each group is narrowing faster than the mean is rising.",
        "Here is the cliff: reward standard deviation collapses.",
        "Gradient norm spikes at almost the same step.",
        "Only now does mean reward stall and turn over. By the time the headline metric moves, the run is gone.",
        "The rollouts contain the same reasoning phrase and the same tool call, over and over. This is the echo trap.",
        "Reward variance moved first, and it is cheap to log. It is the metric to alarm on.",
        "Stabilised variants filter low-variance groups, decouple the clipping bounds and loosen the KL anchor."
      ],
      panels: [
        { x: 0, y: 0, h: 320, draw: function (t) {
          var b = "", si = H.stage(t), CUR = [34, 44, 54, 62, 66, 100, 100, 100, 100, 100];
          var cursor = Math.round(H.lerp(CUR[si], CUR[Math.min(9, si + 1)], H.smooth(t - 1 - si)));
          series.forEach(function (sr) {
            var on = seg(t, sr.s), lo = Math.max(0.4, on);
            b += D.key(sr.lx, sr.ly, sr.l, sr.c, { op: lo });
            var n = Math.max(2, cursor + 1), pts = [];
            for (var s = 0; s < n; s++) pts.push([X(s), Y(sr.f(s))]);
            b += D.P(H.curve(pts), { stroke: sr.c, sw: 2, op: on });
          });
          var a8 = seg(t, 8);
          b += D.key(0, 58, "stabilised variant", C.teal, { dash: "5 3", op: a8 });
          if (a8 > 0.02) { var st = []; for (var s3 = 0; s3 <= 100; s3++) st.push([X(s3), Y(0.12 + 0.62 * (1 - Math.exp(-s3 / 40)))]); b += D.P(H.curve(st), { stroke: C.teal, sw: 2.2, dash: "5 3", op: a8 }); }
          b += D.L(0, 292, 420, 292, { stroke: C.line });
          b += D.T(420, 312, "training step", { anchor: "end", fill: C.faint, size: 13 });
          var a3 = seg(t, 3);
          b += D.L(X(CL), 78, X(CL), 290, { stroke: C.amber, dash: "3 3", op: a3 });
          b += D.T(X(CL) - 6, 90, "variance cliff", { anchor: "end", fill: C.amber, size: 13, op: a3 });
          var a7 = seg(t, 7);
          b += D.L(X(45), 100, X(45), 290, { stroke: C.amber, sw: 1.6, op: a7 });
          b += D.T(X(45) - 6, 112, "alarm here", { anchor: "end", fill: C.amber, size: 13, weight: 600, op: a7 });
          var a5 = seg(t, 5);
          b += D.T(X(84), Y(series[0].f(84)) + 26, "mean turns over", { anchor: "middle", fill: C.green, size: 13, op: a5 });
          return b;
        } },
        { x: 480, y: 0, h: 306, draw: function (t) {
          var a6 = seg(t, 6), b = D.head(0, 16, "ROLLOUT SAMPLES, STEP 68", { op: a6 });
          for (var i = 0; i < 6; i++) {
            var col = i > 0 ? C.red : C.ink;
            b += D.T(0, 46 + i * 46, "τ" + (i + 1) + "  I should check the page", { fill: col, size: 13.5, op: a6 });
            b += D.T(28, 66 + i * 46, "search(“order status”)", { fill: i > 0 ? C.red : C.dim, mono: true, size: 13, op: a6 });
          }
          return b;
        } },
        { x: 0, y: 342, h: 118, draw: function (t) {
          var a = seg(t, 8);
          return D.T(0, 18, "filter groups with near-zero return variance", { fill: C.teal, size: 13.5, op: a }) +
            D.T(0, 44, "decouple the upper and lower clipping bounds", { fill: C.teal, size: 13.5, op: a }) +
            D.T(0, 70, "loosen or drop the KL anchor", { fill: C.teal, size: 13.5, op: a }) +
            D.T(0, 100, "alarm on reward std, not on mean reward", { fill: C.amber, size: 14, weight: 600, op: a });
        } }
      ]
    });
  })();

  /* ===================== FIGURE 10: horizon curriculum ===================== */
  (function () {
    var X = function (s) { return 48 + (s / 100) * 368; }, Y = function (v) { return 262 - v * 196; };
    var ST = [0, 46, 62, 80], CAP = [0.22, 0.4, 0.58, 0.74];
    function runA(s) { var v = 0.06 + 0.42 * (1 - Math.exp(-s / 12)); if (s > 32) v -= 0.005 * (s - 32); return H.clamp(v, 0.02, 1); }
    function runB(s) {
      var k = s < ST[1] ? 0 : (s < ST[2] ? 1 : (s < ST[3] ? 2 : 3)), lo = k ? CAP[k - 1] : 0.04;
      return lo + (CAP[k] - lo) * (1 - Math.exp(-(s - ST[k]) / (k ? 6 : 10)));
    }
    var UP = [0, 16, 28, 36, 46, 60, 78, 94, 100, 100];
    reg("fig-curriculum", {
      n: 10, W: 900, H: 404,
      captions: [
        "Two runs: same model, environment and algorithm. Only the number of turns they are allowed differs.",
        "Early on, run A looks better: more turns means more chances to stumble into a reward.",
        "Run B is still learning to finish short tasks. Its ceiling is capped by construction.",
        "Then run A's rollouts fill with redundant exploration: long trajectories that wander and reach nothing.",
        "Its return variance collapses and the run turns over. Long horizons early are a variance problem, not a capability gain.",
        "Run B's budget steps up to ten turns. It carries a working short-horizon policy into the longer regime.",
        "Twenty turns. Backtracking and retry behaviour appear, because there is now room for them.",
        "Thirty turns: the budget run A had all along, reached by a policy that already knows how to use it.",
        "Run B ends higher, and gets there on less compute, because it rarely spent a batch on trajectories it could not learn from.",
        "The horizon is a curriculum variable. It belongs next to learning rate and batch size, not in a config set once."
      ],
      panels: [
        { x: 0, y: 0, h: 300, draw: function (t) {
          var b = D.key(0, 14, "run A: fixed 30 turns", C.red) + D.key(0, 36, "run B: 5 → 30 turns", C.green);
          for (var g = 0; g <= 4; g++) {
            b += D.L(48, Y(g / 4), 420, Y(g / 4), { stroke: C.grid });
            b += D.T(0, Y(g / 4) + 5, (g * 25) + "%", { fill: C.faint, size: 13, mono: true });
          }
          var i = H.stage(t), fr = H.clamp(t - 1 - i, 0, 1), upto = Math.round(H.lerp(UP[i], UP[Math.min(9, i + 1)], H.smooth(fr)));
          var pa = [], pb = [];
          for (var s = 0; s <= upto; s++) { pa.push([X(s), Y(runA(s))]); pb.push([X(s), Y(runB(s))]); }
          if (pa.length > 1) {
            b += D.P(H.curve(pa), { stroke: C.red, sw: 2.2 }) + D.P(H.curve(pb), { stroke: C.green, sw: 2.2 });
            b += D.Ci(pa[pa.length - 1][0], pa[pa.length - 1][1], 4.5, { fill: C.red }) + D.Ci(pb[pb.length - 1][0], pb[pb.length - 1][1], 4.5, { fill: C.green });
          }
          var a4 = seg(t, 4);
          b += D.T(X(46), Y(runA(46)) + 26, "run A turns over", { anchor: "middle", fill: C.red, size: 13, op: a4 });
          b += D.T(420, 292, "training steps", { anchor: "end", fill: C.faint, size: 13 });
          return b;
        } },
        { x: 480, y: 0, h: 300, draw: function (t) {
          var b = D.head(0, 16, "ALLOWED TURNS");
          b += D.chip(0, 30, 420, 32, "run A: 30 turns from step 0", C.red, { left: true, size: 13.5 });
          var stageFor = [0, 5, 6, 7], wsc = [0.3, 0.45, 0.7, 1.0], turns = [5, 10, 20, 30], from = ST;
          for (var q = 0; q < 4; q++) {
            var o = seg(t, stageFor[q]), y = 84 + q * 46;
            b += D.chip(0, y, 300 * wsc[q], 32, "", C.green, { op: o });
            b += D.T(12, y + 21, "run B: " + turns[q] + " turns", { fill: C.green, size: 13.5, op: o });
            b += D.T(420, y + 21, "from step " + from[q], { anchor: "end", fill: C.faint, size: 13, op: o });
          }
          return b;
        } },
        { x: 0, y: 330, h: 74, draw: function (t) {
          var a = seg(t, 9);
          return D.T(0, 22, "h(t) = min(H_max, h0 + Δ·⌊t / Ts⌋)", { mono: true, size: 14, fill: C.green, op: a }) +
            D.T(0, 52, "exploitation first, exploration later", { fill: C.dim, size: 13.5, op: a });
        } }
      ]
    });
  })();
})();
