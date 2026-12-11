/* Figures: the permission ladder, approval fatigue, containment */
(function () {
  "use strict";
  var mk = window.__mkReel, G = window.__HG, C = G.C;

  /* split text into lines that fit maxW (no drawing) */
  function lines(ctx, s, maxW, o) {
    ctx.font = G.font(o);
    var words = String(s).split(" "), out = [], cur = "";
    for (var i = 0; i < words.length; i++) {
      var trial = cur ? cur + " " + words[i] : words[i];
      if (ctx.measureText(trial).width > maxW && cur) { out.push(cur); cur = words[i]; } else cur = trial;
    }
    if (cur) out.push(cur);
    return out;
  }
  function drawLines(ctx, arr, x, y, lh, o) { for (var i = 0; i < arr.length; i++) G.txt(ctx, arr[i], x, y + i * lh, o); }

  /* ============ the permission ladder ============ */
  var CMDS = [
    { c: "git status", risk: "read" },
    { c: "npm test", risk: "workspace" },
    { c: "Edit(src/app.ts)", risk: "workspace" },
    { c: "rm -rf build/", risk: "workspace" },
    { c: "curl -X POST https://x.io", risk: "external" },
    { c: "git push origin main", risk: "external" }
  ];
  var MODES = ["default", "acceptEdits", "plan", "dontAsk", "bypassPermissions"];
  var RULES = {
    deny: ["Bash(curl *)"],
    ask: ["Bash(git push *)"],
    allow: ["Bash(git *)", "Bash(npm test)", "Read", "Grep"]
  };
  var LADDER = ["Hooks", "Deny rules", "Ask rules", "Permission mode", "Allow rules", "Callback to a human"];
  /* steps carry colour token names; `dec` marks the rung that decided */
  function route(cmdIdx, modeIdx) {
    var c = CMDS[cmdIdx].c, mode = MODES[modeIdx];
    var steps = [];
    function fin(v, col, out, why) { steps.push({ v: v, col: col, dec: true }); return { steps: steps, out: out, col: col, why: why }; }
    steps.push({ v: "pass", col: "faint" });
    if (/^curl/.test(c)) return fin("blocked", "red", "Denied", "A deny rule matches, and deny wins even in bypassPermissions.");
    steps.push({ v: "no match", col: "faint" });
    if (/^git push/.test(c)) {
      if (mode === "dontAsk") return fin("match", "red", "Denied", "An ask rule matched in a mode that never prompts, so the call is denied instead.");
      return fin("match", "amber", "Ask the user", "Ask rules route to the approval callback even under bypassPermissions.");
    }
    steps.push({ v: "no match", col: "faint" });
    if (mode === "bypassPermissions") return fin("approve", "green", "Allowed", "bypassPermissions approves everything that survives the deny and ask rules.");
    if (mode === "acceptEdits" && /^Edit\(/.test(c)) return fin("approve", "green", "Allowed", "acceptEdits auto-approves file edits only.");
    if (mode === "plan" && (/^Edit\(/.test(c) || /^rm /.test(c))) return fin("route", "amber", "Ask the user", "In plan mode writes cannot be auto-approved, not even by an allow rule.");
    steps.push({ v: "fall through", col: "faint" });
    var allowed = RULES.allow.some(function (r) {
      var base = r.replace(/\(.*\)$/, ""), inner = (r.match(/\((.*)\)/) || [])[1];
      if (!inner) return c.indexOf(base) === 0;
      return c.indexOf(inner.replace("*", "")) === 0;
    });
    if (allowed) return fin("match", "green", "Allowed", "An explicit allow rule covers this command.");
    steps.push({ v: "no match", col: "faint" });
    if (mode === "dontAsk") return fin("skipped", "red", "Denied", "Unresolved calls are denied when the harness may not prompt.");
    return fin("prompt", "amber", "Ask the user", "Nothing matched, so the decision goes back to a human.");
  }

  mk({
    id: "fig-perm", w: 900, h: 352, nw: 360, nh: 640, dur: 3, autoplay: false, resume: false,
    aria: "An interactive permission ladder: a requested command falls through hooks, deny rules, ask rules, the permission mode, allow rules and finally a callback to a human. The first rung that decides wins.",
    stages: [
      { label: "A read-only command", preset: { cmd: 0, mode: 0 }, caption: "git status survives every rung until an allow rule covers it." },
      { label: "Deny beats mode", preset: { cmd: 4, mode: 4 }, caption: "Even with bypassPermissions on, a deny rule blocks the call at rung two." },
      { label: "Ask beats mode", preset: { cmd: 5, mode: 4 }, caption: "An ask rule still routes git push to a human under bypassPermissions." },
      { label: "Plan mode", preset: { cmd: 2, mode: 2 }, caption: "In plan mode the mode itself decides: an edit is sent to the user." },
      { label: "Nothing matched", preset: { cmd: 3, mode: 0 }, caption: "No rule covers rm -rf build/, so the ladder ends with a prompt." }
    ],
    knobs: [
      { key: "cmd", label: "Requested action", min: 0, max: CMDS.length - 1, value: 0, fmt: function (v) { return CMDS[Math.round(v)].c; } },
      { key: "mode", label: "Permission mode", min: 0, max: MODES.length - 1, value: 0, fmt: function (v) { return MODES[Math.round(v)]; } }
    ],
    labNote: "Pick an action and a mode. The order is what makes the layer trustworthy: deny and ask rules are checked before the mode, so no permissive mode can silently unlock a rule you wrote down. Modelled on the Claude Agent SDK's documented six-step evaluation.",
    draw: function (ctx, si, t, st) {
      var N = G.narrow;
      var ci = Math.round(st.cmd), mi = Math.round(st.mode);
      var r = route(ci, mi);
      var reveal = function (i) { return G.easeOut(G.fade(t, 0.05 + i * 0.1, 0.15 + i * 0.1)); };
      var outA = G.easeOut(G.fade(t, 0.15 + r.steps.length * 0.1, 0.3 + r.steps.length * 0.1));

      var Lr = N ? { x: 10, y: 8, w: 340, h: 58 } : { x: 20, y: 16, w: 240, h: 78 };
      var lad = N ? { x: 10, y: 86, w: 340, rh: 44, bh: 34 } : { x: 300, y: 16, w: 290, rh: 54, bh: 40 };
      var Ob = N ? { x: 10, y: 360, w: 340, h: 112 } : { x: 630, y: 16, w: 250, h: 182 };

      /* the request */
      G.box(ctx, Lr.x, Lr.y, Lr.w, Lr.h, { fill: G.a(C.blue, 0.08), stroke: C.blue, r: 4 });
      G.txt(ctx, "Model requests", Lr.x + 14, Lr.y + 18, { size: 12, weight: 600, color: C.blue });
      G.txt(ctx, CMDS[ci].c, Lr.x + 14, Lr.y + (N ? 40 : 41), { size: 13, mono: true, color: C.ink });
      if (N) G.txt(ctx, "mode: " + MODES[mi], Lr.x + Lr.w - 14, Lr.y + 18, { size: 12, mono: true, color: C.dim, align: "right" });
      else G.txt(ctx, "mode: " + MODES[mi], Lr.x + 14, Lr.y + 62, { size: 12, mono: true, color: C.dim });
      if (!N) G.arrow(ctx, Lr.x + Lr.w, Lr.y + Lr.h / 2, lad.x - 6, lad.y + lad.bh / 2, { color: C.faint, head: 5 });

      /* the ladder */
      for (var i = 0; i < LADDER.length; i++) {
        var s = r.steps[i], y = lad.y + i * lad.rh;
        var ra = s ? reveal(i) : 0;
        var dec = s && s.dec;
        G.box(ctx, lad.x, y, lad.w, lad.bh, { fill: dec && ra > 0.5 ? G.a(C[s.col], 0.12) : C.panel, stroke: dec && ra > 0.5 ? C[s.col] : C.line, lw: dec && ra > 0.5 ? 2 : 1.2, r: 4 });
        G.txt(ctx, String(i + 1), lad.x + 14, y + lad.bh / 2, { size: 12, mono: true, color: C.faint });
        ctx.save(); G.alpha(ctx, s ? 0.35 + 0.65 * ra : 0.35);
        G.txt(ctx, LADDER[i], lad.x + 34, y + lad.bh / 2, { size: 13, weight: 600, color: C.ink });
        ctx.restore();
        if (s && ra > 0.001) {
          ctx.save(); G.alpha(ctx, ra);
          G.txt(ctx, s.v, lad.x + lad.w - 14, y + lad.bh / 2, { size: 12.5, weight: 600, color: C[s.col], align: "right" });
          ctx.restore();
        }
        if (i < LADDER.length - 1 && r.steps[i + 1]) {
          ctx.save(); G.alpha(ctx, reveal(i + 1));
          G.arrow(ctx, lad.x + lad.w / 2, y + lad.bh + 1, lad.x + lad.w / 2, y + lad.rh - 2, { color: C.faint, head: 4 });
          ctx.restore();
        }
      }

      /* outcome */
      G.box(ctx, Ob.x, Ob.y, Ob.w, Ob.h, { fill: G.a(C[r.col], 0.08 * outA), stroke: outA > 0.5 ? C[r.col] : C.line, lw: outA > 0.5 ? 2 : 1.2, r: 5 });
      G.txt(ctx, "Outcome", Ob.x + 14, Ob.y + 18, { size: 12, weight: 600, color: C.faint });
      ctx.save(); G.alpha(ctx, outA);
      G.txt(ctx, r.out, Ob.x + 14, Ob.y + 46, { size: 18, weight: 600, color: C[r.col] });
      drawLines(ctx, lines(ctx, r.why, Ob.w - 28, { size: 13 }).slice(0, 4), Ob.x + 14, Ob.y + (N ? 74 : 78), 19, { size: 13, color: C.dim });
      ctx.restore();

      /* configured rules and why order matters */
      if (!N) {
        var Rb = { x: 20, y: 112, w: 240, h: 226 };
        G.box(ctx, Rb.x, Rb.y, Rb.w, Rb.h, { fill: C.panel, stroke: C.line, r: 4 });
        G.txt(ctx, "Configured rules", Rb.x + 14, Rb.y + 18, { size: 12, weight: 600, color: C.faint });
        var yy = Rb.y + 44;
        [["deny", RULES.deny, "red"], ["ask", RULES.ask, "amber"], ["allow", RULES.allow, "green"]].forEach(function (grp) {
          G.txt(ctx, grp[0], Rb.x + 14, yy, { size: 12.5, weight: 600, color: C[grp[2]] }); yy += 19;
          grp[1].forEach(function (x) { G.txt(ctx, x, Rb.x + 24, yy, { size: 12, mono: true, color: C.dim }); yy += 18; });
          yy += 5;
        });
        var Wb = { x: 630, y: 214, w: 250, h: 120 };
        G.box(ctx, Wb.x, Wb.y, Wb.w, Wb.h, { fill: C.panel, stroke: C.line, r: 4 });
        G.txt(ctx, "Why the order matters", Wb.x + 14, Wb.y + 18, { size: 12, weight: 600, color: C.faint });
        ["deny is checked before the mode", "ask is checked before the mode", "the mode is checked before allow"].forEach(function (x, k) {
          G.txt(ctx, x, Wb.x + 14, Wb.y + 44 + k * 22, { size: 12.5, color: C.ink });
        });
      } else {
        var y0 = 492;
        G.txt(ctx, "Configured rules", 10, y0, { size: 12, weight: 600, color: C.faint });
        [["deny", RULES.deny.join(", "), "red"], ["ask", RULES.ask.join(", "), "amber"], ["allow", RULES.allow.slice(0, 2).join(", "), "green"], ["", RULES.allow.slice(2).join(", "), "green"]].forEach(function (g, k) {
          if (g[0]) G.txt(ctx, g[0], 10, y0 + 24 + k * 20, { size: 12.5, weight: 600, color: C[g[2]] });
          G.txt(ctx, g[1], 58, y0 + 24 + k * 20, { size: 12, mono: true, color: C.dim });
        });
        G.txt(ctx, "deny and ask are checked before the mode", 10, y0 + 120, { size: 12.5, color: C.ink });
      }
    }
  });

  /* ============ approval fatigue ============ */
  function fatigue(st) {
    var N = Math.max(1, Math.round(st.N)), a0 = st.a0 / 100, h = Math.max(1e-3, st.h), red = st.red / 100;
    function meanCatch(n) {
      var s = 0;
      for (var i = 1; i <= n; i++) s += a0 * Math.pow(0.5, (i - 1) / h);
      return n > 0 ? s / n : 0;
    }
    var N2 = Math.max(1, Math.round(N * (1 - red)));
    return { N: N, N2: N2, a0: a0, h: h, base: meanCatch(N), sand: meanCatch(N2), curve: function (i) { return a0 * Math.pow(0.5, (i - 1) / h); } };
  }
  mk({
    id: "fig-fatigue", w: 900, h: 450, nw: 360, nh: 640, dur: 3, autoplay: false, resume: false,
    aria: "An interactive model of approval fatigue: per-prompt vigilance decays with the number of prompts, so removing prompts raises the chance that the one dangerous action is caught.",
    stages: [
      { label: "A short session", preset: { N: 20, a0: 92, h: 45, red: 0 }, caption: "With twenty prompts the reviewer is still reading almost every one." },
      { label: "A long session", preset: { N: 220, a0: 92, h: 45, red: 0 }, caption: "With hundreds of prompts, vigilance decays and the average chance of catching the bad one collapses." },
      { label: "Sandbox first", preset: { N: 220, a0: 92, h: 45, red: 84 }, caption: "An OS-level sandbox removes about 84% of the prompts, and the ones left land on a reviewer who is not yet numb." },
      { label: "Longer still", preset: { N: 400, a0: 92, h: 45, red: 84 }, caption: "The gap widens as sessions grow: fewer prompts buys more supervision, not less." }
    ],
    knobs: [
      { key: "N", label: "Approval prompts per session", min: 10, max: 400, value: 20, step: 5, fmt: function (v) { return Math.round(v) + " prompts"; } },
      { key: "a0", label: "Vigilance on the first prompt", min: 40, max: 99, value: 92, step: 1, fmt: function (v) { return Math.round(v) + "%"; } },
      { key: "h", label: "Vigilance half-life", min: 5, max: 200, value: 45, step: 5, fmt: function (v) { return Math.round(v) + " prompts"; } },
      { key: "red", label: "Prompts removed by a sandbox", min: 0, max: 95, value: 0, step: 1, fmt: function (v) { return Math.round(v) + "%"; } }
    ],
    labNote: "Vigilance at prompt n is a0 times 2 to the power of minus n over h, and the one dangerous action is equally likely to be any of the N prompts, so the expected catch rate is the average of that curve, which falls as N grows. The 93% approval rate and the 84% prompt reduction are reported by Anthropic; the initial vigilance and the half-life are illustrative parameters, not measurements.",
    draw: function (ctx, si, t, st) {
      var N = G.narrow, f = fatigue(st);
      var P = N ? { x: 50, y: 34, w: 296, h: 190 } : { x: 74, y: 36, w: 500, h: 250 };
      G.grid(ctx, P.x, P.y, P.w, P.h, N ? 5 : 10, 4);
      G.line(ctx, P.x, P.y + P.h, P.x + P.w, P.y + P.h, { color: C.axis });
      G.line(ctx, P.x, P.y, P.x, P.y + P.h, { color: C.axis });
      ["0", "0.5", "1.0"].forEach(function (s, k) { G.txt(ctx, s, P.x - 8, P.y + P.h - P.h * k / 2, { size: 12, color: C.faint, align: "right" }); });
      var nt = N ? 4 : 5;
      for (var g = 0; g <= nt; g++) G.txt(ctx, Math.round(1 + (f.N - 1) * g / nt), P.x + P.w * g / nt, P.y + P.h + 14, { size: 12, color: C.faint, align: "center" });
      G.txt(ctx, "prompt number within the session", P.x + P.w / 2, P.y + P.h + 34, { size: 12, color: C.dim, align: "center" });
      ctx.save(); ctx.translate(N ? 12 : 22, P.y + P.h / 2); ctx.rotate(-Math.PI / 2);
      G.txt(ctx, N ? "chance a prompt is read" : "chance this prompt is really read", 0, 0, { size: 12, color: C.dim, align: "center" }); ctx.restore();

      /* sandboxed region */
      var xs = P.x + P.w * (f.N2 - 1) / Math.max(1, f.N - 1);
      if (f.N2 < f.N) {
        G.box(ctx, P.x, P.y, Math.max(0, xs - P.x), P.h, { fill: G.a(C.green, 0.1), r: 0 });
        G.line(ctx, xs, P.y, xs, P.y + P.h, { color: C.green, dash: [5, 4], lw: 1.6 });
        var lbl = "sandboxed session ends at " + f.N2, lw = G.measure(ctx, lbl, { size: 12, weight: 600 });
        var right = xs + 6 + lw <= P.x + P.w;
        G.txt(ctx, lbl, right ? xs + 6 : Math.max(P.x, xs - 6 - lw), P.y - 14, { size: 12, weight: 600, color: C.green });
      }
      var pts = [];
      for (var i = 1; i <= f.N; i++) pts.push([P.x + P.w * (i - 1) / Math.max(1, f.N - 1), P.y + P.h - P.h * f.curve(i)]);
      G.curve(ctx, pts, { color: C.amber, lw: 2.4 });
      G.line(ctx, P.x, P.y + P.h - P.h * f.base, P.x + P.w, P.y + P.h - P.h * f.base, { color: C.red, dash: [4, 4], lw: 1.6 });
      if (f.N2 < f.N) G.line(ctx, P.x, P.y + P.h - P.h * f.sand, P.x + P.w, P.y + P.h - P.h * f.sand, { color: C.green, dash: [4, 4], lw: 1.6 });

      /* legend */
      var leg = [["amber", "vigilance at each prompt", false], ["red", "average, no sandbox", true], ["green", "average, sandboxed", true]];
      leg.forEach(function (l, k) {
        var lx = N ? 14 : P.x + k * 175, ly = N ? P.y + P.h + 60 + k * 20 : P.y + P.h + 60;
        G.line(ctx, lx, ly, lx + 22, ly, { color: C[l[0]], lw: l[2] ? 1.6 : 2.4, dash: l[2] ? [4, 3] : null });
        G.txt(ctx, l[1], lx + 30, ly, { size: 12, color: C.dim });
      });

      /* readout */
      var B = N ? { x: 10, y: 372, w: 340, h: 134 } : { x: 614, y: 36, w: 266, h: 250 };
      G.box(ctx, B.x, B.y, B.w, B.h, { fill: C.panel, stroke: C.line, r: 5 });
      G.txt(ctx, "Expected supervision", B.x + 14, B.y + 20, { size: 12, weight: 600, color: C.faint });
      G.txt(ctx, "prompts shown", B.x + 14, B.y + 50, { size: 12.5, color: C.dim });
      G.txt(ctx, f.N2 < f.N ? f.N + "  →  " + f.N2 : String(f.N), B.x + B.w - 14, B.y + 50, { size: 14, weight: 600, color: C.ink, align: "right" });
      G.txt(ctx, "chance the bad one is caught", B.x + 14, B.y + 78, { size: 12.5, color: C.dim });
      if (f.N2 < f.N) {
        G.txt(ctx, (100 * f.base).toFixed(0) + "%", B.x + 14, B.y + 110, { size: 24, weight: 600, color: C.red });
        G.txt(ctx, "→", B.x + 86, B.y + 110, { size: 18, color: C.faint });
        G.txt(ctx, (100 * f.sand).toFixed(0) + "%", B.x + 116, B.y + 110, { size: 24, weight: 600, color: C.green });
      } else {
        G.txt(ctx, (100 * f.base).toFixed(0) + "%", B.x + 14, B.y + 110, { size: 24, weight: 600, color: C.red });
      }
      if (!N) {
        G.line(ctx, B.x + 14, B.y + 138, B.x + B.w - 14, B.y + 138, { color: C.line });
        drawLines(ctx, lines(ctx, "Removing prompts did not weaken oversight. It restored it: the dangerous action no longer arrives at prompt 180, when the reviewer is clicking through on muscle memory.", B.w - 28, { size: 12.5 }), B.x + 14, B.y + 160, 18, { size: 12.5, color: C.dim });
      }

      /* the failure mode this does not fix */
      var Nb = N ? { x: 10, y: 520, w: 340 } : { x: 20, y: 384, w: 860 };
      G.txt(ctx, "What this does not fix", Nb.x, Nb.y, { size: 12, weight: 600, color: C.amber });
      drawLines(ctx, lines(ctx, "When the malicious instruction arrives through the user, as a pasted prompt from a phishing email, there is nothing anomalous for a classifier to catch or for a reviewer to see. Only the environment holds.", Nb.w, { size: 13 }), Nb.x, Nb.y + 24, 19, { size: 13, color: C.ink });
    }
  });

  /* ============ containment ============ */
  var PATS = [
    { n: "Ephemeral container", p: "server-side code execution", col: "blue", rows: ["gVisor, server-side", "per-session filesystem", "no access to your machine", "blast radius: the container"], ceil: 0.3, s: 1 },
    { n: "Human-in-the-loop sandbox", p: "Claude Code", col: "amber", rows: ["Seatbelt / bubblewrap", "reads allowed", "writes inside the workspace", "network denied by default"], ceil: 0.72, s: 2 },
    { n: "Sealed VM", p: "desktop agent", col: "green", rows: ["platform hypervisor", "own kernel and filesystem", "only the mounted workspace", "credentials stay on the host"], ceil: 0.55, s: 3 }
  ];
  var F1 = { t: "The sandbox worked and the data left anyway",
    a: "A poisoned file in the workspace → the agent calls an approved API with an attacker's key → the proxy sees an allowed domain → the upload succeeds.",
    b: "An allowlist is not a destination filter. It is a capability grant.",
    c: "Fix: a proxy inside the boundary that passes only the session's own token." };
  var F2 = { t: "Everything before the trust dialog", a: "Project config in a freshly cloned repository was parsed at startup, before the “do you trust this folder?” prompt was shown." };
  var F3 = { t: "The pattern", a: "Hypervisors, syscall filters and gVisor held. The custom allowlist proxy did not." };

  mk({
    id: "fig-contain", w: 900, h: 548, nw: 360, nh: 972, dur: 2.6,
    aria: "Three containment patterns, an ephemeral container, a human-in-the-loop sandbox and a sealed VM, followed by two real failures in which the boundary held but something beside it broke.",
    stages: [
      { label: "Risk", caption: "Risk is likelihood times damage. Training pushes down the first term; only containment touches the second." },
      { label: "Ephemeral container", caption: "Server-side, a per-session filesystem, nothing of the user's machine in reach. Low ceiling, tiny blast radius." },
      { label: "Human-in-the-loop sandbox", caption: "The agent runs on your machine, reads freely, writes only inside the workspace and has no network by default." },
      { label: "Sealed VM", caption: "A VM with its own kernel. Credentials stay in the host keychain and never enter the guest." },
      { label: "Match the user", caption: "The choice is not about the model. It is about whether this user can evaluate what the agent is about to do." },
      { label: "Failure one", caption: "The egress allowlist passed traffic to an approved domain, and the data left through it." },
      { label: "Capability, not destination", caption: "Every function reachable at an allowed domain is inside the trust boundary." },
      { label: "Failure two", caption: "Config in a freshly cloned repository ran before the trust prompt was shown." },
      { label: "The lesson", caption: "The battle-tested primitives held; the custom pieces beside them broke." }
    ],
    draw: function (ctx, si, t) {
      var N = G.narrow;
      function av(k) { return G.av(si, t, k, 0.05, 0.6); }
      var cxm = N ? 180 : 450;

      /* risk equation */
      G.txt(ctx, "Risk  =  P(failure)  ×  damage(failure)", cxm, 20, { size: N ? 14 : 17, weight: 600, color: C.ink, align: "center" });
      ctx.save(); G.alpha(ctx, si === 0 ? G.easeOut(G.fade(t, 0.1, 0.6)) : 1);
      if (N) {
        G.txt(ctx, "↓ P: training, evals, classifiers", 20, 48, { size: 12.5, color: C.green });
        G.txt(ctx, "↓ damage: sandboxes, VMs, egress control", 20, 68, { size: 12.5, color: C.blue });
      } else {
        G.txt(ctx, "↓ training, evals, classifiers", 360, 50, { size: 13, color: C.green, align: "center" });
        G.txt(ctx, "↓ sandboxes, VMs, egress control", 610, 50, { size: 13, color: C.blue, align: "center" });
      }
      ctx.restore();

      /* the three patterns */
      PATS.forEach(function (P, k) {
        var a = av(P.s); if (a <= 0.001) return;
        var col = C[P.col];
        var b = N ? { x: 10, y: 92 + k * 128, w: 340, h: 118 } : { x: 20 + k * 293, y: 78, w: 274, h: 178 };
        ctx.save(); G.alpha(ctx, a);
        G.box(ctx, b.x, b.y, b.w, b.h, { fill: G.a(col, 0.08), stroke: col, lw: si === P.s ? 2 : 1.3, r: 5 });
        G.txt(ctx, P.n, b.x + 14, b.y + 18, { size: 13.5, weight: 600, color: col });
        G.txt(ctx, P.p, N ? b.x + b.w - 14 : b.x + 14, N ? b.y + 18 : b.y + 38, { size: 12, color: C.faint, align: N ? "right" : "left" });
        if (N) {
          drawLines(ctx, lines(ctx, P.rows.join(" · "), b.w - 28, { size: 12.5 }).slice(0, 3), b.x + 14, b.y + 42, 18, { size: 12.5, color: C.dim });
        } else {
          P.rows.forEach(function (r, i) { G.txt(ctx, r, b.x + 14, b.y + 64 + i * 21, { size: 12.5, color: C.dim }); });
        }
        var by = b.y + b.h - 18;
        G.txt(ctx, "ceiling", b.x + 14, by, { size: 12, color: C.faint });
        G.box(ctx, b.x + 70, by - 5, b.w - 84, 10, { fill: C.panel, stroke: C.line, r: 2 });
        G.box(ctx, b.x + 70, by - 5, (b.w - 84) * P.ceil, 10, { fill: col, r: 2 });
        ctx.restore();
      });

      /* match the user */
      var ma = av(4);
      if (ma > 0.001) {
        ctx.save(); G.alpha(ctx, ma);
        if (N) {
          G.txt(ctx, "Match isolation strength to the", cxm, 494, { size: 13.5, weight: 600, color: C.ink, align: "center" });
          G.txt(ctx, "user's capacity for oversight.", cxm, 514, { size: 13.5, weight: 600, color: C.ink, align: "center" });
        } else {
          G.txt(ctx, "Match isolation strength to the user's capacity for oversight.", cxm, 282, { size: 14.5, weight: 600, color: C.ink, align: "center" });
        }
        ctx.restore();
      }

      /* failure one */
      var f1 = av(5);
      if (f1 > 0.001) {
        var B = N ? { x: 10, y: 538, w: 340 } : { x: 20, y: 308, w: 860 };
        var tw = B.w - 28;
        var la = lines(ctx, F1.a, tw, { size: 12.5 }), lb = lines(ctx, F1.b, tw, { size: 12.5, weight: 600 }), lc = lines(ctx, F1.c, tw, { size: 12.5 });
        var lh = 18, h = 30 + (la.length + lb.length + lc.length) * lh + 14;
        ctx.save(); G.alpha(ctx, f1);
        G.box(ctx, B.x, B.y, B.w, h, { fill: G.a(C.red, 0.07), stroke: C.red, r: 5 });
        G.txt(ctx, F1.t, B.x + 14, B.y + 18, { size: 13, weight: 600, color: C.red });
        drawLines(ctx, la, B.x + 14, B.y + 42, lh, { size: 12.5, color: C.ink });
        ctx.restore();
        var f1b = av(6);
        if (f1b > 0.001) {
          ctx.save(); G.alpha(ctx, f1b);
          var yb = B.y + 42 + la.length * lh;
          drawLines(ctx, lb, B.x + 14, yb, lh, { size: 12.5, weight: 600, color: C.ink });
          drawLines(ctx, lc, B.x + 14, yb + lb.length * lh, lh, { size: 12.5, color: C.green });
          ctx.restore();
        }
      }

      /* failure two and the pattern */
      [[F2, 7, "amber"], [F3, 8, "green"]].forEach(function (q, k) {
        var a = av(q[1]); if (a <= 0.001) return;
        var B = N ? { x: 10, y: 752 + k * 110, w: 340, h: 100 } : { x: 20 + k * 440, y: 432, w: 420, h: 100 };
        var ls = lines(ctx, q[0].a, B.w - 28, { size: 12.5 });
        ctx.save(); G.alpha(ctx, a);
        G.box(ctx, B.x, B.y, B.w, B.h, { fill: G.a(C[q[2]], 0.07), stroke: C[q[2]], r: 5 });
        G.txt(ctx, q[0].t, B.x + 14, B.y + 18, { size: 13, weight: 600, color: C[q[2]] });
        drawLines(ctx, ls, B.x + 14, B.y + 42, 18, { size: 12.5, color: C.ink });
        ctx.restore();
      });
    }
  });
})();
