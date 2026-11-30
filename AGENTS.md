# Rules for AI agents

Verify: `npm run check` (build, `node --test`, and a check that the generated `data.js`, `index.html` and `model.html`
are committed). CI runs it on every pull request that changes a file other than `*.md` or `LICENSE`; a pull request
that changes only those gets no CI run, so after editing `DESIGN.md` (its token tables are tested) run `npm run check`
yourself.

LLM IQ Leaderboard: a static site with 1 IQ-style number for the 10 strongest closed and 10 strongest open-weight language
models, per thinking mode. Live at https://solarity-ai.github.io/llm-iq-leaderboard/. Design: `DESIGN.md`. Sister sites:
`Solarity-AI/llm-karen-leaderboard`, `Solarity-AI/llm-woke-leaderboard`.

## Commands

- `npm run check`: the verify command above, from the repo root. Node 22 or later (`.nvmrc`); no dependencies to
  install. A passing run prints about 4 KB, so read it as is. It exits 1 while `data.js`, `index.html` or `model.html`
  has unstaged changes: after `npm run build`, `git add` the regenerated files, then run it again.
- `npm test`: the tests alone (`node --test tests/*.test.mjs`, offline). 1 file: `node --test tests/scoring.test.mjs`.
  1 test by name: `node --test --test-name-pattern="podium" tests/scoring.test.mjs`.
- `npm run build`: regenerates `data.js` from `data/models.json` (with a unique page slug per model) and stamps asset
  versions in `index.html` and `model.html`.
- `npm start`: serves the site at http://localhost:8080 (`PORT=<port> npm start` to change it).

## Layout and data flow

`data/models.json` (refreshed + curated data) → `scripts/pick.mjs` (the 10 strongest of each kind by best Artificial
Analysis index; `pending` models are never shown) → `scripts/build.mjs` → `data.js` (GENERATED) → `render.js` (shared
helpers, calculation and evidence blocks) → `app.js` renders the board in `index.html`, and `model.js` renders one
model's page in `model.html?m=<slug>&mode=<mode>`. Both pages share `site.css`. `scripts/update-from-aa.mjs` merges
Artificial Analysis scores into `data/models.json`; models it cannot classify are held back as `pending`.

| Path | What it holds |
| --- | --- |
| `index.html`, `app.js` | the board: podium, tabs, search, sortable table (first 20 rows, "Show 20 more"), collapsible model cards (`#card-<slug>` opens 1), method |
| `model.html`, `model.js` | 1 model's page: each mode's IQ calculation and evidence; an address that nearly matches 1 model (case, punctuation, a date or version suffix added, or only the start of its name, as in `qwen` or `deepseek-v4-1`) opens it; an unknown slug shows "Model not found" with up to 3 "Did you mean" links; no slug shows "Pick a model"; both list every model in 1 ranked list |
| `render.js` | helpers both pages share: `esc`, `modelHref`, `math` (HTML; `mathText` for a tooltip), `extLink` (a source link that opens in a new tab), `calcBlock`, `evidence` |
| `site.css`, `fonts.css`, `fonts/` | all styles (tokens from `DESIGN.md`); self-hosted fonts |
| `data/models.json` | the 20 models: modes and scores from the refresh; `params`, `trackingai`, `aaNames` curated by hand |
| `data.js` | GENERATED, ~5 KB; page slugs are the last item of each `META` entry |
| `scripts/` | build, pick, serve, update-from-aa; `og-template.html` is the share image source |
| `og.png` | share image: a 1200×630 headless Chrome screenshot of `scripts/og-template.html` |
| `robots.txt`, `sitemap.xml` | hand-written; the sitemap lists only the board |
| `.github/` | `ci.yml` (pull request check), `site.yml` (refresh and deploy), issue form, PR template |

The board keeps its state in the address: `?kind=closed|open&q=<text>&sort=iq|aa|rel|params&dir=asc|desc` (old
`#open` and `#closed` links still work). A model page reads that state from the board address it was opened from and
carries it on its previous, next and mode links, so its back link returns to the same board view.

The IQ formula (`100 + 0.6 × index`, averaged with the TrackingAI offline IQ when that exact mode was tested) is in
`iqFor` in `scripts/build.mjs`, shown step by step by `math` and `calcBlock` in `render.js`, and written out in the
`index.html` method section, `README.md` and `tests/scoring.test.mjs`. Change it only when the owner asks, and then in
all 5 places together.

## Tests

`tests/*.test.mjs` (`node:test`, no browser) run offline:

| File | Covers |
| --- | --- |
| `scoring` | the formula, ranking, podium, leaderboard sizes (reads the built `data.js`) |
| `data` | the built `data.js` (exactly 20 models, each with `META`), and `render.js` on the real data: slugs, links, every calculation and evidence item |
| `board` | `app.js` on a stand-in DOM: the first 20 rows with "show more", the visible count, tab, search and sort kept in the address, card order, collapsible cards and `#card-<slug>` |
| `model` | `model.js` on a stand-in DOM: the back link keeps the board view across previous, next and mode links; near addresses that open 1 model; "Did you mean" on a not-found page; the ranked list of every model; the kind dot on every model page |
| `design` | `site.css` against `DESIGN.md`: type tokens, nothing under 12 px, the 4 px scale, color and type tables; every character the pages, templates and `data.js` show is inside the fonts' `unicode-range` (arrows and ◆ are drawn in CSS) |
| `privacy` | no third-party loads in `index.html`, `model.html`, `fonts.css`, `site.css`; the deployed-file list in `site.yml` |
| `security` | a Content-Security-Policy without inline script and a referrer policy on both pages |
| `serve` | `npm start`'s server (`scripts/serve.mjs`): a malformed address gets 400 and the server keeps running; content types |
| `update`, `reliability` | `scripts/update-from-aa.mjs` with stubbed fetches (no network, no key); the page's load-failure message |

`tests/helpers.mjs` loads `data.js` (and `render.js`) in a `node:vm` sandbox, as the browser does.

## Changing a page

1. Read `DESIGN.md` first; it is binding.
2. Edit `app.js`, `model.js`, `render.js`, `site.css` or the HTML. Add no new site file: the deploy list in
   `.github/workflows/site.yml` is fixed and `tests/privacy.test.mjs` checks it.
3. Add or update a test in the file that covers the part (Tests); run it alone (Commands).
4. `npm run build`, `git add` the regenerated files, then `npm run check`.
5. Look at it: `PORT=<port> npm start`, then `index.html`, `model.html?m=claude-opus-5-5` (TrackingAI-tested),
   `model.html?m=kimi-k3-1-pro` (untested) and `model.html?m=nope` (not found) at 360×780, 1536×960 and 2560×1440.
   The design lint `DESIGN.md` names comes from the owner's `top10-design` skill, not this repo.

## Rules

- Never hand-edit `data.js` or the version stamps in `index.html` and `model.html`: edit `data/models.json` or the
  scripts, then run `npm run build` and commit the regenerated files.
- Do not run `npm run update` and never read or print `AA_API_KEY`: the refresh runs only in the `Site` workflow.
- The `Site` workflow (refresh, land the data on `main` through a pull request it opens and merges, deploy to GitHub
  Pages) runs only on demand; do not dispatch it.
- A "New models need open/closed classification" issue is fixed by a rule in `NAME_RULES` or `CREATOR_TYPE` in
  `scripts/update-from-aa.mjs` (with a test in `tests/update.test.mjs`), or the model's `type` in `data/models.json`.
- Artificial Analysis attribution stays on the page (their API terms).
- Visual changes follow `DESIGN.md` (color and type tokens, the 4 px spacing scale, layout, components);
  `tests/design.test.mjs` checks `site.css` against it.
- Keep fonts and scripts self-hosted and the Content-Security-Policy free of inline script (tests enforce both).
- No npm dependencies: Node built-ins only, in the site, the scripts and the tests.

## Shipping

- 1 issue per piece of work (`.github/ISSUE_TEMPLATE/task.yml`; the title starts with a verb), then a branch
  `feat/<issue>-<slug>` or `fix/<issue>-<slug>`.
- Commit subjects: a short plain sentence ending in `(#<issue>)` (older ones start `feat:` or `fix:`); the pull request
  follows `.github/pull_request_template.md` (what changed, `Fixes #<issue>`, the `npm run check` result).
- Squash merge once CI is green.
