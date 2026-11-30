// A model page (model.js) on a minimal stand-in DOM: the back link keeps the board's tab, search and sort across the
// previous, next and mode links, and an unknown model offers "Did you mean" links.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = f => readFileSync(new URL(f, import.meta.url), "utf8");
const SITE = "https://solarity-ai.github.io/llm-iq-leaderboard/";

/** Runs data.js, render.js and model.js at the given address, arriving from `referrer`; returns the page. */
function modelPage(address, referrer = "") {
  const url = new URL(address, SITE);
  const els = {};
  const el = id => (els[id] ||= { id, textContent: "", innerHTML: "" });
  const back = { href: "./", textContent: "← All 20 models" };
  const document = { getElementById: el, querySelector: s => s === ".back" ? back : null, referrer, title: "" };
  const ctx = { document, location: { href: url.href, search: url.search, origin: url.origin, pathname: url.pathname }, URL, URLSearchParams, Date };
  vm.createContext(ctx);
  vm.runInContext(["../data.js", "../render.js", "../model.js"].map(read).join("\n;"), ctx);
  const main = el("model").innerHTML;
  /** Every model-page link on the page, as the browser resolves it. */
  const links = [...main.matchAll(/href="(model\.html\?[^"]*)"/g)].map(m => new URL(m[1].replaceAll("&amp;", "&"), url).href);
  const nav = main.match(/<nav class="mnav"[\s\S]*?<\/nav>/)?.[0] || "";
  const next = [...nav.matchAll(/href="([^"]*)"/g)].map(m => new URL(m[1].replaceAll("&amp;", "&"), url).href);
  return { back, main, links, next, url: url.href, name: el("m-name").textContent, lede: main.match(/<p class="lede">([\s\S]*?)<\/p>/)?.[1] || "" };
}

test("the back link keeps the board's search after previous, next and mode links (regression)", () => {
  const board = SITE + "?kind=open&q=deepseek&sort=rel&dir=asc";
  const first = modelPage("model.html?m=deepseek-v4-1-flash", board);
  const want = "./?kind=open&q=deepseek&sort=rel&dir=asc#h-board";
  assert.equal(first.back.href, want);
  assert.equal(first.back.textContent, "← Back to the leaderboard");
  assert.ok(first.next.length >= 1 && first.links.length > first.next.length, "previous/next and mode links exist");
  // Each link out of the first model page (previous, next, every mode) still leads back to the same board view.
  for (const href of first.links) {
    const page = modelPage(href, first.url);
    assert.equal(page.back.href, want, href);
    // and 1 more hop keeps it too
    assert.equal(modelPage(page.next[0], page.url).back.href, want, page.next[0]);
  }
});

test("a plain board, another site or no referrer leaves the back link at the board's default view", () => {
  for (const ref of [SITE, SITE + "index.html", "", "https://example.com/?q=deepseek", "https://solarity-ai.github.io/llm-karen-leaderboard/?q=deepseek"]) {
    const page = modelPage("model.html?m=claude-opus-5-5", ref);
    assert.equal(page.back.href, "./", ref);
    assert.equal(page.back.textContent, "← All 20 models", ref);
    for (const href of page.links) assert.doesNotMatch(href, /[?&](kind|q|sort|dir)=/, href);
  }
  // Coming fresh from a plain board drops any board view the model page's own address still carries.
  assert.equal(modelPage("model.html?m=claude-opus-5-5&q=gpt", SITE).back.href, "./");
});

test("only the board's own keys and values are carried, escaped and capped as on the board", () => {
  const evil = SITE + "?kind=evil&q=" + encodeURIComponent('"><img src=x onerror=alert(1)>' + "x".repeat(100)) + "&sort=__proto__&dir=up&m=nope";
  const page = modelPage("model.html?m=claude-opus-5-5", evil);
  const back = new URL(page.back.href, SITE);
  assert.deepEqual([...back.searchParams.keys()], ["q"]);
  assert.equal(back.searchParams.get("q").length, 80);
  assert.doesNotMatch(page.main, /<img|onerror=alert/);
  for (const href of page.links) assert.ok([...new URL(href).searchParams.keys()].every(k => ["m", "mode", "q"].includes(k)), href);
});

test("an unknown model offers up to 3 close names as \"Did you mean\" links", () => {
  const cases = {
    "claude": ["Claude Fable 5.2", "Claude Opus 5.5", "Claude Sonnet 5.5"],
    "claude-opus-5-4": ["Claude Opus 5.5"],
    "gpt": ["GPT-6 Astra", "GPT-6.1 Sol", "GPT-6.1 Terra"],
    "deepseek-r2": ["DeepSeek V4.1 Flash", "DeepSeek V4 Pro"],
    "meta": ["Muse Wonder", "Muse Spark Open"],
    "qwen": ["Qwen3.8 27B"],
  };
  for (const [slug, names] of Object.entries(cases)) {
    const page = modelPage("model.html?m=" + slug);
    assert.equal(page.name, "Model not found", slug);
    assert.match(page.lede, /Did you mean /, slug);
    assert.deepEqual([...page.lede.matchAll(/<a href="[^"]+">([^<]+)<\/a>/g)].map(m => m[1]), names, slug);
  }
  for (const slug of ["nope", "llama-4", "5-5"]) {
    const page = modelPage("model.html?m=" + slug);
    assert.doesNotMatch(page.lede, /Did you mean/, slug);
    assert.match(page.lede, /It may have left the top 10 of its kind\./, slug);
  }
  assert.match(modelPage("model.html?m=" + encodeURIComponent("<b>claude")).lede, /matches “&lt;b&gt;claude”\. Did you mean /);
});
