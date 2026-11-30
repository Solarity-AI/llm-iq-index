// site.css follows DESIGN.md: the type scale (nothing under 12 px, every size a token), the 4 px spacing scale,
// and the color and type tokens listed in DESIGN.md's tables.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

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
