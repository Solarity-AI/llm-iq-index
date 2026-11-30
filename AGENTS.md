# Rules for AI agents

Verify: `npm run check` (build, `node --test`, and a check that the generated `data.js`, `index.html` and `model.html` are committed;
CI runs it on every pull request).

LLM IQ Leaderboard: a static site with 1 IQ-style number for the 10 strongest closed and 10 strongest open-weight language
models, per thinking mode. Live at https://solarity-ai.github.io/llm-iq-leaderboard/.

## Commands

- `npm run check`: the verify command above. Node 22 or later (`.nvmrc`); no dependencies to install.
- `npm test`: the tests alone (`node --test tests/*.test.mjs`, offline). 1 file: `node --test tests/scoring.test.mjs`.
- `npm run build`: regenerates `data.js` from `data/models.json` (with a unique page slug per model) and stamps asset
  versions in `index.html` and `model.html`.
- `npm start`: serves the site at http://localhost:8080 (`PORT` to change it).

## Layout and data flow

`data/models.json` (curated + refreshed data) → `scripts/pick.mjs` (top 10 of each kind) → `scripts/build.mjs` →
`data.js` (GENERATED) → `render.js` (shared helpers, calculation and evidence blocks) → `app.js` renders the board in
`index.html`, and `model.js` renders one model's page in `model.html?m=<slug>&mode=<mode>`. Both pages share `site.css`. `scripts/update-from-aa.mjs` merges Artificial Analysis
scores into `data/models.json`; models it cannot classify are held back as `pending`.

## Tests

`tests/*.test.mjs` run offline. `scoring` and `data` read the generated `data.js` (`data.test.mjs` expects exactly 20
models, each with `META`), `update` and `reliability` cover `scripts/update-from-aa.mjs` with stubbed fetches (no
network, no key), `data` also runs `render.js` on the real data (slugs, links, every calculation and evidence item), and `privacy` and
`security` read `index.html`, `model.html`, `fonts.css`, `site.css` and the deployed-file list in `site.yml`: no third-party loads and a
Content-Security-Policy without inline script, so keep fonts and scripts self-hosted. `board` runs `app.js` on a
stand-in DOM: the first 20 rows with "show more", the visible count, tab, search and sort kept in the address, and
card order. `tests/helpers.mjs` loads `data.js` in a sandbox.

## Rules

- Never hand-edit `data.js` or the version stamps in `index.html`: edit `data/models.json` or the scripts, then run
  `npm run build` and commit the regenerated files.
- Do not run `npm run update` and never read or print `AA_API_KEY`: the refresh runs only in the `Site` workflow.
- The `Site` workflow (refresh, land the data on `main` through a pull request it opens and merges, deploy to GitHub
  Pages) runs only on demand; do not dispatch it.
- Artificial Analysis attribution stays on the page (their API terms).
- Visual changes follow `DESIGN.md` (color and type tokens, the 4 px spacing scale, layout, components);
  `tests/design.test.mjs` checks `site.css` against it.

## Shipping

- 1 issue per piece of work, then a branch `feat/<issue>-<slug>` or `fix/<issue>-<slug>`.
- Commit subjects `feat: … (#<issue>)` or `fix: … (#<issue>)`; the pull request body says `Fixes #<issue>`.
- Squash merge once CI is green.
