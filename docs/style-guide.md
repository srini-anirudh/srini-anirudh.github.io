# Website Style Guide

This guide keeps the portfolio and blog collection visually consistent. The live source of truth remains the shared CSS in `assets/css/`.

## Site-wide theme

The portfolio pages and the blog index share one calm system (datalab-inspired): a cool off-white page, near-black ink, hairline rules, nearly square corners and one ultramarine accent used sparingly (link hover, primary-button hover, focus rings, the active nav underline). No orange, no grid paper, no particle network, no shadows, no tinted panels and no vertical accent bars anywhere.

Tokens live in `assets/css/stylesheet.css` (`--s-*`, `--font-sans`, `--font-mono`); component rules live in `assets/css/site-theme.css`, linked last on every portfolio page and on `blogs/index.html`. The legacy names (`--blue`, `--orange`, `--surface-strong`, ...) remain as neutral aliases.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--s-page` | `#f9fafd` | `#0e1014` | Page and card background |
| `--s-fill` / `--s-fill-2` | `#f1f3f8` / `#e9ebf0` | `#15181d` / `#1c2026` | Inner tiles, meters |
| `--s-hairline` / `--s-hairline-dark` | `#ced1d6` / `#b4b7be` | `#2a2f37` / `#3d434d` | Borders; hover border |
| `--s-ink` | `#0f1217` | `#eef0f4` | Headings, primary text, primary button |
| `--s-ink-soft` | `#3a3d44` | `#c2c7cf` | Body copy |
| `--s-muted` / `--s-faint` | `#595e66` / `#9a9fa7` | `#969ca6` / `#6b717b` | Labels, metadata |
| `--s-accent` | `#002baf` | `#8ea6ff` | Hover, focus, active nav only |

### Site-wide typography

- Geist for headings and body, Geist Mono for small labels. Both load from Google Fonts.
- Headings are regular weight (400) with tight tracking: page titles `clamp(3rem, 2.2rem + 3.2vw, 5.5rem)` at about -0.04em, section headings `clamp(2rem, 1.6rem + 1.6vw, 3rem)` at -0.02em, card titles 500 weight at -0.005em.
- Kickers, eyebrows and metadata: Geist Mono, about 0.72rem, uppercase, 0.14em tracking, grey.
- Cards: 1px hairline border, 3px radius, no shadow; hover darkens the border only. Buttons and chips: 2px radius; primary is ink with page-coloured text and turns accent on hover; secondary is page background with a hairline border.
- Links in prose: ink with a hairline underline; hover to the accent.
- Motion: 0.12–0.24s with `cubic-bezier(.25, 1, .5, 1)`.

Blog articles keep their own inline figure styling and body face; the shared shell (navbar, footer, page background, side contents, Continue reading) follows the system above. `assets/css/blog-premium.css` (opt in with `body.premium`) applies the full system to an article.

### Header and footer

- Every page must expose Home, Research, Blogs, Projects, About, and Resume in that order in the main navigation.
- Center only the main page title and its introductory copy. Keep News, About body copy, Research/Projects cards, and long-form blog article prose left aligned for comfortable reading.
- Use the home page identity, spacing and link order throughout; the active nav link gets a 1px accent underline.
- Every page footer must include the owner name plus Email, GitHub, LinkedIn, X, and Resume links.
- Keep each blog article footer to one quiet line: `Anirudh Srinivasan · [ARTICLE TITLE]`. Put no implementation notes, animation instructions, or source disclaimers there.
- Keep navigation available on narrow screens and make the link row horizontally scrollable when needed.

## Blog-specific components

Blogs use the same site-wide palette. Why Neural Networks Need Nonlinearity is the canonical reference for article organization, editorial rhythm, table of contents, and grouped references; the normalization article remains the reference for dark technical instrument panels.

| Token | Value | Use |
| --- | --- | --- |
| Paper | `#e4e2dc` | Article background |
| Soft paper | `#efede9` | Secondary surfaces |
| Bright paper | `#f7f6f3` | Cards and notes |
| Ink | `#14171a` | Headings and primary copy |
| Soft ink | `#474e53` | Introductions and metadata |
| Muted ink | `#7b8388` | Labels and secondary title text |
| Rule | `#cac6bd` | Borders and dividers |
| Blue | `#0b5ea8` | Tags and links |
| Orange | `#d66f00` | Category labels and active states |
| Instrument panel | `#0f1317` | Interactive figures and charts |

### Blog typography

- Display headings: Bricolage Grotesque, bold and tightly tracked.
- Article prose: Newsreader, approximately 18–19px with a 1.65–1.7 line height.
- Labels, tags, controls, captions, and metadata: IBM Plex Mono.
- Prose should stay at or below `70ch`; visual panels may use the full article width.

### Required article header

Every article must include, in this order:

1. Shared main navigation (`.navbar`, using the same markup as the home page).
2. Field-guide/category eyebrow.
3. Article title and short subtitle.
4. Tags using `.article-taxonomy`.
5. Author, publication date, estimated reading time, and `.article-share`.

Use `assets/css/blog-shell.css` for the shared shell and `assets/js/blogs.js` for native sharing with clipboard fallback.

### Layout and components

- Keep the shared main navigation visible with `position: fixed`.
- Use thin square rules and 2px–8px corner radii; avoid heavily rounded editorial cards.
- Use dark instrument panels for interactive figures, diagrams, and dense technical readouts.
- Use paper cards for summaries, references, and non-interactive content.
- Citation buttons copy BibTeX on click and expose the same entry as a hover/focus preview using `data-bibtex-key`.
- Tags are short nouns or noun phrases; aim for three per post.
- Provide descriptive headings and captions for every major interactive figure.
- Place a clearly labelled table of contents after the article mast/lede. Use the Activation Atlas treatment: a bordered paper panel, numbered entries, concise section labels, and a one-column mobile layout.
- The shared blog shell derives a Distill-inspired side contents rail from that inline table of contents after the inline TOC has scrolled past. At desktop widths of 1440px and above, the rail occupies one fixed 200px column at the left with a 32px gap; the shared shell contains wide tables, figures, and interactive panels inside the article canvas to its right. Do not add article-specific fixed TOC rails or viewport-centred exceptions to this contract. At narrower widths the rail stays hidden and the inline TOC remains available.
- Keep section anchors stable and offset them from the fixed navigation so TOC links never hide a heading.
- Make `References` the final article section. Group references by topic rather than chronology, add a short description where useful, and make every title a direct link to the primary paper, proceedings page, report, or repository.
- After `</main>`, add the shared `article-citation` block with a human-readable blog-post citation, canonical clickable URL, static `@misc` BibTeX, Copy BibTeX control, publication date, and last-modified date. This keeps References as the final article section while still putting citation guidance at the end of the post.
- Do not repeat the main navigation, article metadata/share logic, or site footer inside article-specific CSS or JavaScript. Use the shared shell and reserve inline code for the article’s figures and interactions.

### Responsive and accessible behavior

- Navigation may scroll horizontally on narrow screens but must remain available.
- Tables and wide figures need their own horizontal overflow container.
- Controls require keyboard focus styles and semantic buttons.
- Images and figures need useful alternative text or an adjacent text explanation.
- Honor `prefers-reduced-motion` and never make animation necessary to understand a figure.
- Maintain visible focus, sufficient contrast, and touch targets around 40px where practical.

### Search and AI discovery

- Give every published page one descriptive `<title>`, one meta description, and one absolute canonical URL. Creative display titles can stay in the article; the browser title should also name the subject people search for.
- Include complete Open Graph and Twitter card fields using the static `preview.png`, plus `article:published_time` and `article:modified_time` on posts.
- Add a static `BlogPosting` JSON-LD block to every article. Keep its headline, description, canonical URL, image, dates, keywords, and author consistent with the visible page; connect the author to `about.html#person`.
- Preserve exactly one descriptive `<h1>`, a logical heading hierarchy, useful image alt text, captions, server-rendered explanatory prose, and direct primary-source links. These benefit conventional search and AI answer systems alike.
- Link each article to a few genuinely related posts before References. Avoid generic or unrelated link lists.
- Keep `robots.txt`, `sitemap.xml`, and `feed.xml` synchronized with the canonical page set. Do not add redirect aliases, templates, or other `noindex` pages to the sitemap or feed.
- Permit search crawlers deliberately. The current policy allows ordinary crawlers, OAI-SearchBot, and GPTBot while excluding `/docs/`; revise that policy explicitly if future preferences change.
- Do not add speculative AI-only files or markup. Accurate crawlable content, authorship, dates, citations, structured data, and internal links are the source of truth.

## Publishing a blog post

Research and write the article by `docs/blog-writing-guide.md` first: deep literature survey, first-principles flow, comparison tables, short simple sentences, and no correspondence puzzles such as "respectively".

1. Create `blogs/descriptive-slug/` and copy `docs/blog-template.html` to `blogs/descriptive-slug/index.html`.
2. Remove the template-only `noindex` meta tag and replace every bracketed placeholder, including canonical slug, descriptive search title, description, JSON-LD fields, tags, dates, and reading time.
3. Write the article inside `<main class="article-content">`.
4. Finish the article with grouped, fully clickable References, and include References as the last TOC entry.
5. Add a short related-reading block immediately before References.
6. Save the preview pair as `blogs/descriptive-slug/preview.gif` and `blogs/descriptive-slug/preview.png`, then add a chronological card to `blogs/index.html` with matching metadata and `data-blog-categories`. Use the PNG as the initial image and put the GIF URL in `data-animated-src` so it loads only on interaction.
7. Add the canonical URL to `sitemap.xml`, `feed.xml`, and the IndexNow workflow URL list.
8. Test the article at desktop and mobile widths, including metadata, heading order, the TOC, related and reference links, Share button, animation controls, and every main-navigation link.
9. Run `git diff --check` and validate the JSON-LD, sitemap, feed, and local links before committing.

### Blog-index archive

- Treat the index as an editorial magazine: one featured newest post followed by compact chronological rows.
- Assign every card one or more stable filter keys using `data-blog-categories`; the visible category labels and filter buttons must match those keys.
- Display both the original publication date and the last-modified date on the index and inside the article. Use semantic `<time datetime="YYYY-MM-DD">` markup and matching `article:published_time` / `article:modified_time` metadata.
- Keep publication dates stable after publishing. Updating an article changes only its last-modified date. One deliberate exception: the Vision-language models series (posts 04 to 20), the Coding tutorials and the research posts carry editorial dates arranged on a learning-roadmap timeline, decided on 2026-11-07, so each post sits next to the theory it builds on. Keep those dates as arranged, and show the real date beside them: every post carries a visible "First online" date (the date of its first commit in this repository) and a matching `dateCreated` in its structured data.
- For a named series, keep its cards contiguous and number every entry visibly within the card label; do not add a separate full-width series banner to the index. Add a stable category filter and repeat a compact linked previous/next navigator after each article mast.
- Connect series members in structured data with one stable `CreativeWorkSeries` `@id`; each member remains a `BlogPosting` and part of the main blog as well.
