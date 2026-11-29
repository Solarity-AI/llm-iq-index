import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const model = readFileSync(new URL("../model.html", import.meta.url), "utf8");

test("page declares a Content-Security-Policy that forbids inline script", () => {
  const m = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
  assert.ok(m, "CSP meta missing");
  assert.match(m[1], /script-src 'self'(;|$)/);
  assert.doesNotMatch(m[1], /script-src[^;]*unsafe-inline/);
});

test("no inline <script> blocks remain", () => {
  assert.doesNotMatch(html, /<script>(?!<\/script>)/);
});

test("page sets a referrer policy", () => {
  assert.match(html, /<meta name="referrer" content="strict-origin-when-cross-origin">/);
});

test("header shows when the data was last updated (regression #18)", () => {
  assert.match(html, /<span id="upd">/);
});

test("the model page has the same CSP, referrer policy and no inline script", () => {
  const m = model.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
  assert.ok(m, "CSP meta missing");
  assert.equal(m[1], html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1]);
  assert.match(model, /<meta name="referrer" content="strict-origin-when-cross-origin">/);
  assert.doesNotMatch(model, /<script>(?!<\/script>)/);
  assert.doesNotMatch(model, /<style>/);
});
