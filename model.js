// Renders one model's page (model.html?m=<slug>&mode=<mode>): its IQ per thinking mode, the full calculation
// number by number, and every source number with its link. The mode in the URL picks the entry shown first;
// without one (or with an unknown one) the model's best mode is shown. Every mode's working is listed too.
(()=>{
const main=document.getElementById("model");
if(typeof rows==="undefined"||typeof calcBlock==="undefined"){main.innerHTML='<p class="empty" role="alert">The score data did not load. Reload the page; if this keeps happening, the site is being updated.</p>';return}
try{document.getElementById("upd").textContent=new Date(UPDATED).toLocaleString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})}catch{}
// Back to the board as the visitor left it: when they came from a searched, filtered or sorted board, the back link
// reuses that board address (same origin only) and lands on the table.
try{
  const ref=new URL(document.referrer),board=new URL("./",location.href).pathname;
  if(ref.origin===location.origin&&(ref.pathname===board||ref.pathname===board+"index.html")&&ref.search){
    const back=document.querySelector(".back");back.href="./"+ref.search+"#h-board";back.textContent="← Back to the leaderboard";
  }
}catch{}
const p=new URLSearchParams(location.search);
const slug=p.get("m")||"",want=p.get("mode")||"";
// Models in board order (each by its best mode); the URL value is only ever compared, never used as a key.
const order=topModels(rows.length);
const i=order.findIndex(r=>slugOf(r.name)===slug);
if(i<0){
  document.getElementById("m-name").textContent="Model not found";
  document.title="Model not found · LLM IQ Leaderboard";
  const top=topModels(3).map(t=>`<li><a href="${modelHref(t.name)}"><i class="dot ${t.type}" aria-hidden="true"></i>${esc(t.name)}</a><span class="iq">${t.iq}</span></li>`).join("");
  main.innerHTML=`<section class="nf" aria-label="Model not found"><p class="lede">No model on the leaderboard matches “${esc(slug)}”. It may have left the top 10 of its kind.</p><a class="btn" href="./">See all 20 models</a><div class="nftop"><div class="eyebrow" id="h-top">Top three models</div><ol aria-labelledby="h-top">${top}</ol></div></section>`;
  return;
}
const name=order[i].name,rs=modelRows(name);
const r=rs.find(x=>x.mode===want)||rs[0];
const kind=r.type==="open"?"open weights":"closed";
document.title=`${name} (${r.mode}) · IQ ${r.iq} · LLM IQ Leaderboard`;
document.getElementById("m-name").textContent=name;
document.getElementById("m-org").textContent=`${r.org} · ${kind} · released ${rel(name)} · ${rs.length} thinking mode${rs.length>1?"s":""}`;
const all=rows.indexOf(r)+1,same=rows.filter(x=>x.type===r.type),k=same.indexOf(r)+1;
const fact=(t,v)=>`<div><dt>${t}</dt><dd>${v}</dd></div>`;
const facts=[
  fact("Overall rank",`No. ${all} of ${rows.length} entries`),
  fact(r.type==="open"?"Among open weights":"Among closed",`No. ${k} of ${same.length}`),
  fact("Benchmark",`${r.aa} <span class="sub">of 100</span>`),
  fact("TrackingAI",r.a?`${r.a[0]} <span class="sub">offline test</span>`:"not tested"),
  fact("Parameters",params(name)),
].join("");
const pick=rs.length>1?`<nav class="mpick" aria-label="Thinking modes">${rs.map(x=>`<a href="${modelHref(name,x.mode)}" aria-current="${x===r}">${esc(x.mode)} · ${x.iq}</a>`).join("")}</nav>`:"";
const allRows=rs.map(x=>`<tr aria-current="${x===r}"><td><a href="${modelHref(name,x.mode)}">${esc(x.mode)}</a>${x.a?' <span class="tag">tested</span>':""}</td><td><code>${esc(math(x))}</code></td><td class="iq">${x.iq}</td></tr>`).join("");
const prev=order[i-1],next=order[i+1];
const nav=`<nav class="mnav" aria-label="Other models">${prev?`<a href="${modelHref(prev.name)}">← ${esc(prev.name)}</a>`:"<span></span>"}${next?`<a href="${modelHref(next.name)}">${esc(next.name)} →</a>`:""}</nav>`;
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
