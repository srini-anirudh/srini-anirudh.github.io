/* Figures: context builder, append-only history, action spaces */
(function () {
  "use strict";
  var mk = window.__mkReel, G = window.__HG, C = G.C;

  /* ============ FIG 04 : the context builder ============ */
  (function () {
    var CB = [
      { t: "system message", sub: "chosen by the API server, not by you", tok: 900, c: "faint" },
      { t: "tools[]", sub: "shell · update_plan · web_search · mcp__*", tok: 4200, c: "purple" },
      { t: "instructions", sub: "model-specific base prompt bundled with the CLI", tok: 3100, c: "blue" },
      { t: "developer: <permissions instructions>", sub: "sandbox mode · approval policy · writable roots", tok: 700, c: "amber" },
      { t: "developer_instructions", sub: "optional, from user config", tok: 250, c: "amber" },
      { t: "user: project instructions", sub: "AGENTS.md, root → cwd, capped at 32 KiB", tok: 5200, c: "teal" },
      { t: "user: skills metadata", sub: "names and descriptions only, bodies on demand", tok: 1600, c: "teal" },
      { t: "user: <environment_context>", sub: "cwd · shell", tok: 120, c: "green" },
      { t: "user: the actual request", sub: "“Add an architecture diagram to the README”", tok: 40, c: "red" }
    ];
    var TOTAL = 0; CB.forEach(function (b) { TOTAL += b.tok; });
    var RULES = ["static content first", "variable content last", "tools in a fixed order", "config changes appended,", "never edited in place"];
    var WIDE = { x0: 72, y0: 42, rowH: 44, scale: 0.042, bar: { y: 452, w: 540 }, box: { x: 646, y: 42, w: 234, h: 150 }, br: 622 };
    var NAR = { x0: 62, y0: 34, rowH: 58, scale: 0.04, bar: { y: 566, w: 284 }, box: { x: 24, y: 650, w: 312, h: 148 }, br: 3 };

    mk({
      id: "fig-context", w: 900, h: 520, nw: 360, nh: 812, dur: 2.0,
      aria: "The initial prompt assembled block by block, with token widths, showing that the user's request is the smallest block.",
      stages: [
        { label: "System message", caption: "The first item is not yours. The server decides the system message and where it goes." },
        { label: "Tools", caption: "Every tool definition is text in the context window, paid for on every call of the turn." },
        { label: "Instructions", caption: "Model-specific operating instructions, versioned with the model rather than with your project." },
        { label: "Permissions", caption: "The sandbox is described to the model in words. The words are advice; the sandbox is the enforcement." },
        { label: "Developer", caption: "User-level configuration, more specific than the model prompt and less specific than the project." },
        { label: "Project", caption: "AGENTS.md files, aggregated from the repository root down to the working directory. More specific instructions come later." },
        { label: "Skills", caption: "Skills appear as metadata first. The full procedure is fetched only if the model asks for it." },
        { label: "Environment", caption: "The working directory and the shell: two lines that prevent a great deal of confusion." },
        { label: "The request", caption: "Finally, the thing the user actually typed: the smallest block in the list." },
        { label: "Proportion", caption: "The user's request is well under one percent of the first prompt. Everything else is the harness talking." },
        { label: "The invariant", caption: "Blocks 1 to 8 are byte-identical on the next call. That is what makes the prefix cacheable, and what makes reordering tools expensive." }
      ],
      draw: function (ctx, si, t) {
        var N = G.narrow, L = N ? NAR : WIDE, x0 = L.x0;
        G.txt(ctx, "tokens", x0 - 10, L.y0 - 22, { size: 12, weight: 600, color: C.faint, align: "right" });
        G.txt(ctx, "input list, in order", x0, L.y0 - 22, { size: 12, weight: 600, color: C.faint });
        for (var i = 0; i < CB.length; i++) {
          var a = G.av(si, t, i, 0.05, 0.6);
          if (a <= 0.001) continue;
          var b = CB[i], col = C[b.c], y = L.y0 + i * L.rowH;
          var w = Math.max(6, b.tok * L.scale);
          ctx.save(); G.alpha(ctx, a);
          if (!N) {
            G.box(ctx, x0, y, w, 28, { fill: G.a(col, 0.75), r: 2 });
            G.txt(ctx, G.fmt(b.tok), x0 - 10, y + 14, { size: 12, mono: true, color: C.dim, align: "right" });
            G.txt(ctx, b.t, x0 + w + 12, y + 7, { size: 13, weight: 600, mono: true, color: C.ink });
            G.txt(ctx, b.sub, x0 + w + 12, y + 24, { size: 12, color: C.dim });
          } else {
            G.box(ctx, x0, y, w, 14, { fill: G.a(col, 0.75), r: 2 });
            G.txt(ctx, G.fmt(b.tok), x0 - 6, y + 7, { size: 12, mono: true, color: C.dim, align: "right" });
            G.txt(ctx, b.t, x0, y + 27, { size: 12, weight: 600, mono: true, color: C.ink });
            G.txt(ctx, b.sub, x0, y + 43, { size: 12, color: C.dim });
          }
          ctx.restore();
        }
        /* proportion bar */
        var pa = G.av(si, t, 9, 0.05, 0.6);
        if (pa > 0.001) {
          var B = L.bar, by = B.y;
          ctx.save(); G.alpha(ctx, pa);
          var acc = 0;
          for (var j = 0; j < CB.length; j++) {
            var frac = CB[j].tok / TOTAL;
            G.box(ctx, x0 + B.w * acc, by, Math.max(1, B.w * frac), 18, { fill: G.a(C[CB[j].c], 0.75), r: 0 });
            acc += frac;
          }
          G.box(ctx, x0, by, B.w, 18, { stroke: C.line, r: 2 });
          G.txt(ctx, "total first prompt ≈ " + G.fmt(TOTAL) + " tokens", x0, by + 38, { size: 13, weight: 600, color: C.ink });
          G.txt(ctx, "the user's request is " + (100 * CB[8].tok / TOTAL).toFixed(2) + "% of it", x0, by + 58, { size: 12.5, color: C.red });
          ctx.restore();
        }
        /* the prefix contract */
        var ia = G.av(si, t, 10, 0.05, 0.6);
        if (ia > 0.001) {
          var top = L.y0 - 4, bot = L.y0 + 7 * L.rowH + (N ? 50 : 32), bx = L.br;
          ctx.save(); G.alpha(ctx, ia);
          if (!N) {
            G.line(ctx, bx, top, bx, bot, { color: C.green, lw: 2 });
            G.line(ctx, bx - 7, top, bx, top, { color: C.green, lw: 2 });
            G.line(ctx, bx - 7, bot, bx, bot, { color: C.green, lw: 2 });
            ctx.save(); ctx.translate(bx + 10, (top + bot) / 2); ctx.rotate(-Math.PI / 2);
            G.txt(ctx, "identical on the next call", 0, 0, { size: 12, weight: 600, color: C.green, align: "center" });
            ctx.restore();
          } else {
            G.line(ctx, bx, top, bx, bot, { color: C.green, lw: 2 });
            G.line(ctx, bx, top, bx + 6, top, { color: C.green, lw: 2 });
            G.line(ctx, bx, bot, bx + 6, bot, { color: C.green, lw: 2 });
            ctx.save(); ctx.translate(bx + 9, (top + bot) / 2); ctx.rotate(-Math.PI / 2);
            G.txt(ctx, "identical on the next call", 0, 0, { size: 12, weight: 600, color: C.green, align: "center" });
            ctx.restore();
          }
          var X = L.box;
          G.box(ctx, X.x, X.y, X.w, X.h, { fill: G.a(C.green, 0.08), stroke: C.green, r: 5 });
          G.txt(ctx, "The prefix contract", X.x + 14, X.y + 20, { size: 13, weight: 600, color: C.green });
          RULES.forEach(function (s, k) { G.txt(ctx, s, X.x + 14, X.y + 46 + k * 20, { size: 12.5, color: C.dim }); });
          ctx.restore();
        }
      }
    });
  })();

  /* ============ FIG 05 : append-only vs edit in place ============ */
  (function () {
    var LAND = ["switch model mid-turn", "re-sort the tool list", "MCP server adds a tool", "change sandbox mode", "change working directory"];
    var REQ = [0, 1, 2, 2, 2, 3, 3, 3, 3];
    function lane(li, si) {
      /* returns [{state, label}] for each item; states: pend, fresh, cached, recomp, edit, append */
      var out = [], i;
      var n = si < 2 ? 8 : 11;
      for (i = 0; i < n; i++) {
        var st = si === 0 ? "pend" : si === 1 ? "fresh" : (i < 8 ? "cached" : "fresh");
        out.push({ st: st, lab: i === 5 ? "env" : "" });
      }
      if (li === 0) {
        if (si >= 4) out.push({ st: si === 4 ? "append" : "fresh", lab: "env′", isNew: si === 4 });
        if (si >= 5) { for (i = 0; i < 11; i++) out[i].st = "cached"; for (i = 0; i < 3; i++) out.push({ st: "fresh", lab: "", isNew: si === 5 }); }
      } else {
        if (si >= 4) { out[5].st = "edit"; out[5].lab = "env*"; }
        if (si >= 5) {
          for (i = 0; i < 5; i++) out[i].st = "cached";
          for (i = 5; i < 11; i++) out[i].st = "recomp";
          for (i = 0; i < 3; i++) out.push({ st: "fresh", lab: "", isNew: si === 5 });
        }
      }
      if (si === 2) for (i = 8; i < 11; i++) out[i].isNew = true;
      return out;
    }
    function hit(li, si) {
      if (si < 2) return 0;
      if (si < 5) return 8 / 11;
      return li === 0 ? 11 / 15 : 5 / 14;
    }
    function style(st) {
      if (st === "cached") return { fill: G.a(C.green, 0.3), stroke: C.green };
      if (st === "fresh") return { fill: G.a(C.blue, 0.12), stroke: C.blue };
      if (st === "recomp") return { fill: G.a(C.red, 0.2), stroke: C.red };
      if (st === "edit" || st === "append") return { fill: G.a(C.amber, 0.25), stroke: C.amber, lw: 2 };
      return { stroke: C.line, dash: [3, 3] };
    }
    var LEG = [["cached", "cached prefix"], ["fresh", "computed now"], ["recomp", "recomputed"], ["edit", "edited / appended"]];

    mk({
      id: "fig-append", w: 900, h: 400, nw: 360, nh: 640, dur: 2.3,
      aria: "Two lanes compare an append-only history against one that edits an earlier item, showing how much of the prefix cache survives each request.",
      stages: [
        { label: "Two lanes", caption: "Same model, same task, same three requests. The only difference is where new information is written." },
        { label: "Request 1", caption: "First request: nothing is cached yet, so both lanes pay full price." },
        { label: "Request 2", caption: "Second request: both lanes hit the cache on everything except the new tail." },
        { label: "Config changes", caption: "Now the working directory changes mid-turn. Both harnesses must tell the model." },
        { label: "Append or edit", caption: "Lane A appends a new environment message. Lane B rewrites the original one in place." },
        { label: "Request 3", caption: "Lane A still matches its prefix exactly. Lane B diverges at item 6, so every item after it is recomputed." },
        { label: "The bill", caption: "One small edit to item 6 forced six already-seen items to be computed again." },
        { label: "Other landmines", caption: "Any of these has the same effect: switching models, re-sorting a tool list, an MCP server announcing new tools." },
        { label: "The rule", caption: "Treat everything the model has already seen as immutable. The history is a ledger, not a document." }
      ],
      draw: function (ctx, si, t) {
        var N = G.narrow;
        var iw = N ? 20 : 32, gap = N ? 2 : 4, ih = N ? 22 : 32, x0 = N ? 14 : 30;
        var lanesY = N ? [58, 162] : [80, 214];
        var names = ["Lane A · append-only", "Lane B · edit in place"], cols = ["green", "red"];
        var req = REQ[si];
        G.txt(ctx, req ? "Request " + req + " of 3" + (si === 3 ? " · working directory changed" : "") : "Three requests per lane",
          x0, N ? 16 : 24, { size: 13, weight: 600, color: C.ink });
        [0, 1].forEach(function (li) {
          var Y = lanesY[li], items = lane(li, si);
          G.txt(ctx, names[li], x0, Y - 16, { size: 13, weight: 600, color: C[cols[li]] });
          items.forEach(function (it, i) {
            var x = x0 + i * (iw + gap), s = style(it.st);
            var a = it.isNew ? G.easeOut(G.fade(t, 0.05, 0.55)) : 1;
            if (a <= 0.001) return;
            ctx.save(); G.alpha(ctx, a);
            G.box(ctx, x, Y, iw, ih, { fill: s.fill, stroke: s.stroke, lw: s.lw, dash: s.dash, r: 2 });
            if (it.lab) {
              if (!N) G.txt(ctx, it.lab, x + iw / 2, Y + ih / 2, { size: 12, mono: true, color: C.ink, align: "center" });
              else G.txt(ctx, it.lab, x + iw / 2, Y + ih + 11, { size: 12, mono: true, color: C.dim, align: "center" });
            }
            ctx.restore();
          });
          /* cache bar */
          var by = Y + ih + (N ? 26 : 16), bw = N ? 220 : 400, h = hit(li, si);
          G.box(ctx, x0, by, bw, 14, { fill: C.panel, stroke: C.line, r: 2 });
          if (h > 0) G.box(ctx, x0, by, bw * h, 14, { fill: C.green, r: 2 });
          G.txt(ctx, "cache hit " + Math.round(100 * h) + "%", x0 + bw + 10, by + 7, { size: 12.5, weight: 600, color: C.ink });
        });
        /* legend */
        var ly = N ? 272 : 318;
        LEG.forEach(function (lg, k) {
          var s = style(lg[0]);
          var lx = N ? x0 + (k % 2) * 170 : x0 + k * 140, yy = N ? ly + Math.floor(k / 2) * 22 : ly;
          G.box(ctx, lx, yy - 7, 14, 14, { fill: s.fill, stroke: s.stroke, r: 2 });
          G.txt(ctx, lg[1], lx + 20, yy, { size: 12, color: C.dim });
        });
        /* the bill */
        var ba = G.av(si, t, 6, 0.05, 0.6);
        if (ba > 0.001) {
          var bx = N ? 14 : 610, byy = N ? 320 : 56;
          ctx.save(); G.alpha(ctx, ba);
          G.box(ctx, bx, byy, N ? 332 : 270, 104, { fill: C.panel, stroke: C.line, r: 5 });
          G.txt(ctx, "Already-seen items recomputed", bx + 14, byy + 20, { size: 12.5, weight: 600, color: C.faint });
          G.txt(ctx, "Lane A", bx + 14, byy + 48, { size: 13, color: C.dim });
          G.txt(ctx, "0 items", bx + (N ? 318 : 256), byy + 48, { size: 14, weight: 600, color: C.green, align: "right" });
          G.txt(ctx, "Lane B", bx + 14, byy + 76, { size: 13, color: C.dim });
          G.txt(ctx, "6 items", bx + (N ? 318 : 256), byy + 76, { size: 14, weight: 600, color: C.red, align: "right" });
          ctx.restore();
        }
        /* landmines */
        var la = G.av(si, t, 7, 0.05, 0.6);
        if (la > 0.001) {
          var mx = N ? 14 : 610, my = N ? 446 : 186;
          ctx.save(); G.alpha(ctx, la);
          G.txt(ctx, "Cache-miss landmines", mx, my, { size: 12.5, weight: 600, color: C.amber });
          LAND.forEach(function (s, k) {
            G.cross(ctx, mx + 6, my + 24 + k * 21, C.amber, 0.8);
            G.txt(ctx, s, mx + 20, my + 24 + k * 21, { size: 12.5, color: C.dim });
          });
          ctx.restore();
        }
        /* the invariant */
        var ra = G.av(si, t, 8, 0.05, 0.6);
        if (ra > 0.001) {
          var rx = N ? 14 : 30, ry = N ? 566 : 344, rw = N ? 332 : 550;
          ctx.save(); G.alpha(ctx, ra);
          G.box(ctx, rx, ry, rw, N ? 66 : 46, { fill: G.a(C.green, 0.08), stroke: C.green, r: 5 });
          G.wrap(ctx, "Invariant: model-visible history is append-only. State changes are new messages, never edits to old ones.",
            rx + 12, ry + 15, rw - 24, 17, { size: 12.5, color: C.ink });
          ctx.restore();
        }
      }
    });
  })();

  /* ============ FIG 06 : action space ============ */
  (function () {
    var TASK = "Rename parse_cfg → load_cfg across the repository, then run the tests.";
    /* n: action number shown beside the line ("" for a continuation line) */
    var LANES = [
      { name: "A. Raw shell only", c: "red", note: "maximally expressive and error-prone", count: "8",
        steps: [["01", "grep -rn parse_cfg ."], ["02", "sed -n '1,60p' a.py"], ["03", "python - <<'EOF' …"], ["04", "cat > a.py <<'EOF' …"],
                ["05", "sed -n '1,60p' b.py"], ["06", "cat > b.py <<'EOF' …"], ["07", "… 3 more files …"], ["08", "pytest -q"]] },
      { name: "B. Structured tools", c: "amber", note: "narrower, validated, easier to get right", count: "6",
        steps: [["01", "search(\"parse_cfg\")"], ["02", "read_file(a.py, 40, 80)"], ["03", "apply_patch(a.py, …)"], ["04", "apply_patch(b.py, …)"],
                ["05", "… 3 more patches …"], ["06", "run_tests()"]] },
      { name: "C. Code as action", c: "green", note: "one action carries the control flow", count: "2",
        steps: [["01", "for f in repo.glob('**/*.py'):"], ["", "  s = f.read_text()"], ["", "  if 'parse_cfg' in s:"], ["", "    f.write_text(s.replace(…))"],
                ["02", "run(['pytest', '-q'])"]] }
    ];
    var FACTS = [
      ["SWE-agent, 2024", "A purpose-built interface beat a plain Linux shell by 10.7 points on a 300-issue subset.", "amber"],
      ["CodeAct, 2024", "Code as the action gained up to 20.7 points and needed about two fewer turns on multi-tool tasks.", "green"],
      ["Anthropic, 2025", "Letting the agent call tools from code cut one workflow from about 150k to about 2k tokens.", "blue"]
    ];
    var CATCH = "A wider action space is a wider blast radius. An interpreter that can express any loop can also express any exfiltration, so the action-space decision and the containment decision must be made together.";

    mk({
      id: "fig-action", w: 900, h: 690, nw: 360, nh: 1080, dur: 2.4,
      aria: "Three action spaces, raw shell, structured tools and executable code, solving the same rename task, with round-trip counts and measured results from the literature.",
      stages: [
        { label: "One task", caption: "One task, one model. The only thing that changes is the set of actions the harness will accept." },
        { label: "Shell", caption: "With only a shell, everything is possible and nothing is checked. Each edit is a fresh chance to mangle a file." },
        { label: "Structured", caption: "With named tools, arguments have a schema, patches can be validated and search output can be shaped." },
        { label: "Code", caption: "With code as the action, one action can carry a loop. Five files become one action instead of five." },
        { label: "Round trips", caption: "The counts differ by more than a constant, and every action is a full round trip through the model." },
        { label: "Measured", caption: "These differences are not hypothetical. They are among the most reproduced results in the agent literature." },
        { label: "The catch", caption: "Expressiveness cuts both ways: a wider action space is also a wider attack surface and harder to sandbox." }
      ],
      draw: function (ctx, si, t) {
        var N = G.narrow;
        G.txt(ctx, "Task", N ? 14 : 30, N ? 14 : 20, { size: 12, weight: 600, color: C.faint });
        if (N) G.wrap(ctx, TASK, 14, 34, 332, 18, { size: 13, color: C.ink });
        else G.txt(ctx, TASK, 30, 44, { size: 14, color: C.ink });

        var lh = N ? 19 : 25;
        var boxes = N ? [{ x: 14, y: 80, w: 332 }, { x: 14, y: 314, w: 332 }, { x: 14, y: 510, w: 332 }]
                      : [{ x: 30, y: 72, w: 262 }, { x: 304, y: 72, w: 262 }, { x: 578, y: 72, w: 292 }];
        LANES.forEach(function (Ln, li) {
          var show = G.av(si, t, 1 + li, 0.02, 0.3);
          if (si >= 4) show = 1;
          if (show <= 0.001) return;
          var B = boxes[li], col = C[Ln.c];
          var bh = N ? 46 + Ln.steps.length * lh + 26 : 300;
          ctx.save(); G.alpha(ctx, show);
          G.box(ctx, B.x, B.y, B.w, bh, { fill: C.panel, stroke: col, r: 5 });
          G.txt(ctx, Ln.name, B.x + 14, B.y + 22, { size: 13, weight: 600, color: col });
          for (var i = 0; i < Ln.steps.length; i++) {
            var sa = si === 1 + li ? G.easeOut(G.fade(t, 0.15 + i * 0.07, 0.3 + i * 0.07)) : 1;
            if (sa <= 0.001) continue;
            var yy = B.y + (N ? 46 : 54) + i * lh;
            ctx.save(); G.alpha(ctx, show * sa);
            if (Ln.steps[i][0]) G.txt(ctx, Ln.steps[i][0], B.x + 14, yy, { size: 12, mono: true, color: C.faint });
            G.txt(ctx, Ln.steps[i][1], B.x + 38, yy, { size: 12, mono: true, color: C.ink });
            ctx.restore();
          }
          G.txt(ctx, Ln.note, B.x + 14, B.y + bh - 16, { size: 12, color: C.dim });
          /* round trips */
          var ra = G.av(si, t, 4, 0.05, 0.6);
          if (ra > 0.001) {
            G.alpha(ctx, show * ra);
            if (N) {
              G.txt(ctx, Ln.count + " round trips", B.x + B.w - 14, B.y + 22, { size: 13, weight: 600, color: col, align: "right" });
            } else {
              G.box(ctx, B.x, 384, B.w, 36, { fill: G.a(col, 0.1), stroke: col, r: 3 });
              G.txt(ctx, "model round trips", B.x + 14, 402, { size: 12.5, color: C.dim });
              G.txt(ctx, Ln.count, B.x + B.w - 14, 402, { size: 16, weight: 600, color: col, align: "right" });
            }
          }
          ctx.restore();
        });

        /* measured results */
        var fa = G.av(si, t, 5, 0.05, 0.6);
        if (fa > 0.001) {
          ctx.save(); G.alpha(ctx, fa);
          FACTS.forEach(function (f, k) {
            var col = C[f[2]];
            if (N) {
              var fy = 696 + k * 76;
              G.box(ctx, 14, fy, 332, 68, { fill: C.panel, stroke: C.line, r: 3 });
              G.txt(ctx, f[0], 26, fy + 16, { size: 12.5, weight: 600, color: col });
              G.wrap(ctx, f[1], 26, fy + 36, 308, 16, { size: 12, color: C.dim });
            } else {
              var fy2 = 438 + k * 42;
              G.box(ctx, 30, fy2, 840, 34, { fill: C.panel, stroke: C.line, r: 3 });
              G.txt(ctx, f[0], 44, fy2 + 17, { size: 12.5, weight: 600, color: col });
              G.txt(ctx, f[1], 170, fy2 + 17, { size: 12.5, color: C.dim });
            }
          });
          ctx.restore();
        }

        /* the catch */
        var ca = G.av(si, t, 6, 0.05, 0.6);
        if (ca > 0.001) {
          var cx = N ? 14 : 30, cy = N ? 932 : 576, cw = N ? 332 : 840;
          ctx.save(); G.alpha(ctx, ca);
          G.box(ctx, cx, cy, cw, N ? 136 : 92, { fill: G.a(C.red, 0.08), stroke: C.red, r: 5 });
          G.txt(ctx, "The same property, read as security", cx + 14, cy + 20, { size: 13, weight: 600, color: C.red });
          G.wrap(ctx, CATCH, cx + 14, cy + 44, cw - 28, 18, { size: 12.5, color: C.ink });
          ctx.restore();
        }
      }
    });
  })();

})();
