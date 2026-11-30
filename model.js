// Renders one model's page (model.html?m=<slug>&mode=<mode>): its IQ per thinking mode, the full calculation
// number by number, and every source number with its link. The mode in the URL picks the entry shown first;
// without one (or with an unknown one) the model's best mode is shown. Every mode's working is listed too.
(()=>{
const main=document.getElementById("model");
if(typeof rows==="undefined"||typeof calcBlock==="undefined"){main.innerHTML='<p class="empty" role="alert">The score data did not load. Reload the page; if this keeps happening, the site is being updated.</p>';return}
try{document.getElementById("upd").textContent=new Date(UPDATED).toLocaleString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})}catch{}
// Back to the board as the visitor left it: the board's tab, search and sort come from the board address they came
// from (same site only), or else from this page's own address, where the links between model pages (previous, next,
// modes) carry them, so the back link keeps that view after any number of hops and lands on the table. Only the
// board's own keys and values are kept, the search capped as on the board.
const view=src=>{
  const o=new URLSearchParams(),g=k=>src.get(k)||"",q=g("q").trim().slice(0,80);
  if(["closed","open"].includes(g("kind")))o.set("kind",g("kind"));
  if(q)o.set("q",q);
  if(["iq","aa","rel","params"].includes(g("sort")))o.set("sort",g("sort"));
  if(["asc","desc"].includes(g("dir")))o.set("dir",g("dir"));
  return o.toString();
};
let from=new URLSearchParams(location.search);
try{
  const ref=new URL(document.referrer),board=new URL("./",location.href).pathname;
  if(ref.origin===location.origin&&(ref.pathname===board||ref.pathname===board+"index.html"))from=ref.searchParams;
}catch{}
const state=view(from);
if(state){const back=document.querySelector(".back");back.href="./?"+state+"#h-board";back.textContent="Back to the leaderboard"}
/** A link to a model page that carries the board view along (modelHref's output is already HTML-escaped). */
const href=(n,m)=>modelHref(n,m)+(state?"&amp;"+esc(state):"");
const p=new URLSearchParams(location.search);
const slug=(p.get("m")||"").trim(),want=p.get("mode")||"";
// Models in board order (each by its best mode); the URL value is only ever compared, never used as a key.
const order=topModels(rows.length);
/** Every model as 1 overall ranked list, highest best IQ first (the board's model order): 1 row per model, the whole
 *  row 1 link with its rank, kind dot, name, company and IQ. The kind and "IQ" are said in words to screen readers. */
const ranked=`<div class="nftop"><div class="eyebrow" id="h-all">All ${order.length} models, highest IQ first</div><ol class="ranks" aria-labelledby="h-all">${order.map((t,n)=>`<li><a href="${href(t.name)}"><span class="rk" aria-hidden="true">${String(n+1).padStart(2,"0")}</span><span class="nm"><i class="dot ${t.type}" aria-hidden="true"></i>${esc(t.name)}<span class="sr-only"> (${t.type==="open"?"open weights":"closed"}),</span></span><span class="org">${esc(t.org)}</span><span class="iq"><span class="sr-only">, IQ </span>${t.iq}</span></a></li>`).join("")}</ol></div>`;
if(!slug){
  // No model asked for: every model to pick from, so the page is never a dead end.
  document.getElementById("m-name").textContent="Pick a model";
  document.title="Pick a model · LLM IQ Leaderboard";
  main.innerHTML=`<section class="nf" aria-label="Pick a model"><p class="lede">Open any of the ${order.length} models for its IQ-style score, the full calculation and every source.</p>${ranked}</section>`;
  return;
}
// Forgiving links: an address that nearly matches exactly 1 model opens that model's page, and the address is
// corrected to its slug. Nearly means the same letters and digits once case, spaces and punctuation are dropped
// ("Claude Opus 5.5", "claude_opus_55"), against the page slug or the Artificial Analysis slug
// ("deepseek-v4-1-flash-1017"); failing that, the start of the name with the rest missing, be it a version, size or
// variant ("claude opus", "grok", "qwen", "kimi", "deepseek-v4-1"), or the name with a date or version suffix added
// ("gpt-6-astra-2026-09-15"). A different version ("claude-opus-5-4", "kimi-k2") or an added word
// ("gemini-3-8-flash-lite") is not near. Several or no near models: "Did you mean" below.
let i=order.findIndex(r=>slugOf(r.name)===slug);
if(i<0){
  const norm=s=>String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  const flat=s=>norm(s).replaceAll("-","");
  const keys=t=>[slugOf(t.name),norm(META[t.name][0])];
  // Whole words; a word with its number glued on counts as 2 ("qwen3" → qwen, 3), a 1-letter version tag as 1 (v4, k3).
  const words=s=>s.replace(/([a-z]{2,})(\d)/g,"$1-$2").split("-");
  const q=norm(slug),qt=words(q);
  const suffix=k=>{const kt=words(k);return kt.length<qt.length?kt.every((w,j)=>w===qt[j])&&qt.slice(kt.length).every(w=>/^v?\d+$/.test(w)):qt.every((w,j)=>w===kt[j])};
  const same=order.filter(t=>keys(t).some(k=>flat(k)===flat(q)));
  const hits=same.length?same:order.filter(t=>keys(t).some(suffix));
  if(q&&hits.length===1){
    i=order.indexOf(hits[0]);
    p.set("m",slugOf(hits[0].name));
    try{history.replaceState(null,"",location.pathname+"?"+p+(location.hash||""))}catch{}
  }
}
if(i<0){
  document.getElementById("m-name").textContent="Model not found";
  document.title="Model not found · LLM IQ Leaderboard";
  // "Did you mean": the models whose name or company shares the most words with the address, at most 3, best IQ
  // first ("claude-opus-5-4" → Claude Opus 5.5, "gpt" → the top 3 GPT models). A word counts when it equals or starts
  // (3+ letters) a word of the model; the first word counts double; numbers alone never make a match.
  const words=s=>String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g," ").trim().split(" ").filter(Boolean);
  const asked=words(slug);
  const score=t=>{
    const own=words(t.name+" "+t.org);let n=0,word=false;
    asked.forEach((w,j)=>{if(own.some(o=>o===w||(w.length>2&&o.startsWith(w)))){n+=j?1:2;if(/\D/.test(w))word=true}});
    return word?n:0;
  };
  const scored=order.map(t=>[t,score(t)]),best=Math.max(0,...scored.map(x=>x[1]));
  const near=best?scored.filter(x=>x[1]===best).slice(0,3).map(x=>x[0]):[];
  const named=near.map(t=>`<a href="${href(t.name)}">${esc(t.name)}</a>`).reduce((s,a,j,l)=>s+(j?(j===l.length-1?" or ":", "):"")+a,"");
  main.innerHTML=`<section class="nf" aria-label="Model not found"><p class="lede">No model on the leaderboard matches “${esc(slug)}”. ${named?`Did you mean ${named}?`:"It may have left the top 10 of its kind."}</p><a class="btn" href="./">Open the leaderboard</a>${ranked}</section>`;
  return;
}
const name=order[i].name,rs=modelRows(name);
const r=rs.find(x=>x.mode===want)||rs[0];
const kind=r.type==="open"?"open weights":"closed";
document.title=`${name} (${r.mode}) · IQ ${r.iq} · LLM IQ Leaderboard`;
document.getElementById("m-name").textContent=name;
// The kind dot is a fixed-size mark in the kind colour: the score bar alone shrinks to a sliver near IQ 100.
document.getElementById("m-org").innerHTML=`${esc(r.org)} · <i class="dot ${r.type}" aria-hidden="true"></i>${kind} · released ${esc(rel(name))} · ${rs.length} thinking mode${rs.length>1?"s":""}`;
const all=rows.indexOf(r)+1,same=rows.filter(x=>x.type===r.type),k=same.indexOf(r)+1;
const fact=(t,v)=>`<div><dt>${t}</dt><dd>${v}</dd></div>`;
const facts=[
  fact("Overall rank",`No. ${all} of ${rows.length} entries`),
  fact(r.type==="open"?"Among open weights":"Among closed",`No. ${k} of ${same.length}`),
  fact("Benchmark",`${r.aa} <span class="sub">of 100</span>`),
  fact("TrackingAI",r.a?`${r.a[0]} <span class="sub">offline test</span>`:"not tested"),
  fact("Parameters",params(name)),
].join("");
const pick=rs.length>1?`<nav class="mpick" aria-label="Thinking modes">${rs.map(x=>`<a href="${href(name,x.mode)}" aria-current="${x===r}">${esc(x.mode)} · ${x.iq}</a>`).join("")}</nav>`:"";
const allRows=rs.map(x=>`<tr aria-current="${x===r}"><td><a href="${href(name,x.mode)}">${esc(x.mode)}</a>${x.a?' <span class="tag">tested</span>':""}</td><td><code>${math(x)}</code></td><td class="iq">${x.iq}</td></tr>`).join("");
const prev=order[i-1],next=order[i+1];
// site.css draws the arrows (the self-hosted fonts have no arrow glyph); "Previous"/"Next" is said to screen readers.
const nav=`<nav class="mnav" aria-label="Other models">${prev?`<a href="${href(prev.name)}" rel="prev"><span class="sr-only">Previous model: </span>${esc(prev.name)}</a>`:"<span></span>"}${next?`<a href="${href(next.name)}" rel="next"><span class="sr-only">Next model: </span>${esc(next.name)}</a>`:""}</nav>`;
main.innerHTML=`<section class="mtop" aria-label="Score">
    <div class="mscore"><span class="eyebrow">${esc(r.mode)} mode</span><span class="big">${r.iq}</span><span class="sub">IQ-style score${r.a?", benchmark and direct test":", from the benchmark"}</span></div>
    <div class="mcalc">${pick}<div class="bar" aria-hidden="true"><i style="width:${pct(r.iq)}%;background:${col(r.type)}"></i></div><span class="sub">IQ scale, 100 to 145</span></div>
    <dl class="facts">${facts}</dl>
  </section>
  <section aria-labelledby="h-calc"><h2 id="h-calc">How the ${esc(r.mode)} score was made</h2><div class="mcalc">${calcBlock(r)}</div></section>
  <section aria-labelledby="h-modes"><h2 id="h-modes">Every thinking mode</h2><div class="allmodes"><table><thead><tr><th>Mode</th><th>Working</th><th>IQ</th></tr></thead><tbody>${allRows}</tbody></table></div></section>
  <section aria-labelledby="h-ev"><h2 id="h-ev">Evidence</h2><div class="detail">${evidence(name)}</div></section>
  ${nav}`;
})();
