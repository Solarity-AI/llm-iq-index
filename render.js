// Shared rendering for the leaderboard (app.js) and the model pages (model.js). Loaded after data.js.
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const col=t=>t==="open"?"var(--open)":"var(--closed)";
const pct=iq=>Math.max(2,Math.min(100,(iq-100)/45*100));
const r1=n=>String(Math.round(n*10)/10);
/** Up to 2 decimals, no trailing zeros: 127.6, 130.85, 135. */
const r2=n=>String(Math.round(n*100)/100);
/** The full working of one mode's IQ, so anyone can check it by hand (same as iqFor in scripts/build.mjs). */
const math=r=>{const est=100+0.6*r.aa;return r.a?`(100 + 0.6 × ${r.aa} + ${r.a[0]}) ÷ 2 = ${r1((est+r.a[0])/2)} → ${r.iq}`:`100 + 0.6 × ${r.aa} = ${r1(est)} → ${r.iq}`};
const tip=r=>r.a?`TrackingAI ${r.a[2]}: offline test ${r.a[0]} · Mensa Norway ${r.a[1]}`:"";
const slugOf=n=>META[n][5];
/** Link to a model's own page (relative, so it works under the GitHub Pages project path); mode marks the clicked entry. */
const modelHref=(name,mode)=>`model.html?m=${encodeURIComponent(slugOf(name))}${mode?`&amp;mode=${encodeURIComponent(mode)}`:""}`;
/** Every board entry (model × mode) of one model, best IQ first. */
const modelRows=name=>rows.filter(r=>r.name===name);

/** Step-by-step working of one mode's IQ: every input number, every intermediate result, the rounding. */
const calcBlock=r=>{
  const prod=0.6*r.aa,mapped=100+prod;
  const steps=[
    ["Artificial Analysis Intelligence Index (v5)",`${r.aa}`,`benchmark for ${r.name}, ${r.mode} mode`],
    ["Mapped to the IQ scale",`100 + 0.6 × ${r.aa} = 100 + ${r2(prod)} = ${r2(mapped)}`,"mapped = 100 + 0.6 × benchmark"],
  ];
  if(r.a){
    steps.push(["TrackingAI offline IQ test",`${r.a[0]}`,`measured for "${r.a[2]}"`]);
    steps.push(["Average of the 2",`(${r2(mapped)} + ${r.a[0]}) ÷ 2 = ${r2(mapped+r.a[0])} ÷ 2 = ${r2((mapped+r.a[0])/2)}`,"IQ = (mapped + TrackingAI) ÷ 2"]);
    steps.push(["Rounded to a whole number",`${r2((mapped+r.a[0])/2)} → ${r.iq}`,`Mensa Norway ${r.a[1]} is shown, not scored`]);
  }else{
    steps.push(["TrackingAI offline IQ test","not tested","this exact mode has no TrackingAI result, so the mapped number stands alone"]);
    steps.push(["Rounded to a whole number",`${r2(mapped)} → ${r.iq}`,"IQ = mapped"]);
  }
  return `<ol class="steps">${steps.map(([k,v,n])=>`<li><span class="k">${esc(k)}</span><code>${esc(v)}</code><span class="sub">${esc(n)}</span></li>`).join("")}</ol>
    <div class="tot" role="note">IQ (${esc(r.mode)}) = <b>${r.iq}</b></div>`;
};

/** Every source number behind a model, each with its link: benchmark per mode, TrackingAI results, release, size. */
const evidence=name=>{
  const rs=modelRows(name),aa=aaUrl(name);
  const bench=rs.map(r=>`<li><b>${esc(r.mode)}</b>: Intelligence Index <b>${r.aa}</b> <span class="sub">Artificial Analysis, v5 · <a href="${esc(aa)}" target="_blank" rel="noopener">source ↗</a></span></li>`).join("");
  const tested=rs.filter(r=>r.a);
  const ta=tested.length?tested.map(r=>`<li><b>${esc(r.mode)}</b>: offline test <b>${r.a[0]}</b> <span class="sub">TrackingAI entry "${esc(r.a[2])}" · <a href="${esc(TA)}" target="_blank" rel="noopener">source ↗</a></span></li><li><b>${esc(r.mode)}</b>: Mensa Norway <b>${r.a[1]}</b> <span class="tag">shown, not scored</span> <span class="sub">TrackingAI · <a href="${esc(TA)}" target="_blank" rel="noopener">source ↗</a></span></li>`).join(""):"";
  const [,,t,a,d]=META[name];
  const size=!t?"Not published yet":d?`${esc(t)}${a?` total, ${esc(a)} active`:" dense"}`:`${esc(t)} <span class="tag">est.</span>`;
  return `<div><h3>Benchmark, per thinking mode</h3><ul>${bench}</ul></div>
    <div><h3>Direct IQ test</h3>${ta?`<ul>${ta}</ul>`:`<p class="sub">TrackingAI has not tested any mode of this model on its offline test, so every mode uses the benchmark mapping alone. <a href="${esc(TA)}" target="_blank" rel="noopener">TrackingAI ↗</a></p>`}</div>
    <div><h3>Release and size</h3><ul><li>Released <b>${esc(rel(name))}</b> <span class="sub">Artificial Analysis · <a href="${esc(aa)}" target="_blank" rel="noopener">source ↗</a></span></li><li>Parameters <b>${size}</b> <span class="sub">${d?"published by the lab, via Artificial Analysis":"not disclosed by the lab; a tier estimate from price and speed"} · <a href="${esc(aa)}" target="_blank" rel="noopener">source ↗</a></span></li></ul></div>`;
};
