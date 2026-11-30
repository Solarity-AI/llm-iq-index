import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../fonts.css", import.meta.url), "utf8");
const model = readFileSync(new URL("../model.html", import.meta.url), "utf8");
const site = readFileSync(new URL("../site.css", import.meta.url), "utf8");

test("pages load no third-party resources (fonts are self-hosted)", () => {
  // canonical links are not fetched by browsers, so they are not loads
  for (const page of [html, model]) {
    const loads = [...page.matchAll(/<(?:link|script)[^>]+(?:href|src)="([^"]+)"[^>]*>/g)].filter(m => !/rel="canonical"/.test(m[0])).map(m => m[1]);
    assert.deepEqual(loads.filter(u => /^https?:|^\/\//.test(u)), []);
  }
  assert.doesNotMatch(css, /https?:\/\//);
  assert.doesNotMatch(site, /https?:\/\/|@import/);
});

test("CSP only allows same-origin fonts and styles", () => {
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.match(csp, /font-src 'self'/);
  assert.doesNotMatch(csp, /googleapis|gstatic/);
});

test("share metadata points at files the site actually deploys", () => {
  const wf = readFileSync(new URL("../.github/workflows/site.yml", import.meta.url), "utf8");
  for (const f of ["og.png", "robots.txt", "sitemap.xml"]) assert.match(wf, new RegExp(`cp [^\n]*${f.replace(".", "\.")}`), f);
  // both pages, so a shared model page link shows the share image too
  for (const page of [html, model]) {
    assert.match(page, /property="og:image" content="https:\/\/solarity-ai\.github\.io\/llm-iq-leaderboard\/og\.png"/);
    assert.match(page, /property="og:title" content="[^"]+"/);
    assert.match(page, /name="twitter:card" content="summary_large_image"/);
  }
});

test("the site workflow deploys every page file and lands model.html with refreshed data", () => {
  const wf = readFileSync(new URL("../.github/workflows/site.yml", import.meta.url), "utf8");
  const cp = wf.match(/cp ([^\n]*) _site\//)[1].split(/\s+/);
  for (const f of ["index.html", "model.html", "app.js", "render.js", "model.js", "data.js", "fonts.css", "site.css", "og.png", "robots.txt", "sitemap.xml"]) assert.ok(cp.includes(f), f);
  assert.match(wf, /git diff --quiet -- data\/models\.json data\.js index\.html model\.html;/);
  assert.match(wf, /git add data\/models\.json data\.js index\.html model\.html\n/);
});
