/* Figures 1-3 */
(function () {
  "use strict";
  var mk = window.__mkReel, G = window.__HG, C = G.C;

  /* ============ FIG 01 : anatomy of the machine ============ */
  (function () {
    /* stage at which each box appears; colour token resolved at draw time */
    var SPEC = {
      user:   { t: "User · CLI · IDE",   c: "dim",    s: 3 },
      ctxb:   { t: "Context builder",    c: "blue",   s: 3, sub: "instructions · tools · repo map · history" },
      model:  { t: "Model",              c: "green",  s: 0, sub: "tokens in, tokens out" },
      policy: { t: "Policy layer",       c: "amber",  s: 4, sub: "validate · permissions · guardrails · budgets" },
      router: { t: "Tool router",        c: "purple", s: 5, sub: "filesystem · shell · MCP · subagents" },
      sand:   { t: "Sandbox / runtime",  c: "red",    s: 6, sub: "process isolation · filesystem bounds · egress" },
      env:    { t: "Environment",        c: "teal",   s: 8, sub: "repo · git · tests · processes · network" }
    };
    var RAIL = ["Event log", "Git checkpoints", "Verifiers", "Skills and memory", "Tracing", "Prompt cache"];
    var CANT = ["open a file", "run pytest", "see that it failed", "remember step 3", "ask permission", "stop itself"];
    var WIDE = {
      user:   { x: 250, y: 14,  w: 220, h: 34 },
      ctxb:   { x: 190, y: 72,  w: 340, h: 56 },
      model:  { x: 240, y: 150, w: 240, h: 56 },
      policy: { x: 190, y: 230, w: 340, h: 56 },
      router: { x: 190, y: 308, w: 340, h: 50 },
      sand:   { x: 170, y: 380, w: 380, h: 56 },
      env:    { x: 150, y: 470, w: 420, h: 52 },
      rail: { x: 620, y: 96, w: 260, h: 36, dy: 52, cols: 1, head: [620, 78] },
      frame: { x: 6, y: 60, w: 888, h: 390, lx: 14, ly: 76 },
      obs: { x: 16, y: 226, w: 140, h: 62, px: 86 },
      fx: 360, fy: 236, cant: { x: 300, y: 270, dy: 26 },
      loop: { x0: 480, y0: 178, x1: 530, y1: 100, lx: 600, ly: 140 },
      bar: { x: 150, y: 536, w: 600, h: 14, ly: 562 }
    };
    var NAR = {
      user:   { x: 86,  y: 8,   w: 200, h: 30 },
      ctxb:   { x: 34,  y: 58,  w: 304, h: 50 },
      model:  { x: 86,  y: 124, w: 200, h: 48 },
      policy: { x: 34,  y: 188, w: 304, h: 50 },
      router: { x: 34,  y: 254, w: 304, h: 48 },
      sand:   { x: 34,  y: 318, w: 304, h: 50 },
      env:    { x: 34,  y: 552, w: 304, h: 50 },
      rail: { x: 34, y: 412, w: 144, h: 30, dx: 160, dy: 38, cols: 2, head: [34, 394] },
      frame: { x: 2, y: 46, w: 356, h: 490, lx: 160, ly: 50 },
      obs: null,
      fx: 186, fy: 196, cant: { x: 130, y: 226, dy: 24 },
      loop: { x0: 286, y0: 148, x1: 338, y1: 84, lx: 300, ly: 116 },
      bar: { x: 34, y: 622, w: 304, h: 14, ly: 648 }
    };

    mk({
      id: "fig-anatomy", w: 900, h: 580, nw: 360, nh: 668, dur: 2.6,
      aria: "A layered anatomy diagram. A model box is progressively surrounded by a context builder, policy layer, tool router, sandbox and environment, with an observation return path and six side systems.",
      stages: [
        { label: "A distribution", caption: "A language model is a conditional distribution over tokens. Nothing more." },
        { label: "What it cannot do", caption: "None of the things a coding agent must do are operations on token probabilities." },
        { label: "Close the loop", caption: "Wrap the model in a loop: the output of one call becomes part of the input to the next." },
        { label: "Context builder", caption: "Something must decide what the model sees before every call." },
        { label: "Policy layer", caption: "Something must decide whether the requested action may happen at all." },
        { label: "Tool router", caption: "Something must map an abstract action onto a concrete implementation." },
        { label: "Sandbox", caption: "Something must bound what that implementation can reach." },
        { label: "Side systems", caption: "Something must remember, checkpoint, verify, trace and pay for all of it." },
        { label: "Environment", caption: "Only at the very bottom does the world itself appear." },
        { label: "Return path", caption: "Raw output is normalised, truncated and redacted before it becomes context." },
        { label: "The whole machine", caption: "Agent = policy + harness + environment interface. The model is one box among many." },
        { label: "Proportion", caption: "By line count and by design decisions, the model is the smallest part of a coding agent." }
      ],
      draw: function (ctx, si, t) {
        var L = G.narrow ? NAR : WIDE, N = G.narrow;
        function av(k) { return G.av(si, t, k, 0.05, 0.6); }
        function cx(b) { return b.x + b.w / 2; }

        /* spine arrows */
        [["user", "ctxb", 3], ["ctxb", "model", 3], ["model", "policy", 4], ["policy", "router", 5], ["router", "sand", 6], ["sand", "env", 8]].forEach(function (c) {
          var a = av(c[2]); if (a <= 0.001) return;
          var A = L[c[0]], B = L[c[1]];
          ctx.save(); G.alpha(ctx, a);
          G.arrow(ctx, cx(A), A.y + A.h + 1, cx(B), B.y - 3, { color: C.faint, head: 5 });
          ctx.restore();
        });

        /* boxes */
        Object.keys(SPEC).forEach(function (k) {
          var sp = SPEC[k], b = L[k], a = av(sp.s);
          if (a <= 0.001) return;
          var col = C[sp.c];
          ctx.save(); G.alpha(ctx, a);
          G.box(ctx, b.x, b.y, b.w, b.h, { fill: G.a(col, 0.08), stroke: col, lw: si === sp.s ? 2 : 1.3, r: 4 });
          var one = !sp.sub;
          G.txt(ctx, sp.t, cx(b), b.y + (one ? b.h / 2 : (N ? 17 : 19)), { size: N ? 13.5 : 14, weight: 600, color: col, align: "center" });
          if (sp.sub) G.txt(ctx, sp.sub, cx(b), b.y + b.h - (N ? 15 : 17), { size: 12, color: C.dim, align: "center" });
          ctx.restore();
        });

        /* stage 1-2: the bare distribution, then what it cannot do */
        var fa = si <= 1 ? (si === 0 ? G.easeOut(G.fade(t, 0.05, 0.6)) : 1) : si === 2 ? 1 - G.fade(t, 0, 0.25) : 0;
        if (fa > 0.001) {
          ctx.save(); G.alpha(ctx, fa);
          G.txt(ctx, "x  →  p(y | x)  →  y", L.fx, L.fy, { size: 15, mono: true, color: C.green, align: "center" });
          ctx.restore();
        }
        var ca = si === 1 ? 1 : si === 2 ? 1 - G.fade(t, 0, 0.25) : 0;
        if (ca > 0.001) {
          for (var i = 0; i < CANT.length; i++) {
            var ia = si === 1 ? G.easeOut(G.fade(t, 0.05 + i * 0.08, 0.25 + i * 0.08)) : ca;
            if (ia <= 0.001) continue;
            var yy = L.cant.y + i * L.cant.dy;
            ctx.save(); G.alpha(ctx, ia);
            G.cross(ctx, L.cant.x, yy, C.red, 1);
            G.txt(ctx, CANT[i], L.cant.x + 16, yy, { size: 13.5, color: C.dim });
            ctx.restore();
          }
        }

        /* the loop arrow (stage 3 on): the output re-enters as input */
        var la = av(2);
        if (la > 0.001) {
          var M = L.model, sx = M.x + M.w, sy = M.y + M.h / 2, ex = M.x + M.w - 40, ey = M.y - 10;
          ctx.save(); G.alpha(ctx, la);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.bezierCurveTo(sx + 34, sy, sx + 34, ey, sx - 6, ey);
          ctx.lineTo(ex + 6, ey);
          ctx.quadraticCurveTo(ex, ey, ex, ey + 4);
          ctx.strokeStyle = C.green; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
          G.arrow(ctx, ex, ey + 3, ex, M.y - 1, { color: C.green, head: 5 });
          var lb = si === 2 ? G.easeOut(G.fade(t, 0.3, 0.6)) : si === 3 ? 1 - G.fade(t, 0, 0.3) : 0;
          if (lb > 0.001) {
            G.alpha(ctx, lb);
            if (N) G.txt(ctx, "output → next input", 186, M.y + M.h + 16, { size: 12, color: C.green, align: "center" });
            else G.txt(ctx, "output → next input", sx + 46, sy, { size: 12.5, color: C.green });
          }
          ctx.restore();
        }

        /* side systems */
        var ra = av(7);
        if (ra > 0.001) {
          var R = L.rail;
          ctx.save(); G.alpha(ctx, ra);
          G.txt(ctx, "Side systems", R.head[0], R.head[1], { size: 12, weight: 600, color: C.faint });
          ctx.restore();
          for (var r = 0; r < RAIL.length; r++) {
            var rp = si > 7 ? 1 : G.easeOut(G.fade(t, 0.05 + r * 0.07, 0.3 + r * 0.07));
            if (rp <= 0.001) continue;
            var col_ = R.cols === 1 ? 0 : r % 2, row = R.cols === 1 ? r : Math.floor(r / 2);
            var rx = R.x + col_ * (R.dx || 0), ry = R.y + row * R.dy;
            ctx.save(); G.alpha(ctx, rp);
            G.box(ctx, rx, ry, R.w, R.h, { fill: C.panel, stroke: C.line, r: 3 });
            G.txt(ctx, RAIL[r], rx + 12, ry + R.h / 2, { size: N ? 12.5 : 13, weight: 500, color: C.dim });
            if (!N) G.line(ctx, 552, ry + R.h / 2, rx - 2, ry + R.h / 2, { color: C.line, dash: [3, 4] });
            ctx.restore();
          }
        }

        /* observation return path */
        var oa = av(9);
        if (oa > 0.001) {
          var S = L.sand, Cb = L.ctxb;
          ctx.save(); G.alpha(ctx, oa);
          if (!N) {
            var O = L.obs, ox = O.px;
            G.line(ctx, S.x, S.y + S.h / 2, ox, S.y + S.h / 2, { color: C.blue, lw: 1.6 });
            G.line(ctx, ox, S.y + S.h / 2, ox, O.y + O.h, { color: C.blue, lw: 1.6 });
            G.line(ctx, ox, O.y, ox, Cb.y + Cb.h / 2, { color: C.blue, lw: 1.6 });
            G.arrow(ctx, ox, Cb.y + Cb.h / 2, Cb.x - 2, Cb.y + Cb.h / 2, { color: C.blue, head: 6, lw: 1.6 });
            G.box(ctx, O.x, O.y, O.w, O.h, { fill: G.a(C.blue, 0.08), stroke: C.blue, r: 4 });
            G.txt(ctx, "Observation", O.x + O.w / 2, O.y + 16, { size: 13, weight: 600, color: C.blue, align: "center" });
            G.txt(ctx, "normalise · truncate", O.x + O.w / 2, O.y + 34, { size: 12, color: C.dim, align: "center" });
            G.txt(ctx, "redact · inspect", O.x + O.w / 2, O.y + 50, { size: 12, color: C.dim, align: "center" });
          } else {
            var lx = 14;
            G.line(ctx, S.x, S.y + S.h / 2, lx, S.y + S.h / 2, { color: C.blue, lw: 1.6 });
            G.line(ctx, lx, S.y + S.h / 2, lx, Cb.y + Cb.h / 2, { color: C.blue, lw: 1.6 });
            G.arrow(ctx, lx, Cb.y + Cb.h / 2, Cb.x - 2, Cb.y + Cb.h / 2, { color: C.blue, head: 5, lw: 1.6 });
            ctx.save(); ctx.translate(lx + 10, (S.y + Cb.y + Cb.h) / 2 + 6); ctx.rotate(-Math.PI / 2);
            G.txt(ctx, "observation: normalise · truncate · redact", 0, 0, { size: 11.5, color: C.blue, align: "center" });
            ctx.restore();
          }
          ctx.restore();
        }

        /* harness frame */
        var fr = av(10);
        if (fr > 0.001) {
          var F = L.frame;
          ctx.save(); G.alpha(ctx, fr);
          G.box(ctx, F.x, F.y, F.w, F.h, { stroke: C.axis, lw: 1.2, r: 8, dash: [6, 4] });
          if (!N) G.txt(ctx, "Agent harness", F.lx, F.ly, { size: 12.5, weight: 600, color: C.faint });
          else G.txt(ctx, "Agent harness", F.x + F.w - 10, F.y + F.h - 10, { size: 12, weight: 600, color: C.faint, align: "right" });
          ctx.restore();
        }

        /* proportion bar */
        var pa = av(11);
        if (pa > 0.001) {
          var B = L.bar;
          ctx.save(); G.alpha(ctx, pa);
          G.box(ctx, B.x, B.y, B.w, B.h, { fill: C.panel, stroke: C.line, r: 2 });
          G.box(ctx, B.x, B.y, B.w * 0.09 * G.easeOut(si > 11 ? 1 : G.fade(t, 0.1, 0.7)) + 0.01, B.h, { fill: C.green, r: 2 });
          G.txt(ctx, "model", B.x, B.ly, { size: 12.5, weight: 600, color: C.green });
          if (N) {
            G.txt(ctx, "harness: everything else", B.x + B.w, B.ly, { size: 12.5, color: C.dim, align: "right" });
          } else {
            G.txt(ctx, "harness: loop · context · tools · policy · sandbox · state · verification · budgets", B.x + B.w, B.ly, { size: 12.5, color: C.dim, align: "right" });
          }
          ctx.restore();
        }
      }
    });
  })();

  /* ============ FIG 02 : the loop, unrolled ============ */
  (function () {
    var ITEMS = [
      { k: "system",                          w: 46,  c: "faint",  s: 0 },
      { k: "tools[]",                         w: 92,  c: "faint",  s: 0 },
      { k: "instructions",                    w: 120, c: "faint",  s: 0 },
      { k: "permissions",                     w: 64,  c: "faint",  s: 0 },
      { k: "AGENTS.md",                       w: 78,  c: "faint",  s: 0 },
      { k: "env_context",                     w: 34,  c: "faint",  s: 0 },
      { k: "user msg",                        w: 40,  c: "blue",   s: 0 },
      { k: "reasoning",                       w: 58,  c: "green",  s: 1 },
      { k: "call  shell(cat README)",         w: 44,  c: "green",  s: 1 },
      { k: "output  README text",             w: 96,  c: "purple", s: 4 },
      { k: "reasoning",                       w: 62,  c: "green",  s: 6 },
      { k: "call  apply_patch",               w: 88,  c: "green",  s: 6 },
      { k: "output  ok",                      w: 26,  c: "purple", s: 7 },
      { k: "call  pytest -q",                 w: 30,  c: "green",  s: 8 },
      { k: "output  2 failed",                w: 110, c: "red",    s: 9 },
      { k: "reasoning",                       w: 70,  c: "green",  s: 10 },
      { k: "call  apply_patch",               w: 84,  c: "green",  s: 10 },
      { k: "output  418 passed",              w: 34,  c: "green",  s: 11 },
      { k: "assistant message",               w: 30,  c: "amber",  s: 12 },
      { k: "user msg  (turn 2)",              w: 44,  c: "blue",   s: 13 }
    ];
    var CALLS = [1, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 5, 5];
    var MODEL_ON = { 1: 1, 6: 1, 8: 1, 10: 1, 12: 1 }, TOOL_ON = { 3: 1, 7: 1, 9: 1, 11: 1 };
    var WIDE = {
      x0: 64, y0: 50, rowH: 22, head: 26, bmax: 76,
      model: { x: 540, y: 52, w: 220, h: 58 }, tool: { x: 540, y: 250, w: 220, h: 58 },
      badge: { x: 540, y: 352, w: 320, h: 100 }, tok: { x: 540, y: 486 }
    };
    var NAR = {
      x0: 44, y0: 128, rowH: 22, head: 108, bmax: 46,
      model: { x: 10, y: 8, w: 150, h: 50 }, tool: { x: 200, y: 8, w: 150, h: 50 },
      badge: { x: 10, y: 580, w: 340, h: 96 }, tok: { x: 10, y: 700 }
    };
    mk({
      id: "fig-loop", w: 900, h: 540, nw: 360, nh: 742, dur: 2.4,
      aria: "The agent loop unrolled as an append-only list of prompt items growing downward, with the model re-reading the whole list on every call.",
      stages: [
        { label: "Initial input", caption: "The turn begins with a prompt: everything the harness decided the model should see, plus the user's message." },
        { label: "Inference", caption: "The model returns a final message or a tool call. Here it returns a reasoning item and a request to run a shell command." },
        { label: "Parse", caption: "The harness parses the request. This is the first point at which the harness can refuse." },
        { label: "Execute", caption: "The tool runs in the environment. The model is not running; it is waiting." },
        { label: "Append", caption: "The result is appended to the list as a tool output. Nothing earlier is edited." },
        { label: "Exact prefix", caption: "The old prompt is an exact prefix of the new one, so the provider can reuse its cached work." },
        { label: "Iterate", caption: "Model, tool, observation, model. A turn is a variable-length chain of inferences, not one." },
        { label: "Patch applied", caption: "An edit lands in the workspace. The agent's real output is a change to files, not text." },
        { label: "Run tests", caption: "The agent asks the world a question it cannot answer from its own weights." },
        { label: "Failure returns", caption: "Two tests failed. That observation is worth more than any amount of further reasoning about the patch." },
        { label: "Repair", caption: "Ground truth changes the plan. This is the loop earning its keep." },
        { label: "Green", caption: "418 tests pass. The agent now has evidence, not a belief." },
        { label: "Turn ends", caption: "An assistant message with no tool call ends the turn. Note what it does not certify." },
        { label: "Next turn", caption: "The next user message is appended to the same list, so turn 2 re-sends everything from turn 1." }
      ],
      draw: function (ctx, si, t) {
        var L = G.narrow ? NAR : WIDE, N = G.narrow;
        var x0 = L.x0, y0 = L.y0, rowH = L.rowH;
        var vis = 0, appearing = [];
        for (var i = 0; i < ITEMS.length; i++) { if (ITEMS[i].s <= si) vis = i + 1; if (ITEMS[i].s === si) appearing.push(i); }

        G.txt(ctx, N ? "input, re-sent on every call" : "input: the list re-sent on every call", x0, L.head, { size: 12.5, weight: 600, color: C.dim });
        for (var k = 0; k < vis; k++) {
          var it = ITEMS[k], y = y0 + k * rowH, j = appearing.indexOf(k);
          var a = j >= 0 ? G.easeOut(G.fade(t, 0.05 + 0.12 * j, 0.45 + 0.12 * j)) : 1;
          if (a <= 0.01) continue;
          var col = C[it.c], bw = G.clamp(it.w * L.bmax / 120, 8, L.bmax);
          ctx.save(); G.alpha(ctx, a);
          G.box(ctx, x0, y + 4, bw, rowH - 9, { fill: it.c === "faint" ? C.axis : col, r: 2 });
          G.txt(ctx, it.k, x0 + bw + 8, y + rowH / 2, { size: 12, mono: true, weight: 500, color: it.c === "faint" ? C.dim : col });
          ctx.restore();
        }

        /* cacheable prefix bracket */
        if (si >= 5) {
          var py = y0 + 9 * rowH - 2, bx = x0 - 12;
          ctx.save(); G.alpha(ctx, si === 5 ? G.easeOut(G.fade(t, 0.05, 0.6)) : 1);
          G.line(ctx, bx, y0 + 2, bx, py, { color: C.green, lw: 2 });
          G.line(ctx, bx, y0 + 2, bx + 6, y0 + 2, { color: C.green, lw: 2 });
          G.line(ctx, bx, py, bx + 6, py, { color: C.green, lw: 2 });
          ctx.save(); ctx.translate(bx - 11, (y0 + py) / 2); ctx.rotate(-Math.PI / 2);
          G.txt(ctx, "cacheable prefix", 0, 0, { size: 12, weight: 600, color: C.green, align: "center" });
          ctx.restore(); ctx.restore();
        }

        /* model and tool boxes */
        var M = L.model, T = L.tool;
        var mOn = MODEL_ON[si] ? 1 : 0, tOn = TOOL_ON[si] ? 1 : 0;
        G.box(ctx, M.x, M.y, M.w, M.h, { fill: G.a(C.green, mOn ? 0.16 : 0.06), stroke: C.green, lw: mOn ? 2.4 : 1.3, r: 5 });
        G.txt(ctx, "Model", M.x + M.w / 2, M.y + 19, { size: 14, weight: 600, color: C.green, align: "center" });
        G.txt(ctx, "inference", M.x + M.w / 2, M.y + M.h - 16, { size: 12, color: C.dim, align: "center" });
        G.box(ctx, T.x, T.y, T.w, T.h, { fill: G.a(C.purple, tOn ? 0.16 : 0.06), stroke: C.purple, lw: tOn ? 2.4 : 1.3, r: 5 });
        G.txt(ctx, N ? "Tool + sandbox" : "Tool + sandbox", T.x + T.w / 2, T.y + 19, { size: 14, weight: 600, color: C.purple, align: "center" });
        G.txt(ctx, N ? "shell · patch · tests" : "shell · patch · pytest", T.x + T.w / 2, T.y + T.h - 16, { size: 12, color: C.dim, align: "center" });

        if (!N) {
          /* list -> model, model -> tool, tool -> list */
          G.arrow(ctx, 440, M.y + 26, M.x - 4, M.y + 26, { color: C.faint });
          G.txt(ctx, "whole list", 487, M.y + 12, { size: 12, color: C.faint, align: "center" });
          G.arrow(ctx, M.x + M.w / 2, M.y + M.h + 2, T.x + T.w / 2, T.y - 3, { color: C.faint });
          G.txt(ctx, "action", M.x + M.w / 2 + 10, (M.y + M.h + T.y) / 2, { size: 12, color: C.faint });
          if (si === 2) { ctx.save(); G.alpha(ctx, G.easeOut(G.fade(t, 0.05, 0.5)));
            G.txt(ctx, "parse · validate · allow?", M.x + M.w / 2 + 10, (M.y + M.h + T.y) / 2 + 20, { size: 12, weight: 600, color: C.amber }); ctx.restore(); }
          G.line(ctx, T.x, T.y + T.h / 2, 480, T.y + T.h / 2, { color: C.faint, lw: 1.4 });
          G.arrow(ctx, 480, T.y + T.h / 2, 480, M.y + 44, { color: C.faint });
          G.txt(ctx, "observation", 488, (M.y + 44 + T.y + T.h / 2) / 2, { size: 12, color: C.faint });
        } else {
          G.arrow(ctx, M.x + M.w + 2, M.y + M.h / 2, T.x - 3, T.y + T.h / 2, { color: C.faint });
          G.arrow(ctx, 80, 100, 80, M.y + M.h + 3, { color: C.faint });
          G.txt(ctx, "whole list", 88, 80, { size: 12, color: C.faint });
          G.arrow(ctx, 275, T.y + T.h + 2, 275, 98, { color: C.faint });
          G.txt(ctx, "observation", 266, 80, { size: 12, color: C.faint, align: "right" });
          if (si === 2) { ctx.save(); G.alpha(ctx, G.easeOut(G.fade(t, 0.05, 0.5)));
            G.txt(ctx, "parse", 180, 48, { size: 12, weight: 600, color: C.amber, align: "center" }); ctx.restore(); }
        }

        /* termination badge */
        if (si >= 12) {
          var B = L.badge;
          ctx.save(); G.alpha(ctx, si === 12 ? G.easeOut(G.fade(t, 0.05, 0.6)) : 1);
          G.box(ctx, B.x, B.y, B.w, B.h, { fill: G.a(C.amber, 0.08), stroke: C.amber, r: 5 });
          G.txt(ctx, "Termination condition", B.x + 14, B.y + 20, { size: 12.5, weight: 600, color: C.amber });
          G.txt(ctx, "no tool call requested", B.x + 14, B.y + 42, { size: 12.5, color: C.ink });
          G.txt(ctx, "≠  the task actually succeeded", B.x + 14, B.y + 62, { size: 12.5, color: C.red });
          G.txt(ctx, "≠  the tests are green", B.x + 14, B.y + 80, { size: 12.5, color: C.red });
          ctx.restore();
        }

        /* running token count */
        var tot = 0;
        for (var q = 0; q < vis; q++) tot += ITEMS[q].w * 100;
        G.txt(ctx, "prompt length: " + G.fmt(tot) + " tokens", L.tok.x, L.tok.y, { size: 13, weight: 600, color: C.ink });
        G.txt(ctx, "model calls this turn: " + CALLS[si], L.tok.x, L.tok.y + 22, { size: 12.5, color: C.dim });
      }
    });
  })();

  /* ============ FIG 03 : quadratic cost lab ============ */
  (function () {
    function costCurves(st) {
      var K = Math.max(1, Math.round(st.K)), P0 = st.P0 * 1000, d = st.d * 1000, h = st.h / 100, r = st.r / 100;
      var naive = [], cached = [], cn = 0, cc = 0;
      for (var k = 1; k <= K; k++) {
        var full = P0 + k * d, prefix = P0 + (k - 1) * d;
        cn += full;
        cc += h * (r * prefix + d) + (1 - h) * full;
        naive.push(cn); cached.push(cc);
      }
      return { naive: naive, cached: cached, K: K };
    }
    mk({
      id: "fig-cost", w: 900, h: 470, nw: 360, nh: 560, dur: 3, autoplay: true,
      aria: "An interactive plot of cumulative billed input tokens across the model calls of one turn, comparing a naive loop against one that preserves an exact cacheable prefix.",
      stages: [
        { label: "No cache", preset: { K: 60, P0: 14, d: 2, h: 0, r: 10 }, caption: "Every call re-bills the whole prompt, so cumulative input grows as a parabola: about 4.5M tokens for 60 calls." },
        { label: "Partial hits", preset: { K: 60, P0: 14, d: 2, h: 50, r: 10 }, caption: "When half the calls hit the cache, half the re-sent prefix is billed at the cached rate." },
        { label: "Append-only prefix", preset: { K: 60, P0: 14, d: 2, h: 92, r: 10 }, caption: "With an append-only history nearly every call hits, and the parabola flattens toward a line." },
        { label: "Longer turn", preset: { K: 120, P0: 14, d: 2, h: 92, r: 10 }, caption: "Doubling the turn roughly quadruples the naive bill; the cached bill grows far more slowly." }
      ],
      knobs: [
        { key: "K", label: "Model calls in the turn", min: 5, max: 120, value: 60, fmt: function (v) { return Math.round(v) + " calls"; } },
        { key: "P0", label: "Fixed prompt prefix", min: 2, max: 40, value: 14, step: 1, fmt: function (v) { return Math.round(v) + "k tokens"; } },
        { key: "d", label: "Growth per call", min: 0.2, max: 8, value: 2, step: 0.1, fmt: function (v) { return v.toFixed(1) + "k tokens"; } },
        { key: "h", label: "Prefix cache hit rate", min: 0, max: 100, value: 0, step: 1, fmt: function (v) { return Math.round(v) + "%"; } },
        { key: "r", label: "Cached-token price", min: 5, max: 100, value: 10, step: 5, fmt: function (v) { return Math.round(v) + "% of full"; } }
      ],
      labNote: "Naive cost is the sum over calls of (P0 + k·δ) = K·P0 + δ·K(K+1)/2, which is quadratic in the number of calls K. With an exact prefix cache, cached tokens are billed at a fraction of the full rate, so the curve straightens. Move any slider to explore; the animation pauses while you do.",
      draw: function (ctx, si, t, st) {
        var N = G.narrow, cv = costCurves(st);
        var px = N ? 60 : 92, py = N ? 80 : 30, pw = N ? 286 : 520, ph = N ? 214 : 360;
        var maxY = Math.max(cv.naive[cv.naive.length - 1] || 1, 1);
        G.grid(ctx, px, py, pw, ph, 10, 8);
        G.line(ctx, px, py + ph, px + pw, py + ph, { color: C.axis });
        G.line(ctx, px, py, px, py + ph, { color: C.axis });
        for (var g = 0; g <= 4; g++) G.txt(ctx, G.fmt(maxY * g / 4), px - 8, py + ph - ph * g / 4, { size: 12, color: C.faint, align: "right" });
        for (var gx = 0; gx <= 5; gx++) G.txt(ctx, Math.round(cv.K * gx / 5), px + pw * gx / 5, py + ph + 15, { size: 12, color: C.faint, align: "center" });
        G.txt(ctx, "model calls in the turn", px + pw / 2, py + ph + 36, { size: 12.5, color: C.dim, align: "center" });
        if (N) G.txt(ctx, "cumulative billed input tokens", 10, py - 14, { size: 12.5, color: C.dim });
        else { ctx.save(); ctx.translate(24, py + ph / 2); ctx.rotate(-Math.PI / 2);
          G.txt(ctx, "cumulative billed input tokens", 0, 0, { size: 12.5, color: C.dim, align: "center" }); ctx.restore(); }

        function poly(arr, col) {
          var pts = [];
          for (var i = 0; i < arr.length; i++) pts.push([px + pw * (i + 1) / cv.K, py + ph - ph * (arr[i] / maxY)]);
          ctx.beginPath(); ctx.moveTo(px, py + ph);
          pts.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
          ctx.lineTo(pts[pts.length - 1][0], py + ph); ctx.closePath();
          ctx.fillStyle = G.a(col, 0.1); ctx.fill();
          G.curve(ctx, pts, { color: col, lw: 2.4 });
        }
        poly(cv.naive, C.red);
        poly(cv.cached, C.green);

        /* legend */
        var lx = N ? 10 : px + 14, ly = N ? 10 : py + 10;
        if (!N) G.box(ctx, lx, ly, 226, 50, { fill: G.a(C.page, 0.92), stroke: C.line, r: 4 });
        G.box(ctx, lx + 10, ly + 15, 16, 4, { fill: C.red, r: 1 });
        G.txt(ctx, "no cacheable prefix", lx + 34, ly + 17, { size: 12.5, weight: 600, color: C.red });
        G.box(ctx, lx + 10, ly + 35, 16, 4, { fill: C.green, r: 1 });
        G.txt(ctx, "append-only + prefix cache", lx + 34, ly + 37, { size: 12.5, weight: 600, color: C.green });

        /* readout */
        var tn = cv.naive[cv.naive.length - 1], tc = cv.cached[cv.cached.length - 1];
        var rows = [
          ["naive", G.fmt(tn), C.red], ["cached", G.fmt(tc), C.green],
          ["saving", (100 * (1 - tc / tn)).toFixed(1) + "%", C.amber], ["cost ratio", (tn / tc).toFixed(1) + "×", C.amber]
        ];
        var bx = N ? 10 : 650, by = N ? 352 : 40, bw = N ? 340 : 230;
        var rh = N ? 26 : 34;
        var bh = N ? 26 + rows.length * rh + 44 : 30 + rows.length * rh + 72;
        G.box(ctx, bx, by, bw, bh, { fill: C.panel, stroke: C.line, r: 5 });
        G.txt(ctx, "At the end of the turn", bx + 14, by + 18, { size: 12.5, weight: 600, color: C.faint });
        rows.forEach(function (r, i) {
          var yy = by + (N ? 42 : 52) + i * rh;
          G.txt(ctx, r[0], bx + 14, yy, { size: 13, color: C.dim });
          G.txt(ctx, r[1], bx + bw - 14, yy, { size: 15, weight: 600, color: r[2], align: "right" });
        });
        var fy = by + (N ? 42 : 52) + rows.length * rh + (N ? 0 : 6);
        G.wrap(ctx, "One mid-turn edit to an early item breaks the prefix for everything after it.", bx + 14, fy, bw - 28, 17, { size: 12, color: C.faint });
      }
    });
  })();
})();
