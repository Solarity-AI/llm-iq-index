import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const js = readFileSync(new URL("../data.js", import.meta.url), "utf8");
// Model rows look like: ["Name","Org","open"|"closed",[...modes],{...}]
const models = [...js.matchAll(/^\["([^"]+)","[^"]+","(open|closed)"/gm)].map(m => ({ name: m[1], open: m[2] === "open" }));
const meta = JSON.parse("{" + js.match(/const META=\{\n([\s\S]*?)\n\};/)[1] + "}");

test("every model has release date and parameter metadata", () => {
  assert.equal(models.length, 20);
  for (const { name } of models) {
    assert.ok(meta[name], `missing META for ${name}`);
    assert.match(meta[name][1], /^20\d\d-(0[1-9]|1[0-2])$/, `bad date for ${name}`);
    assert.match(meta[name][2], /^~?\d+(\.\d+)?[BT]$/, `bad params for ${name}`);
  }
});

test("only open-weight models claim disclosed parameter counts", () => {
  for (const { name, open } of models) {
    assert.equal(Boolean(meta[name][4]), open, name);
    assert.equal(meta[name][2].startsWith("~"), !open, name);
  }
});

// Model pages (model.html?m=<slug>&mode=<mode>), rendered by render.js and model.js.
import { loadRenderer } from "./helpers.mjs";
const R = loadRenderer();
const names = [...new Set(R.rows.map(r => r.name))];

test("every model has a unique, URL-safe page slug", () => {
  const slugs = names.map(n => R.slugOf(n));
  assert.equal(new Set(slugs).size, names.length);
  for (const s of slugs) assert.match(s, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test("the podium, table and cards link to each model's page", () => {
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.equal((app.match(/href="\$\{modelHref\(/g) || []).length, 3);
  assert.equal(R.modelHref("Claude Opus 5.5", "max"), "model.html?m=claude-opus-5-5&amp;mode=max");
  assert.equal(R.modelHref("Muse Wonder", "Full max"), "model.html?m=muse-wonder&amp;mode=Full%20max");
});

test("each calculation ends in the board's IQ and never prints null, NaN or undefined", () => {
  for (const r of R.rows) {
    const html = R.calcBlock(r);
    assert.doesNotMatch(html, /null|NaN|undefined/, `${r.name} ${r.mode}`);
    // The rounding arrow is drawn (site.css) and said in words: "… = 127.6 rounds to 128" to a screen reader.
    const to = `<span class="to"><span class="sr-only">rounds to</span></span> ${r.iq}`;
    assert.ok(html.includes(`${to}</code>`), `${r.name} ${r.mode}`);
    assert.match(R.math(r), /^[^<]+ = [\d.]+ <span class="to"><span class="sr-only">rounds to<\/span><\/span> \d+$/, `${r.name} ${r.mode}`);
    assert.ok(R.math(r).endsWith(to), `${r.name} ${r.mode}`);
    assert.match(html, new RegExp(`= <b>${r.iq}</b>`), `${r.name} ${r.mode}`);
    assert.match(html, r.a ? /TrackingAI offline IQ test<\/span><code>\d+</ : /not tested/, `${r.name} ${r.mode}`);
  }
});

test("the evidence lists every source number with a link", () => {
  for (const n of names) {
    const html = R.evidence(n), rs = R.modelRows(n), tested = rs.filter(r => r.a).length;
    // 1 benchmark per mode, offline + Mensa per tested mode, release, parameters
    assert.equal((html.match(/<li>/g) || []).length, rs.length + 2 * tested + 2, n);
    assert.equal((html.match(/<li>[\s\S]*?href="https:\/\//g) || []).length, rs.length + 2 * tested + 2, n);
    assert.doesNotMatch(html, /null|NaN|undefined/, n);
    for (const r of rs) assert.ok(html.includes(`Intelligence Index <b>${r.aa}</b>`), `${n} ${r.mode}`);
    // Every source opens in a new tab: its arrow is drawn (class ext) and its label says the new tab in words. The
    // label is an aria-label, not hidden text, so a 12 px source line is no longer in the page than it looks.
    const links = html.match(/<a [^>]*>[\s\S]*?<\/a>/g) || [];
    assert.ok(links.length >= rs.length + 2, n);
    for (const a of links) assert.match(a, /^<a class="ext" href="https:\/\/[^"]+" target="_blank" rel="noopener" aria-label="(\w+) \(opens in a new tab\)">\1<\/a>$/, `${n}: ${a}`);
  }
});

test("the renderer escapes data before it reaches the page", () => {
  assert.equal(R.esc('<img src=x onerror="a">&'), "&lt;img src=x onerror=&quot;a&quot;&gt;&amp;");
  const model = readFileSync(new URL("../model.js", import.meta.url), "utf8");
  assert.match(model, /esc\(slug\)/, "the not-found message escapes the URL value");
  assert.doesNotMatch(model, /\[(slug|want)\]/, "URL values are never used as object keys");
});
