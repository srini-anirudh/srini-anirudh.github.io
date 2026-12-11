# Blog refactor playbook

How every existing post is converted to the site's current reading style. The reference implementation is
`blogs/why-neural-networks-need-nonlinearity/index.html` (with `assets/css/blog-premium.css`). Read that file
end to end before converting any post, and copy its markup patterns rather than inventing new ones.

## 1. Writing

1. **Flowing explanation, not Q&A.** Write like Distill: "we" as the default voice, "let's" for pivots, an
   occasional "you". Ask a question only now and then, to motivate the next step, and answer it within a few
   sentences. Never question-shaped headings. Never a question per paragraph ("then it is a question bank,
   not a blog").
2. **Formal section titles.** Short descriptive noun phrases in sentence case ("Saturating activations and
   vanishing gradients"). No questions, puns or clever titles. h3 sub-headings follow the same rule.
3. **Simple English, first principles.** Short sentences, one idea each. Paragraphs of 1-3 sentences. Define
   every term the first time it appears. A tiny worked example before the general rule. Introduce notation in
   prose before a display equation, end the lead-in with a colon, explain symbols right after. A bold
   "Key idea:" lead-in is allowed for the one central result of a section. No "respectively", "etc.", hype,
   exclamation marks, emoji or em-dash chains.
4. **Short main text, complete coverage.** The main reading path (outside deep dives) is about 50-60% of the
   current word count. Every concept, number, citation link, table and equation stays somewhere. Dense
   material goes into collapsible deep dives: derivations, full tables, model lists, long histories, edge
   cases. Typically 1-2 per section, never more than 3. The main text must make sense without opening them.
5. **Post structure.** A short opening paragraph (the lede) that poses the central question in prose, then the
   plain Contents list, then the sections. Each section ends with a "Key learnings" list of 2-3 one-sentence
   bullets. The last content section ends with a short summary and a pointer to the next post.
6. **Accuracy.** Never invent numbers, papers or results. Check facts against the current post and its cited
   sources. Any number you derive yourself goes inside a deep dive and must be listed in your report.

## 2. Animations

1. **Theme-aware.** Light by default, dark only when `html.dark-mode` is set, and they must re-theme live when
   the site toggle is clicked. Copy the reference post's approach: `--fx-*` custom properties on `:root`
   (light) and `html.dark-mode body` (dark); the palette object `C` holds `var(--fx-...)` strings; the `S()`
   helper and the `P()` helper route fill/stroke/stop-color through `element.style` (SVG attributes do not
   resolve CSS variables); canvases read the resolved colours each frame; a MutationObserver on the class of
   `<html>`/`<body>` re-renders every figure. No hard-coded colours anywhere in figure code.
2. **On the page, unboxed.** `blog-premium.css` already removes figure boxes; do not add panels, borders or
   dark backgrounds inside the figure. Figure text uses the site fonts: `"Geist, sans-serif"` and `"Geist Mono, monospace"`
   (SVG attributes and canvas `ctx.font`), never "Bricolage Grotesque", "Newsreader" or "IBM Plex Mono".
3. **Everything inside the frame.** Nothing pans, slides or fades in from beyond the edges. No text overlap,
   no collisions with titles or legends, no clipped labels at any stage. If a figure cannot satisfy this,
   redesign it (see the reference post's Fig 09 for an example of replacing a panning timeline).
4. **Every step lands on a complete frame.** The `Reel` engine calls `draw(i, u)` with `u = 0` when the reader
   steps or pauses, so each stage must be fully drawn at `u = 0`. Put transitions at the end of a stage
   (`u` from about 0.7 to 1), not the start.
5. **Readable on phones.** At 390px wide no figure text may render below about 11px. If it would, build a
   narrow layout (decide in `build()` from `host.clientWidth`).
6. **Match the text.** Captions: what the reader is looking at, then what to notice. If the prose changed what a
   figure should show, change the figure.
7. **Controls and accessibility.** Keep Previous / Play / Next, speed buttons and the step counter (the
   premium CSS restyles them). Respect `prefers-reduced-motion`. No console errors.

## 3. Page skeleton (copy the reference post)

- `<body class="blog-article ... premium">`, and link `../../assets/css/blog-premium.css?v=6` immediately after
  the inline `</style>`. Load `assets/js/blogs.js` with the same version string as the reference post.
- **Header:** eyebrow = series link + "Part N of M" (take N and M from the post's series navigator, then delete
  the `ml-series-nav` block); title; one-sentence subtitle (no em dash); the `article-meta-band` exactly as in
  the reference (date, read time, Share; byline with "Updated <today>"; the empty `data-view-switcher-slot`
  that receives the flashcards and Run-the-code pills). Delete the tag chips (`article-taxonomy`) and the old
  `article-meta-bar`. Keep the first-online date only in JSON-LD (`dateCreated`).
- **Read time:** words in the main text outside deep dives, figures, tables and nav, divided by 230, rounded.
- **Contents:** the plain `.toc` list with the formal titles (keep `toc-num`, `toc-tag`, hrefs). Remove any
  count tags such as "58 papers".
- **References:** in the reading path, one paragraph naming about five papers to start with (each linked, each
  with a few words on why), then the "Browse the full reading list" button that opens the `dialog.reading-list`
  (all references grouped by topic, topic blurbs kept). Never show counts of papers or references. Copy the
  dialog's small inline script. Use `<p class="rl-topic">`/`<p class="rl-title">` inside the dialog, not
  h2/h3, so the dialog stays out of the article outline.
- **Citation:** the `article-citation cite-quiet` block (heading, reference line, Copy BibTeX, Show BibTeX).
  Update the BibTeX note to the new modified date.
- **Continue reading:** the `related-articles related-quiet` rows. First row is "Next in the series" when the
  post has a next post.
- Delete the `article-footer` block above the site footer.
- **Dates:** set `dateModified` in JSON-LD, the "Updated" date in the band and the BibTeX note to the day you
  publish.
- No vertical accent bars anywhere (no `border-left` stripes on callouts, equations, quotes or cards).

## 4. Preview images

Regenerate the previews from one of the post's own figures with the shared capture script
(`preview.py <repo> <slug> '<figure selector>' <max frames>`). It writes a light pair (`preview.png`,
`preview.gif`) and a dark pair (`preview-dark.png`, `preview-dark.gif`). On the blogs index, the card image gets
the `data-theme-previews` attribute so it follows the site theme, and the card's summary, updated date and read
time are refreshed. Pick the figure that best represents the post, with at least three visually distinct stages.

## 5. Verification before handing back

- Screenshots at 1366px and 390px, light and dark: header, a deep dive open, the references dialog, the end of
  the post. Contact sheet of every stage of every figure in light and dark.
- `document.documentElement.scrollWidth - innerWidth == 0`, no page errors, no console errors.
- Every `href` and every `id` from the original post still exists (except the intentionally removed blocks
  above); HTML tags balanced.
- Do not edit shared files (`assets/`, `blogs/index.html`, other posts). Do not commit or push. Report what you
  changed, any number you derived, any fact you were unsure of, and anything in shared files that needs a fix.
