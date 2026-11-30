if(typeof rows==="undefined"||typeof calcBlock==="undefined"){const m="The score data did not load. Reload the page; if this keeps happening, the site is being updated.";document.getElementById("rows").innerHTML=`<tr><td colspan="9" class="empty" role="alert">${m}</td></tr>`;throw new Error("data.js or render.js missing")}
const byType={all:rows,closed:rows.filter(r=>r.type==="closed"),open:rows.filter(r=>r.type==="open")};
for(const k in byType)document.getElementById("n-"+k).textContent=byType[k].length;
document.getElementById("m-n").textContent=rows.length;

/** The kind in words, not only by dot color: open weights get a visible tag, closed models a screen-reader label.
 *  The Closed and Open weights tabs already say the kind, so their rows pass tag=false and keep the label only. */
const kind=(r,tag=true)=>r.type!=="open"?`<span class="sr-only"> (closed)</span>`:tag?` <span class="tag kindtag">open<span class="sr-only"> weights</span></span>`:`<span class="sr-only"> (open weights)</span>`;
document.getElementById("podium").innerHTML=topModels(3).map((r,i)=>`<a class="pod" href="${modelHref(r.name,r.mode)}"><span class="rk">No. ${i+1}</span><span class="score">${r.iq}</span><span class="nm"><i class="dot ${r.type}" aria-hidden="true"></i>${esc(r.name)}${kind(r)}</span><span class="md">${esc(r.mode)} mode · benchmark ${r.aa}</span></a>`).join("");

// Board state: tab, search and sort live in the address (?kind=open&q=gpt&sort=rel&dir=asc), so a reload, a shared
// link or the model page's back link shows the same view. Old #open / #closed links still work. URL values are
// only ever compared with the allowed lists below, never used as keys.
const TABS=["all","closed","open"],SORT_KEYS=["iq","aa","rel","params"],PAGE=20;
let tab="all",sortKey="iq",sortDir=-1,limit=PAGE;
const qEl=document.getElementById("q"),sortEl=document.getElementById("sort");
{
  const p=new URLSearchParams(location.search),h=location.hash.slice(1),k=p.get("kind")||h,s=p.get("sort");
  for(const t of TABS)if(t===k)tab=t;
  for(const t of SORT_KEYS)if(t===s)sortKey=t;
  if(p.get("dir")==="asc")sortDir=1;
  qEl.value=(p.get("q")||"").slice(0,80);
}
function save(){
  const p=new URLSearchParams(),q=qEl.value.trim();
  if(tab!=="all")p.set("kind",tab);
  if(q)p.set("q",q);
  if(sortKey!=="iq"||sortDir!==-1){p.set("sort",sortKey);p.set("dir",sortDir<0?"desc":"asc")}
  const s=p.toString(),h=["#open","#closed"].includes(location.hash)?"":location.hash;
  try{history.replaceState(null,"",location.pathname+(s?"?"+s:"")+h)}catch{}
}
const open=new Set();
const size=n=>{const m=/([0-9.]+)([BT])/.exec(META[n][2]||"");return m?+m[1]*(m[2]==="T"?1000:1):-1};
const SORTS={iq:r=>r.iq,aa:r=>r.aa,rel:r=>META[r.name][1],params:r=>size(r.name)};
const SORT_NAMES={iq:"IQ",aa:"benchmark",rel:"release date",params:"parameters"};
/** On phones the sorted-by column is hidden, so its value rides along in the model cell. */
const SORT_VALS={iq:()=>"",aa:r=>`benchmark ${r.aa}`,rel:r=>rel(r.name),params:r=>params(r.name)};
const key=r=>r.name+"|"+r.mode;
function render(){
  const raw=qEl.value.trim(),q=raw.toLowerCase();
  const list=byType[tab];
  const ranked=list.map((r,i)=>[r,i+1]);
  if(sortKey!=="iq"||sortDir!==-1){const f=SORTS[sortKey];ranked.sort(([a],[b])=>{const x=f(a),y=f(b);return (x<y?-1:x>y?1:0)*sortDir||b.iq-a.iq})}
  const hits=ranked.filter(([r])=>(r.name+" "+r.mode+" "+r.org).toLowerCase().includes(q));
  const shown=hits.slice(0,limit),sv=SORT_VALS[sortKey];
  const html=shown.map(([r,n])=>`<tr class="${n<=3?"top3":""}">
    <td class="rank">${String(n).padStart(2,"0")}</td>
    <td><i class="dot ${r.type}" aria-hidden="true"></i><a class="model" href="${modelHref(r.name,r.mode)}">${esc(r.name)}</a> <span class="mode">· ${esc(r.mode)}</span>${kind(r,tab==="all")}${sortKey!=="iq"?`<span class="sortval"> · ${sv(r)}</span>`:""}${r.a?`<button type="button" class="tested" aria-expanded="${open.has(key(r))}" data-key="${esc(key(r))}" title="${esc(tip(r))}">tested</button>${open.has(key(r))?`<span class="tdetail">${esc(tip(r))}<br>IQ = ${math(r)}</span>`:""}`:""}</td>
    <td class="kind hide-sm">${esc(r.org)}</td>
    <td class="num hide-sm">${rel(r.name)}</td>
    <td class="num hide-sm">${params(r.name)}</td>
    <td class="iq" title="${esc(mathText(r))}">${r.iq}</td>
    <td class="barcell hide-sm" aria-hidden="true"><div class="bar"><i style="width:${pct(r.iq)}%;background:${col(r.type)}"></i></div></td>
    <td class="num hide-sm">${r.aa}</td>
    <td class="src hide-sm">${extLink(aaUrl(r.name),"Benchmark","Artificial Analysis model page")}${r.a?extLink(TA,"TrackingAI",tip(r)):""}</td></tr>`).join("");
  // The count, visible: "20 of 60 entries", or how many match the search.
  const count=q?`<b>${hits.length}</b> of ${list.length} entries match “${esc(raw)}”${shown.length<hits.length?` · ${shown.length} shown`:""}`:`<b>${shown.length}</b> of ${list.length} entries`;
  document.getElementById("status").innerHTML=`${count}<span class="sr-only">, sorted by ${SORT_NAMES[sortKey]}, ${sortDir<0?"highest":"lowest"} first</span>`;
  document.getElementById("rows").innerHTML=html||`<tr><td colspan="9" class="empty">No model, mode or company matches “${esc(raw)}”. <button type="button" class="clearbtn">Clear the search</button></td></tr>`;
  const left=hits.length-shown.length;
  document.getElementById("more").hidden=left<=0;
  document.getElementById("more-next").textContent=`Show ${Math.min(PAGE,left)} more`;
  document.getElementById("more-all").hidden=left<=PAGE;
  document.getElementById("more-all").textContent=`Show all ${hits.length}`;
  save();
}
document.getElementById("rows").onclick=e=>{
  if(e.target.closest(".clearbtn")){qEl.value="";limit=PAGE;render();qEl.focus();return}
  const b=e.target.closest("button.tested");if(!b)return;const k=b.dataset.key;open.has(k)?open.delete(k):open.add(k);render();document.querySelector(`button.tested[data-key="${CSS.escape(k)}"]`)?.focus();
};
/** Show more rows, then move focus to the first new row so keyboard and screen-reader users land on it. */
function more(n){const was=document.querySelectorAll("#rows a.model").length;limit=n;render();document.querySelectorAll("#rows a.model")[was]?.focus()}
document.getElementById("more-next").onclick=()=>more(limit+PAGE);
document.getElementById("more-all").onclick=()=>more(Infinity);
function setSort(k,d){
  sortKey=k;sortDir=d;sortEl.value=k+(d<0?"-desc":"-asc");
  for(const o of document.querySelectorAll("th[data-sort]"))o.setAttribute("aria-sort",o.dataset.sort===k?(d<0?"descending":"ascending"):"none");
}
for(const th of document.querySelectorAll("th[data-sort]"))th.querySelector("button").onclick=()=>{const k=th.dataset.sort;setSort(k,sortKey===k?-sortDir:-1);render()};
sortEl.onchange=()=>{const [k,d]=sortEl.value.split("-");for(const t of SORT_KEYS)if(t===k)setSort(t,d==="asc"?1:-1);render()};
function setTab(t){
  tab=t;limit=PAGE;for(const k of TABS){const b=document.getElementById("t-"+k);b.setAttribute("aria-selected",k===t);b.tabIndex=k===t?0:-1}
  document.getElementById("board").setAttribute("aria-labelledby","t-"+t);
  render();
}
for(const k of TABS)document.getElementById("t-"+k).onclick=()=>setTab(k);
document.querySelector("[role=tablist]").onkeydown=e=>{const i=TABS.indexOf(tab),j={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:TABS.length-1}[e.key];if(j===undefined)return;e.preventDefault();const k=TABS[(j+TABS.length)%TABS.length];setTab(k);document.getElementById("t-"+k).focus()};
qEl.oninput=()=>{limit=PAGE;render()};
setSort(sortKey,sortDir);setTab(tab);

/** Model cards in board order: each model by its best mode, highest IQ first (as the podium and model pages). Each card
 *  is 1 native <details>, closed by default: closed it shows the overall rank (as on the podium and the Pick a model
 *  list), name, company, release, size, best IQ and the best mode's benchmark; open it adds every mode's IQ and bar,
 *  the math, the model page link and "Show in leaderboard". The summary holds no link or button (nothing interactive
 *  inside a <summary>), so the model page link sits in the open part. id="card-<slug>" lets a link open 1 card. */
const order=topModels(rows.length);
function cards(type){
  return order.map((t,n)=>[t,n+1]).filter(([t])=>t.type===type).map(([{name,org},n])=>{
    const rs=modelRows(name),b=rs[0];
    return `<details class="card" id="card-${esc(slugOf(name))}"><summary><span class="row"><span class="who"><span class="rk">No. ${n}</span><span class="nm">${esc(name)}</span><span class="org">${esc(org)} · ${rel(name)} · <span class="nw">${params(name)}</span></span></span><span class="big"><span class="sr-only">IQ </span>${b.iq}</span></span>
    <span class="key">${esc(b.mode)} mode · benchmark ${b.aa} · ${rs.length} mode${rs.length>1?"s":""}</span><span class="bar" aria-hidden="true"><i style="width:${pct(b.iq)}%;background:${col(type)}"></i></span><span class="cue"><span class="shut">Every mode and the math</span><span class="opened">Show less</span></span></summary>
    <div class="body"><div class="modes">${rs.map(r=>`<div class="mrow"><span>${esc(r.mode)}${r.a?` <i class="tmark" title="Measured by TrackingAI" aria-hidden="true"></i><span class="sr-only">, measured by TrackingAI</span>`:""}</span><div class="bar" aria-hidden="true"><i style="width:${pct(r.iq)}%;background:${col(type)}"></i></div><b>${r.iq}</b></div>`).join("")}</div>
    <div class="calc"><h3>The math</h3><ul>${rs.map(r=>`<li><span>${esc(r.mode)}</span> <code>${math(r)}</code></li>`).join("")}</ul></div>
    <div class="links"><a class="pagelink" href="${modelHref(name)}">Open the page for ${esc(name)}</a><button type="button" class="showbtn" data-model="${esc(name)}">Show in leaderboard</button></div></div></details>`;
  }).join("");
}
document.getElementById("closed").innerHTML=cards("closed");
document.addEventListener("click",e=>{const b=e.target.closest(".showbtn");if(!b)return;qEl.value=b.dataset.model;setTab("all");document.getElementById("h-board").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});qEl.focus({preventScroll:true})});
document.getElementById("open").innerHTML=cards("open");
/** A link to 1 card (index.html#card-<slug>) opens it; the browser scrolls to it. */
function openCard(){const h=location.hash.slice(1);if(/^card-[a-z0-9-]+$/.test(h)){const c=document.getElementById(h);if(c&&"open" in c){c.open=true;c.scrollIntoView()}}}
openCard();onhashchange=openCard;

try{document.getElementById("upd").textContent=new Date(UPDATED).toLocaleString("en-GB",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",timeZone:"UTC",timeZoneName:"short"})}catch{}
