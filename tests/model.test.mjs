// A model page (model.js) on a minimal stand-in DOM: the back link keeps the board's tab, search and sort across the
// previous, next and mode links; an address that nearly matches 1 model opens it; an unknown model offers "Did you
// mean" links; no model at all lists every model to pick from.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { loadData } from "./helpers.mjs";

const read = f => readFileSync(new URL(f, import.meta.url), "utf8");
const SITE = "https://solarity-ai.github.io/llm-iq-leaderboard/";

/** Runs data.js (after `edit`), render.js and model.js at the given address, arriving from `referrer`; returns the page. */
function modelPage(address, referrer = "", edit = s => s) {
  const url = new URL(address, SITE);
  const els = {};
  const el = id => (els[id] ||= { id, textContent: "", innerHTML: "" });
  const back = { href: "./", textContent: "All 20 models" };
  const document = { getElementById: el, querySelector: s => s === ".back" ? back : null, referrer, title: "" };
  /** The address after history.replaceState, as the browser resolves it; null when the page left it alone. */
  let fixed = null;
  const history = { replaceState: (_, __, to) => { fixed = new URL(to, url).href } };
  const ctx = { document, history, location: { href: url.href, search: url.search, origin: url.origin, pathname: url.pathname, hash: url.hash }, URL, URLSearchParams, Date };
  vm.createContext(ctx);
  vm.runInContext([edit(read("../data.js")), read("../render.js"), read("../model.js")].join("\n;"), ctx);
  const main = el("model").innerHTML;
  /** Every model-page link on the page, as the browser resolves it. */
  const links = [...main.matchAll(/href="(model\.html\?[^"]*)"/g)].map(m => new URL(m[1].replaceAll("&amp;", "&"), url).href);
  const nav = main.match(/<nav class="mnav"[\s\S]*?<\/nav>/)?.[0] || "";
  const next = [...nav.matchAll(/href="([^"]*)"/g)].map(m => new URL(m[1].replaceAll("&amp;", "&"), url).href);
  return { back, main, links, next, fixed, url: url.href, title: document.title, name: el("m-name").textContent, lede: main.match(/<p class="lede">([\s\S]*?)<\/p>/)?.[1] || "" };
}
/** The model names linked in a not-found page's "Did you mean" sentence. */
const meant = page => [...page.lede.matchAll(/<a href="[^"]+">([^<]+)<\/a>/g)].map(m => m[1]);

test("the back link keeps the board's search after previous, next and mode links (regression)", () => {
  const board = SITE + "?kind=open&q=deepseek&sort=rel&dir=asc";
  const first = modelPage("model.html?m=deepseek-v4-1-flash", board);
  const want = "./?kind=open&q=deepseek&sort=rel&dir=asc#h-board";
  assert.equal(first.back.href, want);
  assert.equal(first.back.textContent, "Back to the leaderboard");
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
    assert.equal(page.back.textContent, "All 20 models", ref);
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
    "kimi-k2": ["Kimi K3.1 Pro"],
    "qwen-4": ["Qwen3.8 27B"],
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

test("an address that nearly matches exactly 1 model opens its page and corrects the address", () => {
  const cases = {
    "Claude%20Opus%205.5": "Claude Opus 5.5", // case, spaces, punctuation
    "CLAUDE_OPUS_5.5": "Claude Opus 5.5",
    "gpt6.1sol": "GPT-6.1 Sol", // no spaces at all
    "deepseek-v4-1-flash-1017": "DeepSeek V4.1 Flash", // the Artificial Analysis slug, with its date
    "Nvidia%20Nemotron%203%20Ultra%20550B%20A55B": "Nemotron 3 Ultra",
    "claude-opus": "Claude Opus 5.5", // version missing
    "Grok": "Grok 4.7",
    "qwen": "Qwen3.8 27B", // version and size missing
    "kimi": "Kimi K3.1 Pro", // version and variant missing
    "deepseek-v4-1": "DeepSeek V4.1 Flash", // variant missing
    "muse-spark": "Muse Spark Open",
    "gpt-6-astra-2026-09-15": "GPT-6 Astra", // date added
    "claude-opus-5-5-v2": "Claude Opus 5.5", // version added
  };
  for (const [m, name] of Object.entries(cases)) {
    const page = modelPage("model.html?m=" + m);
    assert.equal(page.name, name, m);
    assert.match(page.main, /How the .+ score was made/, m);
    assert.equal(page.fixed, SITE + "model.html?m=" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), m);
  }
  // The mode and the board view in the address are kept; an exact address is left alone.
  const kept = modelPage("model.html?m=Claude%20Opus&mode=high&q=claude");
  assert.equal(kept.fixed, SITE + "model.html?m=claude-opus-5-5&mode=high&q=claude");
  assert.match(kept.title, /^Claude Opus 5\.5 \(high\)/);
  assert.equal(modelPage("model.html?m=claude-opus-5-5").fixed, null);
});

test("an address near several models or none keeps the \"Did you mean\" list", () => {
  // None: a different version or an added word is not near, even when "Did you mean" names just 1 model.
  // Several: a name start shared by more than 1 model.
  const cases = {
    "claude-opus-5-4": ["Claude Opus 5.5"],
    "kimi-k2": ["Kimi K3.1 Pro"],
    "qwen-4": ["Qwen3.8 27B"],
    "gemini-3-8-flash-lite": ["Gemini 3.8 Flash"],
    "deepseek-v4": ["DeepSeek V4.1 Flash", "DeepSeek V4 Pro"],
    "deepseek-v4-2": ["DeepSeek V4.1 Flash", "DeepSeek V4 Pro"],
    "gpt-6-1": ["GPT-6.1 Sol", "GPT-6.1 Terra"],
    "claude": ["Claude Fable 5.2", "Claude Opus 5.5", "Claude Sonnet 5.5"],
  };
  for (const [m, names] of Object.entries(cases)) {
    const page = modelPage("model.html?m=" + m);
    assert.equal(page.name, "Model not found", m);
    assert.equal(page.fixed, null, m);
    assert.deepEqual(meant(page), names, m);
  }
  // Several: with a Claude Opus 5 on the board too, "claude-opus" is near both, so the page asks which one.
  const opus5 = s => s.replace("const META={", 'const META={\n"Claude Opus 5":["claude-opus-5","2026-01","~3T",null,0,"claude-opus-5"],')
    .replace("const M=[", 'const M=[\n["Claude Opus 5","Anthropic","closed",[["max",40]],{}],');
  const both = modelPage("model.html?m=claude-opus", "", opus5);
  assert.equal(both.name, "Model not found");
  assert.equal(both.fixed, null);
  assert.deepEqual(meant(both), ["Claude Opus 5.5", "Claude Opus 5"]);
  // An exact match after dropping case and punctuation still wins over a version-suffix match.
  assert.equal(modelPage("model.html?m=Claude%20Opus%205.5", "", opus5).name, "Claude Opus 5.5");
  assert.equal(modelPage("model.html?m=claude-opus-5", "", opus5).name, "Claude Opus 5");
});

test("no model in the address lists every model to pick from, in the board cards' order", () => {
  const { rows, topModels } = loadData();
  const order = topModels(rows.length);
  for (const address of ["model.html", "model.html?m=", "model.html?m=%20%20"]) {
    const page = modelPage(address);
    assert.equal(page.name, "Pick a model", address);
    assert.equal(page.title, "Pick a model · LLM IQ Leaderboard", address);
    assert.doesNotMatch(page.main, /not found|matches “/i, address);
    for (const [kind, label] of [["closed", "Closed models"], ["open", "Open-weight models"]]) {
      const group = page.main.split(`id="h-${kind}">`)[1]?.split("</ol>")[0] || "";
      assert.match(group, new RegExp(label), address);
      const names = [...group.matchAll(/<a href="[^"]+">(?:<i[^>]*><\/i>)?([^<]+)<\/a><span class="iq">(\d+)<\/span>/g)];
      assert.deepEqual(names.map(m => m[1]), [...order.filter(t => t.type === kind).map(t => t.name)], `${address} ${kind}`);
      const iqs = names.map(m => +m[2]);
      assert.deepEqual(iqs, [...iqs].sort((x, y) => y - x), `${address} ${kind}`);
    }
    assert.equal(new Set(page.links).size, 20, address);
  }
  // The board view the visitor came from rides along on every link.
  const from = modelPage("model.html", SITE + "?kind=open&q=deepseek");
  for (const href of from.links) assert.match(href, /&kind=open&q=deepseek$/, href);
});

test("previous and next say their direction in words; site.css draws the arrows, which the fonts lack", () => {
  const navs = ["model.html?m=claude-opus-5-5", "model.html?m=kimi-k3-1-pro", "model.html?m=qwen3-8-27b"].map(a => modelPage(a).main.match(/<nav class="mnav"[\s\S]*?<\/nav>/)[0]);
  for (const nav of navs) {
    assert.doesNotMatch(nav, /[←→]/, nav);
    for (const a of nav.match(/<a [\s\S]*?<\/a>/g)) assert.match(a, /^<a href="model\.html\?[^"]+" rel="(prev|next)"><span class="sr-only">(Previous|Next) model: <\/span>[^<]+<\/a>$/, a);
  }
  assert.ok(navs.some(n => n.includes('rel="prev"')) && navs.some(n => n.includes('rel="next"')), "both directions are checked");
});
