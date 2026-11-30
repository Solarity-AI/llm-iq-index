# Design

The binding reference for how the LLM IQ Leaderboard looks. `site.css` implements it for both pages (`index.html`, `model.html`). `tests/design.test.mjs` fails when the two drift apart.

## 1-minute summary

The look is an "observatory readout": a night-sky page, a large serif headline and mono labels like instrument readings.

| Part | Rule |
| --- | --- |
| Color | 1 accent (gold) for rank, links and focus. Violet means closed, mint means open weights. No other hues. |
| Type | Instrument Serif for headlines and scores, Manrope for reading, IBM Plex Mono for labels and numbers. |
| Sizes | At most 8 sizes on a page, all from the `--t-*` tokens. Nothing under 12 px. |
| Spacing | A 4 px scale. Hairlines are 1 px. |
| Targets | At least 24 px on desktop and 44 px on phones. |
| Themes | Dark by default; light follows the system setting. |

```mermaid
flowchart LR
  H[Header: eyebrow, H1, lede, meta] --> P[Top 3 podium] --> B[Tabs + search, count, first 20 rows, show more] --> C[20 collapsible model cards] --> M[Method] --> F[Footer]
```

## 5-minute summary

### Color tokens

| Token | Dark | Light | Use |
| --- | --- | --- | --- |
| `--bg` | `#0b0d14` | `#f6f4ee` | Page background, top of the gradient |
| `--bg2` | `#11141e` | `#ece8de` | Page background, bottom of the gradient |
| `--surface` | `rgba(255,255,255,.035)` | `rgba(255,255,255,.7)` | Panels, cards, table, chips |
| `--fg` | `#ecebe6` | `#16171d` | Text, the selected tab |
| `--muted` | `#9a9cab` | `#5d5f6b` | Secondary text, labels |
| `--line` | `rgba(255,255,255,.08)` | `rgba(20,20,30,.1)` | Borders and row rules |
| `--gold` | `#d8bf86` | `#6f5420` | The accent: links, ranks, focus ring, the model page score |
| `--gold2` | `#a8894e` | `#b8975a` | Reserved second gold |
| `--closed` | `#a99bff` | `#5a45d6` | Closed models: dots and bars |
| `--open` | `#5fdcb6` | `#0d8a68` | Open-weight models: dots and bars |
| `--track` | `rgba(255,255,255,.07)` | `rgba(20,20,30,.08)` | Empty part of a score bar |
| `--glow` | `rgba(216,191,134,.14)` | `rgba(168,137,78,.16)` | The gold glow at the top of the page |

### Type tokens

| Token | Value | Use |
| --- | --- | --- |
| `--t-label` | `.75rem` | 12 px mono labels, column heads, chips, captions |
| `--t-meta` | `.875rem` | 14 px (15 px on phones) meta lines, table numbers, links in tables, footer, code |
| `--t-body` | `1rem` | 16 px body text, search |
| `--t-lede` | `1.125rem` | 18 px lede under a headline |
| `--t-num` | `1.625rem` | 26 px IQ in a table row, the total of a calculation |
| `--t-title` | `clamp(1.75rem,1.2rem + 1.5vw,2.25rem)` | 28–36 px section headings on a model page |
| `--t-section` | `clamp(2rem,1.2rem + 2.2vw,2.75rem)` | 32–44 px section headings on the board, the IQ on a model card |
| `--t-score` | `clamp(3rem,7vw,4.5rem)` | 48–72 px podium scores |
| `--t-big` | `clamp(4rem,10vw,6rem)` | 64–96 px the score on a model page |
| `--t-page` | `clamp(2.5rem,7vw,5rem)` | 40–80 px the model name on a model page |
| `--t-hero` | `clamp(3rem,9vw,6.5rem)` | 48–104 px the board's H1 |

Fonts: `--display` Instrument Serif, `--body` Manrope, `--mono` IBM Plex Mono, all self-hosted (`fonts.css`).

Line height: 1.6 for reading text and 1.5 for labels. Headlines use 1.02, and scores use 1.

### Spacing and shape

| Use | Value |
| --- | --- |
| Between page sections | 72 px (48 px on phones) |
| Inside a section | 24 px |
| Panels: podium, model page score panel | 24 px padding |
| Not-found panel | 32 px padding (24 px on phones) |
| Model cards | 20 px padding, 16 px gap |
| Table cells | 12 px, with 16 px beside the model name |
| Radius | 18 px panels, table and the calculation ledger, 16 px cards, 12 px the formula, 6 px the `tested` chip, 4 px `est.` and `tag`, 2 px bars, 999 px pills |

### Layout

1. Width is 1240 px on the laptop and grows to 72% of the screen, up to 1680 px, on the monitor. Prose keeps a readable measure: the method list is capped at 64ch and the lede at 62ch.
2. Board: a header, then the top-3 podium in 3 columns (stacked on phones). The table comes next, with tabs and search in 1 toolbar row (full width on phones), then the count row ("20 of 60 entries"; on phones the sort menu sits at its right). The table shows its first 20 rows, with "Show 20 more" and "Show all" under it. Model cards follow, highest IQ first, in 4 columns on the laptop and 5 on the monitor, then the method in 2 columns and the footer.
   Each model card is 1 native `<details>`, closed by default. Closed (its `<summary>`, which holds no link or button): the overall rank ("No. 1" to "No. 20", as on the podium), the name, company · release · size, the best IQ, 1 key line (best mode · benchmark · number of modes), the best mode's score bar and a gold "Every mode and the math" cue. Open: every mode's IQ and bar, the math, the "Open the page for …" link and "Show in leaderboard"; the cue says "Show less". The open card's border turns gold. `index.html#card-<slug>` opens that card. Cards in a row align at the top, so opening one leaves the others as they are.
3. Model page: a back link, the name, a meta line (company, the kind dot and kind, release, modes), and a score panel (score, mode pills with the scale bar, and facts). From 1100 px, the numbered calculation and the every-mode table sit side by side. Evidence follows in 3 columns, then previous and next.
4. Model not found: a panel with the reason (ending in up to 3 "Did you mean" links in the running text when the address is close to a model name), a gold "Open the leaderboard" button, then every model in 1 ranked list. An address that nearly matches exactly 1 model (another case, spaces or punctuation, the Artificial Analysis slug, a date or version suffix added, or only the start of its name with the version, size or variant missing, as in "qwen" or "deepseek-v4-1") opens that model's page instead, and the address is corrected to its slug. With no model in the address, the page is "Pick a model": the same panel with a 1-line lede and the same ranked list. The list is every model, highest best IQ first, 1 row each, the whole row 1 link: rank (the top 3 in gold), kind dot and name, company, IQ, each row 44 px or taller with a hairline under it; on phones the company sits under the name. From 1100 px it runs down 2 columns (1 to 10, then 11 to 20).
5. There is 1 phone breakpoint, `max-width: 720px`. The views checked are the laptop (1536×960), the monitor (2560×1440) and the phone (360×780).

### Components

- **Eyebrow**: 12 px gold mono caps, tracked, above a headline. It is the readout signature, so use it only to label a section.
- **Chips**: `tested`, `est.` and `tag` are 12 px lowercase mono. `tested` is a button with a 24 px ring.
- **Score bar**: 4 px tall. The fill is the kind color and the empty part is `--track`. It spans IQ 100 to 145.
- **Calculation ledger**: numbered gold badges on a rail inside 1 panel, with the gold-ringed total below.
- **Count**: 14 px mono muted, the shown number in `--fg` bold. It is the board's live status line.
- **Show more**: 2 pill buttons on `--surface` with a `--line` border, centered under the table; the border turns gold on hover.
- **Kind dot**: an 8 px dot in the kind colour before a model's name or kind, everywhere a model is named (podium, table, Pick a model list, model page meta line). It keeps the kind colour on a page whose score bar is a sliver (an IQ near 100).
- **Kind tag**: an `open` chip (the `tag` shape, solid border in the open color) after the mode on the Overall tab, so the kind does not rest on dot color alone. The Closed and Open weights tabs already name the kind and show no tag.
- **Phone sort menu**: a native select pill (44 px) in the count row, phones only; desktop sorts by the column heads. The sorted-by value then shows after the mode in each row.
- **Separators**: "·" separates meta items. This is part of the readout style.
- **Drawn symbols**: the self-hosted fonts have no ←, →, ↗ or ◆ glyph, so a typed one falls back to a system font.
  `site.css` draws them in the text colour instead: 1 arrow shape (`--arrow`, 1 em) on the back link, before and after
  the previous and next links, turned down after a model card's cue (up when the card is open), between a working and its rounded IQ ("rounds to"), and turned up-right after a link
  that opens a source in a new tab (`ext`); a diamond (`tmark`) marks a mode TrackingAI tested. The text beside each,
  or a screen-reader label, says what it means. An `ext` link says "opens in a new tab" in its `aria-label`, not in
  hidden text, so its 12 px source line stays under the design lint's 80-character paragraph limit.

### Voice

Plain and exact. Numbers come with their source. Scores are IQ-style estimates, not psychometric IQ, and the page says so. Artificial Analysis attribution stays visible.

## Agent spec

Everything an agent needs to change the look without breaking it.

### Files

- `site.css`: all styles for both pages. Tokens are in `:root`. The light theme is in 2 blocks with the same values: `@media (prefers-color-scheme:light) :root:not([data-theme="dark"])` and `:root[data-theme="light"]`.
- `index.html`, `model.html`: markup. Use no inline `style` attributes except the computed bar widths that `app.js` and `model.js` write.
- `app.js` (board), `model.js` (model page), `render.js` (shared blocks). `tests/data.test.mjs` pins some of their markup: exactly 3 `href="${modelHref(` in `app.js`, plus the calculation and evidence strings.
- Run `npm run build` after any change to `site.css`, `*.js` or the HTML, then commit the restamped `index.html`, `model.html` and `data.js`.

### Rules

1. A font size is always a `--t-*` token, in `font-size` or the `font` shorthand. Add a token only when no existing one fits. Add it to the table above too: the test compares the table with `site.css`.
2. No token goes under `.75rem` (12 px). A page uses at most 8 sizes.
3. Padding, margins and gaps use 0, 1 px, even values up to 16 px, or multiples of 4 px.
4. A new color token goes in all 3 theme blocks and in the color table above. Never use pink or magenta.
5. Every link or button outside running text is at least 24 px tall on desktop and 44×44 px on phones. Grow it with padding and an equal negative margin, which leaves the layout unchanged. For a chip, use a transparent border with `background-clip:padding-box` and an inset ring.
6. Keep CSP-safe: no `@import`, no external URLs, no new asset files. The deploy list in `.github/workflows/site.yml` is fixed.
7. No keyboard shortcuts, no new modes or settings, no tracking.
8. Type only characters inside the fonts' `unicode-range` in `fonts.css`; draw any other symbol in CSS (Drawn
   symbols), with no image file or URL. `tests/design.test.mjs` checks the pages, the templates and `data.js`.

### Checks

- `npm run check`: build, all tests (including `tests/design.test.mjs`) and the committed-output check.
- Before and after screenshots at the 3 views, in dark and light. Pages: `index.html`, `model.html?m=claude-opus-5-5` (tested), `model.html?m=kimi-k3-1-pro` (untested) and `model.html?m=nope` (not found).
- The design lint from the `top10-design` skill must show 0 failed rules on those pages. Kept tells: eyebrow labels and "·" meta (the readout identity), and repeated model cards (1 card per model by design).
