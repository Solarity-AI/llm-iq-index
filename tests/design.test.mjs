// site.css follows DESIGN.md: the type scale (nothing under 12 px, every size a token), the 4 px spacing scale,
// the color and type tokens listed in DESIGN.md's tables, and only characters the self-hosted fonts cover.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadRenderer } from "./helpers.mjs";

const css = readFileSync(new URL("../site.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const design = readFileSync(new URL("../DESIGN.md", import.meta.url), "utf8");

/** The custom properties set in the first rule whose selector matches `sel` exactly. */
const block = (sel) => {
  const i = css.indexOf(sel + "{");
  assert.ok(i >= 0, `site.css has a ${sel} rule`);
  const body = css.slice(i + sel.length + 1, css.indexOf("}", i));
  return Object.fromEntries([...body.matchAll(/(--[\w-]+):([^;]+)/g)].map(([, k, v]) => [k, v.trim()]));
};
/** Rows of a DESIGN.md table whose first cell is a `--token`: [token, ...cells without backticks]. */
const rows = (prefix) => [...design.matchAll(/^\|\s*`(--[\w-]+)`\s*\|(.*)$/gm)]
  .filter(([, k]) => k.startsWith(prefix))
  .map(([, k, rest]) => [k, ...rest.split("|").map((c) => c.trim().replace(/`/g, ""))]);
const rem = (v) => {
  const m = /^(-?[\d.]+)rem$/.exec(v.trim());
  return m ? +m[1] : NaN;
};

test("every font size in site.css is a --t-* type token", () => {
  for (const [, v] of css.matchAll(/font-size:([^;}]+)/g)) assert.match(v.trim(), /^(var\(--t-[\w-]+\)|inherit)$/, `font-size:${v}`);
  for (const [, v] of css.matchAll(/[{;]\s*font:([^;}]+)/g)) assert.match(v, /var\(--t-[\w-]+\)/, `font:${v}`);
});

test("no type token is under 12 px (.75rem)", () => {
  const defs = [...css.matchAll(/(--t-[\w-]+):([^;}]+)/g)];
  assert.ok(defs.length >= 8, "the type tokens are defined");
  for (const [, k, v] of defs) {
    const min = v.startsWith("clamp(") ? v.slice(6).split(",")[0] : v;
    assert.ok(rem(min) >= 0.75, `${k}: ${v}`);
  }
});

test("padding, margins and gaps sit on the 4 px scale", () => {
  const onScale = (n) => n === 0 || n === 1 || (n <= 16 && n % 2 === 0) || n % 4 === 0;
  for (const [, prop, v] of css.matchAll(/(?<![\w-])((?:padding|margin|gap|row-gap|column-gap)(?:-[a-z-]+)?):([^;}]+)/g)) {
    for (const [, n] of v.matchAll(/(-?[\d.]+)px/g)) assert.ok(onScale(Math.abs(+n)), `${prop}:${v}`);
  }
});

test("DESIGN.md color tokens match site.css in both themes", () => {
  const dark = block(":root"), light = block(':root[data-theme="light"]');
  const auto = block(':root:not([data-theme="dark"])');
  const colors = rows("--").filter(([k]) => !k.startsWith("--t-") && k in light);
  assert.ok(colors.length >= 12, "DESIGN.md lists the color tokens");
  for (const [k, d, l] of colors) {
    assert.equal(dark[k], d, `${k} dark`);
    assert.equal(light[k], l, `${k} light`);
    assert.equal(auto[k], l, `${k} light (system setting)`);
  }
});

test("DESIGN.md type tokens match site.css", () => {
  const root = block(":root");
  const types = rows("--t-");
  assert.equal(types.length, Object.keys(root).filter((k) => k.startsWith("--t-")).length, "every type token is listed");
  for (const [k, v] of types) assert.equal(root[k], v, k);
});

// Each self-hosted font face's unicode-range in fonts.css, as [from, to] code points. A character outside a face's
// range is drawn by a system font (Consolas, Segoe UI, Cambria Math on Windows), which does not match the page's type.
const faces = [...readFileSync(new URL("../fonts.css", import.meta.url), "utf8").matchAll(/unicode-range:([^;]+);/g)]
  .map(([, list]) => list.split(",").map((r) => {
    const [a, b = a] = r.trim().slice(2).split("-");
    return [parseInt(a, 16), parseInt(b, 16)];
  }));
/** The characters in `text` that some self-hosted face lacks, as "← U+2190". */
const lacking = (text) => [...new Set([...text].filter((ch) => {
  const cp = ch.codePointAt(0);
  return cp > 0x7e && !faces.every((f) => f.some(([a, b]) => cp >= a && cp <= b));
}))].map((ch) => `${ch} U+${ch.codePointAt(0).toString(16).toUpperCase()}`);

test("arrows and the TrackingAI mark are drawn, not typed: the pages show only characters the fonts cover (regression: ← → ↗ ◆ fell back to system fonts)", () => {
  assert.ok(faces.length >= 7, "fonts.css declares every face's range");
  assert.deepEqual(lacking("←→↗◆"), ["← U+2190", "→ U+2192", "↗ U+2197", "◆ U+25C6"], "the fonts lack these 4, so site.css draws them");
  // The pages and their templates, comments left out, and data.js, the text the build generates.
  for (const f of ["index.html", "model.html", "app.js", "model.js", "render.js", "site.css", "data.js"]) {
    const text = readFileSync(new URL(`../${f}`, import.meta.url), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "").replace(/<!--[\s\S]*?-->/g, "").replace(/^\s*\/\/.*$/gm, "");
    assert.deepEqual(lacking(text), [], `${f} shows characters the fonts lack`);
  }
  // What render.js builds from the real data: every working, calculation and evidence list.
  const R = loadRenderer();
  for (const r of R.rows) assert.deepEqual(lacking(R.math(r) + R.calcBlock(r)), [], `${r.name} ${r.mode}`);
  for (const n of new Set(R.rows.map((r) => r.name))) assert.deepEqual(lacking(R.evidence(n)), [], n);
});

test("the arrows and the TrackingAI diamond are CSS shapes in the text colour, with no image or URL", () => {
  assert.match(css, /--arrow:polygon\(/);
  assert.match(css, /\.back::before,\.mnav \[rel=prev\]::before,\.mnav \[rel=next\]::after,\.ext::after,\.to::before\{content:"";display:inline-block;width:1em;height:1em;vertical-align:middle;background:currentColor;clip-path:var\(--arrow\)\}/);
  assert.match(css, /\.tmark\{[^}]*background:currentColor;clip-path:polygon\(50% 0,100% 50%,50% 100%,0 50%\)\}/);
  // The card math's mode label rule stays on the label: as `.calc li span` it also widened the arrow to 72 px.
  assert.match(css, /\.calc li>span\{display:inline-block;min-width:72px\}/);
  assert.doesNotMatch(css, /\.calc li span\{/);
});
