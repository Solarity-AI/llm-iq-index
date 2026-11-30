// The board (app.js) on a minimal stand-in DOM: the first 20 rows with "show more", a visible count, tab, search and
// sort kept in the address (old #open / #closed links too), URL values checked against allowed lists, and model cards
// highest IQ first.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = f => readFileSync(new URL(f, import.meta.url), "utf8");
const html = read("../index.html");

/** Runs data.js, render.js and app.js against a stand-in document at the given address; returns the page. */
function board(address = "") {
  const url = new URL(address, "https://example.test/llm-iq-leaderboard/");
  const els = {}, listeners = {}, replaced = [];
  const el = id => (els[id] ||= { id, textContent: "", innerHTML: "", hidden: false, value: "", tabIndex: 0, attrs: {},
    ...(id.startsWith("card-") ? { open: false, scrolled: false } : {}),
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k]; },
    focus() {}, scrollIntoView() { this.scrolled = true; }, click() { this.onclick?.({ target: { closest: () => null } }); } });
  const ths = ["rel", "params", "iq", "aa"].map(k => { const th = el("th-" + k); th.dataset = { sort: k }; const b = el("btn-" + k); th.querySelector = () => b; return th; });
  const count = (s, re) => (s.match(re) || []).length;
  const document = {
    getElementById: el,
    querySelector: s => s === "[role=tablist]" ? el("tablist") : null,
    querySelectorAll: s => s === "th[data-sort]" ? ths
      : s === "#rows tr" || s === "#rows a.model" ? Array.from({ length: count(el("rows").innerHTML, /<tr /g) }, () => el("row"))
      : [],
    addEventListener: (t, f) => { listeners[t] = f; },
  };
  const ctx = { document, location: { search: url.search, hash: url.hash, pathname: url.pathname },
    history: { replaceState: (_, __, u) => replaced.push(u) }, matchMedia: () => ({ matches: false }), CSS: { escape: s => s }, Date, URLSearchParams };
  vm.createContext(ctx);
  vm.runInContext(["../data.js", "../render.js", "../app.js"].map(read).join("\n;"), ctx);
  const rows = () => count(el("rows").innerHTML, /<tr /g);
  return { el, rows, replaced, listeners, ctx, url: () => replaced.at(-1) };
}

test("the board shows the first 20 rows, a visible count and show-more buttons", () => {
  const b = board();
  assert.equal(b.rows(), 20);
  assert.match(b.el("status").innerHTML, /^<b>20<\/b> of 60 entries/);
  assert.equal(b.el("more").hidden, false);
  assert.equal(b.el("more-next").textContent, "Show 20 more");
  assert.equal(b.el("more-all").textContent, "Show all 60");
  b.el("more-next").click();
  assert.equal(b.rows(), 40);
  assert.equal(b.el("more-all").hidden, true, "a 2nd button is only offered when more than 1 page is left");
  b.el("more-next").click();
  assert.equal(b.rows(), 60);
  assert.equal(b.el("more").hidden, true);
  assert.match(html, /<p class="count" id="status" role="status" aria-live="polite">/, "the count is visible, not screen-reader only");
});

test("tab, search and sort are restored from the address and written back to it", () => {
  const b = board("?kind=open&q=deepseek&sort=rel&dir=asc");
  assert.equal(b.el("t-open").attrs["aria-selected"], "true");
  assert.equal(b.el("q").value, "deepseek");
  assert.equal(b.el("sort").value, "rel-asc");
  assert.equal(b.el("th-rel").attrs["aria-sort"], "ascending");
  assert.equal(b.rows(), 5);
  assert.match(b.el("status").innerHTML, /<b>5<\/b> of 17 entries match “deepseek”/);
  assert.equal(b.url(), "/llm-iq-leaderboard/?kind=open&q=deepseek&sort=rel&dir=asc");
});

test("old #open and #closed links still open their tab", () => {
  assert.equal(board("#open").url(), "/llm-iq-leaderboard/?kind=open");
  const c = board("#closed");
  assert.equal(c.el("t-closed").attrs["aria-selected"], "true");
  assert.equal(c.el("more-all").textContent, "Show all 43");
});

test("unknown URL values fall back to the defaults and the search text is escaped", () => {
  const b = board("?kind=__proto__&sort=constructor&dir=sideways&q=%3Cimg%20src%3Dx%3E");
  assert.equal(b.el("t-all").attrs["aria-selected"], "true");
  assert.equal(b.el("sort").value, "iq-desc");
  assert.doesNotMatch(b.el("status").innerHTML + b.el("rows").innerHTML, /<img/);
  assert.match(b.el("rows").innerHTML, /class="clearbtn"/, "no match offers to clear the search");
});

test("search reaches entries past the first 20, and a new search starts from 20 rows again", () => {
  const b = board();
  b.el("more-next").click();
  b.el("q").value = "gpt-oss"; b.el("q").oninput();
  assert.equal(b.rows(), 1);
  b.el("q").value = ""; b.el("q").oninput();
  assert.equal(b.rows(), 20);
});

test("Clear the search and a card's Show in leaderboard both bring rows back from a filtered view", () => {
  const b = board("?kind=closed&q=zzz");
  assert.equal(b.rows(), 0);
  b.el("rows").onclick({ target: { closest: s => s === ".clearbtn" ? {} : null } });
  assert.equal(b.el("q").value, "");
  assert.equal(b.rows(), 20);
  assert.equal(b.url(), "/llm-iq-leaderboard/?kind=closed");
  const last = [...b.el("open").innerHTML.matchAll(/data-model="([^"]+)"/g)].at(-1)[1];
  b.el("q").value = "zzz"; b.el("q").oninput();
  b.listeners.click({ target: { closest: s => s === ".showbtn" ? { dataset: { model: last } } : null } });
  assert.equal(b.el("t-all").attrs["aria-selected"], "true");
  assert.ok(b.rows() > 0, `the lowest open card (${last}) shows its rows`);
  assert.ok(b.rows() <= 20);
});

test("the phone sort menu offers every sortable column both ways", () => {
  const heads = [...html.matchAll(/data-sort="(\w+)"/g)].map(m => m[1]).sort();
  const opts = [...html.matchAll(/<option value="(\w+)-(asc|desc)"/g)].map(m => m[1] + "-" + m[2]).sort();
  assert.deepEqual(opts, heads.flatMap(k => [k + "-asc", k + "-desc"]).sort());
});

test("model cards run highest IQ first within each kind", () => {
  const b = board();
  for (const id of ["closed", "open"]) {
    const iqs = [...b.el(id).innerHTML.matchAll(/<span class="big"><span class="sr-only">IQ <\/span>(\d+)<\/span>/g)].map(m => +m[1]);
    assert.equal(iqs.length, 10, id);
    assert.deepEqual(iqs, [...iqs].sort((x, y) => y - x), id);
  }
});

test("open-weight rows carry a visible tag on the Overall tab", () => {
  const b = board();
  b.el("more-all").click();
  assert.equal((b.el("rows").innerHTML.match(/class="tag kindtag">open/g) || []).length, 17);
  const o = board("?kind=open");
  assert.doesNotMatch(o.el("rows").innerHTML, /kindtag/, "the Open weights tab already names the kind");
});

test("each model card is 1 native details, closed by default, with the essentials in its summary", () => {
  const b = board();
  const cards = (b.el("closed").innerHTML + b.el("open").innerHTML).split("<details ").slice(1);
  assert.equal(cards.length, 20);
  const ranks = [];
  for (const c of cards) {
    assert.match(c, /^class="card" id="card-[a-z0-9-]+"><summary>/, "closed by default: no open attribute");
    const [summary, body] = c.split("</summary>");
    assert.doesNotMatch(summary, /<a |<button/, "nothing interactive inside the summary");
    assert.match(summary, /<span class="rk">No\. \d+<\/span><span class="nm">[^<]+<\/span>/, "rank and name");
    assert.match(summary, /<span class="big"><span class="sr-only">IQ <\/span>\d+<\/span>/, "best IQ");
    assert.match(summary, /<span class="key">[^<]+ mode · benchmark \d+ · \d+ modes?<\/span>/, "key numbers");
    assert.match(body, /<a class="pagelink" href="model\.html\?m=[a-z0-9-]+">Open the page for /, "the model page link, inside");
    assert.match(body, /class="showbtn"/, "Show in leaderboard, inside");
    assert.match(body, /<div class="calc"><h3>The math<\/h3>/, "the math, inside");
    assert.match(body, /<div class="mrow">/, "every mode, inside");
    ranks.push(+summary.match(/No\. (\d+)/)[1]);
  }
  assert.deepEqual(ranks.sort((x, y) => x - y), Array.from({ length: 20 }, (_, i) => i + 1), "overall rank 1 to 20, as on the podium");
});

test("a link to a card (index.html#card-<slug>) opens that card", () => {
  const b = board("#card-gpt-oss-120b");
  assert.match(b.el("open").innerHTML, /id="card-gpt-oss-120b"/);
  assert.equal(b.el("card-gpt-oss-120b").open, true);
  assert.equal(b.el("card-gpt-oss-120b").scrolled, true);
  assert.equal(b.url(), "/llm-iq-leaderboard/#card-gpt-oss-120b", "the hash stays in the address");
  const later = board();
  assert.equal(later.el("card-kimi-k3-1-pro").open, false);
  later.ctx.location.hash = "#card-kimi-k3-1-pro";
  later.ctx.onhashchange();
  assert.equal(later.el("card-kimi-k3-1-pro").open, true);
});
