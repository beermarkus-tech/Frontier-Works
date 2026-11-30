'use strict';
/* ================= UI ================= */
const UI={tool:null,rot:0,cat:'log',sel:null,panel:null,hl:{types:[],free:true}};   // hl: temporary node highlights (not saved)
const $=id=>document.getElementById(id);
let toastT=0;function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2600);}
const IICON={};
function itemIcon(id){if(IICON[id])return IICON[id];const c=document.createElement('canvas');c.width=c.height=40;const g=c.getContext('2d');g.translate(20,20);paintItem(g,id,30);return IICON[id]=c.toDataURL();}
const dot=it=>`<img class="ii" src="${itemIcon(it)}" alt="">`;
const nm=it=>dot(it)+IT[it].n;
const fmt=n=>n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e4?(n/1e3).toFixed(1)+'k':(Math.round(n*10)/10).toString();
function costHtml(c,mult){mult=mult||1;const ks=Object.keys(c);if(!ks.length)return'<span class="cc">free</span>';return ks.map(k=>{const ok=(S.inv[k]||0)>=c[k]*mult;return`<span class="cc ${ok?'':'bad'}" title="${IT[k].n} — have ${fmt(S.inv[k]||0)}">${dot(k)}${c[k]*mult}</span>`;}).join('');}
function footprint(id,tx,ty){const w=B[id].w;return{x:tx-Math.floor((w-1)/2),y:ty-Math.floor((w-1)/2)};}
const CAT_ICON={bp:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',fluid:'<path d="M12 3c3.5 4.5 6 7.6 6 10.5a6 6 0 0 1-12 0C6 10.6 8.5 7.5 12 3z"/><path d="M9.5 14.5a2.6 2.6 0 0 0 2.5 2.5"/>',trans:'<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="6" r="2.5"/><path d="M7.5 6h9M12 6v4"/><rect x="8" y="10" width="8" height="5" rx="1.5"/><path d="M10 15l-1 5M14 15l1 5"/>',sign:'<rect x="3" y="4" width="18" height="11" rx="2"/><path d="M8 15v6M16 15v6M7 9h10"/>',log:'<rect x="2" y="9" width="20" height="6" rx="3"/><path d="M7 12h.01M12 12h.01M17 12h.01"/>',ext:'<path d="M14.5 3.5c3 0 6 3 6 6M3 21l9.5-9.5M8 5c3.5-2 8-1.5 11 1.5"/>',prod:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',pow:'<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>'};
const TICON={};
function makeIcon(id){
 const S2=96,c=document.createElement('canvas');c.width=c.height=S2;const g=c.getContext('2d'),d=B[id];
 if(isLine(d.k)){const u=S2*0.5;g.lineCap='butt';const y=S2/2;
  if(d.k==='belt'){g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=u*0.92;g.beginPath();g.moveTo(8,y);g.lineTo(S2-8,y);g.stroke();g.strokeStyle=d.col;g.lineWidth=u*0.84;g.stroke();g.strokeStyle='#202328';g.lineWidth=u*0.66;g.stroke();g.setLineDash([u*0.06,u*0.19]);g.strokeStyle='#454b55';g.lineWidth=u*0.6;g.stroke();g.setLineDash([]);
   const it=itemSprite('iron_plate',u*0.55);g.drawImage(it,S2/2-it.width/2,y-it.height/2);}
  else{g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=u*0.54;g.beginPath();g.moveTo(8,y);g.lineTo(S2-8,y);g.stroke();g.strokeStyle=d.col;g.lineWidth=u*0.46;g.stroke();g.strokeStyle='#3d8ee6';g.lineWidth=u*0.26;g.stroke();g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=u*0.06;g.stroke();g.fillStyle=shade(d.col,-35);g.fillRect(S2/2-3,y-u*0.3,6,u*0.6);}}
 else if(d.k==='router'||d.k==='cross'){const u=S2*0.7;drawRouter(g,{d:id,k:d.k,dir:0},(S2-u)/2,(S2-u)/2,u);}
 else if(d.k==='pole'){const u=S2*0.8;drawPole(g,{d:id},(S2-u)/2,(S2-u)/2,u);}
 else{const w=d.w,u=S2/(w+0.55);g.translate(u*0.14,u*0.08);paintB(g,id,w*u,u);}
 return c.toDataURL();
}
const toolIcon=id=>TICON[id]||(TICON[id]=makeIcon(id));
let toolsKey='';
function buildCats(){$('cats').innerHTML=CATS.map(([k,n])=>`<button class="cat ${UI.cat===k?'on':''}" data-act="cat" data-v="${k}"><svg class="i" viewBox="0 0 24 24">${CAT_ICON[k]}</svg><span>${n}</span></button>`).join('');toolsKey='';buildTools();}
function buildTools(){
 const list=Object.values(B).filter(d=>d.cat===UI.cat&&ub(d.id)&&onWorld(d,S.w||'home')),   /* world-locked buildings only show on their world (Session 51) */key=UI.cat+':'+list.map(d=>d.id).join(',');
 if(key!==toolsKey){toolsKey=key;const el=$('tools');
  el.innerHTML=list.map(d=>`<button class="tool" data-act="tool" data-v="${d.id}" title="${d.n}"><img src="${toolIcon(d.id)}" alt=""><span>${d.n}</span></button>`).join('')||'<span class="muted" style="padding:10px">Nothing unlocked here yet — check Goals.</span>';}
 refreshTools();updInfo();
}
function refreshTools(){for(const b of $('tools').children){const id=b.dataset&&b.dataset.v;if(!id)continue;b.classList.toggle('poor',!afford(B[id].cost));b.classList.toggle('on',UI.tool===id);}}
function updInfo(){
 const t=UI.tool;let h;
 if(t==='clr')h='<b>Eraser</b><span class="hint">Swipe over belts, splitters, mergers, crossings & pipes to empty them · tap a machine to empty it · items go back to stock</span>';
 else if(t==='del')h='<b>Dismantle</b><span class="hint">Tap to remove (full refund) · drag across belts, pipes & poles to clear them</span>';
 else if(t&&B[t])h=`<b>${B[t].n}</b>${costHtml(B[t].cost)}<span class="hint">${B[t].desc||''}</span>`;
 else if(UI.zoneCut)h='<b>Cut area</b><span class="hint">Drag over the part of the zone to remove · Esc cancels</span>';
 else if(t==='paste')h=`<b>Paste settings</b><span class="hint">Tap each ${UI.clip?B[UI.clip.d].n:'building'} to give it the copied settings · the hand button or Esc stops</span>`;
 else if(t==='bppaste')h=`<b>${BPS[UI.bp]?String(BPS[UI.bp].name).replace(/</g,'&lt;'):'Blueprint'}</b>${BPS[UI.bp]?costHtml(bpCost(BPS[UI.bp])):''}<span class="hint">Tap the map to move it there · long-press inside it and drag to slide it · then Build here</span>`;
 else if(t==='zone')h='<b>Factory Zone</b><span class="hint">Drag a rectangle to mark a factory · touching a zone makes it bigger · tap a zone to rename it</span>';
 else if(UI.wireFrom)h='<b>Connect wire</b><span class="hint">Tap a pole, tower, switch or generator in range · Esc cancels</span>';
 else if(UI.moveId)h='<b>Move</b><span class="hint">Pan to the new spot and tap where it should go · Esc cancels · tip: long-press a building to drag it</span>';
 else if(UI.linkFrom)h='<b>Drone route</b><span class="hint">Tap the destination Drone Pad · tap anywhere else to cancel</span>';
 else h='<span class="hint">Tap anything to inspect · drag to pan · pinch or scroll to zoom · pick a building below to place it</span>';
 if(typeof bpBar==='function')bpBar();
 if($('info').__h!==h){$('info').__h=h;$('info').innerHTML=h;}
 $('fInspect').classList.toggle('on',!t);$('fDel').classList.toggle('on',t==='del');$('fClr').classList.toggle('on',t==='clr');$('fRot').firstElementChild.style.transform=`rotate(${UI.rotA}deg)`;
}
/* worlds you have reached: travel between them (Session 49) */
function worldsHtml(){const ids=[S.w||'home',...Object.keys(S.worlds||{})].filter((v,i,a)=>a.indexOf(v)===i&&WORLDS[v]);
 return'<div class="muted">Every world you have reached. Unlocks and tiers count everywhere; each world has its own buildings and its own stock.</div>'+ids.map(id=>{const W=WORLDS[id],here=id===(S.w||'home');
  return`<div class="card"><div class="row"><b>${W.ic} ${W.n}</b>${here?'<span class="plok">you are here</span>':`<button class="btn chip on" data-act="travel" data-v="${id}">Travel</button>`}</div>${bgHtml(id,here)}</div>`;}).join('')
  +(typeof freightWorldsHtml==='function'?freightWorldsHtml():'')+'<div class="muted" style="margin-top:6px">Worlds you are not on keep producing: whatever their factories delivered into the Base Core per minute (measured over your last few minutes there) keeps arriving in that world\u2019s stock while you are away.</div>';}
function bgHtml(id,here){const r=here?coreRates():S.worlds[id]&&S.worlds[id].WS.bg&&S.worlds[id].WS.bg.r,ks=r?Object.keys(r).filter(k=>r[k]*60>=0.05).sort((a,b)=>r[b]-r[a]):[];
 if(here&&!r)return`<div class="muted">Measuring deliveries into the Base Core… (${Math.max(1,Math.ceil((60-CORE.b.length*10-CORE.acc)/10)*10)} s until the first estimate)</div>`;
 if(!ks.length)return`<div class="muted">${here?'Nothing is delivered into the Base Core right now.':'Produces nothing in the background (nothing reached its Base Core).'}</div>`;
 return`<div class="muted" style="margin:4px 0 2px">${here?'Delivered into the Base Core now:':'Keeps producing while you are away:'}</div>`+ks.slice(0,8).map(k=>`<div class="row"><span>${nm(k)}</span><span>${fmt(r[k]*60)}/min</span></div>`).join('')+(ks.length>8?`<div class="muted">and ${ks.length-8} more</div>`:'');}
function travel(id){const W=WORLDS[id];if(!W||id===(S.w||'home'))return;closePanel();setTool(null);const tv=$('travel');$('travelTxt').innerHTML=`${W.ic} ${W.n.toUpperCase()}<small>TRAVELLING…</small>`;
 tv.classList.add('on');requestAnimationFrame(()=>tv.classList.add('vis'));sfx('click');
 setTimeout(async()=>{switchWorld(id);try{await save();}catch(e){}setTimeout(()=>{tv.classList.remove('vis');setTimeout(()=>tv.classList.remove('on'),400);const bl=bgLast,ks=bl?Object.keys(bl.got):[];toast((ks.length?`Arrived: ${W.n} · while you were away (${fmtSec(bl.el)}): ${ks.sort((a,b)=>bl.got[b]-bl.got[a]).slice(0,3).map(k=>`+${fmt(bl.got[k])} ${IT[k].n}`).join(', ')}${ks.length>3?' …':''}`:`Arrived: ${W.n}`)+(bl&&bl.dy?` · ☀ ${bl.dy} launched to the Dyson Sphere`:''));},500);},420);}
/* Copy / paste settings between buildings of the same type (Session 50): recipe, clock, on/off, logic-splitter rules, valve, sign text.
   UI.clip = {d, s}. "Paste onto others" = tool 'paste' (tap each building). A recipe change refunds the old buffers like the recipe buttons. */
const CLIP_K=['r','clock','off','lr','vr','vm','tx','tc'];
function setRecipe(e,v){if(e.r===v)return;for(const b of [e.inb,e.outb])for(const k in b)give(k,Math.floor(b[k]));if(e.run&&RC[e.r])for(const k in RC[e.r].i)give(k,RC[e.r].i[k]);e.inb={};e.outb={};e.run=false;e.prog=0;e.r=v;e._efT=0;e._ef=0;e._efw={};}   /* new recipe: efficiency history starts fresh (Session 39x) */
function clipable(e){const d=B[e.d];return e.k==='mach'||e.k==='drill'||e.k==='pump'||e.k==='gen'||e.k==='sign'||(e.k==='router'&&(d.sub==='logic'||d.sub==='valve'));}
function clipOf(e){const s={};for(const k of CLIP_K)if(e[k]!==undefined&&e[k]!==null)s[k]=JSON.parse(JSON.stringify(e[k]));return s;}
function clipApply(e,s){if(e.k==='mach'&&'r' in s&&s.r!==e.r&&(!s.r||(RC[s.r]&&ur(s.r))))setRecipe(e,s.r);
 for(const k of CLIP_K){if(k==='r'||!(k in s))continue;let v=JSON.parse(JSON.stringify(s[k]));if(k==='clock')v=Math.max(0.1,Math.min(S.oc?2.5:1,v));e[k]=v;}topoDirty=true;}
function clipHtml(e){if(!clipable(e))return'';const same=UI.clip&&UI.clip.d===e.d;
 return`<h4>Settings</h4><div class="btnrow"><button class="btn" data-act="clipCopy">📋 Copy settings</button>${same?'<button class="btn" data-act="clipPaste">Paste settings</button><button class="btn" data-act="clipTool">Paste onto others</button>':''}</div>${UI.clip&&!same?`<div class="muted">Copied settings are from a ${B[UI.clip.d].n}: they only paste onto the same building.</div>`:''}`;}
function setTool(t){if(t!==UI.tool){UI.bpAt=null;UI.wireStart=null;}UI.tool=t;linePrev=null;refreshTools();updInfo();}
function setHTML(el,h){if(el&&el.__h!==h){el.__h=h;el.innerHTML=h;}}

/* ---------- panels ---------- */
function openPanel(kind,arg){const same=UI.panel&&UI.panel.kind===kind&&UI.panel.arg===arg;UI.panel={kind,arg};const p=$('panel');p.classList.remove('hidden');if(!same){p.classList.remove('in');void p.offsetWidth;p.classList.add('in');$('pbody').scrollTop=0;}renderPanel(true);}
function closePanel(){UI.panel=null;UI.sel=null;$('panel').classList.add('hidden');}
/* Automatic closes (tapping empty map, picking a building, Esc) are skipped while the panel is pinned (OPT.pin) */
function autoClose(){if(!OPT.pin)closePanel();}
function renderPanel(full){
 const P=UI.panel;if(!P)return;const body=$('pbody'),pi=$('picon');
 if(P.kind==='ent'){const e=ents.get(P.arg);if(!e){closePanel();return;}
  if(full){$('plLeftBtn').style.display='none';$('ptitle').textContent=B[e.d].n;$('pbuild').textContent='';$('ppinBtn').classList.toggle('on',!!OPT.pin);$('preload').style.display='none';pi.src=toolIcon(e.d);pi.style.display='';body.__h=null;body.innerHTML=entStatic(e)+'<div id="pdyn"></div>';}
  setHTML($('pdyn'),entDyn(e));setHTML($('pbuild'),effChip(e));return;}
 pi.style.display='none';
 const map={find:['Find resources',findHtml],inv:['Items & Crafting',invHtml],ms:['Goals',msHtml],stats:['Production',statsHtml],menu:['Menu',menuHtml],node:['Resource Node',nodeHtml],codex:['Recipe Codex',codexHtml],plan:['Production Planner',planHtml],zone:['Factory Zone',zoneHtml],dsg:['Design piece',dsgHtml],bplib:['Blueprints',bplibHtml],worlds:['Worlds',worldsHtml],train:['Train',trainHtml]};
 const [title,fn]=map[P.kind];
 if(!full&&(P.kind==='menu'||P.kind==='codex'||P.kind==='plan'||P.kind==='zone'||P.kind==='dsg'||P.kind==='bplib'||P.kind==='train'))return;
 $('ptitle').textContent=title;$('pbuild').textContent=P.kind==='menu'?'Build '+BUILD:'';$('ppinBtn').classList.toggle('on',!!OPT.pin);$('preload').style.display=P.kind==='menu'?'inline-flex':'none';$('plLeftBtn').style.display=P.kind==='plan'?'inline-flex':'none';
 if(P.kind==='node'){pi.src=itemIcon(NODE_T[P.arg.t][0]);pi.style.display='';}
 const st=body.scrollTop;setHTML(body,fn(P.arg));body.scrollTop=st;
}

function perMin(r,amt,clock){return amt*60/r.t*(clock||1);}
function recLine(r,clock){const i=Object.keys(r.i).map(k=>`<span class="ing">${dot(k)}${r.i[k]} ${IT[k].n} <small>${fmt(perMin(r,r.i[k],clock))}/m</small></span>`).join(' + ');const o=Object.keys(r.o).map(k=>`<span class="ing">${dot(k)}${r.o[k]} ${IT[k].n} <small>${fmt(perMin(r,r.o[k],clock))}/m</small></span>`).join(' + ');return`${i}<br>→ ${o} <small>· ${r.t}s</small>`;}
function entStatic(e){
 const d=B[e.d];let h=`<div class="muted" style="margin-bottom:6px">${d.desc||''}</div>`;
 if(e.k==='mach'){
  h+=`<h4>Recipe</h4>`;
  const rs=RL.filter(r=>r.m===d.mt&&ur(r.id));
  // with a recipe set, only that one shows (tap it to see the others); a new machine shows the full list
  const all=!e.r||UI.recOpen===e.id||!rs.some(r=>r.id===e.r),list=all?rs:rs.filter(r=>r.id===e.r);
  h+=list.map(r=>`<button class="btn rec ${e.r===r.id?'on':''}" data-act="setRec" data-v="${r.id}"><b>${r.n}</b>${!all?'<span class="recmore">Change ▾</span>':e.r===r.id&&rs.length>1?'<span class="recmore">▴</span>':''}<br>${recLine(r,e.clock)}</button>`).join('')||'<div class="muted">No recipes unlocked for this machine yet.</div>';
 }
 if((e.k==='drill'&&e.node)||e.k==='pump')h+=`<div style="margin:4px 0 8px"><button class="btn" data-act="planDrill">📐 Plan this ${e.k==='drill'?'drill':'pump'}</button></div>`;
 if(e.k==='mach'||e.k==='drill'||e.k==='pump'){
  const mx=S.oc?250:100;h+=`<h4>Clock speed</h4><div class="clockv" id="clockv">${Math.round(e.clock*100)}%</div><input type="range" min="10" max="${mx}" step="1" value="${Math.round(e.clock*100)}" data-act="clock"><div class="chips clockbtns">${[-10,-1,1,10].map(v=>`<button class="btn chip" data-act="clockStep" data-v="${v}">${v>0?"+":"−"}${Math.abs(v)}</button>`).join("")}</div>${S.oc?'':'<div class="muted">Overclocking above 100% unlocks with “Steelworks”.</div>'}<div class="muted">Power use scales with clock^1.6.</div>`;
 }
 /* why can't an output pass items on? (Session 39ab: a belt drawn towards a splitter looks fine but refuses everything) */
 const outNote=o=>{const t=entAt(e.x+DX[o],e.y+DY[o]),back=(o+2)&3;if(!t)return'Nothing attached here.';
  if(fluidOnly(t))return'⚠ A pipe piece is attached here, not a belt.';
  if(isLine(t.k)&&t.dir===back)return'⚠ The belt here points <b>into</b> the splitter, so it takes nothing. Rotate it to point away, or redraw it starting at the splitter.';
  if(t.k==='router'){const s2=B[t.d].sub;if((s2==='split'||s2==='logic')&&t.dir!==o)return'⚠ The splitter here only takes items from its back side.';if(s2==='merge'&&t.dir===back)return'⚠ The merger here faces this way: that is its output side.';}
  if(t.k==='mach'||t.k==='gen'||t.k==='storage'||t.k==='core'||t.k==='incin'||t.k==='dpad'||t.k==='cross')return'';
  if(!isLine(t.k)&&t.k!=='router')return'⚠ Nothing here takes items.';return'';};
 const noteHtml=o=>{const n=outNote(o);return n?`<div class="${n[0]==='⚠'?'plbad':'muted'}" style="margin:2px 0 4px">${n}</div>`:'';};
 if(e.k==='bpst')h+=stHtml(e);   /* Blueprint Station */
 if(typeof trainStatic==='function')h+=trainStatic(e);
 if(e.k==='soutlet'){const ks=Object.keys(IT).filter(k=>!IT[k].f).sort((a,b)=>IT[a].n.localeCompare(IT[b].n));h+=`<h4>Item</h4><select class="wide" data-act="outItem">${['',...ks].map(k=>`<option value="${k}" ${k===(e.oi||'')?'selected':''}>${k?IT[k].n+((S.inv[k]||0)>0?` (${fmt(S.inv[k])} in stock)`:''):'– choose an item –'}</option>`).join('')}</select><div class="muted" style="margin-top:4px">Connect a belt leading away from the outlet.</div>`;}   /* Stock Outlet (Session 62c) */
 if(typeof roverStatic==='function')h+=roverStatic(e);
 if(typeof freightStatic==='function')h+=freightStatic(e);   /* Train Stop, Cargo Bay (Session 56) */
 h+=clipHtml(e);   /* copy / paste settings (Session 50) */
 if(e.k==='router'&&d.sub==='valve'){const why={pipe:'⚠ Needs a pipe on both ends: behind the valve (fluid comes in) and in front (the arrow side).',same:'⚠ Both ends are the same pipe network, so the valve can do nothing. The two sides must only be connected through the valve.',mix:'⚠ The pipe in front holds a different fluid.',empty:'Nothing to pass on: the pipe behind is empty.',full:'The pipe in front is full: it takes no more right now.',topped:'Top up: the pipe ahead is at least half full, so the valve waits until it needs more.'}[e.vwhy];
  h+=`<h4>Mode</h4><div class="chips"><button class="btn chip ${e.vm?'':'on'}" data-act="valveMode" data-v="0">Fixed limit</button><button class="btn chip ${e.vm?'on':''}" data-act="valveMode" data-v="1">Top up</button></div>
   <div class="muted" style="margin:2px 0 4px">${e.vm?'Lets fluid through only while the pipe ahead is under half full (still at most the limit). For loops: what the machines give back is used first, outside fluid only fills the gap.':'Always passes up to the limit, as long as the pipe ahead has room.'}</div>
   <h4>Flow limit</h4><div class="row"><span>At most</span><b>${e.vr} m³/min${e.vr?'':' (shut)'}</b></div><div class="chips">${[-60,-10,-1,1,10,60].map(v=>`<button class="btn chip" data-act="valveAdj" data-v="${v}">${v>0?'+':'−'}${Math.abs(v)}</button>`).join('')}<button class="btn chip" data-act="valveSet" data-v="0">Shut</button></div>
   <div class="row"><span>Flowing now</span><span>${Math.round(e.vb&&e.vb.fw&&e.vb.fw.get(e)?flowOf(e.vb,e):(e.vf||0))} m³/min${e.va&&e.va.fluid?' of '+nm(e.va.fluid):''}</span></div>${why?`<div class="${why[0]==='⚠'?'plbad':'muted'}" style="margin:4px 0">${why}</div>`:''}
   <div class="muted">Fluid only goes the way the arrow points. Rotate to turn it round.</div>`;}
 if(e.k==='router'&&d.sub==='split'){const D=e.dir,w=[['Left',(D+3)&3],['Front',D],['Right',(D+1)&3]].map(([n,o])=>{const t=outNote(o);return t[0]==='⚠'?`<div class="plbad" style="margin:2px 0">${n}: ${t}</div>`:'';}).join('');if(w)h+=`<h4>Outputs</h4>${w}`;}
 if(e.k==='router'&&d.sub==='logic'){const L=lsRules(e),items=Object.keys(IT).filter(k=>!IT[k].f&&(S.ub.length>0)),lbl={any:'Any',rest:'Any other',over:'Overflow'};
  h+=`<div class="muted">Each item goes to an output whose rules want it (taking turns). <b>Any other</b> = items no output names. <b>Overflow</b> = only when the others are full or blocked. No rules = blocked.</div>`;
  for(const [k,name] of [['l','Left'],['f','Front'],['r','Right']]){const R=L[k]||[],od={l:(e.dir+3)&3,f:e.dir,r:(e.dir+1)&3}[k];
   h+=`<h4>${name} output</h4>${R.length?noteHtml(od):''}<div class="chips">${R.length?R.map(x=>`<button class="btn chip on" data-act="lsDel" data-v="${k}|${x}" title="Remove">${lbl[x]||nm(x)} ✕</button>`).join(''):'<span class="plbad" style="padding:4px 2px">Blocked</span>'}</div>
    <div class="chips" style="margin-top:4px">${['any','rest','over'].filter(x=>!R.includes(x)).map(x=>`<button class="btn chip" data-act="lsAdd" data-v="${k}|${x}">+ ${lbl[x]}</button>`).join('')}${R.length?`<button class="btn chip" data-act="lsBlock" data-v="${k}">Block</button>`:''}</div>
    <select class="wide lssel" data-ls="${k}"><option value="">+ Add an item…</option>${items.filter(x=>!R.includes(x)).sort((a,b)=>IT[a].n.localeCompare(IT[b].n)).map(x=>`<option value="${x}">${IT[x].n}</option>`).join('')}</select>`;}
 }
 if(e.k==='gen'&&d.fuels.length)h+=`<h4>Hand-feed</h4><div class="chips">${d.fuels.filter(f=>!IT[f].f).map(f=>`<button class="btn chip" data-act="feed" data-v="${f}">+10 ${nm(f)} from stock</button>`).join('')}</div>`;
 if(e.k==='dpad'){const tg=padTarget(e);h+=`<h4>Drone route</h4><div class="muted" style="margin-bottom:6px">${tg?`Sends its items by drone to the Drone Pad at ${tg.x}, ${tg.y} (${Math.round(padRoute(e,tg))} tiles away).`:'Not linked: this pad receives drones and passes their items on to outgoing belts.'}</div><button class="btn" data-act="padLink">📍 ${tg?'Change destination':'Send to…'}</button>${tg?' <button class="btn" data-act="padUnlink">✕ Unlink</button>':''} <button class="btn" data-act="takeAll">Move all into item stock</button>`;}
 if(e.k==='sign')h+=`<h4>Text</h4><input type="text" id="signTxt" class="signtxt" data-act="signText" maxlength="60" placeholder="e.g. Iron Works" value="${(e.tx||'').replace(/"/g,'&quot;')}"><h4>Size</h4><div class="chips">${SIGNS.map(id=>`<button class="btn chip ${e.d===id?'on':''}" data-act="signSize" data-v="${id}" style="min-width:48px;min-height:36px;font-weight:600" title="${B[id].w}×${B[id].w}">${B[id].n.slice(5)}</button>`).join('')}</div><h4>Colour</h4><div class="chips">${SIGN_COL.map((c,i)=>`<button class="btn chip signcol ${(e.tc||0)===i?'on':''}" data-act="signColor" data-v="${i}" style="background:${c}" title="Colour ${i+1}">&nbsp;</button>`).join('')}</div>`;
 if(e.k==='storage')h+=`<h4>Actions</h4><button class="btn" data-act="takeAll">Move all into item stock</button>`;
 if(e.k==='tank')h+=`<h4>Actions</h4><button class="btn" data-act="flushTank">Flush tank</button>`;
 if(e.k==='core')h+=`<h4>Base Core</h4><p class="muted">Belt items into any side of the Core to add them to your item stock. Buildings are paid for from that stock.</p><button class="btn" data-act="openMs" style="margin-top:6px">🏁 Open goals</button> <button class="btn" data-act="openInv">📦 Items</button>`;
 if(e.k==='router'||e.k==='cross'||isLine(e.k)||e.k==='pole')h+='';
 if(e.d==='pswitch')h+=`<h4>Switch</h4><input type="text" id="swName" class="signtxt" data-act="swName" maxlength="30" placeholder="Name, e.g. Iron Works" value="${(e.tx||'').replace(/"/g,'&quot;')}">
  <button class="btn ${e.off?'pri':'warn'}" data-act="swToggle" data-v="${e.id}" style="margin-top:8px">${e.off?'▶ Turn on':'⏻ Turn off'}</button>`;
 if(isPN(e)){const ps=pnPeers(e),C=cen(e);h+=`<h4>Wires (${ps.length})</h4>`+ps.map(p=>{const P2=cen(p);return`<div class="row"><span>${B[p.d].n}${p.tx?' “'+p.tx+'”':''}</span><span>${Math.round(Math.hypot(P2.x-C.x,P2.y-C.y))} tiles <button class="btn chip" data-act="pnCut" data-v="${p.id}" title="Remove this wire">✕</button></span></div>`;}).join('')+
  `<button class="btn" data-act="pnWire">＋ Connect to…</button>`;}
 const offBtn=(e.k==='mach'||e.k==='drill'||e.k==='pump'||e.k==='gen')?`<button class="btn ${e.off?'pri':'warn'}" data-act="machOff">${e.off?'▶ Turn on':'⏻ Turn off'}</button> `:'';   /* one row with Move and Dismantle (Session 39q) */
 if(e.k!=='core')h+=`<h4>&nbsp;</h4><div class="btnrow">${offBtn}<button class="btn" data-act="moveSel" title="Or long-press the building and drag it">✥ Move</button> <button class="btn" data-act="rotSel" ${e.w===1&&e.k!=='pole'&&e.k!=='pipe'&&!(e.k==='router'&&B[e.d].sub==='junc')?'':'style="display:none"'}>↻ Rotate</button> <button class="btn" data-act="delSel">🗑 Dismantle</button></div>`;
 return h;
}
function bufList(b){const ks=Object.keys(b).filter(k=>b[k]>0);return ks.length?ks.map(k=>`<div class="row"><span>${nm(k)}</span><span>${fmt(Math.floor(b[k]))}</span></div>`).join(''):'<div class="muted">empty</div>';}
/* Efficiency block for machines, drills and pumps (shown in their panel, refreshed live) */
const effCol=pc=>pc>=90?'#4fe08a':pc>=60?'#ffd34a':pc>=30?'#ffa53a':'#ff5a46';
/* Small live efficiency badge for the panel header (machines, drills, pumps) */
/* why output backs up (Session 41b): a full fluid output names its pipe instead of talking about belts */
/* which pieces cap a pipe network's flow (Session 41i): they are outlined on the map while this panel is open */
function slowNote(n){const ps=n.tiles.filter(t=>t.k==='pipe');const slow=ps.filter(t=>B[t.d].spd===n.rate);if(!slow.length||slow.length===ps.length)return'';
 const fast=Math.max(...ps.map(t=>B[t.d].spd));return`<div class="muted" style="margin:2px 0 4px">${slow.length} piece${slow.length>1?'s':''} of ${B[slow[0].d].n} limit${slow.length>1?'':'s'} this network (outlined in orange). Draw ${B[ps.find(t=>B[t.d].spd===fast).d].n} over ${slow.length>1?'them':'it'} to allow ${fmt(fast*60)} m³/min.</div>`;}
function outHint(e){const r=e.r&&RC[e.r];if(r)for(const f in r.o){if(!IT[f].f||(e.outb[f]||0)+r.o[f]<=capOut(r.o[f]))continue;
  const ns=nets.filter(n=>n.att.includes(e)&&(!n.fluid||n.fluid===f||n.amt<1));
  if(!ns.length)return`No pipe takes the ${IT[f].n}: connect a Pipe Junction here to an empty pipe or one carrying ${IT[f].n}.`;
  if(ns.every(n=>n.amt>=n.cap*0.9))return`The ${IT[f].n} pipe is full: everything connected to it uses less than gets made. Connect more users, a tank or an incinerator, or lower the clock speed.`;}
 return'Output is backing up: add or speed up an output belt, or use what it makes.';}
function effChip(e){if(e.k==='gen'){const L=Math.round(Math.min(1,e._ls||0)*100),c=L>=95?'#ff8a6a':L>=80?'#ffd34a':'#4fe08a';return`<span class="effchip" style="color:${c};border-color:${c}" title="Load (last few seconds)">⚡ ${L}%</span>`;}
 if(!(e.k==='mach'&&e.r||e.k==='drill'||e.k==='pump'))return'';
 if(e._efT==null||e._efT<3)return`<span class="effchip" title="Efficiency (measuring)">…</span>`;
 const pc=Math.round(e._ef*100);return`<span class="effchip" style="color:${effCol(pc)};border-color:${effCol(pc)}" title="Efficiency, last ${fmtSec(e._efT)}">${pc}%</span>`;}
/* Generator consumption: fuel burned in proportion to load (fuel/min = MW·60 / item energy), plus water and waste */
function genUseHtml(e){const d=B[e.d];if(!d.fuels.length)return`<h4>Power source</h4><div class="row"><span>Sunlight</span><span>no fuel needed · ${Math.round(Math.min(1,e._ls||0)*100)}% load</span></div>`;   /* Solar Panel (Session 58b: the fuel line crashed the panel) */
 const f=d.fuels.find(k=>(e.fuel[k]||0)>0)||d.fuels[0],en=IT[f].e,L=Math.min(1,e._ls||0),full=d.cap*60/en;
 let h=`<h4>Consumption</h4><div class="row"><span>Burns now</span><span><b>${fmt(full*L)} ${IT[f].n}/min</b> <small class="muted">at ${Math.round(L*100)}% load</small></span></div>`;
 h+=`<div class="row"><span class="muted">At full load (${d.cap} MW)</span><span class="muted">${fmt(full)} ${IT[f].n}/min · one lasts ${fmtSec(en/d.cap)}</span></div>`;
 if(d.water)h+=`<div class="row"><span>${nm('water')}</span><span>${fmt(d.cap*60*d.water*L)}/min <small class="muted">(full: ${fmt(d.cap*60*d.water)})</small></span></div>`;
 if(e.d==='reactor')h+=`<div class="row"><span>${nm('waste')} out</span><span>${fmt(full*L*10)}/min <small class="muted">(full: ${fmt(full*10)})</small></span></div>`;
 let stock=e.energy||0;for(const k of d.fuels)stock+=(e.fuel[k]||0)*IT[k].e;
 h+=`<div class="row"><span>Fuel inside lasts</span><span>${L>0.005?fmtSec(stock/(d.cap*L)):'— (standby)'}</span></div>`;
 return h;}
function effHtml(e){
 const d=B[e.d];if(e.k==='mach'&&!e.r)return'';
 if(e._efT==null||e._efT<3)return`<h4>Efficiency</h4><div class="muted">Measuring…</div>`;
 const pc=Math.round(e._ef*100),col=effCol(pc);
 let outs=[];if(e.k==='mach'){const r=RC[e.r];outs=Object.keys(r.o).map(k=>[k,r.o[k]*60/r.t*(e.clock||1)]);}   // every product, incl. byproducts (Session 37h)
 else if(e.item)outs=[[e.item,(d.water?d.rate:d.rate*(e.node?PUR[e.node.p][0]:0))*60*(e.clock||1)]];
 let h=`<h4>Efficiency <span class="muted" style="text-transform:none;letter-spacing:0;font-weight:500">· last ${fmtSec(e._efT)}</span></h4>`;
 h+=`<div class="row"><span>Working</span><span><b style="color:${col}">${pc}%</b></span></div><div class="bar"><i style="width:${pc}%;background:${col}"></i></div>`;
 outs.forEach(([k,max],i)=>{h+=`<div class="row"><span>${i?'Byproduct':'Output'}</span><span>${fmt(e._ef*max)} of ${fmt(max)} ${IT[k].n}${IT[k].f?' m³':''}/min</span></div>`;});
 const W=e._efw||{},ks=Object.keys(W).filter(k=>W[k]>=0.01).sort((a,b)=>W[b]-W[a]);
 const lbl=k=>k==='out'?'Output full':k==='power'?'No power':k==='none'?'Nothing to extract':k==='recipe'?'No recipe':'Waiting for '+IT[k.slice(3)].n;
 for(const k of ks)h+=`<div class="row"><span class="muted">${lbl(k)}</span><span class="muted">${Math.round(W[k]*100)}%</span></div>`;
 if(ks.length&&pc<95){const k=ks[0];h+=`<div class="muted" style="margin-top:4px">💡 ${k==='out'?outHint(e):k==='power'?'Not enough power: add generators or reconnect this to a pole.':k.startsWith('in:')?`Not enough ${IT[k.slice(3)].n} arriving: add supply, a faster belt, or lower the clock speed.`:'Check the setup.'}</div>`;}
 return h;
}
/* Launch Pad panel (Session 51): what is loaded, what is missing, load from stock, launch */
function lpadHtml(e){const need=rocketNeed(e),f=lpadFrac(e),dest=rocketDest(e),D0=ROCKET_TO[dest];let h='';
 if(e.lt>0)return`<h4>Launch</h4><div class="row"><span>Rocket</span><span><b>climbing… ${Math.round(e.lt/ROCKET.lt*100)}%</b></span></div><div class="bar"><i style="width:${e.lt/ROCKET.lt*100}%"></i></div><div class="muted">Its cargo lands in the ${WORLDS[e.ld||dest].n}'s stock.</div>`;
 const dOk=d=>{const nd=ROCKET_TO[d].need;return!nd||!!(S.worlds&&S.worlds[d])||Object.keys(nd).every(w=>((S.wms&&S.wms[w])||0)>=nd[w]);};   /* destination switch (Session 63) */
 h+=`<h4>Destination</h4><div class="chips">${Object.keys(ROCKET_TO).map(d=>`<button class="btn chip ${d===dest?'on':''}" data-act="lpDest" data-v="${d}" ${dOk(d)?'':'disabled'}>${WORLDS[d].ic} ${WORLDS[d].n}${dOk(d)?'':' 🔒'}</button>`).join('')}</div>${dOk('rime')?'':'<div class="muted">Rime opens after Moon goal 5 (Self-Sufficient).</div>'}`;
 h+=`<h4>Colony rocket</h4><div class="row"><span>Loaded</span><span><b>${Math.round(f*100)}%</b></span></div><div class="bar"><i style="width:${f*100}%"></i></div>`;
 const rows=(o,title)=>`<h4>${title}</h4>`+Object.keys(o).map(k=>{const have=Math.min(need[k],e.store[k]||0),want=k in D0.parts&&k in D0.kit?need[k]:o[k];return`<div class="row"><span>${nm(k)}</span><span class="${have>=need[k]?'plok':''}">${fmt(have)} / ${want}${(S.inv[k]||0)>0&&have<need[k]?` <small class="muted">(${fmt(S.inv[k])} in stock)</small>`:''}</span></div>`;}).join('');
 h+=rows(D0.parts,'Rocket parts')+rows(D0.kit,'Starter kit (cargo)');
 const miss=lpadMissing(e),canLoad=Object.keys(miss).some(k=>(S.inv[k]||0)>0);
 h+=`<div class="chips" style="margin-top:8px"><button class="btn" data-act="lpadLoad" ${canLoad?'':'disabled'}>📦 Load from stock</button>`;
 const ready=lpadReady(e);h+=`<button class="btn ${ready&&e.pw>0?'on':''}" data-act="lpadGo" ${ready&&e.pw>0?'':'disabled'}>🚀 Launch</button></div>`;
 h+=`<div class="muted" style="margin-top:4px">${ready?(e.pw>0?'Ready for launch.':'Complete, but the pad needs power (150 MW) to launch.'):'Belt the parts in from any side, or load them from your item stock.'} The kit lands in the ${WORLDS[dest].n}'s own stock${e.nl?` · launches so far: ${e.nl}`:' and opens the way there'}.</div>`;
 return h;}
function rocketLanded(first,to){to=to||'moon';const W=WORLDS[to];sfx('goal');
 if(first){dialog(`<h2>${W.ic} The colony rocket has landed!</h2><p>Your starter kit is waiting in ${theW(to)}'s stock. ${to==='rime'?'Rime is frozen: no coal and no oil. Power comes from Geyser Turbines on the steam geysers (one is right next to the landing site); Ice Sleds carry goods across the snow. Open Goals to see what Rime needs.':`The ${W.n} has no coal and no limestone: power comes from Solar Panels, and concrete from home.`} Every further launch brings another kit.</p><button class="btn on" data-act="travel" data-v="${to}">Travel to ${theW(to)}</button> <button class="btn" data-act="closeDlg">Later</button>`);}
 else toast(`🚀 Rocket landed: a new starter kit is in ${theW(to)}'s stock`);
 if(typeof updTop==='function')updTop();save();}
/* crew line (Session 65): colonists + lander crew against what all specialist machines on this world need */
function crewRow(c){const f=CREW.f,col=f>=1?'#4fe08a':f>=0.5?'#ffa53a':'#ff5a46';return`<div class="row"><span>👷 Crew</span><span class="status" style="color:${col}"><i style="background:${col}"></i>${CREW.have} / ${CREW.need} needed${f<1?` · ${Math.round(f*100)}% speed`:''}</span></div>${c?`<div class="muted">Needs ${c} crew. Crew = your colonists plus ${CREW_LANDER} lander crew; when the world's specialist machines need more, they all slow down.</div>`:''}`;}
function entDyn(e){
 const d=B[e.d];let h='';const st=bStatus(e);
 if(e.fm){const [v,mx]=fmRate(e),u=e.k==='pipe'?' m³/min':'/min';h+=`<h4>Flow Meter</h4><div class="row"><span>Flow</span><span><b>${fmt(v)}${u}</b></span></div><div class="row"><span>Maximum here</span><span>${fmt(mx)}${u}</span></div><div class="row"><span>Used</span><span>${mx?Math.round(v/mx*100):0}%</span></div><button class="btn" data-act="meterOff" style="margin-top:6px">✕ Remove Flow Meter</button>`;}
 if(st)h+=`<div class="row"><span>Status</span><span class="status" style="color:${st[0]}"><i style="background:${st[0]}"></i>${st[1]}</span></div>`;
 if(d.pw){h+=`<div class="row"><span>Power</span><span>${fmt(bPw(e)*Math.pow(e.clock||1,1.6))} MW ${e.grid?'':'<span style="color:#e04030">(not connected)</span>'}</span></div>`;}
 if(e.k==='mach')h+=effHtml(e);
 if(d.crew&&(S.w||'home')!=='home')h+=crewRow(d.crew);   /* Session 65 */
 if(e.k==='mach'){
  if(e.r){const r=RC[e.r];h+=`<div class="bar"><i style="width:${(e.prog*100).toFixed(0)}%"></i></div><h4>Input buffer <span class="muted" style="text-transform:none;letter-spacing:0">· one stack each</span></h4>${Object.keys(r.i).map(k=>`<div class="row"><span>${nm(k)}</span><span>${fmt(Math.floor(e.inb[k]||0))} / ${capIn(r.i[k],k)}</span></div>`).join('')}${Object.keys(r.i).some(k=>!IT[k].f&&(e.inb[k]||0)<capIn(r.i[k],k)&&(S.inv[k]||0)>=1)?'<button class="btn" data-act="fillInb" style="margin-top:6px">⬆ Fill from stock</button>':''}<h4>Output buffer</h4>${bufList(e.outb)}`;}
 }
 if(e.k==='lpad')h+=lpadHtml(e);
 if(e.k==='soutlet')h+=e.oi?`<div class="row"><span>${nm(e.oi)} in stock</span><span>${fmt(Math.floor(S.inv[e.oi]||0))}</span></div>`:'<div class="muted">No item chosen.</div>';
 if(e.k==='hab'){const cap=e.fd?HAB.fed:HAB.cap,cold=(S.w||'home')==='rime',st=e.ok?(e.pop>cap?['#ffa53a','No Rations: back down to '+HAB.cap]:e.pop>=cap?['#4fe08a',e.fd?'Full and fed':'Full: Rations let it hold '+HAB.fed]:['#4fe08a','Supplied: colonists move in']):e.why==='power'?['#ff5a46','No power: colonists leave']:e.why==='warm'?['#ff5a46','Too cold: needs Steam, colonists leave']:['#ffa53a','Short of water or oxygen: colonists leave'];   /* Habitat (Session 60) */
  h+=`<div class="row"><span>👥 Colonists</span><span><b>${e.pop||0}</b> / ${cap}</span></div><div class="bar"><i style="width:${Math.min(1,(e.pop||0)/cap)*100}%"></i></div><div class="row"><span>Status</span><span class="status" style="color:${st[0]}"><i style="background:${st[0]}"></i>${st[1]}</span></div>
   <div class="row"><span>${nm('water')}</span><span>${e.inb.water||0} m³ · uses ${fmt(Math.max(1,e.pop||0)*HAB.per)}/min</span></div><div class="row"><span>${nm('oxygen')}</span><span>${e.inb.oxygen||0} m³ · uses ${fmt(Math.max(1,e.pop||0)*HAB.per)}/min</span></div>${cold?`<div class="row"><span>${nm('steam')} (warmth)</span><span>${e.inb.steam||0} m³ · uses ${fmt(Math.max(1,e.pop||0)*HAB.warm)}/min</span></div>`:''}<div class="row"><span>${nm('rations')} <span class="muted">(optional: holds ${HAB.fed})</span></span><span>${e.inb.rations||0} · eats ${fmt((e.pop||0)*HAB.food)}/min ${e.fd?'✓':''}</span></div><div class="muted">${(e._hc||1)>1?`Connected to ${e._hc-1} more Habitat${e._hc>2?'s':''}: they share water, oxygen${cold?', steam':''} and Rations, one supply of each feeds them all. `:'Habitats placed touching each other share their supplies. '}Colony total: ${colonyPop()} colonists. Pipe water, oxygen${cold?' and steam':''} in through Pipe Junctions; belt Rations in (with Rations a Habitat holds ${HAB.fed}).</div>`;}
 if(typeof trainDyn==='function')h+=trainDyn(e);
 if(typeof roverDyn==='function')h+=roverDyn(e);
 if(typeof freightDyn==='function')h+=freightDyn(e);
 if(typeof launcherDyn==='function')h+=launcherDyn(e);
 if(e.k==='drill'||e.k==='pump'){
  if(e.node)h+=`<div class="row"><span>Node</span><span>${nm(NODE_T[e.node.t][0])} · ${PUR[e.node.p][1]}</span></div>`;
  if(e.item){const rate=(d.water||d.reg?d.rate:d.rate*(e.node?PUR[e.node.p][0]:0))*e.clock*60;   /* the Regolith Excavator digs at its full rate anywhere (Session 61b) */h+=`<div class="row"><span>Output rate</span><span>${fmt(rate)}/min</span></div><div class="row"><span>Buffered</span><span>${e.buf}/10</span></div>`;}
  h+=effHtml(e);
  h+=`<div class="muted" style="margin-top:6px">Connect a belt/pipe pointing away from the drill.</div>`;}
 if(e.k==='gen'){
  h+=`<div class="row"><span>Capacity</span><span>${d.cap} MW</span></div><div class="row"><span>Load</span><span>${(e.load*100).toFixed(0)}%</span></div><div class="bar"><i style="width:${e.load*100}%"></i></div>`;
  h+=genUseHtml(e);
  if(d.fuels.length)h+=`<h4>Fuel</h4>${bufList(e.fuel)}`;if(d.water)h+=`<div class="row"><span>${nm('water')}</span><span>${e.water}/100</span></div>`;
  if(e.d==='reactor')h+=`<div class="row"><span>${nm('waste')}</span><span>${e.outb.waste||0}/50</span></div>`;
  h+=gridHtml(e.grid);}
 if(e.k==='pole')h+=e.d==='pswitch'&&e.off?'<div class="muted">Switched off: everything behind it is cut from the grid.</div>'+gridHtml(e.grid):gridHtml(e.grid);
 if(e.k==='dpad'){const tg=padTarget(e),D=e.dr,n=padCount(e),dist=tg?padRoute(e,tg):0,trip=2*dist/DRONE.spd+DRONE.load+DRONE.unload;
  h+=`<div class="row"><span>Stored</span><span>${n}/${B[e.d].cap}</span></div><div class="bar"><i style="width:${n/B[e.d].cap*100}%"></i></div>${bufList(e.store)}`;
  if(tg){h+=`<h4>Drone</h4><div class="row"><span>Now</span><span>${D.st===1?`flying out (${Math.round(D.t*100)}%)`:D.st===2?`returning (${Math.round((1-D.t)*100)}%)`:D.w>0?(n>=DRONE.cap?'loading':`waiting for a full load (${Math.max(0,Math.ceil(DRONE.wait-D.w))} s)`):'on the pad'}</span></div>`;
   const ck=Object.keys(D.c||{});if(ck.length)h+=`<div class="row"><span>Cargo</span><span>${ck.map(k=>`${D.c[k]} ${IT[k].n}`).join(', ')}</span></div>`;
   h+=`<div class="row"><span>Throughput</span><span>≈ ${fmt(DRONE.cap*60/trip)} items/min</span></div><div class="muted">${DRONE.cap} items per trip (waits up to ${DRONE.wait} s for a full load) · ${Math.round(trip)} s round trip over ${Math.round(dist)} tiles</div><div class="row"><span>Delivered so far</span><span>${fmt(e.del||0)}</span></div>`;}}
 if(e.k==='storage'){let t=0;for(const k in e.store)t+=e.store[k];h+=`<div class="row"><span>Used</span><span>${t}/${d.cap}</span></div><div class="bar"><i style="width:${t/d.cap*100}%"></i></div>${bufList(e.store)}`;}
 if(e.k==='tank')h+=`<div class="row"><span>${e.ft?nm(e.ft):'Empty'}</span><span>${e.amt}/${d.cap} m³</span></div>`;
 if(e.k==='pipe'&&e.net){const n=e.net,cf=n.conflict&&tickNo-n.conflict.t<60;h+=`<h4>Pipe network</h4><div class="row"><span>Fluid</span><span>${n.fluid?nm(n.fluid):'empty'}</span></div><div class="row"><span>Filled</span><span>${fmt(n.amt)} / ${n.cap} m³</span></div><div class="bar"><i style="width:${n.cap?n.amt/n.cap*100:0}%"></i></div><div class="row"><span>In / out now</span><span>${fmt(n.inR)} / ${fmt(n.outR)} m³/min</span></div><div class="row"><span>Max flow</span><span>${fmt(n.rate*60)} m³/min <small class="muted">(slowest pipe)</small></span></div>${slowNote(n)}<div class="row"><span>Pipes · connected buildings</span><span>${n.tiles.length} · ${n.att.length}</span></div>${cf?`<div class="plbad">⚠ ${B[n.conflict.b.d].n} wants to put ${IT[n.conflict.fluid].n} into this ${IT[n.fluid].n} network. Fluids don't mix: give it its own pipe.</div>`:''}<div class="muted" style="margin-top:4px">Pipes join end to end along the line you drew, and through Pipe Junctions and Crossings; all joined pieces form one network. Buildings connect only through a Pipe Junction.</div><button class="btn" data-act="netFlush">Empty this network</button>`;}
 else if(isLine(e.k))h+=`<div class="row"><span>Throughput</span><span>${fmt(d.spd*60)}/min</span></div><div class="row"><span>Carrying</span><span>${e.item?nm(e.item):'—'}</span></div>`;
 if(e.k==='router'||e.k==='cross'){const its=[e.item,e.hs,e.vs].filter(Boolean);h+=`<div class="row"><span>Holding</span><span>${its.length?its.map(nm).join(', '):'—'}</span></div>`;}
 return h;
}
function gridHtml(g){if(!g)return'<div class="muted">Not connected to a grid.</div>';
 const sws=pnodes.filter(x=>x.d==='pswitch'&&(x.grid===g||pnPeers(x).some(p=>p.grid===g)));
 const swl=sws.length?`<h4>Switches</h4>`+sws.map(x=>`<div class="row"><span>${x.off?'🔴':'🟢'} ${x.tx||'Power Switch'}</span><span>${x.off?'off':fmt(swLoad(x))+' MW'} <button class="btn chip" data-act="swToggle" data-v="${x.id}">${x.off?'Turn on':'Turn off'}</button></span></div>`).join(''):'';
 return swl+(gridLive(g)||!g.gens.length?'':`<div class="plbad" style="margin:4px 0">⚠ Not wired to anything yet: its ${fmt(g.cap)} MW don't count until a power line connects it to a pole or the grid (tap it with a pole tool, then tap a pole).</div>`)+`<h4>Power grid</h4><div class="row"><span>Consumption</span><span>${fmt(g.dem)} MW</span></div><div class="row"><span>Capacity</span><span>${fmt(g.cap)} MW</span></div><div class="row"><span>Generators / consumers</span><span>${g.gens.length} / ${g.cons.length}</span></div>${g.trip?'<button class="btn warn" data-act="resetFuse">⚠ Reset fuse</button>':''}`;}
function invHtml(){
 const ks=Object.keys(S.inv).filter(k=>S.inv[k]>0).sort((a,b)=>IT[a].n.localeCompare(IT[b].n));
 const crates=[...ents.values()].filter(e=>e.k==='storage');let inCrates=0;for(const c of crates)for(const k in c.store)inCrates+=c.store[k];
 let h=(crates.length?`<div class="card"><div class="row"><span>${crates.length} storage crate${crates.length>1?'s':''} hold ${fmt(inCrates)} items</span></div><button class="btn" data-act="collectAll" ${inCrates?'':'disabled'}>📦 Move everything from all crates into the stock</button><div class="muted" style="margin-top:4px">Crates that buffer a production line will be empty afterwards.</div></div>`:'')+`<h4>Item stock</h4>`+(ks.length?ks.map(k=>`<div class="row"><span>${nm(k)}</span><span>${fmt(S.inv[k])}</span></div>`).join(''):'<div class="muted">empty</div>');
 h+=`<h4>Hand crafting</h4><div class="muted" style="margin-bottom:4px">Bootstrap: craft unlocked Smelter, Press and Assembler recipes from your item stock (e.g. Braced Plates and Rotors for your first Assembler).</div>`;
 for(const r of RL){if(!ur(r.id)||(r.m!=='smelter'&&r.m!=='press'&&r.m!=='assembler'))continue;const ok=afford(r.i);
  h+=`<div class="card"><div>${recLine(r)}</div><button class="btn" data-act="craft" data-v="${r.id}" data-n="1" ${ok?'':'disabled'}>×1</button> <button class="btn" data-act="craft" data-v="${r.id}" data-n="10" ${afford(r.i,10)?'':'disabled'}>×10</button></div>`;}
 return h;
}
const lpadDone=()=>!!(S.worlds&&S.worlds[ROCKET.to])||S.w===ROCKET.to;
/* Goals panel (Session 58): the goals of the world you're on; a switch shows the other world's list (Home tiers / Moon goals) */
function wgHtml(w){const L=WGOALS[w],k=(S.wms&&S.wms[w])||0,here=(S.w||'home')===w,W=WORLDS[w];
 let h=`<div class="muted" style="margin-bottom:8px">${W.ic} ${W.n} goals: deliver things made on the ${W.n} to its Base Core (its own stock), then hand them in here.${here?'':` <b>Hand-ins happen on the ${W.n}.</b>`}</div>`;
 L.forEach((m,i)=>{const done=i<k,cur=i===k;h+=`<div class="card ${done?'done':''} ${cur?'cur':''}"><b>${done?'✓ ':''}${W.n} ${i+1}: ${m.n}</b><div class="muted" style="margin:2px 0 4px">${m.why}</div>`;
  if(!done&&i<=k+1)h+=Object.keys(m.req).map(q=>{const have=here?Math.min(S.inv[q]||0,m.req[q]):0;return`<div class="row"><span>${nm(q)}</span><span>${here?fmt(have)+' / ':''}${m.req[q]}</span></div>${here?`<div class="bar"><i style="width:${have/m.req[q]*100}%"></i></div>`:''}`;}).join('');
  if(cur&&here&&i===k)h+=crewRow(0);
  if(!done&&i<=k+1&&m.pop){const p=here?colonyPop():0;h+=`<div class="row"><span>👥 Colonists</span><span>${here?p+' / ':''}${m.pop}</span></div>${here?`<div class="bar"><i style="width:${Math.min(1,p/m.pop)*100}%"></i></div>`:''}`;}   /* colony goals (Session 60) */
  if(!done&&i<=k+1&&m.rate){const r=here&&cur?coreRate60():{};h+=Object.keys(m.rate).map(q=>{const v=r[q]||0;return`<div class="row"><span>${nm(q)}</span><span>${here&&cur?`<b style="color:${v>=m.rate[q]?'#5fe08a':v>=m.rate[q]*WG_TOL?'#ffb547':'#ff6a5a'}">${fmt(v)}</b> / `:''}${m.rate[q]}/min</span></div>${here&&cur?`<div class="bar"><i style="width:${Math.min(1,v/m.rate[q])*100}%"></i></div>`:''}`;}).join('');
   if(here&&cur){const hd=(S.wgh&&S.wgh[w])||0;h+=`<div class="row"><span>Held steadily</span><span>${Math.min(hd,WG_HOLD)} / ${WG_HOLD} s</span></div><div class="bar"><i style="width:${Math.min(1,hd/WG_HOLD)*100}%"></i></div><div class="muted">Delivered into the Base Core, averaged over the last 5 minutes (batches from rovers or trains even out). All rates must stay at target for ${WG_HOLD/60} minutes; dips of up to ${Math.round((1-WG_TOL)*100)}% below (amber) don't reset the clock, lower (red) does.</div>`;}}
  const un=[...m.b.map(b=>B[b].n),...m.r.map(r=>RC[r].n)];if(un.length&&i<=k+1)h+=`<div class="muted" style="margin-top:4px">Unlocks: ${un.join(', ')}</div>`;
  if(m.next&&i<=k)h+=`<div class="muted" style="margin-top:4px">${done?'Next: ':'Then: '}${m.next}</div>`;
  if(cur&&here){const ok=wgReady(m);h+=`<button class="btn ${ok?'on':''}" style="margin-top:6px" data-act="submitWg" ${ok?'':'disabled'}>${m.rate||m.pop?'Complete':'Hand in'}</button>`;}
  h+=`</div>`;});return h;}
function msHtml(){const cw=S.w||'home',view=UI.gview&&(UI.gview==='home'||WGOALS[UI.gview])?UI.gview:cw,others=['home',...Object.keys(WGOALS)].filter(w=>w==='home'||(S.worlds&&S.worlds[w])||cw===w);
 let tabs=others.length>1?`<div class="chips" style="margin-bottom:8px">${others.map(w=>`<button class="btn chip ${w===view?'on':''}" data-act="gview" data-v="${w}">${WORLDS[w].ic} ${w==='home'?'Home tiers':WORLDS[w].n+' goals'}</button>`).join('')}</div>`:'';
 if(view!=='home')return tabs+wgHtml(view);
 let h=tabs+`<div class="muted" style="margin-bottom:8px">Deliver parts to the Base Core (they land in your item stock), then submit them here to unlock new tech.${cw!=='home'?' <b>Tiers are handed in on Home.</b>':''}</div>`;
 MS.forEach((m,i)=>{
  const done=i<S.ms,cur=i===S.ms;
  h+=`<div class="card ${done?'done':''} ${cur?'cur':''}"><b>${done?'✓ ':''}Tier ${i+1}: ${m.n}</b>`;
  if(!done&&i<=S.ms+1){h+=Object.keys(m.req).map(k=>{const have=Math.min(S.inv[k]||0,m.req[k]);return`<div class="row"><span>${nm(k)}</span><span>${fmt(have)} / ${m.req[k]}</span></div><div class="bar"><i style="width:${have/m.req[k]*100}%"></i></div>`;}).join('');}
  const un=[...m.b.map(b=>B[b].n),...m.r.map(r=>RC[r].n)];
  if(un.length&&i<=S.ms+1)h+=`<div class="muted" style="margin-top:4px">Unlocks: ${un.join(', ')}${m.oc?', overclocking':''}</div>`;
  if(m.win&&i<=S.ms+1)h+=`<div class="muted">Launches the beacon — you win!</div>`;
  if(m.goal&&i<=S.ms)h+=`<div class="muted" style="margin-top:4px">${done?'Next: ':''}${m.goal}${done&&lpadDone()?' ✓':''}</div>`;
  if(cur&&cw==='home')h+=`<button class="btn ${afford(m.req)?'on':''}" style="margin-top:6px" data-act="submitMs" ${afford(m.req)?'':'disabled'}>Submit</button>`;
  h+=`</div>`;});
 if(typeof dysonHtml==='function')h+=dysonHtml();
 return h;
}
const fmtKB=b=>b>=1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB';
function saveInfo(){if(SAVE.err)return`<span style="color:#ff8a6a">⚠ Last save failed: ${SAVE.err}. Export a copy below.</span>`;
 if(!SAVE.last)return'Not saved yet this session.';const t=new Date(SAVE.last);return`Last saved ${t.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})} · ${fmtKB(SAVE.bytes)} in the ${SAVE.where}.`;}
function factoryHtml(){let b=0,l=0,po=0,it=0,m=0;for(const e of ents.values()){if(isLine(e.k)){l++;if(e.item)it++;}else if(e.k==='pole')po++;else{b++;if(e.k==='mach')m++;}}
 return`<h4>Factory size</h4><div class="row"><span>Objects</span><span><b>${ents.size.toLocaleString()}</b></span></div><div class="row"><span>Buildings (machines)</span><span>${b.toLocaleString()} (${m.toLocaleString()})</span></div><div class="row"><span>Belts & pipes</span><span>${l.toLocaleString()}</span></div><div class="row"><span>Power poles</span><span>${po.toLocaleString()}</span></div><div class="row"><span>Items moving on belts & pipes</span><span>${it.toLocaleString()}</span></div><div class="row"><span>Save size</span><span>${SAVE.bytes?fmtKB(SAVE.bytes):'—'}</span></div>`;}
/* Stats = factories only (Session 38f): zone cards, then factory size and power at the bottom */
function statsHtml(){
 let tot=0,cap=0;for(const g of grids){if(!gridLive(g))continue;tot+=g.dem;cap+=g.cap;}
 return zoneDashHtml()+factoryHtml()+`<h4>Power</h4><div class="row"><span>Grids</span><span>${grids.length}</span></div><div class="row"><span>Consumption / capacity</span><span>${fmt(tot)} / ${fmt(cap)} MW</span></div>`;
}
const fmtSec=s=>s>=120?Math.round(s/60)+' min':(s<10?s.toFixed(1).replace('.0',''):Math.round(s))+' s';
/* Generator card: fuel per minute at full load (and how long one item lasts), water, waste */
function genInfo(g){const d=B[g];let h=`<div class="card"><b>${d.n}</b>${ub(g)?'':' 🔒'} <span class="muted">· ${d.cap} MW</span>`;
 for(const f of d.fuels){const pm=d.cap*60/IT[f].e;h+=`<div class="row"><span>${nm(f)}</span><span>${fmt(pm)}/min <small class="muted">· one lasts ${fmtSec(IT[f].e/d.cap)}</small></span></div>`;}
 if(d.water)h+=`<div class="row"><span>${nm('water')}</span><span>${fmt(d.cap*60*d.water)}/min</span></div>`;
 if(g==='reactor')h+=`<div class="row"><span>${nm('waste')} (output)</span><span>${fmt(d.cap*60/IT.fuel_rod.e*10)}/min</span></div>`;
 h+=`<div class="muted">Fuel use follows the power actually drawn: at half load it burns half as much.${d.fuels.length>1?` It can burn ${d.fuels.map(f=>IT[f].n).join(' or ')} (uses the first it has, in this order).`:''}</div></div>`;
 return h;}
function codexHtml(){
 const mts=['smelter','press','assembler','foundry','refinery','fabricator','blender','vfurnace','cryoplant','hydro','hothouse'];let h='';
 for(const mt of mts){const rs=RL.filter(r=>r.m===mt&&ur(r.id));if(!rs.length)continue;h+=`<h4>${B[mt].n} · ${B[mt].pw} MW</h4>`+rs.map(r=>`<div class="card"><b>${r.n}</b><br>${recLine(r)}</div>`).join('');}
 h+=`<h4>Generators (fuel at full load)</h4>`+['burner','steam','turbine','reactor'].map(genInfo).join('');
 h+=`<h4>Extraction</h4>`+['drill1','drill2','drill3','opump','wpump'].map(id=>{const d=B[id],r=d.rate*60;
  return`<div class="card"><b>${d.n}</b>${ub(id)?'':' 🔒'} <span class="muted">· ${d.pw} MW</span><div class="row"><span>${d.water?'On water':'Impure / normal / pure node'}</span><span>${d.water?fmt(r):`${fmt(r*0.5)} / ${fmt(r)} / ${fmt(r*2)}`} per min</span></div></div>`;}).join('');
 return h;
}
/* ---------- Find / highlight resource nodes ---------- */
function hlNodes(){const H=UI.hl;if(!H.types.length)return[];return nodes.filter(n=>H.types.includes(n.t)&&(!H.free||!grid[n.y*MW+n.x]));}
function hlNearest(list){const cx=V3.on?C3.x:cam.x,cy=V3.on?C3.y:cam.y;let best=null,bd=1e9;for(const n of list){const d=Math.hypot(n.x+0.5-cx,n.y+0.5-cy);if(d<bd){bd=d;best=n;}}return best&&{n:best,d:bd};}
function hlChip(){const el=$('hlchip');if(!el)return;const H=UI.hl;if(!H.types.length){el.style.display='none';return;}
 const n=hlNodes().length;el.innerHTML=`🔦 ${H.types.map(t=>IT[NODE_T[t][0]].n).join(', ')} · ${n}<button class="btn chip" data-act="hlClear" title="Clear highlights">✕</button>`;el.style.display='flex';}
function findHtml(){const H=UI.hl;let h=`<div class="muted">Tap resources to highlight their nodes on the map (rings, edge arrows, minimap${V3.ready?', light beams in 3D':''}). Temporary: clear it with ✕.</div><h4>Resources</h4><div class="chips">`;
 for(const t of Object.keys(NODE_T)){const it=NODE_T[t][0],all=nodes.filter(n=>n.t===t),free=all.filter(n=>!grid[n.y*MW+n.x]).length;
  h+=`<button class="btn chip ${H.types.includes(t)?'on':''}" data-act="hlToggle" data-v="${t}">${nm(it)} <small>${H.free?free:all.length}</small></button>`;}
 h+=`</div><h4>Show</h4><div class="chips"><button class="btn chip ${H.free?'on':''}" data-act="hlFree" data-v="1">Free nodes only</button><button class="btn chip ${H.free?'':'on'}" data-act="hlFree" data-v="0">All nodes</button></div>`;
 const list=hlNodes(),nr=hlNearest(list);
 if(H.types.length)h+=`<h4>Nearest</h4><div class="card">${nr?`<div class="row"><span>${nm(NODE_T[nr.n.t][0])} · ${PUR[nr.n.p][1]}</span><span>${Math.round(nr.d)} tiles away</span></div><button class="btn" data-act="hlFly">✈ Fly to nearest</button>`:'<div class="muted">None found.</div>'} <button class="btn" data-act="hlClear">✕ Clear highlights</button></div>`;
 return h;}
function nodeHtml(n){const it=NODE_T[n.t][0],bm=biomeAt(n.x,n.y);return`<div class="row"><span>Resource</span><span>${nm(it)}</span></div><div class="row"><span>Purity</span><span>${PUR[n.p][1]} (×${PUR[n.p][0]})</span></div>${S.gen===2?`<div class="row"><span>Biome</span><span>${bm.n}</span></div>`:''}<div class="muted" style="margin:6px 0">${n.t==='oil'?'Place an Oil Pump here.':'Place a Drill over this node.'}</div>${n.t!=='oil'?`<button class="btn" data-act="handMine">⛏ Mine by hand (+5)</button> `:''}<button class="btn" data-act="planNode">📐 Plan this node</button> <button class="btn" data-act="hlNode">🔦 Highlight all ${IT[it].n} nodes</button>`;}
function menuHtml(){
 const big=S.gen===2;
 return`<h4>This map</h4><div class="muted">${big?`${MW}×${MH} tiles with seven biomes.`:`${MW}×${MH} tiles, made before biomes existed. Your factory stays on it. For the big ${MAP_NEW}×${MAP_NEW} biome island, start a new map (bottom of this menu).`}</div>
 <h4>Tools</h4><button class="btn" data-act="openPlan">📐 Production planner</button> <button class="btn" data-act="openCodex">📖 Recipe codex</button> <button class="btn" data-act="calcOpen">🧮 Calculator</button>
 <h4>View</h4><div class="chips"><button class="btn chip ${V3.on?'':'on'}" data-act="view" data-v="2d">2D map</button><button class="btn chip ${V3.on?'on':''}" data-act="view" data-v="3d">3D view</button></div>
 <div class="row"><span>Factory zones</span><span class="chips"><button class="btn chip ${OPT.zhide?'':'on'}" data-act="optZones" data-v="1">Show</button><button class="btn chip ${OPT.zhide?'on':''}" data-act="optZones" data-v="0">Hide</button></span></div>
 <div class="row"><span>Efficiency rings on buildings</span><span class="chips"><button class="btn chip ${OPT.eff?'on':''}" data-act="optEff" data-v="1">On</button><button class="btn chip ${OPT.eff?'':'on'}" data-act="optEff" data-v="0">Off</button></span></div>
 <div class="row"><span>Frame rate</span><span class="chips"><button class="btn chip ${OPT.fps30?'':'on'}" data-act="optFps" data-v="0">Full</button><button class="btn chip ${OPT.fps30?'on':''}" data-act="optFps" data-v="1">30 fps (saves battery)</button></span></div>
 <div class="row"><span>Performance meter</span><span class="chips"><button class="btn chip ${OPT.perf?'on':''}" data-act="optPerf" data-v="1">On</button><button class="btn chip ${OPT.perf?'':'on'}" data-act="optPerf" data-v="0">Off</button></span></div>
 <div class="row"><span>3D quality</span><span class="chips"><button class="btn chip ${V3.q==='high'?'on':''}" data-act="q3" data-v="high">High</button><button class="btn chip ${V3.q==='low'?'on':''}" data-act="q3" data-v="low">Low (faster)</button></span></div>
 <div class="row"><span>3D look</span><span class="chips"><button class="btn chip ${V3.look==='nice'?'on':''}" data-act="look3" data-v="nice">Enhanced</button><button class="btn chip ${V3.look==='classic'?'on':''}" data-act="look3" data-v="classic">Classic (faster)</button></span></div>
 <div class="row"><span>3D time of day</span><span class="chips">${[['day','Day'],['eve','Evening'],['cycle','Day & night']].map(([v,n])=>`<button class="btn chip ${(V3.tod||'day')===v?'on':''}" data-act="tod3" data-v="${v}">${n}</button>`).join('')}</span></div>
 ${typeof audioMenu==='function'?audioMenu():''}
 ${PWA.standalone?'':'<h4>Install app</h4>'+installHtml()}
 <h4>Simulation speed</h4><div class="chips">${[1,2,4].map(v=>`<button class="btn chip ${S.spd===v?'on':''}" data-act="spd" data-v="${v}">${v}×</button>`).join('')}</div>
 <h4>Save</h4><button class="btn" data-act="saveNow">💾 Save now</button> <span class="muted">(auto-saves every 30 s)</span>
 <div class="muted" style="margin-top:4px">${saveInfo()}</div>
 <h4>Transfer</h4><button class="btn" data-act="exportSave">Export</button> <button class="btn" data-act="copySave">Copy</button> <button class="btn" data-act="importSave">Import pasted</button>
 <textarea id="saveTxt" placeholder="Export puts your save here; paste a save here to import."></textarea>
 ${typeof syncMenu==='function'?syncMenu():''}
 <h4>New game</h4><button class="btn" data-act="newGameAsk">Start a new map…</button>`;
}
function dialog(html){$('dlgc').innerHTML=html;$('dlg').classList.remove('hidden');}
function closeDlg(){$('dlg').classList.add('hidden');}

/* ---------- actions ---------- */
const ACT={
 cat:v=>{UI.cat=v;buildCats();},
 openWorlds:()=>openPanel('worlds'),
 travel:v=>{closeDlg();travel(v);},
 tool:v=>{if(v==='bplist'){setTool(null);openPanel('bplib');return;}setTool(UI.tool===v?null:v);autoClose();},   /* the Blueprint List is a button, not a tool */
 pinPanel:()=>{OPT.pin=!OPT.pin;saveOpt();$('ppinBtn').classList.toggle('on',OPT.pin);toast(OPT.pin?'📌 Panel pinned: it stays open while you tap the map or build':'Panel unpinned');},
 toolNone:()=>setTool(null),
 toolDel:()=>setTool(UI.tool==='del'?null:'del'),
 toolClr:()=>setTool(UI.tool==='clr'?null:'clr'),
 rotate:()=>{if(UI.tool==='rswitch'){UI.swSide=(UI.swSide||1)%4+1;toast(`Switch: ${SW_TXT[UI.swSide]}`);updInfo();sfx('rotate');return;}UI.rot=(UI.rot+1)&3;UI.rotA=(UI.rotA||0)+90;updInfo();sfx('rotate');},
 home:()=>{camT.x=MW/2;camT.y=MH/2;camT.z=1.2;vel.x=vel.y=0;zAnchor=null;},
 closePanel,
 openMs:()=>openPanel('ms'),openInv:()=>openPanel('inv'),openStats:()=>openPanel('stats'),openMenu:()=>openPanel('menu'),openCodex:()=>openPanel('codex'),
 setRec:v=>{const e=ents.get(UI.panel.arg);if(!e)return;if(e.r===v){UI.recOpen=UI.recOpen===e.id?null:e.id;renderPanel(true);return;}UI.recOpen=null;setRecipe(e,v);renderPanel(true);},
 clipCopy:()=>{const e=ents.get(UI.panel.arg);if(!e)return;UI.clip={d:e.d,s:clipOf(e)};toast(`Copied the settings of this ${B[e.d].n}`);sfx('click');renderPanel(true);},
 clipPaste:()=>{const e=ents.get(UI.panel.arg);if(!e||!UI.clip||UI.clip.d!==e.d)return;clipApply(e,UI.clip.s);toast('Settings pasted');sfx('place');renderPanel(true);},
 clipTool:()=>{if(!UI.clip)return;closePanel();setTool('paste');toast(`Tap each ${B[UI.clip.d].n} to give it the copied settings`);},   /* new recipe: efficiency history starts fresh (Session 39x: 'No recipe' lingered for 5 min) */
 lsAdd:v=>{const e=ents.get(UI.panel.arg);if(!e)return;const [k,x]=v.split('|'),L=e.lr=JSON.parse(JSON.stringify(lsRules(e)));if(x==='any')L[k]=L[k].filter(y=>y==='over');if(!L[k].includes(x))L[k].push(x);renderPanel(true);},
 lsDel:v=>{const e=ents.get(UI.panel.arg);if(!e)return;const [k,x]=v.split('|'),L=e.lr=JSON.parse(JSON.stringify(lsRules(e)));L[k]=L[k].filter(y=>y!==x);renderPanel(true);},
 lsBlock:v=>{const e=ents.get(UI.panel.arg);if(!e)return;const L=e.lr=JSON.parse(JSON.stringify(lsRules(e)));L[v]=[];renderPanel(true);},
 collectAll:()=>{let n=0,c=0;for(const e of ents.values())if(e.k==='storage'){let any=false;for(const k in e.store){give(k,e.store[k]);n+=e.store[k];any=true;}if(any)c++;e.store={};}toast(n?`Moved ${fmt(n)} items from ${c} crate${c>1?'s':''} into the stock`:'The crates are empty');renderPanel(true);buildTools();},
 padLink:()=>{const e=ents.get(UI.panel.arg);if(!e)return;UI.linkFrom=e.id;setTool(null);toast('Tap the Drone Pad the drone should fly to');updInfo();},
 padUnlink:()=>{const e=ents.get(UI.panel.arg);if(!e)return;delete e.lx;delete e.ly;renderPanel(true);toast('Route removed: this pad now receives drones');},
 netFlush:()=>{const e=ents.get(UI.panel.arg);if(e&&e.net){e.net.amt=0;e.net.fluid=null;e.net.conflict=null;toast('Network emptied');}},
 signSize:v=>{const e=ents.get(UI.panel.arg);if(!e||e.k!=='sign')return;const why=resizeSign(e,v);if(why)toast(why);renderPanel(true);},
 signColor:v=>{const e=ents.get(UI.panel.arg);if(e&&e.k==='sign'){e.tc=+v;topoVer++;renderPanel(true);}},
 machOff:()=>{const e=ents.get(UI.panel.arg);if(!e)return;e.off=!e.off;toast(`${B[e.d].n} ${e.off?'switched off':'switched on'}`);renderPanel(true);},
 meterOff:()=>{const e=UI.panel&&ents.get(UI.panel.arg);if(e&&e.fm){toggleMeter(e);sfx('del');toast('Flow Meter removed (refunded); the belt stays');refreshTools();renderPanel(true);}},
 fillInb:()=>{const e=UI.panel&&ents.get(UI.panel.arg);if(!e||e.k!=='mach'||!e.r)return;const r=RC[e.r],moved=[];   /* Session 39p: top each input up to its stack from the item stock */
  for(const k in r.i){if(IT[k].f)continue;const room=capIn(r.i[k],k)-Math.floor(e.inb[k]||0),n=Math.min(room,Math.floor(S.inv[k]||0));if(n>0){S.inv[k]-=n;e.inb[k]=(e.inb[k]||0)+n;moved.push(`${n} ${IT[k].n}`);}}
  if(moved.length){sfx('place');toast('Filled from stock: '+moved.join(', '));}else toast('Nothing to fill: the buffer is full or your stock has none of these');refreshTools();renderPanel(true);},
 swToggle:v=>{const e=ents.get(+v);if(!e||e.d!=='pswitch')return;e.off=!e.off;topoDirty=true;toast(`${e.tx||'Power Switch'} ${e.off?'off':'on'}`);renderPanel(true);},
 pnCut:v=>{const a=ents.get(UI.panel.arg),b=ents.get(+v);if(a&&b){pnUnlink(a,b);toast('Wire removed');}renderPanel(true);},
 pnWire:()=>{const e=ents.get(UI.panel.arg);if(!e)return;UI.wireFrom=e.id;setTool(null);toast('Tap the pole, tower, switch or generator to connect to');updInfo();},
 optFps:v=>{OPT.fps30=v==='1';saveOpt();renderPanel(true);},
 optPerf:v=>{OPT.perf=v==='1';saveOpt();renderPanel(true);},
 dockHide:()=>{OPT.dockHid=true;saveOpt();applyDock();},
 dockShow:()=>{OPT.dockHid=false;saveOpt();applyDock();},
 moveSel:()=>{const e=ents.get(UI.panel.arg);if(!e)return;UI.moveId=e.id;setTool(null);closePanel();toast(`Tap where the ${B[e.d].n} should go`);updInfo();},
 takeAll:()=>{const e=ents.get(UI.panel.arg);if(!e)return;for(const k in e.store)give(k,e.store[k]);e.store={};toast('Moved to item stock');},
 feed:v=>{const e=ents.get(UI.panel.arg);if(!e)return;const cap=v==='fuel_rod'?5:50;const n=Math.min(10,S.inv[v]||0,cap-(e.fuel[v]||0));if(n<=0)return toast(S.inv[v]?'Fuel slot full':'None in stock');S.inv[v]-=n;e.fuel[v]=(e.fuel[v]||0)+n;toast(`Added ${n} ${IT[v].n}`);},
 flushTank:()=>{const e=ents.get(UI.panel.arg);if(e){e.amt=0;e.ft=null;}},
 delSel:()=>{const e=ents.get(UI.panel.arg);if(e){removeEnt(e,true);closePanel();buildTools();}},
 valveMode:v=>{const e=ents.get(UI.panel.arg);if(e){e.vm=v==='1'?1:0;renderPanel(true);}},
 valveAdj:v=>{const e=ents.get(UI.panel.arg);if(e){e.vr=Math.max(0,Math.min(600,e.vr+(+v)));renderPanel(true);}},
 valveSet:v=>{const e=ents.get(UI.panel.arg);if(e){e.vr=Math.max(0,Math.min(600,+v));renderPanel(true);}},
 rotSel:()=>{const e=ents.get(UI.panel.arg);if(e&&e.d==='rswitch'){e.bs=(e.bs||1)%4+1;topoDirty=true;sfx('rotate');toast(`Switch: ${SW_TXT[e.bs]}`);return;}if(e){const d0=e.dir;e.dir=(e.dir+1)&3;for(let k=0;k<3&&beltBlocked(e);k++)e.dir=(e.dir+1)&3;if(beltBlocked(e))e.dir=(d0+1)&3;topoDirty=true;sfx('rotate');}},   /* belts skip pointing into pipes/junctions/tanks */
 resetFuse:()=>{for(const g of grids)if(g.trip){for(const n of g.nodes)n.trip=false;g.trip=false;}toast('Fuse reset');},
 craft:(v,el)=>{const r=RC[v],n=+el.dataset.n;if(!afford(r.i,n))return;for(const k in r.i)S.inv[k]-=r.i[k]*n;for(const k in r.o)give(k,r.o[k]*n);renderPanel(true);buildTools();},
 handMine:()=>{const n=UI.panel.arg;give(NODE_T[n.t][0],5);toast(`+5 ${IT[NODE_T[n.t][0]].n}`);},
 submitMs:()=>{const m=MS[S.ms];if(!m||!afford(m.req))return;pay(m.req);for(const b of m.b)if(!ub(b))S.ub.push(b);for(const r of m.r)if(!ur(r))S.ur.push(r);if(m.oc)S.oc=true;S.ms++;sfx('goal');
  toast(`Tier ${S.ms} complete: ${m.n}!`);buildTools();renderPanel(true);
  if(m.win){S.won=true;dialog(`<h2>🚀 Orbital Beacon launched!</h2><p>Your frontier outpost has reached orbit. Unlocked: the rocket parts (Hull Plates, Heat Shields, Guidance Cores, Rocket Fuel), the Launch Pad, Solar Panels and the Vacuum Furnace. Next goal: build the colony rocket and fly to the Moon.</p><button class="btn on" data-act="closeDlg">Keep building</button>`);}
  else{const un=[...m.b.map(b=>B[b].n),...m.r.map(r=>RC[r].n)];dialog(`<h2>Tier ${S.ms}: ${m.n}</h2><p>Unlocked: ${un.join(', ')||'—'}${m.oc?', overclocking':''}</p><button class="btn on" data-act="closeDlg">Nice</button>`);}
  save();},
 closeDlg,
 gview:v=>{UI.gview=v;renderPanel(true);},
 submitWg:()=>{const w=S.w||'home',L=WGOALS[w];if(!L)return;S.wms=S.wms||{};const k=S.wms[w]||0,m=L[k];if(!m||!wgReady(m))return;pay(m.req);S.wgh&&(S.wgh[w]=0);for(const b of m.b)if(!ub(b))S.ub.push(b);for(const r of m.r)if(!ur(r))S.ur.push(r);S.wms[w]=k+1;sfx('goal');
  const un=[...m.b.map(b=>B[b].n),...m.r.map(r=>RC[r].n)];dialog(`<h2>${WORLDS[w].ic} ${WORLDS[w].n} ${k+1}: ${m.n}</h2><p>${un.length?'Unlocked: '+un.join(', ')+'.':''} ${L[k+1]?'Next goal: '+L[k+1].n+'.':m.next||''}</p><button class="btn on" data-act="closeDlg">Nice</button>`);buildTools();renderPanel(true);if(typeof updTop==='function')updTop();save();},
 lpDest:v=>{const e=ents.get(UI.panel&&UI.panel.arg);if(!e||e.k!=='lpad'||e.lt>0)return;if(rocketDest(e)!==v){for(const k in e.store)give(k,e.store[k]);e.store={};e.dest=v;toast(`Destination: ${WORLDS[v].n} (loaded goods went back to stock)`);}renderPanel(true);},
 lpadLoad:()=>{const e=ents.get(UI.panel.arg);if(!e)return;const m=lpadMissing(e);let n=0;for(const k in m){const t=Math.min(m[k],S.inv[k]||0);if(t>0){S.inv[k]-=t;e.store[k]=(e.store[k]||0)+t;n+=t;}}toast(n?`Loaded ${n} items`:'Nothing to load from stock');renderPanel(true);},
 lpadGo:()=>{const e=ents.get(UI.panel.arg);const why=lpadLaunch(e);if(why){toast(why);return;}sfx('launch');toast('🚀 Lift-off!');renderPanel(true);},
 openFind:()=>openPanel('find'),
 hlToggle:v=>{const T=UI.hl.types,i=T.indexOf(v);if(i>=0)T.splice(i,1);else T.push(v);hlChip();renderPanel(true);},
 hlFree:v=>{UI.hl.free=v==='1';hlChip();renderPanel(true);},
 hlClear:()=>{UI.hl.types=[];hlChip();if(UI.panel&&UI.panel.kind==='find')renderPanel(true);},
 hlNode:()=>{const n=UI.panel.arg;UI.hl.types=[n.t];hlChip();toast(`Highlighting ${hlNodes().length} ${IT[NODE_T[n.t][0]].n} nodes`);},
 hlFly:()=>{const nr=hlNearest(hlNodes());if(!nr)return;const x=nr.n.x+0.5,y=nr.n.y+0.5;if(V3.on)v3Go({x,y,dist:Math.min(C3.dist,40)});else{camT.x=x;camT.y=y;camT.z=Math.max(camT.z,1);vel.x=vel.y=0;zAnchor=null;}},
 clockStep:v=>{const e=UI.panel&&ents.get(UI.panel.arg);if(!e)return;const mx=S.oc?250:100,c=Math.max(10,Math.min(mx,Math.round(e.clock*100)+(+v)));e.clock=c/100;const st=$('pbody').scrollTop;renderPanel(true);$('pbody').scrollTop=st;},
 optZones:v=>{OPT.zhide=v==='0';saveOpt();renderPanel(true);toast(OPT.zhide?'Factory zones hidden (they still exist; the zone tool shows them)':'Factory zones shown');},
 optEff:v=>{OPT.eff=v==='1';saveOpt();renderPanel(true);},
 planNode:()=>{const n=UI.panel.arg;planFrom(n.t,n.p,null,1);},
 planDrill:()=>{const e=ents.get(UI.panel.arg);if(!e)return;planFrom(d3res(e),e.node?e.node.p:1,e.d,e.clock||1);},
 spd:v=>{S.spd=+v;renderPanel(true);},
 saveNow:async()=>{if(await save())toast(`Saved (${fmtKB(SAVE.bytes)})`);renderPanel(true);},
 exportSave:async()=>{$('saveTxt').value=await exportText();toast('Save exported as text below');},
 copySave:async()=>{const t=$('saveTxt');if(!t.value)t.value=await exportText();try{navigator.clipboard.writeText(t.value).then(()=>toast('Copied'),()=>{t.select();toast('Select & copy the text');});}catch(e){t.select();}},
 importSave:async()=>{const t=$('saveTxt').value.trim();if(!t)return toast('Paste a save first');try{await importText(t);toast('Save loaded');closePanel();}catch(e){toast('That save could not be read');}},
 newGameAsk:()=>dialog(`<h2>Start a new map?</h2><p>Your current factory will be replaced. New maps are ${MAP_NEW+2*MAP_EXT}×${MAP_NEW+2*MAP_EXT} tiles with seven biomes.</p><button class="btn warn" data-act="newGameGo">Yes, new map</button> <button class="btn" data-act="closeDlg">Cancel</button>`),
 newGameGo:()=>{closeDlg();closePanel();newGame();lastBio=null;buildCats();save();},
};
document.addEventListener('click',ev=>{const el=ev.target.closest('[data-act]');if(!el||el.tagName==='INPUT')return;
 if(typeof mapTap!=='undefined'&&performance.now()-mapTap.t<600&&Math.hypot(ev.clientX-mapTap.x,ev.clientY-mapTap.y)<40&&!ev.target.closest('#dock'))return;   /* ghost tap from the map tap */
const f=ACT[el.dataset.act];if(f){if(!['rotate','rotSel','submitMs','auMute'].includes(el.dataset.act))sfx('click');f(el.dataset.v,el);}});
document.addEventListener('input',ev=>{const el=ev.target;if(el.dataset.act==='signText'&&UI.panel){const e=ents.get(UI.panel.arg);if(e&&e.k==='sign'){e.tx=el.value.slice(0,60);e._tk=null;topoVer++;}return;}if(el.dataset.act==='clock'&&UI.panel){const e=ents.get(UI.panel.arg);if(e){e.clock=+el.value/100;const cv2=document.getElementById('clockv');if(cv2)cv2.textContent=el.value+'%';}}});
document.addEventListener('change',ev=>{const el=ev.target;if(el.dataset.act==='clock')renderPanel(true);if(el.dataset.act==='outItem'&&UI.panel){const e=ents.get(UI.panel.arg);if(e&&e.k==='soutlet'){e.oi=el.value||null;renderPanel(true);}}});

document.addEventListener('input',ev=>{const el=ev.target;if(el.dataset&&el.dataset.act==='swName'&&UI.panel){const e=ents.get(UI.panel.arg);if(e&&e.d==='pswitch')e.tx=el.value.slice(0,30);}});

document.addEventListener('change',ev=>{const el=ev.target;if(el.dataset&&el.dataset.ls&&el.value&&UI.panel){const e=ents.get(UI.panel.arg);if(e&&B[e.d].sub==='logic'){const L=e.lr=JSON.parse(JSON.stringify(lsRules(e))),k=el.dataset.ls;if(!L[k].includes(el.value))L[k].push(el.value);L[k]=L[k].filter(y=>y!=='any');renderPanel(true);}}});
