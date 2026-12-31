const V={pro:["✓","Pro"],proti:["✕","Proti"],zdrzel:["−","Zdržel/a se"],nehlasoval:["∅","Nehlasoval/a"]};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const datum=d=>d?d.slice(0,10).split("-").reverse().map(Number).join(". "):"";
const icon=v=>`<span class="icon ${V[v]?v:""}" title="${V[v]?V[v][1]:"Neuvedeno"}">${V[v]?V[v][0]:"?"}</span>`;
let data;
function clean(html){
  const d=new DOMParser().parseFromString(html||"","text/html");
  d.querySelectorAll("script,style,object,embed,form").forEach(e=>e.remove());
  d.querySelectorAll("*").forEach(e=>[...e.attributes].forEach(a=>{if(/^on/i.test(a.name)||/^\s*javascript:/i.test(a.value))e.removeAttribute(a.name)}));
  return d.body.innerHTML;
}
const newest=l=>l.map((x,i)=>({...x,_i:i})).sort((a,b)=>String(b.datum).localeCompare(String(a.datum)));
const count=h=>{const c={pro:0,proti:0,zdrzel:0,nehlasoval:0};data.z.forEach(s=>s.clenove.forEach(m=>{if(h[m.id] in c)c[h[m.id]]++}));return c};
// K přijetí je potřeba nadpoloviční většina všech zastupitelů (11 z 21).
const passed=h=>count(h).pro>data.z.reduce((n,s)=>n+s.clenove.length,0)/2;
const badge=h=>`<span class="result ${passed(h)?"ok":""}">${passed(h)?"PŘIJATO":"NEPŘIJATO"}</span>`;
// Odkaz podle data a názvu, aby se po přidání dalšího záznamu neposunul.
const key=x=>encodeURIComponent(`${x.datum}-${x.nazev||x.nadpis}`);
const aCard=a=>`<a class="card" href="#/clanek/${key(a)}"><small>${esc(a.typ)} · ${datum(a.datum)}</small><h3>${esc(a.nadpis)}</h3><div>${esc(a.perex)}</div></a>`;
const hCard=h=>`<a class="card" href="#/detail/${key(h)}"><small>Zastupitelstvo ${datum(h.datum)}</small><h3>${esc(h.nazev)}</h3>${badge(h)}</a>`;
const grid=(l,f)=>l.length?`<div class="grid">${l.map(f).join("")}</div>`:"<p>Zatím tu nic není.</p>";
// Hlasování seskupená podle data zastupitelstva (nejnovější nahoře).
let opened="";
const groups=H=>{const g={};H.forEach(h=>(g[String(h.datum).slice(0,10)]??=[]).push(h));
  return Object.entries(g).map(([d,l])=>`<details class="meeting"${d===opened?" open":""}><summary>Zastupitelstvo ${datum(d)}<small>Počet hlasování: ${l.length}</small></summary>${grid(l.sort((a,b)=>a._i-b._i),hCard)}</details>`).join("")||"<p>Zatím tu nic není.</p>"};
// Podíl hlasování, kde je u zastupitele "Nehlasoval/a".
const absence=(H,id)=>{const l=H.filter(h=>V[h[id]]);return l.length?`${Math.round(100*l.filter(h=>h[id]==="nehlasoval").length/l.length)} %`:"–"};
function render(){
  const [,page="",id]=location.hash.split("/");
  // Skryté záznamy se na webu nezobrazují ani nezapočítávají.
  const A=newest(data.a).filter(x=>!x.skryto),H=newest(data.h).filter(x=>!x.skryto);let out;
  if(page==="clanky")out=`<h2>Články a novinky</h2>${grid(A,aCard)}`;
  else if(page==="hlasovani")out=`<h2>Jmenovité hlasování</h2><p>Vyberte zastupitelstvo.</p>${groups(H)}`;
  else if(page==="clanek"){const a=A.find(x=>key(x)===id);
    out=a?`<article><div class="hero"><h1>${esc(a.nadpis)}</h1><p>${esc(a.typ)} · ${datum(a.datum)}</p></div>${a.obrazek?`<img src="${esc(a.obrazek)}" alt="">`:""}${clean(a.text)}</article>`:"<p>Článek nenalezen.</p>";}
  else if(page==="detail"){const h=H.find(x=>key(x)===id);
    if(!h)out="<p>Hlasování nenalezeno.</p>";else{opened=String(h.datum).slice(0,10);const c=count(h);
    out=`<div class="hero"><h1>${esc(h.nazev)}</h1><p>Zastupitelstvo ${datum(h.datum)}</p></div><p>${esc(h.popis)}</p>${/^https:\/\//.test(h.video||"")?`<p><a href="${esc(h.video)}">Záznam z jednání</a></p>`:""}${badge(h)}
    <div class="totals">${Object.keys(V).map(k=>`<div>${icon(k)}${V[k][1]}: ${c[k]}</div>`).join("")}</div>
    <div class="parties">${data.z.map(s=>`<div class="party"><h3>${esc(s.strana)}</h3>${s.clenove.map(m=>`<div class="person">${icon(h[m.id])}${esc(m.jmeno)}</div>`).join("")}</div>`).join("")}</div>`;}}
  else if(page==="zastupitele")out=`<h2>Jak kdo hlasoval</h2><p>Součet za všechna zveřejněná hlasování. Poslední sloupec udává, v kolika procentech z nich zastupitel nehlasoval.</p><div class="table"><table><tr><th>Zastupitel</th><th>Strana</th>${Object.values(V).map(v=>`<th>${v[1]}</th>`).join("")}<th>Nehlasoval/a v %</th></tr>${data.z.flatMap(s=>s.clenove.map(m=>`<tr><td>${esc(m.cele||m.jmeno)}</td><td>${esc(s.strana)}</td>${Object.keys(V).map(k=>`<td>${H.filter(h=>h[m.id]===k).length}</td>`).join("")}<td>${absence(H,m.id)}</td></tr>`)).join("")}</table></div>`;
  else out=`<div class="hero"><h1>Světlá přehledně</h1><p>Co se děje na zastupitelstvu, srozumitelně.</p></div><h2>Nejnovější</h2>${grid(A.slice(0,6),aCard)}<h2>Poslední hlasování</h2>${grid(H.slice(0,6),hCard)}`;
  document.getElementById("obsah").innerHTML=out;scrollTo(0,0);
}
const load=f=>fetch(`content/${f}.json`,{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error(r.status);return r.json()});
// Hlasování jsou uložená po zastupitelstvech, web si z nich udělá jeden seznam s datem.
const flatten=f=>(f.zastupitelstva||[]).filter(m=>!m.skryto).flatMap(m=>(m.hlasovani||[]).map(v=>({...v,datum:m.datum})));
Promise.all(["clanky","hlasovani","zastupitele"].map(load)).then(([a,h,z])=>{data={a,h:flatten(h),z};render();addEventListener("hashchange",render)})
  .catch(()=>document.getElementById("obsah").textContent="Obsah se nepodařilo načíst.");
