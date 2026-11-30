// Smoke test: node tests/smoke.js  (needs playwright + a Chrome/Chromium; set CHROME=/path if not auto-found)
const { chromium } = require('playwright');
const server=require('./serve.js');
(async()=>{
 await new Promise(r=>server.listen(8099,r));
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
 const ctx=await b.newContext({viewport:{width:1280,height:800}});const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto('http://localhost:8099/');await p.waitForTimeout(1500);
 const ok=[];const check=(name,cond)=>{ok.push([name,!!cond]);};
 // build iron line + coal power
 const r=await p.evaluate(()=>{const fw=window.__fw,S=fw.S;fw.ACT.closePanel();for(const k of ['iron_plate','concrete','cable','wire','iron_rod'])S.inv[k]=999;
  const n=fw.nodes(),iron=n.find(x=>x.t==='iron'&&x.p===2),coal=n.find(x=>x.t==='coal'&&x.p===1),P=(...a)=>fw.placeEnt(...a);
  const res=[P('drill1',iron.x,iron.y,0),P('belt1',iron.x+2,iron.y,0),P('belt1',iron.x+3,iron.y,0),P('smelter',iron.x+4,iron.y,0)];fw.entAt(iron.x+4,iron.y).r='r_iron_ingot';
  res.push(P('belt1',iron.x+6,iron.y+1,0),P('drill1',coal.x,coal.y,0),P('belt1',coal.x-1,coal.y,2),P('burner',coal.x-3,coal.y,0));fw.entAt(coal.x-3,coal.y).fuel.coal=10;
  res.push(P('pole1',MW/2-7,MH/2-7,0),P('pole1',MW/2-7,MH/2,0));for(const [x,y] of [[MW/2-7,MH/2-7],[MW/2-7,MH/2]]){const e=fw.entAt(x,y),o=pnNearest(e);if(o)pnLink(e,o);}   /* wired by hand since Session 58e (no automatic wires) */
  const before=S.inv.iron_ingot||0;for(let i=0;i<20*120;i++)fw.tick(0.05);
  const g=fw.entAt(coal.x-3,coal.y);fw.ACT.closePanel();openPanel('ent',g.id);const txt=document.getElementById('pbody').innerText,chip=document.getElementById('pbuild').textContent;fw.ACT.closePanel();
  const m=txt.match(/Burns now\s*([\d.]+)\s*Coal\/min/);return{res,ingots:(S.inv.iron_ingot||0)-before,gen:{burn:m&&+m[1],exp:+(12*Math.min(1,g._ls)).toFixed(1),chip,full:/At full load[\s\S]*12 Coal\/min/.test(txt)}};});
 check('placements',r.res.every(x=>x===''));
 check(`coal burner panel shows consumption (${r.gen.burn} coal/min now, expected ≈${r.gen.exp}; header ${r.gen.chip})`,r.gen.burn!=null&&Math.abs(r.gen.burn-r.gen.exp)<=0.2&&r.gen.full&&/⚡ \d+%/.test(r.gen.chip));check('ingots delivered ('+r.ingots+')',r.ingots>40);
 await p.click('#msBtn');await p.waitForTimeout(300);check('goals list renders',(await p.$$('#pbody .card')).length===await p.evaluate(()=>MS.length));
 // build number: shown in the Menu header and matching the service-worker version
 await p.evaluate(()=>ACT.openMenu());await p.waitForTimeout(150);
 const bn=await p.evaluate(()=>({b:BUILD,txt:document.getElementById('pbuild').textContent}));
 const swv=require('fs').readFileSync(require('path').join(__dirname,'..','sw.js'),'utf8').match(/VERSION = '([^']+)'/)[1];
 check(`build number ${bn.b} in Menu header and sw.js (${swv})`,bn.txt==='Build '+bn.b&&swv==='fw-build-'+bn.b);
 const rl=await p.evaluate(()=>{const b=document.getElementById('preload');return !!b&&b.style.display!=='none'&&typeof ACT.forceReload==='function';});
 await Promise.all([p.waitForEvent('load',{timeout:15000}),p.click('#preload')]);await p.waitForTimeout(1200);
 check('↻ reload button in Menu reloads the game (save kept)',rl&&await p.evaluate(()=>!!window.__fw&&window.__fw.ents().size>5));
 await p.evaluate(()=>ACT.closePanel());
 // big biome map + old saves
 const bm=await p.evaluate(()=>{const bc=BIOMES.slice(0,EARTH_NB).map(()=>0);for(let i=0;i<MW*MH;i++)bc[bio[i]]++;const types=new Set(nodes.map(n=>n.t));
  const ur=nodes.filter(n=>n.t==='uranium'),urHot=ur.filter(n=>['frostmark','emberfield'].includes(biomeAt(n.x,n.y).id)).length;
  const c=getChunk(5,5,true);return{MW,gen:S.gen,bc,types:types.size,ur:ur.length,urHot,chunk:c&&c.width,cpx:CH*TPX,startBio:biomeAt(MW/2,MH/2).id};});
 check(`new map is ${bm.MW}×${bm.MW} with all 7 biomes (${bm.bc})`,bm.MW===448&&bm.gen===2&&bm.bc.every(v=>v>500)&&bm.startBio==='greenvale');
 check(`every resource exists; uranium mostly in Frostmark/Emberfield (${bm.urHot}/${bm.ur})`,bm.types===9&&bm.urHot/bm.ur>0.6);
 check('terrain chunk paints ('+bm.chunk+'px)',bm.chunk===bm.cpx);
 const sv=await p.evaluate(()=>{const s0=serialize(),n0=nodes.length,e0=ents.size;load(s0);const same=nodes.length===n0&&ents.size===e0&&MW===448;
  // an old save: no gen/mw fields → must come back as the classic 128 map with the same layout as before
  // (Session 46) it is also moved MAP_EXT=32 tiles in, into a 192×192 map with a coast ring: wires and zones move along
  const o=JSON.parse(s0);delete o.S.gen;delete o.S.mw;delete o.S.ext;o.S.seed=777;o.v=1;o.es=[{d:'core',x:62,y:62,dir:0},{d:'pole1',x:70,y:70,dir:0,pl:[[75,70]]},{d:'pole1',x:75,y:70,dir:0,pl:[[70,70]]}];   // v1 format: base64 JSON, entity objects
  o.S.zones=[{id:1,name:'Z',c:0}];o.S.zmap='0:'+(72*128+70)+',1:1,0:'+(128*128-72*128-71);delete o.S.pw2;
  load(btoa(unescape(encodeURIComponent(JSON.stringify(o)))));const cr=[...ents.values()].find(e=>e.k==='core'),pa=entAt(102,102);
  const old={MW,n:nodes.length,core:cr.x,iron:nodes[0].x+','+nodes[0].y,bios:new Set(bio.subarray(32*MW+32,33*MW+32+1)).size,wired:!!pa&&pa.k==='pole'&&pnPeers(pa).length===1,zone:zoneMap[(72+32)*MW+102]===1,ext:S.ext};
  load(s0);return{same,old,back:MW};});
 check(`save/load keeps the big map; old saves load as the 128 classic map, moved into a 192 map with a coast ring (${JSON.stringify(sv.old)})`,sv.same&&sv.old.MW===192&&sv.old.core===94&&sv.old.iron==='87,93'&&sv.old.bios===1&&sv.old.wired&&sv.old.zone&&sv.old.ext===32&&sv.back===448);
 // recipe codex: generator fuel use; top-bar planner button
 await p.evaluate(()=>ACT.openCodex());await p.waitForTimeout(150);
 const cx=await p.evaluate(()=>document.getElementById('pbody').innerText);
 check('codex shows generator fuel use (burner 12 coal/min, steam 45 water/min, reactor 0.2 rods/min)',/Coal Burner[\s\S]*?Coal\s*12\/min/.test(cx)&&/Steam Generator[\s\S]*?Water\s*45\/min/.test(cx)&&/Fission Reactor[\s\S]*?Fuel Rod\s*0\.2\/min/.test(cx));
 await p.click('#planBtn');await p.waitForTimeout(150);
 check('top-bar Planner button opens the planner',await p.evaluate(()=>UI.panel&&UI.panel.kind==='plan'));
 await p.evaluate(()=>ACT.closePanel());
 // splitter feeds machines directly; machine pushes straight into a merger (no belts in between)
 const sm=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=20;r<150&&X==null;r+=3)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a)),y=Math.round(MH/2+r*Math.sin(a));let ok=true;for(let j=-4;j<8&&ok;j++)for(let i=-2;i<14&&ok;i++)if(canPlace('incin',x+i,y+j))ok=false;if(ok){X=x;Y=y;break;}}
  const r=[P('storage',X,Y,0),P('belt1',X+2,Y,0),P('splitter',X+3,Y,0),P('smelter',X+4,Y,0),P('smelter',X+3,Y-2,0),P('merger',X+6,Y,0),P('belt1',X+7,Y,0),P('storage',X+8,Y,0),P('burner',X+3,Y+2,0)];
  fw.entAt(X,Y).store={iron_ore:400};fw.entAt(X+4,Y).r='r_iron_ingot';fw.entAt(X+3,Y-2).r='r_iron_ingot';fw.entAt(X+3,Y+2).fuel.coal=50;
  for(let i=0;i<20*60;i++)fw.tick(0.05);const out=fw.entAt(X+8,Y).store.iron_ingot||0,side=fw.entAt(X+3,Y-2).outb.iron_ingot||0;
  const eA=fw.entAt(X+4,Y),eB=fw.entAt(X+3,Y-2);ACT.closePanel();openPanel('ent',eB.id);const txt=document.getElementById('pbody').innerText,chip=document.getElementById('pbuild').textContent;ACT.closePanel();
  window.__eff={a:eA._ef,b:eB._ef,bw:Object.keys(eB._efw).sort((x,y)=>eB._efw[y]-eB._efw[x])[0],txt:/Working\s*\d+%/.test(txt)&&/Output full/.test(txt)&&chip===Math.round(eB._ef*100)+'%'};
  for(const x of [X,X+2,X+3,X+4,X+6,X+7,X+8])removeEnt(fw.entAt(x,Y),false,true);removeEnt(fw.entAt(X+3,Y-2),false,true);removeEnt(fw.entAt(X+3,Y+2),false,true);
  return{ok:r.every(x=>x===''),out,side};});
 const ef=await p.evaluate(()=>window.__eff);
 check(`efficiency: fed smelter ${Math.round(ef.a*100)}%, blocked one ${Math.round(ef.b*100)}% (${ef.bw}); shown in its panel`,ef.a>0.8&&ef.b<0.4&&ef.bw==='out'&&ef.txt);
 check(`splitter feeds touching smelters; smelter → touching merger → belt (${sm.out} ingots delivered, side smelter made ${sm.side})`,sm.ok&&sm.out>20&&sm.side>5);
 // "Plan this node": node panel → planner set to that node with a first step
 const pn=await p.evaluate(()=>{const n=nodes.find(x=>x.t==='copper'&&!grid[x.y*MW+x.x]);openPanel('node',n);const btn=!!document.querySelector('#pbody [data-act="planNode"]');ACT.planNode();
  const r={btn,kind:UI.panel.kind,res:PL.fwd.res,p:PL.fwd.p===n.p,steps:PL.fwd.steps.map(s=>s.r).join(),big:(document.querySelector('#pbody .plbig')||{}).textContent};
  localStorage.removeItem('frontierworks_plan');PL=plDefault();ACT.closePanel();return r;});
 check(`"Plan this node" opens the planner for that node (${pn.res}, ${pn.steps}, ${pn.big})`,pn.btn&&pn.kind==='plan'&&pn.res==='copper'&&pn.p&&pn.steps==='r_copper_ingot'&&/Smelter/.test(pn.big||''));
 check('efficiency rings option is on by default and toggles',await p.evaluate(()=>{const a=OPT.eff;ACT.openMenu();ACT.optEff('0');const b=OPT.eff;ACT.optEff('1');ACT.closePanel();return a&&!b&&OPT.eff;}));
 // tapping a belt with a better belt selected upgrades it without turning it around
 const up=await p.evaluate(()=>{const fw=window.__fw;let X,Y;for(let r=6;r<150&&X==null;r+=2)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a)),y=Math.round(MH/2+r*Math.sin(a));if(!canPlace('belt1',x,y)){X=x;Y=y;break;}}
  S.ub.push('belt2');S.inv.bolts=999;S.inv.iron_plate=999;fw.placeEnt('belt1',X,Y,1);UI.rot=0;setTool('belt2');tap({x:X,y:Y});setTool(null);const e=fw.entAt(X,Y);const r={d:e.d,dir:e.dir};removeEnt(e,false,true);return r;});
 check(`tap-upgrade keeps belt direction (${up.d}, dir ${up.dir})`,up.d==='belt2'&&up.dir===1);
 // Tier 1 bootstrap: braced plates and rotors can be hand-crafted from the start stock, enough for the first Assembler
 const hc=await p.evaluate(()=>{const keep=JSON.stringify(S);S.inv=Object.assign({},START_INV);for(const r of MS[0].r)if(!ur(r))S.ur.push(r);
  openPanel('inv');const shown=['r_braced_plate','r_rotor'].every(id=>document.querySelector(`#pbody [data-act="craft"][data-v="${id}"]`));
  for(let i=0;i<8;i++)ACT.craft('r_braced_plate',{dataset:{n:1}});for(let i=0;i<4;i++)ACT.craft('r_rotor',{dataset:{n:1}});
  const r={shown,bp:S.inv.braced_plate,ro:S.inv.rotor,can:afford(B.assembler.cost)};ACT.closePanel();S=JSON.parse(keep);return r;});
 check(`hand-craft 8 braced plates + 4 rotors from start stock → can afford an Assembler (${hc.bp}/${hc.ro})`,hc.shown&&hc.bp===8&&hc.ro===4&&hc.can);
 // clock: slider in 1 % steps plus −10/−1/+1/+10 buttons
 const ck=await p.evaluate(()=>{const fw=window.__fw,e=[...fw.ents().values()].find(x=>x.k==='mach');e.clock=1;openPanel('ent',e.id);const step=document.querySelector('#pbody input[data-act="clock"]').step;
  ACT.clockStep('-1');ACT.clockStep('-10');const a=Math.round(e.clock*100);ACT.clockStep('+10');ACT.clockStep('+1');const b=Math.round(e.clock*100);ACT.closePanel();return{step,a,b};});
 check(`clock steps of 1 % (slider step ${ck.step}; 100 −1 −10 = ${ck.a}; back to ${ck.b})`,ck.step==='1'&&ck.a===89&&ck.b===100);
 // dead-end audit (same rule as tests/playthrough.js): every unlocked building must be buildable from makeable items, every goal makeable
 const de=await p.evaluate(()=>{const HAND=['smelter','press','assembler'],ORES=Object.keys(NODE_T).filter(k=>k!=='oil').map(k=>NODE_T[k][0]),bad=[];
  for(let t=0;t<MS.length;t++){const ub=new Set(START_B),ur=new Set(START_R);for(let i=0;i<t;i++){MS[i].b.forEach(x=>ub.add(x));MS[i].r.forEach(x=>ur.add(x));}
   const built=new Set(['core']),boot=new Set(Object.keys(START_INV));let prod=new Set(),ch=true;
   while(ch){ch=false;const p2=new Set(ORES);if(built.has('opump'))p2.add('crude');if(built.has('wpump'))p2.add('water');let g=true;
    while(g){g=false;for(const id of ur){const r=RC[id],fl=[...Object.keys(r.i),...Object.keys(r.o)].some(k=>IT[k].f);if(!(built.has(r.m)||HAND.includes(r.m)&&!fl))continue;if(fl&&!built.has('pipe1'))continue;
     if(Object.keys(r.i).every(k=>p2.has(k)))for(const k in r.o)if(!p2.has(k)){p2.add(k);g=true;}}}
    prod=p2;for(const id of ub)if(!built.has(id)&&Object.keys(B[id].cost).every(k=>prod.has(k)||boot.has(k))){built.add(id);ch=true;}}
   for(const id of ub)if(!built.has(id))bad.push(`tier ${t+1}: ${B[id].n}`);for(const k in MS[t].req)if(!prod.has(k))bad.push(`goal ${t+1}: ${IT[k].n}`);}
  return bad;});
 check('no progression dead ends in all tiers'+(de.length?' ('+de.join('; ')+')':''),de.length===0);
 // cloud shadow picture must wrap seamlessly (a seam shows up as a straight line sliding across the map)
 const cs=await p.evaluate(()=>{const d=cloudC.getContext('2d').getImageData(0,0,128,128).data,a=(x,y)=>d[(y*128+x)*4+3];let ex=0,ey=0,inn=0;
  for(let i=0;i<128;i++){ex+=Math.abs(a(127,i)-a(0,i));ey+=Math.abs(a(i,127)-a(i,0));inn+=Math.abs(a(63,i)-a(64,i));}return{ex:ex/128,ey:ey/128,inn:inn/128};});
 check(`cloud shadows wrap without a seam (edge jumps ${cs.ex.toFixed(1)}/${cs.ey.toFixed(1)} vs normal ${cs.inn.toFixed(1)})`,cs.ex<=cs.inn*2+1&&cs.ey<=cs.inn*2+1);
 // belts curve out of splitters, mergers and crossings (not only out of other belts), and items follow the curve
 const cv=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-2;j<12&&ok;j++)for(let i=-2;i<12&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  const placed=[P('belt1',X,Y,0),P('splitter',X+1,Y,0),P('belt1',X+1,Y+1,0),P('belt1',X,Y+4,0),P('crossing',X+1,Y+4,0),P('belt1',X+2,Y+4,1),P('belt1',X+2,Y+5,1),
   P('belt1',X+6,Y+3,1),P('crossing',X+6,Y+4,0),P('belt1',X+6,Y+5,0),P('belt1',X+5,Y+8,0),P('merger',X+6,Y+8,0),P('belt1',X+7,Y+8,1),P('belt1',X+5,Y+11,0),P('belt1',X+6,Y+11,0)];
  tick(0.05);const c=(x,y)=>fw.entAt(x,y).cin;
  const r={ok:placed.every(x=>x===''),split:c(X+1,Y+1),cross:c(X+2,Y+4),cross2:c(X+6,Y+5),merge:c(X+7,Y+8),straight:c(X+6,Y+11)};
  // item through the crossing then round the curve and on
  fw.entAt(X,Y+4).item='iron_ore';for(let i=0;i<60;i++)tick(0.05);r.flowed=!!fw.entAt(X+2,Y+5).item||[...[0,1,2,3]].some(()=>false);
  for(let j=-1;j<13;j++)for(let i=-1;i<10;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}return r;});
 check(`belts curve out of splitter/crossing/merger (${cv.split},${cv.cross},${cv.cross2},${cv.merge}; plain belt ${cv.straight})`,cv.ok&&cv.split===1&&cv.cross===0&&cv.cross2===1&&cv.merge===0&&cv.straight===null&&cv.flowed);
 // a machine never pushes output into a crossing whose far side can't take it (used to jam an input crossing for good once the input paused)
 const xj=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-3;j<10&&ok;j++)for(let i=-6;i<12&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  const r=[P('storage',X-4,Y,0),P('belt1',X-2,Y,0),P('crossing',X-1,Y,0),P('smelter',X,Y,0),P('belt1',X+2,Y+1,0),P('incin',X+3,Y+1,0),P('burner',X,Y+2,0),
   // second line: output THROUGH a crossing onto an outgoing belt must still work
   P('storage',X-4,Y+5,0),P('belt1',X-2,Y+5,0),P('smelter',X-1,Y+5,0),P('crossing',X+1,Y+5,0),P('belt1',X+2,Y+5,0),P('incin',X+3,Y+5,0)];
  const g=fw.entAt(X,Y+2),run=s=>{for(let i=0;i<s;i++){g.fuel.coal=50;for(let k=0;k<20;k++)tick(0.05);}};
  fw.entAt(X-4,Y).store={iron_ore:20};fw.entAt(X-4,Y+5).store={iron_ore:999};fw.entAt(X,Y).r='r_iron_ingot';fw.entAt(X-1,Y+5).r='r_iron_ingot';
  run(90);fw.entAt(X-4,Y).store={iron_ore:999};stat.hist=[];for(const m of [fw.entAt(X,Y),fw.entAt(X-1,Y+5)]){m._efT=0;m._ef=0;m._efw={};}   /* measure after the pause (efficiency averages 5 min since Session 39q) */
  run(90);const a=fw.entAt(X,Y)._ef,b=fw.entAt(X-1,Y+5)._ef;
  for(let j=-1;j<8;j++)for(let i=-5;i<5;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}return{ok:r.every(v=>v===''),a,b};});
 check(`crossing in front of a machine: input survives a pause (${Math.round(xj.a*100)}%), output through a crossing works (${Math.round(xj.b*100)}%)`,xj.ok&&xj.a>0.8&&xj.b>0.8);
 // a belt line can bend away from a building beside it; the bent belt takes no output from that building (Session 39v)
 const bend=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<8&&ok;j++)for(let i=-1;i<6&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  const r=[P('storage',X,Y,0),P('belt1',X+2,Y,0),P('belt1',X+2,Y+1,3)];tick(0.05);const a=fw.entAt(X+2,Y),cr=fw.entAt(X,Y);cr.ports=[{x:X+2,y:Y,d:0}];
  const bent=a.cin===3,blocked=!pushOut(cr,'iron_plate');a.item=null;removeEnt(fw.entAt(X+2,Y+1),false,true);tick(0.05);cr.ports=[{x:X+2,y:Y,d:0}];
  const straight=a.cin==null,fed=pushOut(cr,'iron_plate');a.item=null;
  /* screenshot case: pipe junction behind, merger feeding from the side → the belt bends */
  S.ub.push('junction','merger');P('belt1',X+2,Y+3,2);P('junction',X+3,Y+3,0);P('merger',X+2,Y+4,3);tick(0.05);const jb=fw.entAt(X+2,Y+3),jbend=jb.cin===3;
  /* belt from one side, crossing with a splitter behind it on the other: the belt wins (Session 39ag screenshot) */
  P('belt1',X+1,Y+5,3);P('belt1',X+1,Y+6,3);P('belt1',X,Y+6,0);P('crossing',X+2,Y+6,0);P('splitter',X+3,Y+6,2);P('belt1',X+4,Y+6,2);tick(0.05);const tb=fw.entAt(X+1,Y+6);
  const tbend=!!tb&&tb.cin===0;
  for(let j=-1;j<8;j++)for(let i=-1;i<6;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{ok:r.every(v=>v===''),bent,blocked,straight,fed,jbend,tbend};});
 check('a belt beside a building bends towards its side feeder (and takes no output from that building); without the feeder it stays straight and takes it',bend.ok&&bend.bent&&bend.blocked&&bend.straight&&bend.fed);
 check('a belt with a pipe junction behind it still bends towards a merger feeding it from the side',bend.jbend);
 check('a belt fed by a belt on one side and a crossing on the other bends towards the belt',bend.tbend);
 // splitter → crossing → belt turning away: the belt bends and items flow through (Session 39y screenshot)
 const sxb=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-5;j<3&&ok;j++)for(let i=-2;i<5&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  const r=[P('belt1',X-1,Y,0),P('splitter',X,Y,0),P('crossing',X+1,Y,0),P('belt1',X+2,Y,3),P('belt1',X+2,Y-1,3),P('storage',X+2,Y-3,0)];tick(0.05);
  const b=fw.entAt(X+2,Y),bent=b.cin===0,src=fw.entAt(X-1,Y),cr=fw.entAt(X+2,Y-3);
  for(let k=0;k<200;k++){if(!src.item){src.item='iron_plate';src.prog=0;}tick(0.05);}
  const got=(cr.store.iron_plate||0);
  for(let j=-5;j<3;j++)for(let i=-2;i<5;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{ok:r.every(v=>v===''),bent,got};});
 check(`splitter → crossing → belt turning away: belt bends and items arrive (${sxb.got})`,sxb.ok&&sxb.bent&&sxb.got>=5);
 // merger takes turns: a slow input between two fast ones still gets (nearly) its full speed, fast ones share the rest (Session 39z)
 const mfair=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-3;j<4&&ok;j++)for(let i=-3;i<6&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  const r=[P('belt3',X-1,Y,0),P('belt3',X,Y-1,1),P('belt1',X,Y+1,3),P('merger',X,Y,0),P('belt3',X+1,Y,0),P('storage',X+2,Y,0)];tick(0.05);
  const src=[[fw.entAt(X-1,Y),'iron_plate'],[fw.entAt(X,Y-1),'wire'],[fw.entAt(X,Y+1),'bolts']],cr=fw.entAt(X+2,Y);
  for(let k=0;k<600;k++){for(const q of src)if(!q[0].item){q[0].item=q[1];q[0].prog=0;}tick(0.05);}
  const o={w:cr.store.iron_plate||0,n:cr.store.wire||0,s:cr.store.bolts||0};
  for(let j=-3;j<4;j++)for(let i=-3;i<6;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{ok:r.every(v=>v===''),...o};});
 check(`merger takes turns: slow Mk1 side ${mfair.s}/30 s, fast sides ${mfair.w} + ${mfair.n}`,mfair.ok&&mfair.s>=24&&Math.abs(mfair.w-mfair.n)<=3&&mfair.w+mfair.n+mfair.s>=130);
 // a belt drawn towards a Logic Splitter output refuses items; the panel says so (Session 39ab)
 const lsw=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-2;j<4&&ok;j++)for(let i=-3;i<4&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  S.ub.push('lsplit');const r=[P('belt1',X,Y+1,3),P('lsplit',X,Y,3),P('belt1',X-1,Y,2),P('belt1',X-2,Y,2),P('belt1',X+1,Y,2)];
  const ls=fw.entAt(X,Y);ls.lr={l:['iron_plate'],f:[],r:['iron_plate']};tick(0.05);const src=fw.entAt(X,Y+1),rb=fw.entAt(X+1,Y);let right=0;
  for(let k=0;k<80;k++){if(!src.item){src.item='iron_plate';src.prog=0;}if(rb.item)right++;tick(0.05);}
  const left=!!(fw.entAt(X-1,Y).item||fw.entAt(X-2,Y).item);
  openPanel('ent',ls.id);const warn=document.getElementById('pbody').textContent.includes('points into the splitter');ACT.closePanel();
  rb.dir=0;topoDirty=true;tick(0.05);openPanel('ent',ls.id);const gone=!document.getElementById('pbody').textContent.includes('points into the splitter');ACT.closePanel();
  for(let j=-2;j<4;j++)for(let i=-3;i<4;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{ok:r.every(v=>v===''),left,right,warn,gone};});
 check('Logic Splitter panel warns when an output belt points into the splitter (and stops warning once it is turned)',lsw.ok&&lsw.left&&lsw.right===0&&lsw.warn&&lsw.gone);
 // Logic Splitter: an item named left + right shares evenly even when other items pass out the front in between (Session 39ac)
 const lsm=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-4;j<4&&ok;j++)for(let i=-4;i<6&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  S.ub.push('lsplit');const r=[P('belt3',X,Y+1,3),P('lsplit',X,Y,3),P('belt3',X-1,Y,2),P('storage',X-3,Y,0),P('belt3',X+1,Y,0),P('storage',X+2,Y,0),P('belt3',X,Y-1,3),P('storage',X,Y-3,0)];
  const ls=fw.entAt(X,Y);ls.lr={l:['circuit_board'],f:['rest'],r:['circuit_board']};tick(0.05);const src=fw.entAt(X,Y+1);let n=0;
  for(let k=0;k<600;k++){if(!src.item){src.item=(n++%2)?'circuit_board':'wire';src.prog=0;}tick(0.05);}
  const L=fw.entAt(X-3,Y).store.circuit_board||0,R=fw.entAt(X+2,Y).store.circuit_board||0,F=fw.entAt(X,Y-3).store.wire||0;
  for(let j=-4;j<4;j++)for(let i=-4;i<6;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{ok:r.every(v=>v===''),L,R,F};});
 check(`Logic Splitter shares an item left/right evenly while other items go out the front (${lsm.L}/${lsm.R}, front ${lsm.F})`,lsm.ok&&lsm.L>=20&&Math.abs(lsm.L-lsm.R)<=2&&lsm.F>=40);
 // a crossing at the end of a line with nothing behind it clogs: the item waits there, nothing vanishes into the stock (Session 39ad)
 const xclog=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-2;j<3&&ok;j++)for(let i=-3;i<4&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  const r=[P('belt1',X-2,Y,0),P('belt1',X-1,Y,0),P('crossing',X,Y,0)];tick(0.05);const src=fw.entAt(X-2,Y),cx=fw.entAt(X,Y),inv0=S.inv.bolts||0;let fed=0;
  for(let k=0;k<200;k++){if(!src.item){src.item='bolts';src.prog=0;fed++;}tick(0.05);}
  const held=cx.hs==='bolts',full=!!fw.entAt(X-1,Y).item&&!!src.item,lost=(S.inv.bolts||0)-inv0;
  for(let j=-2;j<3;j++)for(let i=-3;i<4;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{ok:r.every(v=>v===''),held,full,lost,fed};});
 check(`crossing at a dead end clogs the line (holds an item, belt backs up, ${xclog.fed} fed, ${xclog.lost} sent to stock)`,xclog.ok&&xclog.held&&xclog.full&&xclog.lost===0&&xclog.fed<=4);
 // Sorting Splitter removed (Session 39ae): old saves turn it into a Logic Splitter with the same behaviour; it's gone from the menus
 const srt=await p.evaluate(()=>{const fw=window.__fw;let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));if(canPlace('incin',x,y)||nodeAt[y*MW+x])continue;X=x;Y=y;break;}
  const data=JSON.parse(serialize());data.es.push(['sorter',X,Y,1,{filter:'bolts'}],['sorter',X+1,Y,1,{}]);data.S.ub=(data.S.ub||[]).concat(['sorter']);
  load(JSON.stringify(data));tick(0.05);const a=fw.entAt(X,Y),b=fw.entAt(X+1,Y);
  const conv=a&&a.d==='lsplit'&&a.dir===1&&a.lr.f[0]==='bolts'&&a.lr.l[0]==='rest'&&a.lr.r[0]==='rest'&&b&&b.d==='lsplit'&&b.lr.f[0]==='any';
  const gone=!B.sorter&&!S.ub.includes('sorter')&&!MS.some(m=>m.b.includes('sorter'));removeEnt(a,false,true);removeEnt(b,false,true);return{conv,gone};});
 check('Sorting Splitter removed: old saves get a Logic Splitter with the same rules, menus and goals no longer list it',srt.conv&&srt.gone);
 // performance meter + 30 fps option in the menu (Session 40)
 const pfm=await p.evaluate(async()=>{openPanel('menu');const b=document.querySelector('#pbody [data-act="optPerf"][data-v="1"]'),f=document.querySelector('#pbody [data-act="optFps"][data-v="1"]');
  ACT.optPerf('1');ACT.optFps('1');ACT.closePanel();await new Promise(r=>setTimeout(r,900));const t=document.getElementById('perf').textContent,vis=document.getElementById('perf').style.display!=='none';
  ACT.optPerf('0');ACT.optFps('0');await new Promise(r=>setTimeout(r,100));const hid=document.getElementById('perf').style.display==='none';return{btn:!!b&&!!f,t,vis,hid};});
 check(`performance meter and 30 fps option (${pfm.t})`,pfm.btn&&pfm.vis&&pfm.hid&&/fps · sim .* ms · draw .* ms · .* objects/.test(pfm.t)&&pfm.t.includes('30 fps cap'));
 // Flow Valve (Session 41): one way, at most the set rate; reversed it passes nothing; a shut valve (0) survives save/load
 const vlv=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<4&&ok;j++)for(let i=-1;i<12&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  S.ub.push('valve','junction','pipe1','tank');
  const r=[P('tank',X,Y,0),P('junction',X+2,Y,0),P('pipe1',X+3,Y,0),P('valve',X+4,Y,0),P('pipe1',X+5,Y,0),P('pipe1',X+6,Y,0),P('junction',X+7,Y,0),P('incin',X+8,Y,0)];
  const tk=fw.entAt(X,Y),v=fw.entAt(X+4,Y);v.vr=30;tick(0.05);const split=v.va&&v.vb&&v.va!==v.vb;
  const run=n=>{for(let k=0;k<n;k++){tk.ft='water';tk.amt=400;tick(0.05);}};run(900);const f30=v.vf;
  v.dir=2;topoDirty=true;run(400);const rev=v.vf,why=v.vwhy;v.dir=0;topoDirty=true;
  v.vr=0;const sv=serialize();load(sv);tick(0.05);const v2=fw.entAt(X+4,Y),shut=v2&&v2.vr===0;
  for(let j=-1;j<4;j++)for(let i=-1;i<12;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{ok:r.every(x=>x===''),split,f30:Math.round(f30),rev:Math.round(rev),why,shut};});
 check(`Flow Valve: limits to the set rate (${vlv.f30}/30 m³/min), reversed passes ${vlv.rev} (${vlv.why}), shut valve kept after save`,vlv.ok&&vlv.split&&vlv.f30>=26&&vlv.f30<=33&&vlv.rev<=2&&vlv.shut);
 // a fluid output that backs up names its pipe in the hint (Session 41b)
 const ohint=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<5&&ok;j++)for(let i=-1;i<12&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  const w=B.refinery.w,r=[P('refinery',X,Y,0),P('junction',X+w,Y,0),P('pipe1',X+w+1,Y,0),P('refinery',X+6,Y,0)];const a=fw.entAt(X,Y),b=fw.entAt(X+6,Y);
  for(const m of [a,b]){m.r='r_wet_alumina';}const ps=powerStep;powerStep=function(){for(const e of ents.values())if(e.k==='mach')e.pw=1;};
  for(let k=0;k<1200;k++){for(const m of [a,b])m.inb={bauxite:100,water:100};tick(0.05);}
  const txt=m=>{openPanel('ent',m.id);const t=document.getElementById('pbody').textContent;ACT.closePanel();return t;};const ta=txt(a),tb=txt(b);powerStep=ps;
  for(let j=-1;j<5;j++)for(let i=-1;i<12;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{ok:r.every(x=>x===''),full:ta.includes('Alumina Solution pipe is full'),none:tb.includes('No pipe takes the Alumina Solution')};});
 check('output-full hint for fluids: names a full pipe, or says no pipe takes the fluid',ohint.ok&&ohint.full&&ohint.none);
 // Pipe Junctions touching a Crossing directly join through it, also with a belt crossing the other way (Session 41c)
 const jxc=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-2;j<4&&ok;j++)for(let i=-1;i<9&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  const r=[P('tank',X,Y,0),P('junction',X+2,Y,0),P('crossing',X+3,Y,0),P('junction',X+4,Y,0),P('incin',X+5,Y,0),P('belt1',X+3,Y-1,1),P('belt1',X+3,Y+1,1)];tick(0.05);
  const t=fw.entAt(X,Y),inc=fw.entAt(X+5,Y),one=fw.entAt(X+2,Y).net===fw.entAt(X+4,Y).net;let n=0;const oa=accept;accept=function(e,it,d,c){const k=oa(e,it,d,c);if(k&&e===inc)n++;return k;};
  for(let k=0;k<400;k++){t.ft='water';t.amt=400;tick(0.05);}accept=oa;
  for(let j=-2;j<4;j++)for(let i=-1;i<9;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{ok:r.every(x=>x===''),one,n};});
 check(`junction → crossing → junction carries fluid (${jxc.n} m³ in 20 s, Mk1 rate = 100)`,jxc.ok&&jxc.one&&jxc.n>=90);
 // Markus's layout (Session 41d): water from a junction goes up through a crossing into a refinery, while another fluid runs sideways
 // through the same crossing and through two crossings in a row between junctions; the two fluids stay apart
 const jx2=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<11&&ok;j++)for(let i=-4;i<10&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  const w=B.refinery.w,yc=Y+w,yj=Y+w+1;   // refinery on top, crossing row below it, junction row below that
  const r=[P('refinery',X,Y,0),
   P('crossing',X,yc,0),P('junction',X+1,yc,0),P('crossing',X+2,yc,0),P('crossing',X+3,yc,0),P('junction',X+4,yc,0),P('tank',X+5,yc,0),   // acid row: junction-crossing-crossing-junction
   P('junction',X,yj,0),P('pipe1',X,yj+1,1),P('junction',X,yj+2,0),P('tank',X,yj+3,0),   // water: tank → junction → pipe → junction under the crossing
   P('junction',X-1,yc,0),P('incin',X-3,yc,0)];   // left end of the acid row: junction next to the first crossing, incinerator burns it
  const ref=fw.entAt(X,Y);ref.r='r_wet_alumina';tick(0.05);
  const wt=fw.entAt(X,yj+3),at=fw.entAt(X+5,yc),jA=fw.entAt(X+4,yc),jB=fw.entAt(X+1,yc),jL=fw.entAt(X-1,yc),jw=fw.entAt(X,yj);
  const acidOne=jA.net===jB.net&&jB.net===jL.net,apart=jw.net!==jA.net,att=jw.net.att.includes(ref);
  for(let k=0;k<300;k++){wt.ft='water';wt.amt=400;at.ft='acid';at.amt=400;tick(0.05);}
  const water=ref.inb.water||0,acidFl=jL.net.fluid,waterFl=jw.net.fluid;
  for(let j=-1;j<11;j++)for(let i=-4;i<10;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{ok:r.every(x=>x===''),acidOne,apart,att,water,acidFl,waterFl,r};});
 check(`pipes through crossings: two crossings in a row join (${jx2.acidOne}), a junction feeds a refinery through a crossing (${jx2.water} water), fluids stay apart (${jx2.acidFl}/${jx2.waterFl})`,jx2.ok&&jx2.acidOne&&jx2.apart&&jx2.att&&jx2.water>=10&&jx2.acidFl==='acid'&&jx2.waterFl==='water');
 // pipes join only end to end (Session 41e): side-by-side lines stay apart, a pipe ending at another pipe's side doesn't join, a junction does
 const ppar=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<7&&ok;j++)for(let i=-1;i<7&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  const r=[];for(let i=0;i<5;i++){r.push(P('pipe1',X+i,Y,0),P('pipe1',X+i,Y+1,0));}   // two parallel rows
  r.push(P('pipe1',X+2,Y+3,3));   // ends at the side of row 2 (gap row Y+2 filled below)
  r.push(P('pipe1',X+2,Y+2,3));tick(0.05);
  const a=fw.entAt(X,Y).net,b=fw.entAt(X,Y+1).net,t=fw.entAt(X+2,Y+3).net;const apart=a!==b,line=new Set([0,1,2,3,4].map(i=>fw.entAt(X+i,Y).net)).size===1,tee=t!==b;
  removeEnt(fw.entAt(X+2,Y+1),false,true);P('junction',X+2,Y+1,0);tick(0.05);const joined=fw.entAt(X+2,Y+3).net===fw.entAt(X,Y+1).net&&fw.entAt(X,Y+1).net===fw.entAt(X+4,Y+1).net;
  for(let j=-1;j<7;j++)for(let i=-1;i<7;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{ok:r.every(x=>x===''),apart,line,tee,joined};});
 check(`pipes join only end to end: parallel rows apart (${ppar.apart}), a straight row joins (${ppar.line}), a T without junction stays apart (${ppar.tee}), with a junction it joins (${ppar.joined})`,ppar.ok&&ppar.apart&&ppar.line&&ppar.tee&&ppar.joined);
 // Flow Valve "Top up" (Session 41f): in a loop that gives back 60/min of the 100/min it uses, the valve supplies only the missing 40,
 // the returned water is never blocked and the pipe ahead stays around half full instead of filling up
 const vtop=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<3&&ok;j++)for(let i=-1;i<10&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  const r=[P('tank',X,Y,0),P('junction',X+2,Y,0),P('pipe1',X+3,Y,0),P('valve',X+4,Y,0),P('pipe1',X+5,Y,0),P('pipe1',X+6,Y,0),P('pipe1',X+7,Y,0)];
  const tk=fw.entAt(X,Y),v=fw.entAt(X+4,Y);v.vm=1;v.vr=600;tick(0.05);let back=0,blocked=0,used=0,want=0,ca=0,cu=0,maxFill=0;
  for(let k=0;k<1800;k++){tk.ft='water';tk.amt=400;tick(0.05);const n=v.vb;
   ca+=60/60*0.05;while(ca>=1){ca--;if(n.amt<n.cap){n.amt++;n.fluid='water';back++;}else blocked++;}       // water given back by the loop
   cu+=100/60*0.05;while(cu>=1){cu--;want++;if(n.amt>=1){n.amt--;used++;}}                                  // water the machines use
   if(k>200)maxFill=Math.max(maxFill,n.amt/n.cap);}
  const flow=Math.round(v.vf);for(let j=-1;j<3;j++)for(let i=-1;i<10;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{ok:r.every(x=>x===''),blocked,short:want-used,flow,maxFill:+maxFill.toFixed(2)};});
 check(`Flow Valve Top up: loop gives back 60 of 100/min, valve adds ${vtop.flow}/min, returned water blocked ${vtop.blocked}×, short ${vtop.short}, pipe ahead at most ${Math.round(vtop.maxFill*100)}% full`,vtop.ok&&vtop.blocked===0&&vtop.short<=3&&vtop.flow>=35&&vtop.flow<=45&&vtop.maxFill<=0.7);
 // pipe meters show the flow through their own tile (Session 41g): valve 60/min from the left, a tank from the right, incinerator in between
 const pmet=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<4&&ok;j++)for(let i=-1;i<15&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  const r=[P('tank',X,Y,0),P('junction',X+2,Y,0),P('pipe1',X+3,Y,0),P('valve',X+4,Y,0),P('pipe1',X+5,Y,0),P('pipe1',X+6,Y,0),P('junction',X+7,Y,0),P('incin',X+7,Y+1,0),P('pipe1',X+8,Y,0),P('pipe1',X+9,Y,0),P('junction',X+10,Y,0),P('tank',X+11,Y,0)];
  const t1=fw.entAt(X,Y),t2=fw.entAt(X+11,Y),v=fw.entAt(X+4,Y),m1=fw.entAt(X+5,Y),m2=fw.entAt(X+9,Y);v.vr=60;m1.fm=1;m2.fm=1;tick(0.05);
  for(let k=0;k<1500;k++){t1.ft='water';t1.amt=400;t2.ft='water';t2.amt=400;tick(0.05);}
  const a=Math.round(fmRate(m1)[0]),b=Math.round(fmRate(m2)[0]),tot=Math.round(Math.max(m1.net.inR,m1.net.outR));
  for(let j=-1;j<4;j++)for(let i=-1;i<15;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{ok:r.every(x=>x===''),a,b,tot};});
 check(`pipe meters read their own spot: near the valve ${pmet.a} (valve 60), near the tank ${pmet.b} (240), network total ${pmet.tot}`,pmet.ok&&Math.abs(pmet.a-60)<=4&&Math.abs(pmet.b-240)<=8);
 // a machine at an uneven clock speed makes its full rate (Session 41h: the leftover part of a step was dropped after every batch,
 // so a smelter at 85% made 25.0 instead of 25.5 ingots/min)
 const clk=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<3&&ok;j++)for(let i=-1;i<3&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  const ps=powerStep;powerStep=function(){for(const e of ents.values())if(e.k==='mach')e.pw=1;};const ok=P('smelter',X,Y,0)==='';const m=fw.entAt(X,Y);m.r='r_copper_ingot';m.clock=0.85;let made=0;
  for(let k=0;k<12000;k++){m.inb={copper_ore:100};const o=m.outb.copper_ingot||0;tick(0.05);made+=(m.outb.copper_ingot||0)-o;m.outb.copper_ingot=0;}
  powerStep=ps;removeEnt(m,false,true);return{ok,made};});
 check(`a smelter at 85% makes its full 25.5/min (${clk.made} in 10 min, expected 255)`,clk.ok&&clk.made>=254);
 // the pipe panel names the slow pieces that cap a mixed Mk1/Mk2 network (Session 41i)
 const slowP=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<2&&ok;j++)for(let i=-1;i<7&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  S.ub.push('pipe2');S.inv.plastic=(S.inv.plastic||0)+20;const r=[P('pipe2',X,Y,0),P('pipe2',X+1,Y,0),P('pipe1',X+2,Y,0),P('pipe2',X+3,Y,0),P('pipe2',X+4,Y,0)];tick(0.05);
  const e=fw.entAt(X,Y);openPanel('ent',e.id);const t=document.getElementById('pbody').textContent;ACT.closePanel();
  for(let i=-1;i<7;i++){const q=fw.entAt(X+i,Y);if(q&&q.k!=='core')removeEnt(q,false,true);}
  return{ok:r.every(x=>x===''),rate:Math.round(e.net.rate*60),note:t.includes('1 piece of Pipeline Mk1 limits this network')&&t.includes('600 m³/min')};});
 check(`pipe panel names the piece that caps the network (${slowP.rate} m³/min, one Mk1 among Mk2)`,slowP.ok&&slowP.rate===300&&slowP.note);
 // planner "From other factories" (Session 41j): supplied parts are used first and the chain behind them drops out
 const psup=await p.evaluate(()=>{const lk=PL.locked;PL.locked=true;const T=[{item:'compute_module',rate:5}];
  const o0=plRevMulti(T,{}),cb=o0.rows.find(r=>r.item==='circuit_board').rate,cs0=(o0.rows.find(r=>r.item==='copper_sheet')||{rate:0}).rate;
  const o1=plRevMulti(T,{},{circuit_board:cb/2}),r1=o1.rows.find(r=>r.item==='circuit_board');
  const o2=plRevMulti(T,{},{circuit_board:cb}),gone=!o2.rows.some(r=>r.item==='circuit_board'),cs2=(o2.rows.find(r=>r.item==='copper_sheet')||{rate:0}).rate;
  const o3=plRevMulti(T,{},{circuit_board:cb*3});   // more than needed: only the need is used
  const save=JSON.stringify(PL);PL.mode='rev';PL.rev.targets=T.map(t=>({...t}));PL.rev.sup={};plSupAdd('circuit_board');const added=Math.abs(PL.rev.sup.circuit_board-Math.ceil(cb*10)/10)<1e-9;
  openPanel('plan');const t=document.getElementById('pbody').textContent;ACT.closePanel();Object.assign(PL,JSON.parse(save));PL.locked=lk;
  return{half:!!r1&&Math.abs(r1.rate-cb/2)<1e-6&&Math.abs(o1.sup.circuit_board-cb/2)<1e-6,gone,less:cs2<cs0-1e-6,capped:Math.abs(o3.sup.circuit_board-cb)<1e-6,added,ui:t.includes('From other factories')&&t.includes('Circuit Board')};});
 check(`planner: parts from other factories (half covered: ${psup.half}, fully covered drops the step: ${psup.gone}, chain behind shrinks: ${psup.less}, extra supply capped: ${psup.capped}, button adds the need: ${psup.added}, panel: ${psup.ui})`,Object.values(psup).every(v=>v===true));
 // coast around the map (Session 45): the edge can be pulled to the middle of the screen, sea + coast are painted outside, the map itself is untouched
 const cst=await p.evaluate(()=>{const before=terr.slice(0,2000).join(',');cam.x=camT.x=0;cam.y=camT.y=0;cam.z=camT.z=1;clampCam();const edge=cam.x===0&&cam.y===0;
  cam.x=camT.x=-50;clampCam();const lim=cam.x===-6;cam.x=camT.x=MW/2;cam.y=camT.y=MH/2;clampCam();
  const strips=Array.isArray(MGC)&&MGC.length===4&&MGC.every(c=>c.width>0),sea=mgH(-MG+1,MH/2)<-3,same=terr.slice(0,2000).join(',')===before,noBuild=canPlace('belt1',-1,5)==='Out of bounds';
  return{edge,lim,strips,sea,same,noBuild};});
 check(`coast: edge can be centred (${cst.edge}), limit ${cst.lim}, coast strips ${cst.strips}, open sea outside ${cst.sea}, map unchanged ${cst.same}, no building outside ${cst.noBuild}`,Object.values(cst).every(v=>v===true));
 // blueprints (Session 48b): a Blueprint Station holds free design pieces; save them as a blueprint (needs power), load it back,
 // build it turned elsewhere (paid), report what's missing; Dismantle inside the station removes pieces, not the station
 const bpt=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  const find=(w,h,skip)=>{for(let r=8;r<200;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));if(skip&&Math.abs(x-skip.x)<30&&Math.abs(y-skip.y)<30)continue;let ok=true;for(let j=-1;j<=h&&ok;j++)for(let i=-1;i<=w&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok)return{x,y};}return null;};
  ({x:X,y:Y}=find(13,13));const Q=find(8,8,{x:X,y:Y}),Q2=find(8,8,{x:X+500,y:Y});
  S.ub.push('lsplit','smelter','belt1','bpstation');const keepBP=BPS.slice();BPS.length=0;
  const placed=P('bpstation',X,Y,0)==='';const st=fw.entAt(X,Y);const inv0=JSON.stringify(S.inv),inS=(S.inv.iron_plate||0);
  const a=dsgPlace(st,'smelter',X+1,Y+1,0),b=dsgPlace(st,'belt1',X+3,Y+1,0),c=dsgPlace(st,'belt1',X+4,Y+1,0),d=dsgPlace(st,'lsplit',X+5,Y+1,0),out=dsgPlace(st,'smelter',X+11,Y+11,0),over=dsgPlace(st,'smelter',X+2,Y+1,0);
  const free=(S.inv.iron_plate||0)===inS&&!fw.entAt(X+1,Y+1).d.startsWith('smelter');   /* design pieces cost nothing and aren't real buildings */
  st.dsg[0].s.r='r_iron_ingot';st.dsg[3].s.lr={l:['iron_ingot'],f:['rest'],r:[]};
  st.pw=0;openPanel('ent',st.id);const noPw=!!document.querySelector('#pbody [data-act="stSave"][disabled]');ACT.closePanel();st.pw=1;
  const bp=stSave(st,'Test line');const fresh=bp&&bp.w===5&&bp.h===2&&bp.items.length===4;
  st.dsg=[];const ld=stLoad(st,BPS[0])===''&&st.dsg.length===4&&st.dn==='Test line'&&st.dsg[0].s.r==='r_iron_ingot'&&st.dsg[0].x===1&&st.dsg[0].y===1;   /* back at the spot it was saved (Session 48d) */
  setTool('del');tap({x:X+3,y:Y+1});const delPiece=st.dsg.length===3&&ents.has(st.id);tap({x:X+8,y:Y+8});const keepSt=ents.has(st.id);setTool(null);
  for(const k of ['smelter','belt1','lsplit'])for(const m in B[k].cost)S.inv[m]=(S.inv[m]||0)+50;
  UI.bp=0;UI.rot=1;const at={x:Q.x+3,y:Q.y+3},L=bpLayout(BPS[0],1,at),res=bpPaste(at);
  const sm=L.it.find(q=>q.d==='smelter'),ls=L.it.find(q=>q.d==='lsplit'),es=fw.entAt(sm.x,sm.y),el=fw.entAt(ls.x,ls.y);
  const turned=L.W===2&&L.H===5&&!!el&&el.dir===1&&!!es&&es.r==='r_iron_ingot'&&el.lr.l[0]==='iron_ingot';
  for(const k in S.inv)S.inv[k]=0;UI.rot=0;const P2=find(8,8,{x:X,y:Y})||{x:Q.x,y:Q.y+12};   /* a free spot away from the station (found after the first paste, so it never overlaps it) */const poor=bpPaste({x:P2.x+3,y:P2.y+3});
  for(const o of [{x:X,y:Y,w:14},{x:Q.x,y:Q.y,w:9},{x:P2.x,y:P2.y,w:9}])for(let j=-1;j<o.w;j++)for(let i=-1;i<o.w;i++){const e=fw.entAt(o.x+i,o.y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  S.inv=JSON.parse(inv0);BPS.length=0;BPS.push(...keepBP);bpSave();setTool(null);
  return{placed,pieces:[a,b,c,d].every(v=>v===''),out:out!=='',over:over==='Blocked',free,noPw,fresh,ld,delPiece,keepSt,built:res.ok===4,turned,poor:poor.ok===0&&Object.keys(poor.miss).length>0};});
 check(`blueprint station: ${Object.entries(bpt).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(bpt).every(v=>v===true));
 // Blueprints tab (Session 48c): station + list button; the list opens without a station; placing uses the bar (tap moves, Build here builds, Cancel stops)
 const bpb=await p.evaluate(()=>{const fw=window.__fw,out={};UI.cat='bp';buildCats();out.tab=CATS.some(c=>c[0]==='bp')&&!!document.querySelector('#tools [data-v="bpstation"]')&&!!document.querySelector('#tools [data-v="bplist"]');
  const keep=BPS.slice();BPS.length=0;BPS.push({name:'Two belts',w:2,h:1,items:[{d:'belt1',x:0,y:0,dir:0,s:{}},{d:'belt1',x:1,y:0,dir:0,s:{}}]});
  ACT.tool('bplist');out.list=UI.panel&&UI.panel.kind==='bplib'&&document.getElementById('pbody').textContent.includes('Two belts')&&UI.tool!=='bplist';
  let X,Y;for(let r=8;r<200&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<3&&ok;j++)for(let i=-2;i<4&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  ACT.bpUse('0');out.bar=document.getElementById('bpbar').classList.contains('show')&&!!UI.bpAt;
  tap({x:X,y:Y});out.moved=UI.bpAt.x===X&&UI.bpAt.y===Y&&!fw.entAt(X,Y);   /* a tap moves the outline, builds nothing */
  ACT.bpRot();ACT.bpRot();ACT.bpRot();ACT.bpRot();S.inv.iron_plate=(S.inv.iron_plate||0)+10;ACT.bpGo();const L=bpLayout(BPS[0],UI.rot,UI.bpAt);out.built=L.it.every(q=>{const e=fw.entAt(q.x,q.y);return e&&e.d==='belt1';});
  ACT.bpCancel();out.cancel=UI.tool!=='bppaste'&&!document.getElementById('bpbar').classList.contains('show');
  for(const q of L.it){const e=fw.entAt(q.x,q.y);if(e)removeEnt(e,false,true);}ACT.closePanel();BPS.length=0;BPS.push(...keep);bpSave();UI.cat='log';buildCats();return out;});
 check(`Blueprints tab and placing bar: ${Object.entries(bpb).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(bpb).every(v=>v===true));
 // worlds (Session 49): travel to the Moon (own map, biomes, no water, Base Core), solar power there only, separate stock per world,
 // Home unchanged after the round trip, worlds survive save/load
 const wld=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true),out={};const nHome=ents.size,invHome=JSON.stringify(S.inv),seedHome=S.seed,mwHome=MW;
  out.go=fw.switchWorld('moon')&&S.w==='moon';out.map=MW===256&&S.gen===3&&!terr.some(t=>t===1)&&bio.every(b=>b>=EARTH_NB)&&nodes.some(n=>n.t==='iron')&&[...ents.values()].some(e=>e.k==='core');
  out.ownStock=Object.keys(S.inv).length===0;S.ub.push('solar');
  let X,Y;for(let r=16;r<120&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=0;j<3&&ok;j++)for(let i=0;i<5&&ok;i++)if(canPlace('solar',x+i,y+j)!==''&&canPlace('incin',x+i,y+j)!==''||nodeAt[(y+j)*MW+x+i])ok=false;if(ok&&canPlace('solar',x,y)===''&&canPlace('smelter',x+2,y)===''){X=x;Y=y;break;}}
  out.solarOk=P('solar',X,Y,0)==='';tick(0.05);openPanel('ent',entAt(X,Y).id);out.solarPanel=/sunlight/i.test(document.getElementById('pbody').innerText);ACT.closePanel();P('smelter',X+2,Y,0);const sm=entAt(X+2,Y);sm.r='r_iron_ingot';sm.inb={iron_ore:20};for(let k=0;k<40;k++)tick(0.05);out.powered=sm.pw>0&&!!sm.run;
  S.inv={iron_plate:5};
  fw.switchWorld('home');out.back=S.w==='home'&&ents.size===nHome&&JSON.stringify(S.inv)===invHome&&S.seed===seedHome&&MW===mwHome&&!!S.worlds.moon;
  out.solarHome=canPlace('solar',MW/2+20,MH/2+20)==='Only on the Moon';
  load(serialize());out.saved=!!S.worlds.moon&&S.w==='home';
  fw.switchWorld('moon');const sm2=entAt(X+2,Y);out.kept=!!sm2&&sm2.r==='r_iron_ingot'&&entAt(X,Y)&&entAt(X,Y).d==='solar'&&S.inv.iron_plate===5;
  fw.switchWorld('home');delete S.worlds.moon;S.ub=S.ub.filter(x=>x!=='solar');return out;});
 check(`worlds: ${Object.entries(wld).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(wld).every(v=>v===true));
 // trains (Session 56): a loop with two stops and Cargo Bays, a train shuttles plates from one to the other on track power, the train panel,
 // save/load keeps the train, removing track under a train takes it off (refunded), Tier 6 unlocks trains
 const trn=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true),out={};S.ub.push('rail','rswitch','tstop','cbay');
 const W=30,H=12;let X0,Y0;for(let r=6;r<170&&X0==null;r+=3)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a/6.4)),y=Math.round(MH/2+r*Math.sin(a/6.4));let ok=true;for(let j=-5;j<H+5&&ok;j++)for(let i=-8;i<W+8&&ok;i++)if(canPlace('incin',x+i,y+j)!=='')ok=false;if(ok){X0=x;Y0=y;break;}}
 const x0=X0,y0=Y0,x1=X0+W,y1=Y0+H;let bad=0;const R=(x,y,d,id)=>{if(P(id||'rail',x,y,d))bad++;};
 for(let x=x0;x<x1;x++)R(x,y0,0);for(let y=y0;y<y1;y++)R(x1,y,1);for(let x=x1;x>x0;x--)R(x,y1,2);for(let y=y1;y>y0;y--)R(x0,y,3);
 const ax=x0+12,bx=x1-12;R(ax,y0,0,'tstop');R(bx,y1,2,'tstop');const A=entAt(ax,y0),Bs=entAt(bx,y1);A.tx='Mine';Bs.tx='Works';
 R(ax-3,y0-2,0,'cbay');R(bx+2,y1+1,0,'cbay');const ba=entAt(ax-3,y0-2),bb=entAt(bx+2,y1+1);bb.bm=1;ba.store={iron_plate:800};
 P('burner',ax-7,y0-4,0);P('burner',bx+5,y1+2,0);entAt(ax-7,y0-4).fuel={coal:50};entAt(bx+5,y1+2).fuel={coal:50};
 tick(0.05);window.__T={x0,y0,x1,y1,ax,bx,A,Bs,ba,bb};out.bad=bad;out.curve=entAt(x1,y0).cin===0;
 S.inv=Object.assign(S.inv,{motor:10,circuit_board:10,steel_beam:40,iron_plate:200,bolts:100});
 const why=trainBuild(A,2);out.build=why;const tr=S.trains&&S.trains[S.trains.length-1];if(tr){out.paused=tr.hold===1;tr.sch[0].c='t10';tr.hold=0;}out.sch=tr&&tr.sch.map(s=>s.s+':'+s.c).join(',');
 
  out.tier6=MS[5].b.includes('rail')&&MS[5].b.includes('cbay');out.built=out.build===''&&!!tr&&tr.n===2;delete out.build;delete out.sch;
  for(let k=0;k<1300;k++)tick(0.05);out.delivered=(__T.bb.store.iron_plate||0)>=700;
  {const B2=__T.Bs,d0=B2.dir;B2.dir=(d0+2)&3;topoDirty=true;tick(0.05);out.autoTurn=B2.dir===d0;P('rail',B2.x,B2.y,d0);out.keepStop=entAt(B2.x,B2.y)===B2;}
  {const ex=__T.x1+1,ey=__T.y0-3;P('rail',ex-2,ey,0);P('rail',ex-1,ey,0);P('tstop',ex,ey,1);tick(0.05);const so=entAt(ex,ey);out.stopStraight=so.dir===0&&so.cin==null;for(const q of [ex-2,ex-1,ex])removeEnt(entAt(q,ey),false,true);tick(0.05);}
  {const sx=__T.x0+4,sy=__T.y0,inv0=JSON.stringify(S.inv);P('rswitch',sx,sy,2);tick(0.05);const w=entAt(sx,sy);out.swAlign=w.d==='rswitch'&&w.dir===0&&w.bs===1&&rsucc(w).length===1;openPanel('ent',w.id);ACT.rotSel();tick(0.05);out.swSide=w.bs===2&&swBranch(w)===3;ACT.rotSel();tick(0.05);out.swMerge=w.bs===3&&rsucc(w).length===1&&canEnter(w,(swBranch(w)+2)&3)&&canEnter(w,w.dir);ACT.rotSel();ACT.rotSel();tick(0.05);out.swCycle=w.bs===1;ACT.closePanel();P('rail',sx,sy,0);out.swKeep=entAt(sx,sy).d==='rswitch';}out.power=TRC.get(tr.id).pw===true;
  const c=trCars(tr)[0];const at=trainAt(Math.floor(c.x),Math.floor(c.y));out.tap=at===tr;openPanel('train',tr.id);out.panel=/schedule/i.test(document.getElementById('pbody').innerText);ACT.closePanel();
  const n0=S.trains.length,id0=tr.id;load(serialize());tick(0.05);out.saved=S.trains.length===n0&&S.trains[0].id===id0;
  {const t1=S.trains[0];trainRemove(t1,true);Object.assign(S.inv,{motor:10,circuit_board:10,steel_beam:40,iron_plate:200,bolts:100});const rw=trainBuild(entAt(__T.A.x,__T.A.y),2);out.rebuild=rw===''&&S.trains.length===1;if(rw)out.rebuildWhy=rw;
   {const t=S.trains[0];t.hold=0;t.sch=[{s:__T.A.tx,c:'t10'}];t.si=0;t.st=0;t.u=0.492;t.v=0;TRC.delete(t.id);tick(0.05);out.arrive=t.st===1&&t.u===0.5;}}
  const t2=S.trains[0];if(t2){const tl=trTiles(t2)[1],inv=S.inv.steel_beam||0;removeEnt(entAt(tl[0],tl[1]),false,true);tick(0.05);out.removed=S.trains.length===0&&(S.inv.steel_beam||0)>inv;}
  for(const e of [...ents.values()])if(e.k==='rail'||e.k==='cbay'||e.d==='burner')removeEnt(e,false,true);S.ub=S.ub.filter(x=>!['rail','rswitch','tstop','cbay'].includes(x));return out;});
 check(`trains: ${Object.entries(trn).map(([k,v])=>k+'='+v).join(' ')}`,Object.entries(trn).every(([k,v])=>k==='bad'?v===0:v===true));
 // show/hide factory zones (Session 61): the Menu switch hides tint, fence and labels; the zone tool still shows them
 const zh=await p.evaluate(()=>{const out={};openPanel('menu');out.btn=!!document.querySelector('#pbody [data-act="optZones"]');ACT.optZones('0');out.hidden=OPT.zhide===true&&zHidden();setTool('zone');out.toolShows=!zHidden();setTool(null);ACT.optZones('1');out.shown=!OPT.zhide&&!zHidden();ACT.closePanel();return out;});
 check(`zones show/hide: ${Object.entries(zh).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(zh).every(v=>v===true));
 // Stock Outlet (Session 62c): feeds a chosen item from the stock onto a belt leading away
 const sto=await p.evaluate(()=>{const fw=window.__fw,out={};const keep={ub:S.ub.slice(),inv:JSON.stringify(S.inv)};S.ub.push('soutlet');
  let X,Y;for(let r=12;r<150&&X==null;r+=2)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a/6.4)),y=Math.round(MH/2+r*Math.sin(a/6.4));let ok=true;for(let j=0;j<2&&ok;j++)for(let i=0;i<6&&ok;i++)if(canPlace('incin',x+i,y+j)!=='')ok=false;if(ok){X=x;Y=y;break;}}
  out.pl=fw.placeEnt('soutlet',X,Y,0,true)==='';for(let i=2;i<6;i++)fw.placeEnt('belt1',X+i,Y,0,true);const o=entAt(X,Y);S.inv.lattice=50;openPanel('ent',o.id);const sel=document.querySelector('#pbody select[data-act="outItem"]');sel.value='lattice';sel.dispatchEvent(new Event('change',{bubbles:true}));out.set=o.oi==='lattice';ACT.closePanel();
  for(let k=0;k<40;k++)tick(0.05);out.fed=S.inv.lattice<50;out.onBelt=[2,3,4,5].some(i=>{const b=entAt(X+i,Y);return b&&b.item==='lattice';});out.unlock=START_B.includes('soutlet');
  for(let i=0;i<6;i++){const e=entAt(X+i,Y);if(e)removeEnt(e,false,true);}S.ub=keep.ub;S.inv=JSON.parse(keep.inv);return out;});
 check(`Stock Outlet: ${Object.entries(sto).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(sto).every(v=>v===true));
 // calculator (Session 53): toolbar button opens it, buttons and keyboard work, parser rules, closes and stays closed
 await p.evaluate(()=>{ACT.closePanel();document.getElementById('fCalc').click();});await p.waitForTimeout(100);
 for(const k of ['1','2','×','3','='])await p.click(`#calc [data-v="${k}"]`);const cal1=await p.evaluate(()=>CALC.ex);
 await p.keyboard.type('7+3');await p.keyboard.press('Enter');
 const cal=await p.evaluate(c1=>{const out={};out.btn=c1==='36';out.keys=CALC.ex==='10';out.vis=document.getElementById('calc').classList.contains('on');
  out.parse=calcEval('2+3×4')===14&&calcEval('(2+3)×4')===20&&calcEval('10÷4')===2.5&&calcEval('50%×200')===100&&calcEval('−5+2')===-3&&calcEval('2+')===null&&calcEval('1,000×3')===3000;
  {const r=document.getElementById('calres'),h1=r.offsetHeight;calcKey('C');const h0=r.offsetHeight;out.fixedH=h1===h0&&h0>0;}
  ACT.calcClose();out.closed=!document.getElementById('calc').classList.contains('on')&&OPT.calc===false;return out;},cal1);
 check(`calculator: ${Object.entries(cal).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(cal).every(v=>v===true));
 // Moon step 2c (Session 52): helium only on the Moon, Vacuum Furnace only there and makes wafers from helium, background production
 // pays out the time away at the measured Base Core rate
 const mn=await p.evaluate(()=>{const fw=window.__fw,out={};out.homeNoHe=!nodes.some(n=>n.t==='helium')&&canPlace('vfurnace',MW/2+20,MH/2+20)==='Only on the Moon';
  const inv0=S.inv.iron_plate||0;CORE.b=[...Array(6)].map(()=>({iron_plate:10}));CORE.acc=0;
  const spH=getSprite('smelter',40);fw.switchWorld('moon');const he=nodes.filter(n=>n.t==='helium');
  {const spM=getSprite('smelter',40),g=moonTint(0.27,0.3,0.34),rd=moonTint(0.69,0.31,0.16);out.moonLook=spM!==spH&&g[0]>0.75&&g[0]===g[2]&&rd[0]>0.9&&rd[0]===rd[2]&&moonTint(0.05,0.05,0.06)[0]<0.25;}out.moonHe=he.length>=5&&he.some(n=>Math.hypot(n.x-MW/2,n.y-MH/2)<14);
  let X,Y;for(let r=16;r<120&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=0;j<3&&ok;j++)for(let i=0;i<5&&ok;i++)if(canPlace('incin',x+i,y+j)!==''||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  out.vf=fw.placeEnt('solar',X,Y,0,true)===''&&fw.placeEnt('solar',X,Y+2,0,true)===''&&fw.placeEnt('solar',X+5,Y,0,true)===''&&fw.placeEnt('solar',X+5,Y+2,0,true)===''&&fw.placeEnt('vfurnace',X+2,Y,0,true)==='';const vf=entAt(X+2,Y);vf.r='r_vac_wafer';vf.inb={silica:12,helium:4};
  for(let k=0;k<20*14;k++)tick(0.05);out.wafer=(vf.outb.vac_wafer||0)>=2;
  S.t+=100;fw.switchWorld('home');out.bg=!!bgLast&&bgLast.el>=100&&S.inv.iron_plate-inv0===Math.floor(bgLast.el)&&S.bg.t===null;
  ACT.openWorlds();out.panel=/keep producing/i.test(document.getElementById('pbody').innerText);ACT.closePanel();
  S.inv.iron_plate=inv0;delete S.worlds.moon;return out;});
 check(`Moon prep: ${Object.entries(mn).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(mn).every(v=>v===true));
 // Rime (Session 63): its own map (snow biomes, frozen seas, cliffs, geysers, cryo ice, none of those at Home), frosted look, Geyser Turbine power,
 // Ice Sleds deliver (and can't climb cliffs), the rocket can be sent to Rime after Moon goal 6
 const rim=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true),out={};const keep={ub:S.ub.slice(),wms:S.wms};if(S.worlds&&(S.worlds.rime||S.worlds.moon))return{had:false};
  out.homeClean=!nodes.some(n=>n.t==='cryo'||n.t==='geyser');
  out.go=fw.switchWorld('rime')&&S.w==='rime'&&S.gen===4&&MW===256;out.map=bio.every(b=>b>=EARTH_NB+2)&&terr.some(t=>t===2)&&terr.some(t=>t===3)&&!terr.some(t=>t===1)&&nodes.some(n=>n.t==='geyser')&&nodes.some(n=>n.t==='cryo');
  out.look=worldLook()==='r';out.geysers=nodes.filter(n=>n.t==='geyser').length>=17&&nodes.filter(n=>n.t==='geyser'&&Math.hypot(n.x-MW/2,n.y-MH/2)<=46).length>=5;S.ub.push('geoturb','sdepot','drill1');const gy=nodes.find(n=>n.t==='geyser'&&Math.hypot(n.x-MW/2,n.y-MH/2)<12);
  out.turb=canPlace('geoturb',MW/2-12,MH/2-12)==='Needs a steam geyser underneath'&&!!gy&&P('geoturb',gy.x-1,gy.y-1,0)==='';tick(0.05);const T=entAt(gy.x,gy.y);out.power=!!T&&T.grid&&T.grid.cap===200;
  const free=(x,y,w,h)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(canPlace('incin',x+i,y+j)!==''||terr[(y+j)*MW+x+i]===3)return false;return true;};
  let A=null,Bq=null;for(let r=18;r<110&&!A;r+=2)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a/6.4)),y=Math.round(MH/2+r*Math.sin(a/6.4));if(free(x,y,7,3)){A={x,y};break;}}
  for(let r=30;r<100&&!Bq;r+=2)for(let a=0;a<40;a++){const x=Math.round(A.x+r*Math.cos(a/6.4+1)),y=Math.round(A.y+r*Math.sin(a/6.4+1));if(x>3&&y>3&&x<MW-6&&y<MH-6&&free(x,y,3,3)){Bq={x,y};break;}}
  out.sleds=P('sdepot',A.x,A.y,0)===''&&P('sdepot',Bq.x,Bq.y,0)==='';const da=entAt(A.x,A.y),db=entAt(Bq.x,Bq.y);
  da.lx=db.x;da.ly=db.y;da.store={iron_plate:300};tick(0.05);for(let k=0;k<20*60;k++){da.pw=1;updRover(da,0.05);}   /* powered directly: the sled run itself is what's tested */
  const Pp=da._rp;out.sledRoute=!!(Pp&&Pp.L>10);out.cliffs=!rvPass(...(()=>{const i=terr.findIndex(t=>t===3);return[i%MW,(i/MW)|0];})(),da,db);
  out.delivered=rvCount(db)>0;out.sledParams=VP(da)===SLED;
  S.wms=Object.assign({},S.wms||{},{moon:6});fw.switchWorld('home');delete S.worlds.rime;
  let L=null;for(let r=12;r<150&&!L;r+=2)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a/6.4)),y=Math.round(MH/2+r*Math.sin(a/6.4));let ok=true;for(let j=0;j<6&&ok;j++)for(let i=0;i<6&&ok;i++)if(canPlace('incin',x+i,y+j)!=='')ok=false;if(ok){L={x,y};break;}}
  S.ub.push('lpad');P('lpad',L.x,L.y,0);const pad=entAt(L.x,L.y);openPanel('ent',pad.id);ACT.lpDest('rime');out.dest=rocketDest(pad)==='rime'&&rocketNeed(pad).rocket_fuel===200;
  for(const k in rocketNeed(pad))pad.store[k]=rocketNeed(pad)[k];pad.pw=1;out.launch=lpadLaunch(pad)==='';for(let k=0;k<ROCKET.lt*20+5;k++)tick(0.05);closeDlg();ACT.closePanel();
  out.arrived=!!(S.worlds.rime&&S.worlds.rime.WS.gen===4&&S.worlds.rime.WS.inv.copper_sheet===ROCKET_TO.rime.kit.copper_sheet);
  removeEnt(pad,false,true);delete S.worlds.rime;S.ub=keep.ub;S.wms=keep.wms;return out;});
 check(`Rime: ${Object.entries(rim).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(rim).every(v=>v===true));
 // Moon Rovers (Session 59): Moon only; a linked depot's rover finds a path and delivers goods; tyre tracks; panel; extra rover costs; save/load
 const rvr=await p.evaluate(()=>{const keep={ub:S.ub.slice()};let out0=canPlace('rdepot',MW/2+20,MH/2+20)==='Only on the Moon';if(S.worlds&&S.worlds.moon)return{had:false};window.__fw.switchWorld('moon');
  const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true),out={};S.ub.push('rdepot','solar');
 const free=(x,y,w,h)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(canPlace('incin',x+i,y+j)!==''||terr[(y+j)*MW+x+i]===3)return false;return true;};
 let A=null,Bq=null;for(let r=16;r<110&&!A;r+=2)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a/6.4)),y=Math.round(MH/2+r*Math.sin(a/6.4));if(free(x,y,7,3)){A={x,y};break;}}
 for(let r=40;r<120&&!Bq;r+=2)for(let a=0;a<40;a++){const x=Math.round(A.x+r*Math.cos(a/6.4+1)),y=Math.round(A.y+r*Math.sin(a/6.4+1));if(x>3&&y>3&&x<MW-6&&y<MH-6&&free(x,y,3,3)){Bq={x,y};break;}}
 out.pl=P('rdepot',A.x,A.y,0)===''&&P('rdepot',Bq.x,Bq.y,0)==='';P('solar',A.x+3,A.y,0);P('solar',A.x+5,A.y,0);
 const da=entAt(A.x,A.y),db=entAt(Bq.x,Bq.y);da.lx=db.x;da.ly=db.y;da.store={iron_plate:400};tick(0.05);window.__R={da,db,A,Bq};
  out.home=out0;out.unlock=WGOALS.moon[0].b.includes('rdepot');for(let k=0;k<20*90;k++)tick(0.05);
  out.route=!!(da._rp&&da._rp.L>10);out.tracks3d=typeof v3Tracks==='function';
  {const P0=da._rp,mid=P0.pts[Math.floor(P0.pts.length/2)],mx=Math.floor(mid[0]),my=Math.floor(mid[1]);let n=0;for(let k=-2;k<=2;k++)if(!entAt(mx+k,my)&&terr[my*MW+mx+k]!==1&&!fw.placeEnt('belt1',mx+k,my,1,true))n++;topoDirty=true;tick(0.05);const P1=rvPath(da,db);   /* a short belt across the route: the rover drives around it (Session 61c) */
   out.avoid=n>0&&!!P1&&P1.pts.every(q=>!rvLine(Math.floor(q[0]),Math.floor(q[1])));for(let k=-2;k<=2;k++){const e=entAt(mx+k,my);if(e&&e.k==='belt')removeEnt(e,false,true);}topoDirty=true;tick(0.05);}out.delivered=rvCount(db)>=380;out.tracks=RVTR.length>20;openPanel('ent',da.id);out.panel=/rover route/i.test(document.getElementById('pbody').innerText);
  S.inv=Object.assign(S.inv,ROVER.cost);ACT.rvAdd();out.add=da.rn===2&&!S.inv.wire;ACT.closePanel();
  const sv=serialize();load(sv);const d2=entAt(__R.A.x,__R.A.y);out.saved=d2.rn===2&&d2.lx===__R.Bq.x;
  window.__fw.switchWorld('home');delete S.worlds.moon;S.ub=keep.ub;return out;});
 check(`Moon rovers: ${Object.entries(rvr).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(rvr).every(v=>v===true));
 // Tanker rovers (Session 59b): a source feeds a linked Tanker Depot through a Pipe Junction, tanker rovers carry it, the far depot feeds its pipe
 const tkr=await p.evaluate(()=>{const keep={ub:S.ub.slice()};if(S.worlds&&S.worlds.moon)return{had:false};window.__fw.switchWorld('moon');
  const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true),out={};S.ub.push('tdepot','solar','junction','pipe1');
 const free=(x,y,w,h)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(canPlace('incin',x+i,y+j)!==''||terr[(y+j)*MW+x+i]===3)return false;return true;};
 let A=null,Bq=null;for(let r=16;r<110&&!A;r+=2)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a/6.4)),y=Math.round(MH/2+r*Math.sin(a/6.4));if(free(x,y,8,6)){A={x,y};break;}}
 for(let r=40;r<120&&!Bq;r+=2)for(let a=0;a<40;a++){const x=Math.round(A.x+r*Math.cos(a/6.4+1)),y=Math.round(A.y+r*Math.sin(a/6.4+1));if(x>3&&y>3&&x<MW-8&&y<MH-6&&free(x,y,6,3)){Bq={x,y};break;}}
 out.pl=P('tdepot',A.x,A.y,0)===''&&P('junction',A.x+3,A.y+1,0)===''&&P('tdepot',A.x+4,A.y,0)===''&&P('tdepot',Bq.x,Bq.y,0)===''&&P('junction',Bq.x+3,Bq.y+1,0)===''&&P('pipe1',Bq.x+4,Bq.y+1,0)==='';
 P('solar',A.x+4,A.y+3,0);P('solar',A.x+6,A.y+3,0);
 const src=entAt(A.x,A.y),da=entAt(A.x+4,A.y),db=entAt(Bq.x,Bq.y);src.store={water:800};da.lx=db.x;da.ly=db.y;tick(0.05);window.__K={src,da,db,A,Bq};
  out.unlock=WGOALS.moon[0].b.includes('tdepot');for(let k=0;k<20*90;k++)tick(0.05);const pj=entAt(Bq.x+4,Bq.y+1);
  out.drained=rvCount(src)<700;out.carried=(db.store.water||0)>50;out.piped=!!(pj&&pj.net&&pj.net.fluid==='water'&&pj.net.amt>0);out.noItems=!accept(da,'iron_plate',0);
  window.__fw.switchWorld('home');delete S.worlds.moon;S.ub=keep.ub;return out;});
 check(`tanker rovers: ${Object.entries(tkr).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(tkr).every(v=>v===true));
 // Rime step 2 (Session 64): Gas Extractor on geysers makes Rare Gas, Cryo Plant and Habitats (heated) only where allowed, 5 Rime goals,
 // freighters can be sent to Rime (longer flight), Dyson stage 2 launches Sphere Panels and raises receiver output
 const rm2=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true),out={};const keep={ub:S.ub.slice(),fr:S.fr,dy:S.dyson};if(S.worlds&&(S.worlds.rime||S.worlds.moon))return{had:false};
  out.homeLock=canPlace('cryoplant',MW/2+20,MH/2+20)==='Only on Rime'&&canPlace('habitat',MW/2+20,MH/2+20)==='Only on the Moon and Rime';
  fw.switchWorld('rime');S.ub.push('gasx','cryoplant','habitat');
  const gy=nodes.find(n=>n.t==='geyser'&&!entAt(n.x,n.y)&&canPlace('gasx',n.x,n.y)==='');out.gasOnly=canPlace('gasx',MW/2-12,MH/2-12)==='Needs a steam geyser underneath';
  out.gas=!!gy&&P('gasx',gy.x,gy.y,0)==='';const G=gy&&entAt(gy.x,gy.y);for(let k=0;k<5;k++)tick(0.05);out.gasItem=!!G&&G.item==='rare_gas';
  const free=(x,y,w)=>{for(let j=0;j<w;j++)for(let i=0;i<w;i++)if(canPlace('incin',x+i,y+j)!==''||terr[(y+j)*MW+x+i]===3)return false;return true;};
  let A=null;for(let r=16;r<110&&!A;r+=2)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a/6.4)),y=Math.round(MH/2+r*Math.sin(a/6.4));if(free(x,y,8)){A={x,y};break;}}
  out.cryo=P('cryoplant',A.x,A.y,0)==='';out.hab=P('habitat',A.x+4,A.y,0)==='';const H=entAt(A.x+4,A.y);out.heat=!!H&&bPw(H)===B.habitat.pw*HAB.heat;
  out.recipes=RC.r_sc_coil.m==='cryoplant'&&RC.r_frost_steel.m==='cryoplant'&&PL_MACH.includes('cryoplant')&&RC.r_sphere_panel.m==='fabricator';
  out.goals=WGOALS.rime.length===5;openPanel('ms');out.goalPanel=/landfall/i.test(document.getElementById('pbody').innerText);ACT.closePanel();
  fw.switchWorld('home');out.homeHab=bPw({d:'habitat',k:'hab'})===B.habitat.pw;
  S.fr=[{id:1,nm:'Freighter 1',home:'home',dest:'moon',st:0,t:0,c:{},out:[],back:[]}];S.worlds.moon={WS:{inv:{}},es:[]};ACT.frDest('1|rime');out.frDest=S.fr[0].dest==='rime'&&frFly(S.fr[0])===FREIGHT.flyTo.rime&&frDests().length===2;
  S.fr[0].st=1;ACT.frDest('1|moon');out.frLocked=S.fr[0].dest==='rime';
  delete S.worlds.rime;delete S.worlds.moon;S.fr=keep.fr;
  const st=DYSON.stages;S.ub.push('slaunch');S.dyson={f:st[0].need+st[1].need-1};out.item=dysonItem()==='sphere_panel';
  const spot=(w)=>{for(let r=12;r<150;r+=2)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a/6.4)),y=Math.round(MH/2+r*Math.sin(a/6.4));let ok=true;for(let j=0;j<w&&ok;j++)for(let i=0;i<w&&ok;i++)if(canPlace('incin',x+i,y+j)!=='')ok=false;if(ok)return{x,y};}return null;};
  const a=spot(8);P('slaunch',a.x,a.y,0);const L=entAt(a.x,a.y);out.accept=accept(L,'sphere_panel',0)&&!accept(L,'sphere_frame',0);
  for(let k=0;k<20*(DYSON.fire+1);k++){L.pw=1;updLauncher(L,0.05);}out.stage2=S.dyson.f===st[0].need+st[1].need&&B.srecv.cap===st[1].cap;closeDlg();
  out.label=/stage 3/i.test(dysonLabel());removeEnt(L,false,true);S.dyson=keep.dy;dysonApply();out.reset=B.srecv.cap===st[0].cap;S.ub=keep.ub;return out;});
 check(`Rime step 2: ${Object.entries(rm2).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(rm2).every(v=>v===true));
 // Colony (Session 65): crew slows specialist machines when short, Rations let a Habitat grow past 10, Rime Habitats need Steam (Heat Exchanger on a geyser), farms make Rations + oxygen
 const cl=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true),out={};const keep={ub:S.ub.slice(),ur:S.ur.slice()};if(S.worlds&&(S.worlds.rime||S.worlds.moon))return{had:false};
  {const r=RC.r_hydro,e0={inb:{water:6,regolith:1},outb:{oxygen:99}};out.vent=canStart(e0,r)&&!canStart({inb:{water:6,regolith:1},outb:{rations:99}},r);}   /* Session 65c: blocked oxygen doesn't stop a farm */
  out.recipes=RC.r_cryo_alu.m==='cryoplant'&&RC.r_coil_cb.o.circuit_board===3&&WGOALS.rime[2].r.includes('r_cryo_alu')&&WGOALS.rime[2].r.includes('r_coil_cb')&&RC.r_cryo_o2.m==='cryoplant'&&WGOALS.rime[0].r.includes('r_cryo_o2')&&RC.r_hydro.m==='hydro'&&RC.r_hothouse.o.rations===2&&RC.r_hothouse.o.oxygen===2&&PL_MACH.includes('hothouse')&&B.vfurnace.crew===2;
  fw.switchWorld('rime');S.ub.push('habitat','cryoplant','hexch','hothouse','solar');
  const free=(x,y,w,h)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(canPlace('incin',x+i,y+j)!==''||terr[(y+j)*MW+x+i]===3)return false;return true;};
  let A=null;for(let r=16;r<110&&!A;r+=2)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a/6.4)),y=Math.round(MH/2+r*Math.sin(a/6.4));if(free(x,y,16,4)){A={x,y};break;}}
  P('habitat',A.x,A.y,0);const h=entAt(A.x,A.y);for(let k=0;k<4;k++)P('cryoplant',A.x+4+k*3,A.y,0);tick(0.05);crewUpd();
  out.crewShort=CREW.need===8&&CREW.have===CREW_LANDER&&Math.abs(CREW.f-0.5)<1e-9;
  h.pop=4;crewUpd();out.crewFull=CREW.f===1;
  const run=(n,f)=>{for(let k=0;k<n;k++){h.pw=1;f&&f();updBuilding(h,0.05);}};
  h.pop=10;h.inb={};run(20*25,()=>{h.inb.water=50;h.inb.oxygen=50;});out.cold=h.pop<10&&h.why==='warm';
  h.pop=10;run(20*45,()=>{h.inb.water=50;h.inb.oxygen=50;h.inb.steam=50;});out.cap10=h.pop===10&&h.ok;
  run(20*85,()=>{h.inb.water=50;h.inb.oxygen=50;h.inb.steam=50;h.inb.rations=20;});out.fedGrow=h.pop>=12&&h.fd===1;
  const p1=h.pop;run(20*70,()=>{h.inb.water=50;h.inb.oxygen=50;h.inb.steam=50;h.inb.rations=0;});out.hungryShrink=h.pop<p1&&h.fd===0;
  out.belt=accept(h,'rations',0)&&!accept(h,'iron_plate',0);
  openPanel('ent',h.id);out.panel=/steam/i.test(document.getElementById('pbody').innerText)&&/rations/i.test(document.getElementById('pbody').innerText);ACT.closePanel();
  const gy=nodes.find(n=>n.t==='geyser'&&canPlace('hexch',n.x,n.y)==='');out.hexOnly=canPlace('hexch',A.x,A.y+5)==='Needs a steam geyser underneath'||canPlace('hexch',A.x,A.y+5)==='Blocked';
  out.hex=!!gy&&P('hexch',gy.x,gy.y,0)==='';const X=gy&&entAt(gy.x,gy.y);for(let k=0;k<5;k++){if(X)X.pw=1;X&&updBuilding(X,0.05);}out.steam=!!X&&X.item==='steam';
  fw.switchWorld('home');crewUpd();out.homeNoCrew=CREW.f===1;delete S.worlds.rime;S.ub=keep.ub;S.ur=keep.ur;return out;});
 // Session 65b: a save that finished the old 6 Moon goals reopens goals 5–6 once (keeps unlocks); Rime stays reachable after a visit
 const mg65=await p.evaluate(async()=>{const out={},keep={wms:S.wms,mg:S.mg65,w:S.worlds};S.wms={moon:6};delete S.mg65;S.worlds=Object.assign({},S.worlds||{},{rime:{WS:{inv:{}},es:[]}});
  goalMigrate();grantUnlocks();out.reopen=S.wms.moon===4&&S.mg65===1&&ub('habitat');S.wms.moon=6;goalMigrate();out.once=S.wms.moon===6;
  S.wms.moon=4;out.rimeOpen=/Rime opens/.test(lpadHtml({store:{},dest:'rime',k:'lpad'})||'')===false;S.wms=keep.wms;S.mg65=keep.mg;S.worlds=keep.w;return out;});
 check(`Moon goals reopen once for old saves: ${Object.entries(mg65).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(mg65).every(v=>v===true));
 check(`Colony crew/food/warmth: ${Object.entries(cl).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(cl).every(v=>v===true));
 // Session 65j: a generator that isn't wired to anything doesn't count in the power totals; once something is connected it does
 const gl=await p.evaluate(()=>{const fw=window.__fw,out={},keep=S.ub.slice();S.ub.push('srecv');
  const spot=(w)=>{for(let r=30;r<150;r+=2)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a/6.4)),y=Math.round(MH/2+r*Math.sin(a/6.4));let ok=true;for(let j=-8;j<w+8&&ok;j++)for(let i=-8;i<w+8&&ok;i++)if(canPlace('incin',x+i,y+j)!=='')ok=false;if(ok)return{x,y};}return null;};
  const a=spot(6);fw.placeEnt('srecv',a.x,a.y,0,true);tick(0.05);const R=entAt(a.x,a.y);out.alone=!!R.grid&&!gridLive(R.grid);openPanel('ent',R.id);out.warn=/not wired/i.test(document.getElementById('pbody').innerText);ACT.closePanel();
  fw.placeEnt('smelter',a.x+5,a.y,0,true);tick(0.05);out.live=gridLive(entAt(a.x,a.y).grid);
  removeEnt(entAt(a.x+5,a.y),false,true);removeEnt(entAt(a.x,a.y),false,true);tick(0.05);S.ub=keep;return out;});
 check(`unwired generators don't count: ${Object.entries(gl).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(gl).every(v=>v===true));
 // Dyson Sphere stage 1 (Session 62): the launcher takes only frame segments, fires one per DYSON.fire s when powered, completing the stage unlocks the receiver
 const dys=await p.evaluate(()=>{const fw=window.__fw,out={};const keep={ub:S.ub.slice(),dy:S.dyson};S.ub.push('slaunch');S.dyson={f:DYSON.stages[0].need-2};
  const spot=(w,h)=>{for(let r=12;r<150;r+=2)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a/6.4)),y=Math.round(MH/2+r*Math.sin(a/6.4));let ok=true;for(let j=0;j<h&&ok;j++)for(let i=0;i<w&&ok;i++)if(canPlace('incin',x+i,y+j)!=='')ok=false;if(ok)return{x,y};}return null;};
  const a=spot(8,8);out.placed=fw.placeEnt('slaunch',a.x,a.y,0,true)==='';const L=entAt(a.x,a.y);out.only=accept(L,'sphere_frame',0)&&!accept(L,'iron_plate',0);L.store.sphere_frame=4;
  for(let k=0;k<20*(DYSON.fire*2+1);k++){L.pw=1;updLauncher(L,0.05);}out.fired=S.dyson.f===DYSON.stages[0].need;out.unlock=ub('srecv');out.dialog=!document.getElementById('dlg').classList.contains('hidden');closeDlg();
  out.stops=(()=>{L.pw=1;updLauncher(L,0.05);return !L.want;})();openPanel('ms');out.card=/dyson sphere/i.test(document.getElementById('pbody').innerText);ACT.closePanel();out.label=/☀/.test(dysonLabel());
  const r=spot(4,4);out.recv=fw.placeEnt('srecv',r.x,r.y,0,true)==='';tick(0.05);out.cap=entAt(r.x,r.y).grid&&entAt(r.x,r.y).grid.cap===2500;
  for(const e of [...ents.values()])if(e.k==='slaunch'||e.d==='srecv')removeEnt(e,false,true);S.ub=keep.ub;S.dyson=keep.dy;return out;});
 check(`Dyson Sphere: ${Object.entries(dys).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(dys).every(v=>v===true));
 // Dyson launches while away (Session 64b): the measured launch rate is paid out on return, capped at the end of the stage
 const dyb=await p.evaluate(()=>{const out={},keep={dy:S.dyson,cb:CORE.b,ub:S.ub.slice(),bg:S.bg};S.dyson={f:10};CORE.b=new Array(30).fill({});DYL=[];for(let k=0;k<15;k++)DYL.push(S.t-k*10);
  out.rate=Math.abs(dyLaunchRate()-0.05)<1e-9;bgLeave();out.saved=Math.abs(S.bg.dy-0.05)<1e-9;S.bg.t=S.t-1000;const r=bgArrive();out.paid=r.dy===50&&S.dyson.f===60;
  S.dyson={f:DYSON.stages[0].need-5};out.cap=dyCatchUp(1,1000)===5&&S.dyson.f===DYSON.stages[0].need&&ub('srecv');
  S.dyson=keep.dy;CORE.b=keep.cb;S.ub=keep.ub;S.bg=keep.bg;DYL=[];dysonApply();return out;});
 await new Promise(r=>setTimeout(r,1700));await p.evaluate(()=>closeDlg());
 check(`Dyson launches while away: ${Object.entries(dyb).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(dyb).every(v=>v===true));
 // Orbital Freighters (Session 60b): a Home-based freighter needs a port on both worlds and Rocket Fuel; it moves stock both ways in one round trip
 const frt=await p.evaluate(()=>{const fw=window.__fw,out={};const keep={ub:S.ub.slice(),inv:JSON.stringify(S.inv),fr:S.fr};if(S.worlds&&S.worlds.moon)return{had:false};S.ub.push('fport');S.fr=[];
  const spot=(w,h)=>{for(let r=12;r<150;r+=2)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a/6.4)),y=Math.round(MH/2+r*Math.sin(a/6.4));let ok=true;for(let j=0;j<h&&ok;j++)for(let i=0;i<w&&ok;i++)if(canPlace('incin',x+i,y+j)!=='')ok=false;if(ok)return{x,y};}return null;};
  fw.switchWorld('moon');const m=spot(6,6);out.moonPort=fw.placeEnt('fport',m.x,m.y,0,true)==='';S.inv={helium:600};fw.switchWorld('home');
  const h=spot(9,6);out.homePort=fw.placeEnt('fport',h.x,h.y,0,true)==='';fw.placeEnt('burner',h.x+6,h.y,0,true);fw.placeEnt('burner',h.x+6,h.y+2,0,true);const pt=entAt(h.x,h.y);
  S.inv=Object.assign({},FREIGHT.cost,{rocket_fuel:FREIGHT.cost.rocket_fuel+40,plastic:300});openPanel('ent',pt.id);ACT.frAdd();out.built=S.fr.length===1;
  const f=S.fr[0];f.out=[{i:'plastic',n:300}];f.back=[{i:'helium',n:500}];ACT.closePanel();
  for(let k=0;k<20*(2*FREIGHT.fly+2*FREIGHT.dock+6);k++){for(const b of [entAt(h.x+6,h.y),entAt(h.x+6,h.y+2)])b.fuel={coal:50};tick(0.05);}
  out.trip=f.trips===1||f.trips===2;out.home=(S.inv.helium||0)===500&&!S.inv.plastic;out.moon=S.worlds.moon.WS.inv.plastic===300&&S.worlds.moon.WS.inv.helium===100;out.fuel=(S.inv.rocket_fuel||0)===0;
  ACT.openWorlds();out.worlds=/freighter/i.test(document.getElementById('pbody').innerText);ACT.closePanel();out.uses=!!RC.r_cryo_rod&&!!RC.r_lattice_qc&&WGOALS.moon.some(m=>m.b.includes('fport'));
  for(const e of [...ents.values()])if(e.k==='fport'||e.d==='burner')removeEnt(e,false,true);delete S.worlds.moon;S.ub=keep.ub;S.inv=JSON.parse(keep.inv);S.fr=keep.fr;return out;});
 check(`Orbital Freighters: ${Object.entries(frt).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(frt).every(v=>v===true));
 // Moon power (Session 60d): a Solar Array gives 60 MW; the Helium Fusion Reactor gives 1500 MW from helium + water and burns helium under load
 const mpw=await p.evaluate(()=>{const fw=window.__fw,out={};const keep={ub:S.ub.slice()};if(S.worlds&&S.worlds.moon)return{had:false};fw.switchWorld('moon');S.ub.push('solar2','fusion','smelter');
  const spot=(w,h)=>{for(let r=16;r<120;r+=2)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a/6.4)),y=Math.round(MH/2+r*Math.sin(a/6.4));let ok=true;for(let j=0;j<h&&ok;j++)for(let i=0;i<w&&ok;i++)if(canPlace('incin',x+i,y+j)!=='')ok=false;if(ok)return{x,y};}return null;};
  const a=spot(4,4);out.array=fw.placeEnt('solar2',a.x,a.y,0,true)==='';tick(0.05);out.arrayCap=entAt(a.x,a.y).grid&&entAt(a.x,a.y).grid.cap===60;out.unplugged=/not connected/i.test((bStatus(entAt(a.x,a.y))||[])[1]||'');   /* Session 61g */
  const f=spot(9,7);out.fusion=fw.placeEnt('fusion',f.x,f.y,0,true)==='';const R=entAt(f.x,f.y);for(let k=0;k<3;k++){fw.placeEnt('smelter',f.x+6,f.y+k*2,0,true);const sm=entAt(f.x+6,f.y+k*2);sm.r='r_iron_ingot';sm.inb={iron_ore:50};}
  R.fuel={helium:50};R.water=100;for(let k=0;k<40;k++){R.water=100;tick(0.05);}out.fusionCap=R.grid&&R.grid.cap===1500;out.burns=(R.fuel.helium||0)<50||R.energy>0;
  out.homeNo=true;fw.switchWorld('home');out.homeNo=canPlace('fusion',MW/2+20,MH/2+20)==='Only on the Moon';delete S.worlds.moon;S.ub=keep.ub;return out;});
 check(`Moon power: ${Object.entries(mpw).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(mpw).every(v=>v===true));
 // Moon colony (Session 60): a supplied Habitat gains colonists, an unsupplied one loses them; a rate goal completes after its rates are held
 const col=await p.evaluate(()=>{const fw=window.__fw,out={};const keep={ub:S.ub.slice(),wms:S.wms,wgh:S.wgh};if(S.worlds&&S.worlds.moon)return{had:false};fw.switchWorld('moon');S.ub.push('habitat','solar');
  let X,Y;for(let r=16;r<110&&X==null;r+=2)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a/6.4)),y=Math.round(MH/2+r*Math.sin(a/6.4));let ok=true;for(let j=0;j<8&&ok;j++)for(let i=0;i<8&&ok;i++)if(canPlace('incin',x+i,y+j)!=='')ok=false;if(ok){X=x;Y=y;break;}}
  out.pl=fw.placeEnt('habitat',X,Y,0,true)===''&&fw.placeEnt('solar',X+4,Y,0,true)===''&&fw.placeEnt('solar',X+6,Y,0,true)==='';const h=entAt(X,Y);
  for(let k=0;k<20*65;k++){h.inb.water=50;h.inb.oxygen=50;tick(0.05);}out.grow=h.pop>=3&&h.ok;const p0=h.pop;for(let k=0;k<20*45;k++){h.inb.water=0;h.inb.oxygen=50;tick(0.05);}out.shrink=h.pop<p0;
  openPanel('ent',h.id);out.panel=/colonists/i.test(document.getElementById('pbody').innerText);ACT.closePanel();
  {const h2ok=fw.placeEnt('habitat',X,Y+4,0,true)==='';const h2=entAt(X,Y+4);if(h2ok){h2.inb={};for(let k=0;k<20;k++){h.inb.water=60;h.inb.oxygen=60;tick(0.05);}out.share=(h2.inb.water||0)>10&&(h2.inb.oxygen||0)>10&&h2._hc===2;removeEnt(h2,false,true);tick(0.05);}else out.share='nospace';}   /* touching habitats share (Session 61d) */
  S.wms=Object.assign({},S.wms||{},{moon:3});S.wgh={};h.pop=WGOALS.moon[3].pop;CORE.b=[...Array(18)].map((_,k)=>k%3?{}:{steel_pipe:11,concrete:16});   /* batches every 30 s average out (Session 61f); ~90% of target is within tolerance (61h) */   /* batches every 30 s average out (Session 61f) */for(let k=0;k<17;k++)wgRateTick();out.notYet=!wgReady(WGOALS.moon[3]);wgRateTick();
  {const sv=CORE.b;CORE.b=[...Array(18)].map(()=>({steel_pipe:1,concrete:1}));const h0=S.wgh.moon;wgRateTick();out.lowResets=S.wgh.moon===0;S.wgh.moon=h0;CORE.b=sv;}
  out.ready=wgReady(WGOALS.moon[3]);openPanel('ms');out.goalPanel=/held steadily/i.test(document.getElementById('pbody').innerText);ACT.submitWg();ACT.closeDlg();ACT.closePanel();out.done=S.wms.moon===4;
  fw.switchWorld('home');delete S.worlds.moon;S.ub=keep.ub;S.wms=keep.wms;S.wgh=keep.wgh;return out;});
 check(`Moon colony: ${Object.entries(col).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(col).every(v=>v===true));
 // Moon goals (Session 58): every Moon goal can be made from Moon resources with what is unlocked by then; ice on far crater floors;
 // Regolith Excavator digs anywhere; Sintered Blocks; Ice Melter makes water; the Goals panel shows Moon goals there and hands them in
 const mg=await p.evaluate(()=>{const fw=window.__fw,out={};const keep={ub:S.ub.slice(),ur:S.ur.slice(),ms:S.ms,wms:S.wms};
  {const bad=[],ORES=['iron_ore','copper_ore','quartz','bauxite','uranium','helium','ice'];const ub=new Set([...START_B,...MS.flatMap(m=>m.b)]),ur=new Set([...START_R,...MS.flatMap(m=>m.r)]);
   WGOALS.moon.forEach((m,i)=>{if(i){WGOALS.moon[i-1].b.forEach(x=>ub.add(x));WGOALS.moon[i-1].r.forEach(x=>ur.add(x));}const have=new Set(ORES);if(ub.has('rexc'))have.add('regolith');if(ub.has('imelt'))have.add('water');let g=true;
    while(g){g=false;for(const id of ur){const r=RC[id];if(!r||!ub.has(r.m)&&!['smelter','press','assembler'].includes(r.m))continue;if(Object.keys(r.i).every(k=>have.has(k)))for(const k in r.o)if(!have.has(k)){have.add(k);g=true;}}}
    for(const k of [...Object.keys(m.req),...Object.keys(m.rate||{})])if(!have.has(k))bad.push(`Moon ${i+1}: ${IT[k].n}`);if(m.pop&&!(ub.has('habitat')&&have.has('oxygen')&&have.has('water')))bad.push(`Moon ${i+1}: habitats can't be supplied`);});out.audit=bad.length?bad.join('; '):true;}
  const had=!!(S.worlds&&S.worlds.moon);if(had)return{had:false};fw.switchWorld('moon');
  const ice=nodes.filter(n=>n.t==='ice');out.ice=ice.length>=5&&ice.every(n=>Math.hypot(n.x-MW/2,n.y-MH/2)>=45&&terr[n.y*MW+n.x]===2);
  S.ub.push('vfurnace','solar');S.ur.push('r_sinter');
  let X,Y;for(let r=16;r<120&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=0;j<6&&ok;j++)for(let i=0;i<12&&ok;i++)if(canPlace('incin',x+i,y+j)!==''||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  S.ub.push('rexc','imelt');for(let k=0;k<5;k++)fw.placeEnt('solar',X+k*2,Y+3,0,true);out.rexc=fw.placeEnt('rexc',X,Y,0,true)==='';fw.placeEnt('vfurnace',X+2,Y,0,true);out.offIce=canPlace('imelt',X+5,Y)==='Needs an ice deposit underneath';const ic=ice[0];out.drillIce=canPlace('drill1',ic.x,ic.y)!=='';out.onIce=fw.placeEnt('imelt',ic.x,ic.y,0,true)==='';
  const ex=entAt(X,Y),vf=entAt(X+2,Y),im=entAt(ic.x,ic.y);vf.r='r_sinter';vf.inb={regolith:20};for(let k=0;k<20*6;k++)tick(0.05);
  out.dig=ex.item==='regolith'&&ex.buf>0;openPanel('ent',ex.id);out.rexRate=/Output rate\s*60\/min/.test(document.getElementById('pbody').innerText);ACT.closePanel();out.sinter=(vf.outb.concrete||0)>=1;for(let k=0;k<40;k++){im.pw=1;updBuilding(im,0.05);}out.melt=im.item==='water'&&im.buf>0;
  S.wms=Object.assign({},S.wms||{});S.wms.moon=0;S.inv=Object.assign({},WGOALS.moon[0].req);openPanel('ms');const tx=document.getElementById('pbody').innerText;out.panel=/Landing Camp/.test(tx)&&!!document.querySelector('#pbody [data-act="submitWg"]:not([disabled])');
  ACT.submitWg();ACT.closeDlg();out.handIn=S.wms.moon===1&&ub('rexc')&&ur('r_sinter')&&/Goal 2/.test(document.getElementById('msTxt').textContent);ACT.closePanel();
  S.ur.push('r_lunarcrete');out.plan=plProducers('concrete')[0].id==='r_sinter'&&PL_RAW.has('regolith')&&plResItem('ice')==='water';
  fw.switchWorld('home');out.planHome=plProducers('concrete')[0].id==='r_concrete';delete S.worlds.moon;S.ub=keep.ub;S.ur=keep.ur;S.wms=keep.wms;return out;});
 check(`Moon goals: ${Object.entries(mg).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(mg).every(v=>v===true));
 // colony rocket (Session 51): Tier 10 unlocks the pad (Tier 11 removed in Session 57), it takes only rocket items, Load from stock, launch needs power, after the flight the
 // Moon exists with the starter kit in its own stock, a second launch adds another kit
 const rkt=await p.evaluate(()=>{const fw=window.__fw,out={};const t10=MS.findIndex(m=>m.n==='Orbital Beacon');out.tier=t10===MS.length-1&&MS[t10].b.includes('lpad')&&MS[t10].b.includes('solar')&&MS[t10].r.includes('r_rocket_fuel');
  const hadMoon=!!(S.worlds&&S.worlds.moon);if(hadMoon)return{hadMoon:false};S.ub.push('lpad');
  let X,Y;for(let r=12;r<150&&X==null;r+=3)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a/6.4)),y=Math.round(MH/2+r*Math.sin(a/6.4));let ok=true;for(let j=0;j<6&&ok;j++)for(let i=0;i<6&&ok;i++)if(canPlace('incin',x+i,y+j)!=='')ok=false;if(ok&&canPlace('lpad',x,y)===''){X=x;Y=y;break;}}
  out.placed=fw.placeEnt('lpad',X,Y,0,true)==='';const e=entAt(X,Y);tick(0.05);
  out.accepts=accept(e,'hull_plate',0)&&!accept(e,'coal',0)&&e.store.hull_plate===1;
  const inv0=JSON.stringify(S.inv);S.inv=rocketNeed();S.inv.hull_plate-=1;S.inv.coal=5;openPanel('ent',e.id);ACT.lpadLoad();out.loaded=lpadReady(e)&&!S.inv.hull_plate&&S.inv.coal===5;
  out.noPower=lpadLaunch(e).startsWith('No power');e.pw=1;out.launch=lpadLaunch(e)===''&&e.lt>0&&!Object.keys(e.store).length;
  for(let k=0;k<ROCKET.lt*20+5;k++)tick(0.05);
  const M=S.worlds&&S.worlds.moon;out.moon=!!M&&M.WS.gen===3&&M.WS.inv.concrete===ROCKET.kit.concrete&&e.lt===0&&e.nl===1&&!document.getElementById('dlg').classList.contains('hidden');closeDlg();
  for(const k in rocketNeed())e.store[k]=rocketNeed()[k];e.pw=1;lpadLaunch(e);for(let k=0;k<ROCKET.lt*20+5;k++)tick(0.05);out.second=M.WS.inv.concrete===2*ROCKET.kit.concrete&&e.nl===2;
  out.moonOnly=canPlace('solar',X,Y+8)==='Only on the Moon';
  ACT.closePanel();removeEnt(e,false,true);delete S.worlds.moon;S.inv=JSON.parse(inv0);S.ub=S.ub.filter(x=>x!=='lpad');return out;});
 check(`colony rocket: ${Object.entries(rkt).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(rkt).every(v=>v===true));
 // copy / paste settings between buildings of the same type (Session 50): panel buttons and the paste-onto-others mode
 const clp=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<200&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<4&&ok;j++)for(let i=-1;i<10&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  const r=[P('smelter',X,Y,0),P('smelter',X+2,Y,0),P('smelter',X+4,Y,0),P('press',X+6,Y,0)];const a=fw.entAt(X,Y),b=fw.entAt(X+2,Y),c=fw.entAt(X+4,Y),pr=fw.entAt(X+6,Y);
  a.r='r_copper_ingot';a.clock=0.5;a.off=true;b.r='r_iron_ingot';b.inb={iron_ore:7};const inv0=S.inv.iron_ore||0;
  openPanel('ent',a.id);ACT.clipCopy();openPanel('ent',b.id);const btns=!!document.querySelector('#pbody [data-act="clipPaste"]')&&!!document.querySelector('#pbody [data-act="clipTool"]');ACT.clipPaste();
  const pasted=b.r==='r_copper_ingot'&&b.clock===0.5&&b.off===true&&(S.inv.iron_ore||0)===inv0+7;   /* the old ore went back to stock */
  ACT.clipTool();const tool=UI.tool==='paste';tap({x:X+4,y:Y});const viaTool=c.r==='r_copper_ingot'&&c.clock===0.5;tap({x:X+6,y:Y});const other=!pr.r;setTool(null);
  for(let i=-1;i<10;i++)for(let j=-1;j<4;j++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}S.inv.iron_ore=inv0;UI.clip=null;
  return{ok:r.every(v=>v===''),btns,pasted,tool,viaTool,other};});
 check(`copy/paste settings: ${Object.entries(clp).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(clp).every(v=>v===true));
 // pipes have no direction: tank → pipes laid "backwards" + a Pipe Junction + a corner → incinerator, one network at Mk1 rate;
 // a second fluid is refused and flagged; the network's fluid and amount survive save/load. Then: Items panel empties all crates at once
 const pnet=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<8&&ok;j++)for(let i=-1;i<12&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  S.ub.push('junction','pipe1','tank');
  const r=[P('tank',X,Y,0),P('junction',X+2,Y,0),P('pipe1',X+3,Y,2),P('pipe1',X+4,Y,2),P('junction',X+5,Y,0),P('pipe1',X+6,Y,1),P('pipe1',X+6,Y+1,3),P('junction',X+6,Y+2,0),P('incin',X+7,Y+2,0),P('tank',X+2,Y+1,0),P('pipe1',X+9,Y+3,0),P('pipe1',X+10,Y+3,0),P('incin',X+8,Y+4,0)];
  const bl=P('belt1',X+5,Y-1,1);tick(0.05);const jn=fw.entAt(X+5,Y),bt=fw.entAt(X+5,Y-1),jpc=jn.pc||0;let jb=0;for(let d=0;d<4;d++)if(jpc&(1<<d))jb++;
  const noBelt=bl===''&&bt&&bt.k==='belt'&&jb===2&&!bt.cin&&!bt.net;
  openPanel('ent',bt.id);let hit=0;for(let k=0;k<4;k++){ACT.rotSel();if(fw.entAt(bt.x+DX[bt.dir],bt.y+DY[bt.dir])===jn)hit++;}ACT.closePanel();const rotSkip=hit===0;   /* belts beside a junction never attach (Build 101: 3D stubs follow e.pc) */
  const tk=fw.entAt(X,Y),t2=fw.entAt(X+2,Y+1);tick(0.05);const one=new Set([X+2,X+3,X+4,X+5].map(x=>fw.entAt(x,Y).net).concat([fw.entAt(X+6,Y+2).net])).size===1;
  for(let s=0;s<5;s++){tk.ft='water';tk.amt=400;for(let k=0;k<20;k++)tick(0.05);}
  stat.hist=[];t2.ft='crude';t2.amt=100;for(let s=0;s<70;s++){tk.ft='water';tk.amt=400;t2.ft='crude';t2.amt=100;for(let k=0;k<20;k++)tick(0.05);}
  const lone=fw.entAt(X+9,Y+3).net,past=lone.att.length===0;
  const inc=fw.entAt(X+7,Y+2),incOn=isActive(inc);inc.burnT=S.t-5;const incIdle=!isActive(inc);   /* incinerator animates only while burning */   // plain pipes next to an incinerator: no connection
  const n=fw.entAt(X+3,Y).net,rate=Math.round(rates().c.water||0),mix=!!n.conflict&&n.conflict.fluid==='crude'&&n.fluid==='water'&&t2.ft==='crude'&&t2.amt===100;
  const amt=n.amt,sv=serialize();load(sv);tick(0.05);const n2=fw.entAt(X+3,Y).net,kept=n2&&n2.fluid==='water'&&Math.abs(n2.amt-amt)<=1;
  P('storage',X,Y+5,0);P('storage',X+3,Y+5,0);fw.entAt(X,Y+5).store={iron_plate:7};fw.entAt(X+3,Y+5).store={wire:5,bolts:3};const before=(S.inv.iron_plate||0)+(S.inv.wire||0)+(S.inv.bolts||0);
  openPanel('inv');const btn=!!document.querySelector('#pbody [data-act="collectAll"]');ACT.collectAll();const after=(S.inv.iron_plate||0)+(S.inv.wire||0)+(S.inv.bolts||0);ACT.closePanel();
  const empty=Object.keys(fw.entAt(X,Y+5).store).length+Object.keys(fw.entAt(X+3,Y+5).store).length;
  for(let j=-1;j<8;j++)for(let i=-1;i<10;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{ok:r.every(v=>v===''),one,rate,mix,kept,past,btn,gain:after-before,empty,noBelt,rotSkip,incOn,incIdle};});
 check(`pipes without direction: junction entry points + backwards pipes + junction + corner form one network, ${pnet.rate} m³/min (Mk1 = 300)`,pnet.ok&&pnet.one&&pnet.rate>=270&&pnet.rate<=310);
 check('pipe network refuses a second fluid (no mixing) and flags it',pnet.mix);
 check('a belt beside a pipe junction does not connect (junction only links its pipes)',pnet.noBelt);
 check('Rotate never turns a belt to point into a pipe junction',pnet.rotSkip);
 check('incinerator fire shows only while it is burning something',pnet.incOn&&pnet.incIdle);
 check('a plain pipe running past a building does not connect (only Pipe Junctions are entry points)',pnet.past);
 check('pipe network fluid and amount survive save/load',pnet.kept);
 check(`Items: "Move everything from all crates" collects ${pnet.gain} items and empties the crates`,pnet.btn&&pnet.gain===15&&pnet.empty===0);
 // planner: several end products at once share their parts (Steel Beam 10/min + Steel Pipe 20/min → 70 Steel Ingot/min)
 const mt=await p.evaluate(()=>{PL.locked=true;const o=plRevMulti([{item:'steel_beam',rate:10},{item:'steel_pipe',rate:20}],{});PL.locked=false;
  const ing=o.rows.find(r=>r.item==='steel_ingot');return{ing:ing&&Math.round(ing.rate),goals:Object.keys(o.goal).length,beam:o.rows.find(r=>r.item==='steel_beam').n};});
 check(`planner multi-target: shared Steel Ingot ${mt.ing}/min for 10 beams + 20 pipes`,mt.ing===70&&mt.goals===2&&Math.abs(mt.beam-10/15)<1e-6);
 const ui2=await p.evaluate(()=>{PL=plDefault();PL.locked=true;PL.mode='rev';ACT.openPlan();ACT.plTAdd();const n1=PL.rev.targets.length,sel=document.querySelectorAll('#pbody select[data-pl^="r.t."][data-pl$=".item"]').length;
  ACT.plTDel('1');const n2=PL.rev.targets.length;return{n1,sel,n2};});
 check(`planner: + Add product / ✕ remove (${ui2.n1} → ${ui2.n2}, ${ui2.sel} pickers)`,ui2.n1===2&&ui2.sel===2&&ui2.n2===1);
 // pin: the whole panel (right side) stays open for any content while pinned
 const pin=await p.evaluate(()=>{OPT.pin=false;ACT.openPlan();ACT.pinPanel();const btnOn=document.getElementById('ppinBtn').classList.contains('on');
  tap({x:2,y:2});const a=UI.panel&&UI.panel.kind==='plan';ACT.tool('belt1');const b=UI.panel&&UI.panel.kind==='plan';setTool(null);
  ACT.openStats();tap({x:2,y:2});const c=UI.panel&&UI.panel.kind==='stats';ACT.pinPanel();tap({x:2,y:2});const d=!UI.panel;
  localStorage.removeItem('frontierworks_plan');PL=plDefault();return{btnOn,a,b,c,d};});
 check(`pin keeps the panel open (planner on map tap & tool pick, Stats too), unpinned closes again (${Object.values(pin).join(',')})`,Object.values(pin).every(Boolean));
 check('tool buttons (inspect, rotate, dismantle…) live in the bottom dock',await p.evaluate(()=>document.getElementById('dock').contains(document.getElementById('fabs'))));
 // clock badge drawn on a machine that isn't at 100 %
 const cb=await p.evaluate(()=>{const e=[...ents.values()].find(x=>x.k==='mach');const old=e.clock;e.clock=0.73;cam.x=camT.x=e.x+1;cam.y=camT.y=e.y+1;cam.z=camT.z=3;
  const seen=[],f=ctx.fillText;ctx.fillText=function(t,...a){seen.push(String(t));return f.call(this,t,...a);};render();ctx.fillText=f;e.clock=old;return seen.includes('73%');});
 check('2D shows a clock badge on machines not at 100 %',cb);
 // Cargo Drones (Tier 5): link two pads by tapping, drone carries items over ~60 tiles, receiver passes them on; route survives save/load
 const dr=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);const dry=(x,y,w,h)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])return false;return true;};
  let A=null,Bq=null;for(let r=10;r<170&&!Bq;r+=3)for(let a=0;a<64&&!Bq;a++){const x=Math.round(MW/2+r*Math.cos(a/10)),y=Math.round(MH/2+r*Math.sin(a/10));if(!dry(x-1,y-2,9,6))continue;
   if(!A){A={x,y};continue;}if(Math.hypot(x-A.x,y-A.y)>=55&&Math.hypot(x-A.x,y-A.y)<=90)Bq={x,y};}
  const unlocked=MS[4].b.includes('dpad');S.ub.push('dpad');
  const r=[P('storage',A.x-1,A.y,0),P('belt5',A.x+1,A.y,0),P('dpad',A.x+2,A.y-1,0),P('burner',A.x+2,A.y+2,0),P('dpad',Bq.x,Bq.y-1,0),P('belt5',Bq.x+3,Bq.y,0),P('incin',Bq.x+4,Bq.y,0)];
  const crate=fw.entAt(A.x-1,A.y),snd=fw.entAt(A.x+2,A.y-1),rcv=fw.entAt(Bq.x,Bq.y-1),g=fw.entAt(A.x+2,A.y+2);
  openPanel('ent',snd.id);ACT.padLink();tap({x:Bq.x+1,y:Bq.y});const linked=padTarget(snd)===rcv;
  const dist=padRoute(snd,rcv),trip=2*dist/DRONE.spd+DRONE.load+DRONE.unload;
  for(let s=0;s<150;s++){crate.store={iron_ore:999};g.fuel.coal=50;for(let k=0;k<20;k++)tick(0.05);}
  const del=snd.del||0,exp=Math.floor((150-DRONE.load-1)/trip)*DRONE.cap,passed=(rcv.store.iron_ore||0)<B.dpad.cap;
  const sv=serialize();load(sv);const s2=fw.entAt(A.x+2,A.y-1),keep=!!s2&&padTarget(s2)&&padTarget(s2).x===Bq.x&&s2.del===del;
  ACT.closePanel();return{unlocked,ok:r.every(v=>v===''),linked,del,exp,dist:Math.round(dist),passed,keep};});
 check(`drones: Tier 5 unlock, tap-to-link, ${dr.del} items flown ${dr.dist} tiles (expected ≈${dr.exp}), receiver passes them on, route survives save/load`,dr.unlocked&&dr.ok&&dr.linked&&dr.del>=dr.exp*0.9&&dr.del<=dr.exp+40&&dr.passed&&dr.keep);
 // find & highlight resource nodes: panel toggle, rings drawn, edge arrow for off-screen, fly to nearest, clear
 const hl=await p.evaluate(()=>{ACT.openFind();ACT.hlToggle('uranium');const n=hlNodes().length,chip=document.getElementById('hlchip').style.display==='flex';
  cam.x=camT.x=MW/2;cam.y=camT.y=MH/2;cam.z=camT.z=3.4;const nr=hlNearest(hlNodes());   // close zoom: no uranium on screen (it's ≥45 tiles out), so the edge arrow must show
  const seen=[],f=ctx.fillText;ctx.fillText=function(t,...a){seen.push(String(t));return f.call(this,t,...a);};render();ctx.fillText=f;const arrow=seen.includes(String(Math.round(nr.d)));
  ACT.hlFly();const flew=Math.hypot(camT.x-(nr.n.x+0.5),camT.y-(nr.n.y+0.5))<0.01;
  const core=[...ents.values()].find(e=>e.k==='core');const node=nodes.find(x=>x.t==='iron');openPanel('node',node);const btn=!!document.querySelector('#pbody [data-act="hlNode"]');ACT.hlNode();const iron=UI.hl.types.join();
  ACT.hlClear();const cleared=!UI.hl.types.length&&document.getElementById('hlchip').style.display==='none';ACT.closePanel();cam.x=camT.x=core.x+2;cam.y=camT.y=core.y+2;
  return{n,chip,arrow,flew,btn,iron,cleared};});
 check(`highlight nodes: ${hl.n} uranium nodes, chip, edge arrow with distance, fly to nearest, node-panel button, clear (${Object.values(hl).join(',')})`,hl.n>0&&hl.chip&&hl.arrow&&hl.flew&&hl.btn&&hl.iron==='iron'&&hl.cleared);
 // moving buildings: keeps state, blocked spots refused, long-press drag (mouse) and the panel ✥ Move button
 const mv=await p.evaluate(()=>{const fw=window.__fw;const free=(x,y)=>{for(let j=-1;j<3;j++)for(let i=-1;i<9;i++)if(canPlace('smelter',x+i,y+j))return false;return true;};let X,Y;
  for(let r=8;r<160&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));if(free(x,y)){X=x;Y=y;break;}}
  fw.placeEnt('smelter',X,Y,0,true);fw.placeEnt('smelter',X+3,Y,0,true);const a=fw.entAt(X,Y),b=fw.entAt(X+3,Y);a.r='r_iron_ingot';a.inb={iron_ore:7};a.clock=0.73;
  const blocked=moveEnt(a,X+2,Y)!==''&&fw.entAt(X,Y)===a;const why=moveEnt(a,X+6,Y);const kept=why===''&&fw.entAt(X+6,Y)===a&&fw.entAt(X,Y)==null&&a.r==='r_iron_ingot'&&a.inb.iron_ore===7&&a.clock===0.73;
  moveEnt(a,X,Y);cam.x=camT.x=X+4;cam.y=camT.y=Y+1;cam.z=camT.z=2;const s=TS*cam.z,scr=(tx,ty)=>({x:innerWidth/2+(tx+0.5-cam.x)*s,y:innerHeight/2+(ty+0.5-cam.y)*s});
  return{X,Y,blocked,kept,from:scr(X,Y),to:scr(X+6,Y)};});
 await p.mouse.move(mv.from.x,mv.from.y);await p.mouse.down();await p.waitForTimeout(650);await p.mouse.move(mv.to.x,mv.to.y,{steps:6});await p.waitForTimeout(80);
 const prevOk=await p.evaluate(()=>!!movePrev&&movePrev.ok);await p.mouse.up();await p.waitForTimeout(80);
 const mv2=await p.evaluate(m=>{const fw=window.__fw,a=fw.entAt(m.X+6,m.Y),dragged=!!a&&a.r==='r_iron_ingot'&&fw.entAt(m.X,m.Y)==null;
  openPanel('ent',a.id);const btn=!!document.querySelector('#pbody [data-act="moveSel"]');ACT.moveSel();tap({x:m.X,y:m.Y});const back=fw.entAt(m.X,m.Y)===a&&!UI.moveId;
  const b=fw.entAt(m.X+3,m.Y);removeEnt(a,false,true);removeEnt(b,false,true);ACT.closePanel&&ACT.closePanel();return{dragged,btn,back};},mv);
 check(`move buildings: keeps recipe/buffer/clock, blocked spot refused, long-press drag moves it, ✥ Move button + tap (${[mv.blocked,mv.kept,prevOk,mv2.dragged,mv2.btn,mv2.back].join(',')})`,mv.blocked&&mv.kept&&prevOk&&mv2.dragged&&mv2.btn&&mv2.back);
 // menus: Fluids tab (pipes, junction, tank), Incinerator 2×2 at the end of Production; old saves' 1×1 incinerators grow or go back to stock
 const inc=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);const ids=c=>Object.values(B).filter(d=>d.cat===c).map(d=>d.id);
  const fl=ids('fluid').join(),prod=ids('prod'),log=ids('log');let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-2;j<4&&ok;j++)for(let i=-2;i<14&&ok;i++)if(canPlace('incin',x+i,y+j))ok=false;if(ok){X=x;Y=y;break;}}
  const ring=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];for(const [i,j] of ring)P('belt1',X+1+i,Y+j,0);P('belt1',X+9,Y,0);
  const keep=serialize(),o=JSON.parse(keep);o.es.push(['incin',X+1,Y,0],['incin',X+10,Y,0]);const conc=S.inv.concrete||0;load(JSON.stringify(o));
  const boxed=!fw.entAt(X+1,Y)||fw.entAt(X+1,Y).k!=='incin',back=(S.inv.concrete||0)===conc+B.incin.cost.concrete,g=fw.entAt(X+10,Y),grew=!!g&&g.k==='incin'&&g.x===X+10&&g.w===2&&fw.entAt(X+11,Y+1)===g;
  const belts=ring.every(([i,j])=>{const b=fw.entAt(X+1+i,Y+j);return b&&b.k==='belt';});
  const again=JSON.parse(serialize());load(JSON.stringify(again));const g2=fw.entAt(X+10,Y),stable=!!g2&&g2.x===X+10&&g2.y===Y;load(keep);
  for(let j=-2;j<4;j++)for(let i=-2;i<14;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{fl:fl==='pipe1,pipe2,junction,valve,tank',last:prod[prod.length-1]==='incin'&&B.incin.w===2,log:!log.some(id=>B[id].k==='pipe'||id==='tank'||id==='junction'||id==='incin'),boxed,back,grew,belts,stable};});
 check(`menus: Fluids tab, 2×2 Incinerator last in Production; old 1×1 incinerators grow or are refunded (${Object.values(inc).join(',')})`,Object.values(inc).every(Boolean));
 // cloud save sync against a fake GitHub Gist API: two simulated devices, first connection asks, auto-load, playing-now warning,
 // undo + resume, downgrade guard, both-played conflict, import "only this device"
 const GHS={gists:{},n:0,calls:0};
 const gjson=g=>({id:g.id,description:g.description,files:Object.fromEntries(Object.entries(g.files).map(([k,v])=>[k,{filename:k,content:v,truncated:false,raw_url:'https://example.invalid/'+k}]))});
 await p.route('https://api.github.com/**',async route=>{const r=route.request(),u=new URL(r.url()),m=r.method();GHS.calls++;
  if(r.headers()['authorization']!=='Bearer tok123')return route.fulfill({status:401,body:'{}'});
  const send=o=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(o)});
  if(u.pathname==='/gists'&&m==='GET')return send(Object.values(GHS.gists).map(g=>({id:g.id,description:g.description})));
  if(u.pathname==='/gists'&&m==='POST'){const b=JSON.parse(r.postData()),id='g'+(++GHS.n);GHS.gists[id]={id,description:b.description,files:Object.fromEntries(Object.entries(b.files).map(([k,v])=>[k,v.content]))};return send(gjson(GHS.gists[id]));}
  const g=GHS.gists[u.pathname.split('/')[2]];if(!g)return route.fulfill({status:404,body:'{}'});
  if(m==='PATCH'){const b=JSON.parse(r.postData());for(const [k,v] of Object.entries(b.files))if(v)g.files[k]=v.content;else delete g.files[k];}
  return send(gjson(g));});
 const cloudMeta=()=>{const g=Object.values(GHS.gists)[0];return g?JSON.parse(g.files['fw-meta.json']):null;};
 await p.evaluate(()=>{window.__dlgDog=setInterval(()=>{if(SY.ans&&!document.getElementById('dlg').classList.contains('hidden')){SY.__t=(SY.__t||0)+1;if(SY.__t>16){SY.__t=0;SY.ans('later');}}else SY.__t=0;},500);});
 const sy=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),dlgOpen=()=>!document.getElementById('dlg').classList.contains('hidden'),dlgTxt=()=>document.getElementById('dlgc').textContent;
  const until=async f=>{for(let i=0;i<100&&!f();i++)await w(30);return f();};const out={};
  const gameA=serialize(),nA=ents.size;
  // device A (tablet) connects first: cloud empty → uploads
  SC={dev:'A',token:'tok123',name:'Tablet'};await syncNow(true);out.a1=SC.base===1&&!!SC.gist;const gid=SC.gist,stA=JSON.parse(JSON.stringify(SC));
  // device B (phone) with a fresh small game connects: cloud not empty → asks; pick cloud → gets A's factory
  newGame();const nB=ents.size;SC={dev:'B',token:'tok123',name:'Phone'};SY.liveOk=true;   // (the playing-now warning is checked on device A below)
  const pB=syncNow(true);await until(dlgOpen);out.b1=dlgTxt().includes('A cloud save already exists')&&dlgTxt().includes('Tablet');
  ACT.syncAns('cloud');await pB;out.b2=ents.size===nA&&SC.base===1&&nB<nA;
  // B plays a bit and syncs → version 2 from B
  S.t+=60;await syncNow(false);out.b3=SC.base===2&&SC.baseDev==='B';
  // A again (not played since its base): sees B playing → warning; continue → loads B's newer game automatically
  SC=stA;load(gameA);SY.liveOk=false;const pA=syncNow(false);await until(dlgOpen);out.a2=dlgTxt().includes('Phone is playing');ACT.syncAns('1');await pA;
  out.a3=SC.base===2&&!dlgOpen()&&SY.undo;
  // undo restores the pre-sync game and pauses; resume asks again (base forgotten)
  await ACT.syncUndo();out.u1=SC.paused===true;
  return out;});
 const sy2=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),dlgOpen=()=>!document.getElementById('dlg').classList.contains('hidden'),dlgTxt=()=>document.getElementById('dlgc').textContent;
  const until=async f=>{for(let i=0;i<100&&!f();i++)await w(30);return f();};const out={};
  out.paused=SC.paused===true;ACT.syncResume();await until(dlgOpen);out.resumeAsks=dlgTxt().includes('A cloud save already exists');ACT.syncAns('cloud');await until(()=>SC.base===2&&!SY.busy);
  out.back=SC.base===2;return out;});
 // downgrade guard: another device uploads a tiny, lower-tier game as version 3 → A (not played) must ask, not load
 const g0=Object.values(GHS.gists)[0];g0.files['fw-meta.json']=JSON.stringify({ver:3,dev:'C',name:'Old phone',time:Date.now(),tier:0,n:3,t:10});g0.files['fw-live.json']=JSON.stringify({dev:'C',time:Date.now(),closed:true});
 const sy3=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),dlgOpen=()=>!document.getElementById('dlg').classList.contains('hidden'),dlgTxt=()=>document.getElementById('dlgc').textContent;
  const until=async f=>{for(let i=0;i<100&&!f();i++)await w(30);return f();};const out={},n0=ents.size;S.ms=Math.max(S.ms,1);
  const pr=syncNow(false);await until(dlgOpen);out.down=dlgTxt().includes('looks older')&&ents.size===n0;ACT.syncAns('local');await pr;out.kept=SC.base===4&&ents.size===n0;
  // both played: cloud v5 from C, A also played → asks; Decide later holds
  return out;});
 const out3backup=!!Object.values(GHS.gists)[0].files['fw-backup.txt'];
 g0.files['fw-meta.json']=JSON.stringify({ver:5,dev:'C',name:'Old phone',time:Date.now(),tier:9,n:999,t:99999});
 const sy4=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),dlgOpen=()=>!document.getElementById('dlg').classList.contains('hidden'),dlgTxt=()=>document.getElementById('dlgc').textContent;
  const until=async f=>{for(let i=0;i<100&&!f();i++)await w(30);return f();};const out={};S.t+=60;
  const pr=syncNow(false);await until(dlgOpen);out.both=dlgTxt().includes('Both devices have new progress');ACT.syncAns('later');await pr;out.hold=SY.hold===true&&SC.base===4;
  // import with sync on → asks; "only this device" pauses
  openPanel('menu');document.getElementById('saveTxt').value=serialize();const pi=ACT.importSave();await until(dlgOpen);out.imp=dlgTxt().includes('Use this save everywhere');ACT.syncAns('here');await pi;out.impPaused=SC.paused===true;
  // menu shows the cloud section; disconnect clears the key
  openPanel('menu');out.menu=document.getElementById('pbody').textContent.includes('Cloud save (GitHub)');ACT.syncOff();out.off=!SC.token;ACT.closePanel();SY.hold=false;return out;});
 const syncAll=Object.assign({},sy,sy2,sy3,sy4,{backup:out3backup,v:cloudMeta().ver});
 check(`cloud sync (fake GitHub): ${Object.entries(syncAll).map(([k,v])=>k+'='+v).join(' ')}`,Object.entries(syncAll).every(([k,v])=>k==='v'?v===5:v===true));
 await p.unroute('https://api.github.com/**');await p.evaluate(()=>clearInterval(window.__dlgDog));
 // planner pinned on the left: own window, right panel works normally beside it; tick boxes grey out steps and clear on a new plan
 const lp=await p.evaluate(()=>{const out={};ACT.openPlan();ACT.plMode('rev');PL.rev.targets=[{item:'iron_plate',rate:60}];plRefresh();
  out.btn=getComputedStyle(document.getElementById('plLeftBtn')).display!=='none';ACT.plPinLeft();
  out.left=!document.getElementById('lpanel').classList.contains('hidden')&&!UI.panel&&document.getElementById('lbody').textContent.includes('Machines');
  const core=[...ents.values()].find(e=>e.k==='core');openPanel('ent',core.id);out.both=UI.panel.kind==='ent'&&!document.getElementById('lpanel').classList.contains('hidden');
  ACT.closePanel();out.stays=!document.getElementById('lpanel').classList.contains('hidden');
  ACT.openPlan();out.noRight=!UI.panel;
  const tb=document.querySelector('#lbody [data-act="plTick"]');const k=tb.dataset.v;ACT.plTick(k);out.ticked=PL.done[k]===true&&!!document.querySelector('#lbody .card.pldone');
  PL.rev.targets[0].rate=120;plRefresh();out.keepOnTweak=!!document.querySelector('#lbody .card.pldone');
  PL.rev.targets=[{item:'iron_rod',rate:30}];plRefresh();out.clearOnNew=!document.querySelector('#lbody .card.pldone');
  ACT.plMode('pow');PL.pow.gen='burner';PL.pow.fuel='coal';PL.pow.mw=60;plRefresh();const pt=[...document.querySelectorAll('#lbody [data-act="plTick"]')].map(b=>b.dataset.v);out.powTicks=pt.includes('w:plant');
  ACT.plTick('w:plant');out.powDone=!!document.querySelector('#lbody .card.pldone');PL.pow.mw=90;plRefresh();out.powKeep=!!document.querySelector('#lbody .card.pldone');ACT.plMode('rev');
  ACT.plCloseLeft();out.closed=document.getElementById('lpanel').classList.contains('hidden');ACT.openPlan();out.reopen=!document.getElementById('lpanel').classList.contains('hidden');
  ACT.plUnpinLeft();out.unpinned=document.getElementById('lpanel').classList.contains('hidden')&&UI.panel&&UI.panel.kind==='plan';ACT.closePanel();
  PL.rev.targets=[{item:'iron_plate',rate:60}];PL.mode='fwd';plSave();return out;});
 check(`planner pinned left: ${Object.entries(lp).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(lp).every(Boolean));
 // eraser: swipe empties belts/splitter/crossing (items back to stock, buildings stay), tap empties a machine, pipes drain their network, crates untouched
 const er=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<6&&ok;j++)for(let i=-1;i<10&&ok;i++)if(canPlace('incin',x+i,y+j))ok=false;if(ok){X=x;Y=y;break;}}
  const r=[P('belt1',X,Y,0),P('belt1',X+1,Y,0),P('splitter',X+2,Y,0),P('crossing',X+3,Y,0),P('belt1',X+4,Y,0),P('smelter',X+6,Y,0),P('storage',X,Y+3,0),P('pipe1',X+4,Y+3,0),P('pipe1',X+5,Y+3,0)];
  tick(0.05);const b0=fw.entAt(X,Y),b1=fw.entAt(X+1,Y),sp=fw.entAt(X+2,Y),cr=fw.entAt(X+3,Y),b4=fw.entAt(X+4,Y),sm=fw.entAt(X+6,Y),cr8=fw.entAt(X,Y+3),pp=fw.entAt(X+4,Y+3);
  b0.item='iron_ore';b1.item='coal';sp.item='iron_ore';cr.hs='copper_ore';b4.item='iron_ore';sm.r='r_iron_ingot';sm.inb={iron_ore:5};sm.outb={iron_ingot:3};cr8.store={coal:9};
  pp.net.fluid='water';pp.net.amt=12;const inv0=Object.assign({},S.inv),n0=ents.size;
  setTool('clr');eraseN=0;   // the swipe itself is tested with the mouse below
  for(const x of [b0,b1,sp,cr,b4])eraseN+=eraseEnt(x);const swiped=eraseN;
  tap({x:X+6,y:Y});tap({x:X,y:Y+3});tap({x:X+4,y:Y+3});setTool(null);G=null;
  const out={swiped:swiped===5,lines:[b0,b1,sp,b4].every(e=>!e.item)&&!cr.hs,stock:(S.inv.iron_ore||0)-(inv0.iron_ore||0)===3+5&&(S.inv.coal||0)-(inv0.coal||0)===1&&(S.inv.iron_ingot||0)-(inv0.iron_ingot||0)===3,
   mach:!Object.keys(sm.inb).length&&!Object.keys(sm.outb).length&&sm.r==='r_iron_ingot',crate:cr8.store.coal===9,pipe:pp.net.amt===0&&!pp.net.fluid,kept:ents.size===n0,btn:!!document.getElementById('fClr')};
  for(let j=-1;j<6;j++)for(let i=-1;i<10;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}return Object.assign(out,{ok:r.every(v=>v==='')});});
 check(`eraser: ${Object.entries(er).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(er).every(Boolean));
 // eraser by real mouse swipe over a belt line
 const es=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let i=-1;i<7&&ok;i++)if(canPlace('belt1',x+i,y))ok=false;if(ok){X=x;Y=y;break;}}
  for(let i=0;i<6;i++){P('belt1',X+i,Y,0);fw.entAt(X+i,Y).item='iron_ore';}cam.x=camT.x=X+3;cam.y=camT.y=Y+0.5;cam.z=camT.z=2;setTool('clr');const s=TS*cam.z;
  return{X,Y,a:{x:innerWidth/2+(0.5-3)*s,y:innerHeight/2},b:{x:innerWidth/2+(5.5-3)*s,y:innerHeight/2}};});
 await p.mouse.move(es.a.x,es.a.y);await p.mouse.down();await p.mouse.move(es.b.x,es.b.y,{steps:12});await p.mouse.up();await p.waitForTimeout(100);
 const es2=await p.evaluate(m=>{const fw=window.__fw;let left=0,kept=0;for(let i=0;i<6;i++){const e=fw.entAt(m.X+i,m.Y);if(e){kept++;if(e.item)left++;}}setTool(null);for(let i=0;i<6;i++){const e=fw.entAt(m.X+i,m.Y);if(e)removeEnt(e,false,true);}return{left,kept};},es);
 check(`eraser swipe with the mouse empties a 6-belt line and keeps the belts (${es2.left} items left, ${es2.kept}/6 belts)`,es2.left===0&&es2.kept===6);
 // Flow Meter: clip onto a belt (tool tap), measures a full Mk1 line ≈ 60/min, badge drawn, survives save/load and belt upgrade, refund on removal; pipes too
 const fmt_=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<5&&ok;j++)for(let i=-1;i<12&&ok;i++)if(canPlace('incin',x+i,y+j))ok=false;if(ok){X=x;Y=y;break;}}
  const r=[P('storage',X,Y,0)];for(let i=2;i<8;i++)r.push(P('belt1',X+i,Y,0));r.push(P('incin',X+8,Y,0),P('pipe1',X+2,Y+3,0));
  const crate=fw.entAt(X,Y),mb=fw.entAt(X+5,Y),pp=fw.entAt(X+2,Y+3);S.inv.iron_plate=(S.inv.iron_plate||0)+20;S.inv.wire=(S.inv.wire||0)+20;const p0=S.inv.iron_plate;
  const unlocked=MS[0].b.includes('fmeter');setTool('fmeter');tap({x:X+5,y:Y});tap({x:X+2,y:Y+3});const paid=S.inv.iron_plate===p0-4;setTool(null);
  for(let s=0;s<40;s++){crate.store={iron_plate:999};for(let k=0;k<20;k++)tick(0.05);}
  const [v,mx]=fmRate(mb),pr=fmRate(pp);
  cam.x=camT.x=X+5;cam.y=camT.y=Y;cam.z=camT.z=2.5;const seen=[],f=ctx.fillText;ctx.fillText=function(t,...a){seen.push(String(t));return f.call(this,t,...a);};render();ctx.fillText=f;
  const drawn=seen.some(t=>/\/min$/.test(t));
  openPanel('ent',mb.id);const panel=document.getElementById('pbody').textContent.includes('Flow Meter');ACT.closePanel();
  const sv=serialize();load(sv);const m2=fw.entAt(X+5,Y),kept=!!m2.fm&&meters.length>=0;
  S.inv.iron_plate+=10;S.inv.bolts=(S.inv.bolts||0)+20;placeEnt('belt2',X+5,Y,0);const up=fw.entAt(X+5,Y),upKept=up.d==='belt2'&&!!up.fm;
  const p1=S.inv.iron_plate;setTool('fmeter');tap({x:X+5,y:Y});setTool(null);const off=!up.fm&&S.inv.iron_plate===p1+2;
  setTool('fmeter');tap({x:X,y:Y});setTool(null);const notCrate=!fw.entAt(X,Y).fm;
  setTool('fmeter');tap({x:X+6,y:Y});setTool(null);const mt=fw.entAt(X+6,Y);openPanel('ent',mt.id);const pbtn=!!document.querySelector('#pbody [data-act="meterOff"]');ACT.meterOff();const panelOff=pbtn&&!mt.fm&&fw.entAt(X+6,Y)===mt;ACT.closePanel();
  setTool('fmeter');tap({x:X+6,y:Y});setTool('del');tap({x:X+6,y:Y});const delFirst=!mt.fm&&fw.entAt(X+6,Y)===mt;tap({x:X+6,y:Y});const delSecond=!fw.entAt(X+6,Y);setTool(null);
  for(let j=-1;j<5;j++)for(let i=-1;i<12;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{ok:r.every(v=>v===''),unlocked,paid,rate:Math.round(v),max:mx,pipe:Array.isArray(pr)&&pr[1]===300,drawn,panel,kept,upKept,off,notCrate,panelOff,delFirst,delSecond};});
 check(`Flow Meter: Mk1 line measured ${fmt_.rate}/min of ${fmt_.max} (${Object.entries(fmt_).filter(([k])=>k!=='rate'&&k!=='max').map(([k,v])=>k+'='+v).join(' ')})`,fmt_.rate>=50&&fmt_.rate<=61&&fmt_.max===60&&Object.entries(fmt_).every(([k,v])=>k==='rate'||k==='max'||v===true));
 // power wires: tree instead of web, old saves migrate to a tree with the same grids, Power Switch cuts a factory, rewiring, manual wires, save/load
 const pwr=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true),out={};let X,Y;
  const PN=[...ents.values()].filter(isPN);   // no other poles/generators within wire range of the test area (they would take the wires)
  for(let r=10;r<170&&X==null;r+=2)for(let a=0;a<64;a++){const x=Math.round(MW/2+r*Math.cos(a/10)),y=Math.round(MH/2+r*Math.sin(a/10));let ok=PN.every(e=>e.x<x-28||e.x>x+52||e.y<y-28||e.y>y+40);for(let j=-2;j<14&&ok;j++)for(let i=-2;i<26&&ok;i++)if(canPlace('incin',x+i,y+j))ok=false;if(ok){X=x;Y=y;break;}}
  // 1) a cluster of 6 poles all in range of each other + a burner: one wire per new node → 6 wires (old rule: a web of ~15)
  P('burner',X,Y+8,0);S.inv.wire=(S.inv.wire||0)+50;S.inv.concrete=(S.inv.concrete||0)+20;setTool('pole1');tap({x:X+4,y:Y+8});const pa=fw.entAt(X+4,Y+8);tap({x:X+10,y:Y+8});const pb=fw.entAt(X+10,Y+8);tap({x:X+10,y:Y+12});const pc=fw.entAt(X+10,Y+12);
  tap({x:X+24,y:Y+12});const far=!fw.entAt(X+24,Y+12);tap({x:X+10,y:Y+12});tick(0.05);   /* Session 58e: tap start, tap end; the line continues; too far is refused; tapping the last pole finishes; nothing wires itself */
  out.tree=!!pa&&!!pb&&!!pc&&pnLinked(pa,pb)&&pnLinked(pb,pc)&&!pnLinked(pa,pc)&&far&&!UI.wireStart&&pnPeers(pa).length===1;setTool(null);
  const cl=pnodes.filter(e=>e.y>=Y+8&&e.y<Y+14&&e.x>=X&&e.x<X+12);
  // 2) migration: strip wires (old save), load → tree with the same single grid
  const o=JSON.parse(serialize());delete o.S.pw2;for(const e of o.es)if(e[4])delete e[4].pl;load(JSON.stringify(o));tick(0.05);
  const cl2=pnodes.filter(e=>e.y>=Y+8&&e.y<Y+14&&e.x>=X&&e.x<X+12);out.migrated=!!S.pw2&&pwLinks.filter(([a,b])=>cl2.includes(a)&&cl2.includes(b)).length===cl2.length-1&&new Set(cl2.map(e=>e.grid)).size===1;
  for(const e of cl2)removeEnt(e,false,true);
  // 3) switch: burner — pole A — switch — pole B — smelter (only reachable through the switch)
  P('burner',X,Y,0);P('pole1',X+6,Y,0);P('pswitch',X+12,Y,0);P('pole1',X+18,Y,0);P('smelter',X+19,Y+2,0);
  const g=fw.entAt(X,Y),A=fw.entAt(X+6,Y),sw=fw.entAt(X+12,Y),Bp=fw.entAt(X+18,Y),sm=fw.entAt(X+19,Y+2);out.noAuto=!pnPeers(A).length;pnLink(g,A);pnLink(A,sw);pnLink(sw,Bp);sm.r='r_iron_ingot';sm.inb={iron_ore:50};
  const run=n=>{for(let i=0;i<n;i++){g.fuel={coal:50};sm.inb.iron_ore=50;tick(0.05);}};run(40);
  out.chain=pnLinked(A,sw)&&pnLinked(sw,Bp)&&!pnLinked(A,Bp)&&sm.grid===g.grid&&sm.pw===1;
  if(!out.chain)out.dbg=[pnLinked(g,A),pnLinked(A,sw),pnLinked(sw,Bp),pnLinked(A,Bp),sm.grid===g.grid,sm.pw,pnPeers(A).map(e=>e.d+'@'+(e.x-X)+','+(e.y-Y)).join('/'),sm.pnode&&(sm.pnode.d+'@'+(sm.pnode.x-X)+','+(sm.pnode.y-Y))].join(';');
  out.load=Math.abs(swLoad(sw)-B.smelter.pw)<0.01;
  const topSum=()=>grids.filter(q=>q.gens.length).reduce((a,q)=>a+q.dem,0),before=topSum();
  ACT.swToggle(sw.id);run(10);out.off=sw.off===true&&sm.grid!==g.grid&&sm.pw===0&&!g.grid.trip;out.topOff=sm.grid.gens.length===0&&sm.grid.dem>0&&topSum()<before;
  sw.tx='Iron Works';const sv=serialize();load(sv);const sw2=fw.entAt(X+12,Y);run(2);out.saved=sw2.off===true&&sw2.tx==='Iron Works'&&pnLinked(fw.entAt(X+6,Y),sw2);if(!out.saved)out.dbg2=[sw2.off,sw2.tx,JSON.stringify(sw2.pl),fw.entAt(X+6,Y)&&fw.entAt(X+6,Y).d].join(';');
  ACT.swToggle(sw2.id);run(10);out.on=fw.entAt(X+19,Y+2).pw===1;
  // panel lists the switch with its name
  openPanel('ent',fw.entAt(X+6,Y).id);out.panel=document.getElementById('pbody').textContent.includes('Iron Works')&&!!document.querySelector('#pbody [data-act="pnWire"]');ACT.closePanel();
  // 4) removing the switch: pole B is left without wire → rewires to the nearest in range (none within 10 except… A is 12 away) → stays unwired
  // so instead remove pole A: the burner (8 range) and switch (10) are 6 apart from A; switch rewires to the burner? (distance 11 > 10) → no; place a pole between first
  P('pole1',X+7,Y+4,0);const mid=fw.entAt(X+7,Y+4);removeEnt(fw.entAt(X+6,Y),true,true);tick(0.05);
  out.rewire=fw.entAt(X+19,Y+2).grid!==fw.entAt(X,Y).grid;   /* Session 58e: removing a pole no longer re-routes lines */
  // 5) manual wire: connect B directly to mid by hand, then cut it
  P('pole1',X+16,Y+6,0);const Q=fw.entAt(X+16,Y+6),swQ=fw.entAt(X+12,Y);const pre=pnLinked(Q,swQ);openPanel('ent',Q.id);ACT.pnWire();tap({x:X+12,y:Y});out.manual=!pre&&pnLinked(Q,swQ);
  openPanel('ent',Q.id);ACT.pnCut(String(swQ.id));out.cut=!pnLinked(Q,swQ);ACT.closePanel();
  for(let j=-2;j<14;j++)for(let i=-2;i<26;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  out.unlock=MS[0].b.includes('pswitch');return out;});
 check(`power wires & switch: ${Object.entries(pwr).map(([k,v])=>k+'='+v).join(' ')}`,Object.entries(pwr).every(([k,v])=>k.startsWith('dbg')||v===true));
 // several plans: tabs keep their own mode, targets and ticks; "Plan this node" opens its own tab; delete; old single-plan storage carries over
 const mp=await p.evaluate(()=>{const out={},n0=PLS.list.length;ACT.openPlan();ACT.plNew();ACT.plMode('rev');PL.rev.targets=[{item:'iron_rod',rate:30}];plRefresh();const a=PLS.cur;
  ACT.plTick('m:iron_rod');ACT.plNew();ACT.plMode('pow');PL.pow.mw=90;plRefresh();const b=PLS.cur;
  const tabs=[...document.querySelectorAll('#pbody [data-act="plTab"]')].map(x=>x.textContent);out.tabs=tabs.includes('Iron Rod')&&tabs.includes('Power 90 MW');
  ACT.plTab(String(a));out.switchA=PL.mode==='rev'&&PL.rev.targets[0].item==='iron_rod'&&!!document.querySelector('#pbody .card.pldone');
  ACT.plTab(String(b));out.switchB=PL.mode==='pow'&&PL.pow.mw===90&&!document.querySelector('#pbody .card.pldone');
  const node=nodes.find(x=>x.t==='copper');const before=PLS.list.length;openPanel('node',node);ACT.planNode&&ACT.planNode();out.nodeTab=PLS.list.length===before+1&&PL.fwd.res==='copper';
  const stored=JSON.parse(localStorage.getItem('frontierworks_plan'));out.saved=Array.isArray(stored.list)&&stored.list.length===PLS.list.length;
  const keepConfirm=window.confirm;window.confirm=()=>true;const c=PLS.list.length;ACT.plDelPlan();out.deleted=PLS.list.length===c-1;window.confirm=keepConfirm;
  out.convert=plNorm({mode:'rev',rev:{targets:[{item:'wire',rate:5}],pick:{}}}).rev.targets[0].item==='wire';
  PLS.list.splice(n0);PLS.cur=0;PL=PLS.list[0];plSave();ACT.closePanel();return out;});
 check(`several plans as tabs: ${Object.entries(mp).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(mp).every(Boolean));
 // planner reuses byproducts inside the factory: aluminium scrap's water goes back into alumina; uranium cells' acid back into the cells
 const bp=await p.evaluate(()=>{const lk=PL.locked;PL.locked=true;const T=[{item:'alu_scrap',rate:60}],a0=plRevOnce(T,{},{}),a1=plRevMulti(T,{});
  const U=[{item:'uranium_cell',rate:10}],u0=plRevOnce(U,{},{}),u1=plRevMulti(U,{});const acidM=o=>o.rows.filter(r=>r.item==='acid').reduce((s,r)=>s+r.n,0);
  PL.locked=lk;return{water0:a0.raw.water||0,water1:a1.raw.water||0,usedW:a1.used.water||0,leftW:a1.by.water||0,acid0:acidM(u0),acid1:acidM(u1),usedA:u1.used.acid||0};});
 check(`planner uses byproducts in the same factory: water ${Math.round(bp.water0)}→${Math.round(bp.water1)}/min (${Math.round(bp.usedW)} reused, ${Math.round(bp.leftW)} left over), acid machines ${bp.acid0.toFixed(2)}→${bp.acid1.toFixed(2)} (${bp.usedA.toFixed(1)}/min reused)`,
  bp.usedW>0&&Math.abs(bp.water0-bp.water1-bp.usedW)<0.01&&bp.leftW<0.01&&bp.usedA>0&&bp.acid1<bp.acid0);
 // byproduct-only items (Heavy Oil Residue): Markus's plan 100 plastic + 100 rubber + 450 coke = 300 crude, 5/5/3.75 refineries, no leftovers
 const oil=await p.evaluate(()=>{const lk=PL.locked;PL.locked=true;const o=plRevMulti([{item:'plastic',rate:100},{item:'rubber',rate:100},{item:'petro_coke',rate:450}],{});
  const n=it=>{const r=o.rows.find(x=>x.item===it);return r?Math.round(r.n*100)/100:0;},c=plRevMulti([{item:'petro_coke',rate:120}],{});PL.locked=lk;
  return{crude:Math.round(o.raw.crude||0),plastic:n('plastic'),rubber:n('rubber'),coke:n('petro_coke'),left:Object.keys(o.by).length,resRow:o.rows.some(x=>x.item==='heavy_residue'),cokeOnly:Math.round(c.raw.crude||0)};});
 check(`planner: 100 plastic + 100 rubber + 450 coke = ${oil.crude} crude, refineries ${oil.plastic}/${oil.rubber}/${oil.coke}, ${oil.left} leftovers; coke alone ${oil.cokeOnly} crude`,
  oil.crude===300&&oil.plastic===5&&oil.rubber===5&&oil.coke===3.75&&oil.left===0&&!oil.resRow&&oil.cokeOnly===60);
 // on/off in the machine panel: a fed, powered smelter stops (no output, no power demand), stays off through save/load, runs again when on; generator off = no capacity
 const mo=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true),out={};let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<6&&ok;j++)for(let i=-1;i<10&&ok;i++)if(canPlace('incin',x+i,y+j))ok=false;if(ok){X=x;Y=y;break;}}
  P('smelter',X,Y,0);P('belt1',X+2,Y,0);P('incin',X+3,Y,0);P('burner',X,Y+2,0);let sm=fw.entAt(X,Y),g=fw.entAt(X,Y+2);sm.r='r_iron_ingot';
  const act=n=>{let moved=0;for(let i=0;i<n;i++){const p0=sm.prog,r0=sm.run;g.fuel={coal:50};sm.inb={iron_ore:20};tick(0.05);if(sm.prog!==p0||sm.run!==r0)moved++;}return moved;};
  act(40);out.runs=act(60)>20;openPanel('ent',sm.id);out.btn=!!document.querySelector('#pbody [data-act="machOff"]');ACT.machOff();act(5);
  out.stopped=act(60)===0&&!sm.want&&bStatus(sm)[1]==='Switched off'&&drawMW(sm)===0;ACT.closePanel();
  const sv=serialize();load(sv);sm=fw.entAt(X,Y);g=fw.entAt(X,Y+2);out.saved=sm.off===true;
  openPanel('ent',sm.id);ACT.machOff();ACT.closePanel();act(10);out.again=act(60)>20;
  g.off=true;act(10);out.genOff=!genCan(g)&&bStatus(g)[1]==='Switched off'&&!g.load;
  for(let j=-1;j<6;j++)for(let i=-1;i<10;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}return out;});
 check(`machine on/off switch: ${Object.entries(mo).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(mo).every(Boolean));
 // pipe network with short supply: two refineries on one network get equal shares (before, one was always served first)
 const fs_=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-2;j<8&&ok;j++)for(let i=-1;i<14&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  const r=[P('tank',X,Y,0),P('junction',X+2,Y,0),P('pipe1',X+3,Y,0),P('pipe1',X+4,Y,0),P('pipe1',X+5,Y,0),P('junction',X+6,Y,0),P('refinery',X+7,Y-1,0),
   P('pipe1',X+6,Y+1,1),P('pipe1',X+6,Y+2,1),P('pipe1',X+6,Y+3,1),P('junction',X+6,Y+4,0),P('refinery',X+7,Y+3,0),P('burner',X+10,Y+1,0),P('burner',X+10,Y+4,0)];
  const tk=fw.entAt(X,Y),A=fw.entAt(X+7,Y-1),Bq=fw.entAt(X+7,Y+3),g=fw.entAt(X+10,Y+1),g2=fw.entAt(X+10,Y+4);A.r='r_plastic';Bq.r='r_plastic';tk.ft='crude';tk.amt=0;
  const cnt={};const orig=accept;accept=function(e,item){const ok=orig.apply(this,arguments);if(ok&&item==='crude')cnt[e.id]=(cnt[e.id]||0)+1;return ok;};
  try{for(let i=0;i<20*150;i++){g.fuel={coal:50};g2.fuel={coal:50};A.outb={};Bq.outb={};if(i%40===0){const nt=fw.entAt(X+3,Y).net;if(nt){nt.fluid='crude';nt.amt+=1;}}tick(0.05);}}finally{accept=orig;}
  for(let j=-2;j<8;j++)for(let i=-1;i<14;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{ok:r.every(v=>v===''),a:cnt[A.id]||0,b:cnt[Bq.id]||0};});
 check(`pipe network shares short supply fairly between two refineries (${fs_.a} vs ${fs_.b} crude)`,fs_.ok&&fs_.a+fs_.b>40&&Math.abs(fs_.a-fs_.b)<=Math.max(4,(fs_.a+fs_.b)*0.15));
 // refinery with crude in one pipe and heavy residue out another: no false "mixing" warning; with only the crude pipe it still warns
 const fx=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<8&&ok;j++)for(let i=-3;i<10&&ok;i++)if(canPlace('incin',x+i,y+j)||nodeAt[(y+j)*MW+x+i])ok=false;if(ok){X=x;Y=y;break;}}
  const r=[P('refinery',X,Y,0),P('junction',X+3,Y,0),P('pipe1',X+4,Y,0),P('pipe1',X+5,Y,0),P('junction',X-1,Y+2,0),P('pipe1',X-2,Y+2,0),P('pipe1',X-3,Y+2,0)];tick(0.05);
  const ref=fw.entAt(X,Y),nc=fw.entAt(X+4,Y).net,nr=fw.entAt(X-2,Y+2).net;ref.r='r_plastic';nc.fluid='crude';nc.amt=nc.cap;nr.fluid='heavy_residue';nr.amt=1;
  for(let i=0;i<40;i++){ref.outb={heavy_residue:2};nc.amt=nc.cap;tick(0.05);}
  const out={ok:r.every(v=>v===''),two:nc!==nr,noWarn:!nc.conflict&&!nr.conflict,residueOut:nr.amt>5,crudeIn:(ref.inb.crude||0)>0||ref.run};
  removeEnt(fw.entAt(X-1,Y+2),false,true);tick(0.05);const n2=fw.entAt(X+4,Y).net;n2.conflict=null;n2.fluid='crude';n2.amt=n2.cap;for(let i=0;i<10;i++){ref.outb={heavy_residue:2};tick(0.05);}
  out.stillWarns=!!n2.conflict&&n2.conflict.fluid==='heavy_residue';
  for(let j=-1;j<8;j++)for(let i=-3;i<10;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}return out;});
 check(`refinery with a pipe per fluid gives no mixing warning (${Object.entries(fx).map(([k,v])=>k+'='+v).join(' ')})`,Object.values(fx).every(Boolean));
 // Flow Meter on a slow belt: one item every 30 s reads ≈ 2/min after a few minutes, and drops when items stop
 const slow=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<3&&ok;j++)for(let i=-1;i<8&&ok;i++)if(canPlace('incin',x+i,y+j))ok=false;if(ok){X=x;Y=y;break;}}
  for(let i=0;i<4;i++)P('belt1',X+i,Y,0);P('incin',X+4,Y,0);const mb=fw.entAt(X+2,Y);S.inv.iron_plate+=5;S.inv.wire=(S.inv.wire||0)+5;toggleMeter(mb);const first=fw.entAt(X,Y);
  for(let t=0;t<20*360;t++){if(t%600===0&&!first.item)first.item='iron_plate';tick(0.05);}const r1=fmRate(mb)[0];
  for(let t=0;t<20*180;t++)tick(0.05);const r2=fmRate(mb)[0];
  for(let i=-1;i<8;i++)for(let j=-1;j<3;j++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}return{r1,r2};});
 check(`Flow Meter on a slow belt: 1 item every 30 s reads ${slow.r1.toFixed(2)}/min; 3 min after items stop ${slow.r2.toFixed(2)}/min`,slow.r1>1.85&&slow.r1<2.15&&slow.r2<slow.r1*0.75);
 // toolbar can be hidden (small Tools button brings it back, remembered); machine panel lists every product incl. byproducts
 const dk=await p.evaluate(()=>{const vis=id=>getComputedStyle(document.getElementById(id)).display!=='none';const out={};ACT.dockHide();out.hidden=!vis('dock')&&vis('dockShow')&&JSON.parse(localStorage.getItem('frontierworks_opts')).dockHid===true;
  ACT.dockShow();out.back=vis('dock')&&!vis('dockShow');
  const fw=window.__fw;let X,Y;for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));if(!canPlace('refinery',x,y)){X=x;Y=y;break;}}
  fw.placeEnt('refinery',X,Y,0,true);const e=fw.entAt(X,Y);e.r='r_plastic';e._efT=10;e._ef=0.5;openPanel('ent',e.id);const t=document.getElementById('pbody').textContent;
  out.byproduct=t.includes('Byproduct')&&t.includes('Heavy Residue')&&t.includes('Plastic');ACT.closePanel();removeEnt(e,false,true);return out;});
 check(`toolbar hide/show + byproduct in machine panel: ${Object.entries(dk).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(dk).every(Boolean));
 // belts fed straight from a building carry their full rate (before: Mk3 240 of 270, Mk5 600 of 780); a drill blocked by its belt says "Output full", not "No power"
 const bl=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true),out={};
  for(const id of ['belt2','belt3','belt5']){let X,Y;for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<3&&ok;j++)for(let i=-1;i<14&&ok;i++)if(canPlace('incin',x+i,y+j))ok=false;if(ok){X=x;Y=y;break;}}
   P('storage',X,Y,0);for(let i=2;i<10;i++)P(id,X+i,Y,0);P('incin',X+10,Y,0);const c=fw.entAt(X,Y),mb=fw.entAt(X+7,Y);S.inv.iron_plate+=5;S.inv.wire=(S.inv.wire||0)+5;toggleMeter(mb);
   for(let t=0;t<20*40;t++){c.store={iron_plate:999};tick(0.05);}out[id]=fmRate(mb)[0]/(B[id].spd*60);
   for(let j=-1;j<3;j++)for(let i=-1;i<14;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}}
  const n=nodes.find(n=>n.t==='iron'&&!grid[n.y*MW+n.x]&&[0,1].every(j=>[0,1,2,3,4,5,6,7,8].every(i=>!canPlace('incin',n.x+i,n.y+j)||(i<2&&j<2))));
  P('drill2',n.x,n.y,0);P('belt1',n.x+2,n.y,0);P('belt1',n.x+3,n.y,0);P('incin',n.x+4,n.y,0);P('burner',n.x+6,n.y,0);const d=fw.entAt(n.x,n.y),g=fw.entAt(n.x+6,n.y);
  for(let t=0;t<20*40;t++){g.fuel={coal:50};tick(0.05);}out.noFalsePower=!(d._efw&&d._efw.power>0.005)&&(d._efw.out||0)>0.2;
  for(let j=0;j<2;j++)for(let i=0;i<8;i++){const e=fw.entAt(n.x+i,n.y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}return out;});
 check(`belts fed by a building reach their rate (Mk2 ${Math.round(bl.belt2*100)}%, Mk3 ${Math.round(bl.belt3*100)}%, Mk5 ${Math.round(bl.belt5*100)}%); blocked drill says Output full (${bl.noFalsePower})`,
  bl.belt2>0.97&&bl.belt3>0.97&&bl.belt5>0.97&&bl.noFalsePower);
 // a line through 5 splitters and a crossing keeps the belt's full rate (Markus's machine row: was 223–240 of 270; Mk5 was 600 of 780)
 const sp=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true),out={};
  for(const id of ['belt3','belt5']){let X,Y;for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<3&&ok;j++)for(let i=-1;i<26&&ok;i++)if(canPlace('incin',x+i,y+j))ok=false;if(ok){X=x;Y=y;break;}}
   P('storage',X,Y,0);let x=X+2;P(id,x++,Y,0);for(let k=0;k<5;k++){P('splitter',x++,Y,0);P(id,x++,Y,0);P(id,x++,Y,0);}P('crossing',x++,Y,0);P(id,x++,Y,0);const m=x;P(id,x++,Y,0);P(id,x++,Y,0);P('incin',x,Y,0);
   const c=fw.entAt(X,Y),mb=fw.entAt(m,Y);for(let t=0;t<20*15;t++){c.store={iron_plate:999};tick(0.05);}let cnt=0;const orig=accept;accept=function(e){const ok=orig.apply(this,arguments);if(ok&&e===mb)cnt++;return ok;};
   try{for(let t=0;t<20*30;t++){c.store={iron_plate:999};tick(0.05);}}finally{accept=orig;}out[id]=cnt*2/(B[id].spd*60);
   for(let j=-1;j<3;j++)for(let i=-1;i<26;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}}return out;});
 check(`a line through 5 splitters + a crossing keeps the full rate (Mk3 ${Math.round(sp.belt3*100)}%, Mk5 ${Math.round(sp.belt5*100)}%)`,sp.belt3>0.97&&sp.belt3<1.02&&sp.belt5>0.97&&sp.belt5<1.02);
 // Flow Meter is steady on a busy belt: read every second for a minute on a full Mk3 line, the value stays within ±1 %
 const st=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<3&&ok;j++)for(let i=-1;i<12&&ok;i++)if(canPlace('incin',x+i,y+j))ok=false;if(ok){X=x;Y=y;break;}}
  P('storage',X,Y,0);for(let i=2;i<9;i++)P('belt3',X+i,Y,0);P('incin',X+9,Y,0);const c=fw.entAt(X,Y),mb=fw.entAt(X+6,Y);S.inv.iron_plate+=5;S.inv.wire=(S.inv.wire||0)+5;toggleMeter(mb);
  for(let t=0;t<20*70;t++){c.store={iron_plate:999};tick(0.05);}const v=[];for(let s=0;s<60;s++){for(let t=0;t<20;t++){c.store={iron_plate:999};tick(0.05);}v.push(fmRate(mb)[0]);}
  for(let j=-1;j<3;j++)for(let i=-1;i<12;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}return{min:Math.min(...v),max:Math.max(...v)};});
 check(`Flow Meter is steady on a busy belt: ${st.min.toFixed(1)}–${st.max.toFixed(1)}/min over a minute (Mk3 270)`,st.min>267&&st.max<273);
 // Flow Meter on slow, bunched belts (2 items together every 10 s = 12/min; 1 item every 30 s = 2/min): steady while running
 const bu=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true),out={};
  for(const [per,every,want] of [[2,200,12],[1,600,2],[3,150,24]]){let X,Y;for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<3&&ok;j++)for(let i=-1;i<10&&ok;i++)if(canPlace('incin',x+i,y+j))ok=false;if(ok){X=x;Y=y;break;}}
   for(let i=0;i<6;i++)P('belt1',X+i,Y,0);P('incin',X+6,Y,0);const mb=fw.entAt(X+4,Y);S.inv.iron_plate+=5;S.inv.wire=(S.inv.wire||0)+5;toggleMeter(mb);
   let q=0;const step=t=>{if(t%every===0)q+=per;const f=fw.entAt(X,Y);if(q>0&&!f.item){f.item='iron_plate';f.prog=0;q--;}tick(0.05);};
   for(let t=0;t<20*240;t++)step(t);const v=[];for(let t=20*240;t<20*360;t++){step(t);if(t%20===0)v.push(fmRate(mb)[0]);}
   out[want]=[Math.min(...v),Math.max(...v)];for(let j=-1;j<3;j++)for(let i=-1;i<10;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}}return out;});
 check(`Flow Meter steady on slow bunched belts: 12/min reads ${bu[12].map(v=>v.toFixed(1)).join('–')}, 2/min ${bu[2].map(v=>v.toFixed(2)).join('–')}, 24/min ${bu[24].map(v=>v.toFixed(1)).join('–')}`,
  bu[12][0]>11&&bu[12][1]<13&&bu[2][0]>1.7&&bu[2][1]<2.3&&bu[24][0]>22&&bu[24][1]<26);
 // factory zones: drag draws a zone (real mouse), touching extends it, touching two is refused, cut, rename, colour, save/load, old saves, delete
 const zA=await p.evaluate(()=>{if(UI.panel)ACT.closePanel();let X,Y;for(let r=20;r<160&&X==null;r+=3)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-2;j<14&&ok;j++)for(let i=-2;i<30&&ok;i++)if(zoneAt(x+i,y+j))ok=false;if(ok){X=x;Y=y;break;}}
  setTool('zone');cam.x=camT.x=X+4;cam.y=camT.y=Y+3;cam.z=camT.z=1.5;const s=TS*cam.z,scr=(tx,ty)=>({x:innerWidth/2+(tx+0.5-cam.x)*s,y:innerHeight/2+(ty+0.5-cam.y)*s});return{X,Y,a:scr(X,Y),b:scr(X+5,Y+4)};});
 await p.mouse.move(zA.a.x,zA.a.y);await p.mouse.down();await p.mouse.move(zA.b.x,zA.b.y,{steps:8});await p.mouse.up();await p.waitForTimeout(100);
 const zn=await p.evaluate(m=>{const {X,Y}=m,out={};const id=zoneAt(X,Y),z=zoneById(id);out.drawn=!!z&&z.n===30&&UI.panel&&UI.panel.kind==='zone';
  const inp=document.getElementById('zoneName');inp.value='Iron Works';inp.dispatchEvent(new Event('input',{bubbles:true}));ACT.zoneColor('3');out.named=z.name==='Iron Works'&&z.c===3;
  zoneDrop({x:X+6,y:Y},{x:X+9,y:Y+1});out.extended=zoneAt(X+9,Y+1)===id&&zoneById(id).n===38;
  zoneDrop({x:X+20,y:Y},{x:X+23,y:Y+3});const id2=zoneAt(X+20,Y);out.second=!!id2&&id2!==id;
  const n0=zones().length;zoneDrop({x:X+10,y:Y},{x:X+19,y:Y});out.refused=zones().length===n0&&!zoneAt(X+15,Y);
  openPanel('zone',id);ACT.zoneCutStart();out.cutMode=UI.zoneCut===id;zoneDrop({x:X,y:Y},{x:X+1,y:Y+4},id);UI.zoneCut=null;out.cut=!zoneAt(X,Y)&&zoneById(id).n===28;
  const seen=[],f=ctx.fillText;ctx.fillText=function(t,...a){seen.push(String(t));return f.call(this,t,...a);};render();ctx.fillText=f;out.label=seen.includes('Iron Works');
  const sv=serialize();load(sv);out.saved=zoneById(zoneAt(X+3,Y+2))&&zoneById(zoneAt(X+3,Y+2)).name==='Iron Works'&&zoneById(zoneAt(X+3,Y+2)).n===28&&!!zoneAt(X+21,Y+1);
  const o=JSON.parse(sv);delete o.S.zones;delete o.S.zmap;load(JSON.stringify(o));out.oldSave=zones().length===0&&!zoneAt(X+3,Y+2);load(sv);
  const keep=window.confirm;window.confirm=()=>true;openPanel('zone',zoneAt(X+21,Y+1));ACT.zoneDel();window.confirm=keep;out.deleted=!zoneAt(X+21,Y+1)&&zones().length===1;
  out.unlocked=ub('zone');setTool(null);if(UI.panel)ACT.closePanel();return out;},zA);
 check(`factory zones: ${Object.entries(zn).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(zn).every(Boolean));
 // factories dashboard: zone A (crate → smelter) belts ingots across the fence to zone B (press): A sends ingots to B, B gets them, made/used per zone
 const zd=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true),out={};let X,Y;
  const PN=[...ents.values()].filter(isPN);
  for(let r=20;r<170&&X==null;r+=3)for(let a=0;a<64;a++){const x=Math.round(MW/2+r*Math.cos(a/10)),y=Math.round(MH/2+r*Math.sin(a/10));let ok=PN.every(e=>Math.abs(e.x-x-8)>24||Math.abs(e.y-y-3)>20);for(let j=-2;j<8&&ok;j++)for(let i=-2;i<18&&ok;i++)if(canPlace('incin',x+i,y+j)||zoneAt(x+i,y+j))ok=false;if(ok){X=x;Y=y;break;}}
  P('storage',X,Y,0);P('belt1',X+2,Y,0);P('smelter',X+3,Y,0);for(let i=5;i<11;i++)P('belt1',X+i,Y+1,0);P('press',X+11,Y+1,0);P('belt1',X+13,Y+1,0);P('incin',X+14,Y+1,0);P('burner',X+6,Y+3,0);P('burner',X+9,Y+3,0);
  const c=fw.entAt(X,Y),sm=fw.entAt(X+3,Y),pr=fw.entAt(X+11,Y+1),g1=fw.entAt(X+6,Y+3),g2=fw.entAt(X+9,Y+3);sm.r='r_iron_ingot';pr.r='r_iron_plate';
  zoneDrop({x:X-1,y:Y-1},{x:X+7,y:Y+2});const A=zoneAt(X,Y);zoneById(A).name='Smelting';zoneDrop({x:X+9,y:Y-1},{x:X+15,y:Y+2});const Bz=zoneAt(X+11,Y+1);zoneById(Bz).name='Pressing';
  ZS.hist=[];ZS.cur={};for(let t=0;t<20*70;t++){c.store={iron_ore:999};g1.fuel={coal:50};g2.fuel={coal:50};tick(0.05);}
  const R=zRates();out.made=(R['p|'+A+'|iron_ingot']||0)>20;out.usedB=(R['c|'+Bz+'|iron_ingot']||0)>20;out.cross=(R['x|'+A+'|'+Bz+'|iron_ingot']||0)>20&&!R['x|'+A+'|0|iron_ingot'];   // across the gap between the fences: counted as Smelting → Pressing
  out.burned=(R['b|'+Bz+'|iron_plate']||0)>0||(R['x|'+Bz+'|0|iron_plate']||0)>0;
  openPanel('stats');const txt=document.getElementById('pbody').textContent;out.cards=!txt.includes('Counted where items cross')&&txt.includes('Smelting')&&txt.includes('Pressing')&&!txt.includes('All factories together')&&!txt.includes('Items per minute')&&txt.includes('Factory size')&&txt.includes('Sends to other factories')&&txt.includes('Designed to make')&&!txt.includes('MakesUses')&&!/\bMakes\b/.test(txt)&&!txt.includes('Could make more');
  out.noEmpty=(txt.match(/Gets from other factories/g)||[]).length===1&&(txt.match(/Sends to other factories/g)||[]).length===1;   // Smelting only sends, Pressing only gets
  out.effBadge=document.querySelectorAll('#pbody .zeff').length>=2;
  {const seen=[],f=ctx.fillText;ctx.fillText=function(t,...a){seen.push(String(t));return f.call(this,t,...a);};cam.x=camT.x=X+4;cam.y=camT.y=Y;cam.z=camT.z=1.5;render();ctx.fillText=f;const za=zoneById(A);out.labelEff=za.eff!=null&&seen.includes(Math.round(za.eff*100)+'%');}
  const M=zMachines(A);out.design=Math.abs((M.design.iron_ingot||0)-30)<0.5&&!(M.design.iron_ore>0);out.eff=M.eff!=null&&Math.abs(M.eff-sm._ef)<0.01;
  {const keep=zones().map(z=>({id:z.id,c:z.c,name:z.name}));zones().push({id:9001,name:'b Zeta',c:1},{id:9002,name:'a Alpha',c:1},{id:9003,name:'Factory 10',c:0},{id:9004,name:'Factory 2',c:0});
   for(const [id,x] of [[9001,0],[9002,1],[9003,2],[9004,3]])zoneMap[x]=id;zoneRebuild();zoneById(A).c=0;zoneById(Bz).c=1;
   renderPanel(true);const names=[...document.querySelectorAll('#pbody .zlink')].map(b=>b.textContent.replace(' ⌖','').trim());
   const mine=['Factory 2','Factory 10','Smelting','a Alpha','b Zeta','Pressing'];out.sorted=JSON.stringify(names.filter(n=>mine.includes(n)))===JSON.stringify(['Factory 2','Factory 10','Smelting','a Alpha','b Zeta','Pressing']);if(!out.sorted)out.order=names.join('|');
   for(let x=0;x<4;x++)zoneMap[x]=0;zoneRebuild();for(const k of keep){const z=zoneById(k.id);if(z){z.c=k.c;z.name=k.name;}}renderPanel(true);}
  ACT.zoneFold(String(A));const t2=document.getElementById('pbody').textContent;out.fold=(OPT.zCol||[]).includes(A)&&(t2.match(/buildings/g)||[]).length===(txt.match(/buildings/g)||[]).length-1&&(t2.match(/Designed to make/g)||[]).length===(txt.match(/Designed to make/g)||[]).length-1&&t2.includes('Smelting');
  ACT.zoneFold(String(A));out.unfold=!(OPT.zCol||[]).includes(A);
  ACT.zoneShow(String(Bz));out.show=UI.hlZone&&UI.hlZone.id===Bz;if(UI.panel)ACT.closePanel();
  for(const id of [A,Bz]){for(let i=0;i<zoneMap.length;i++)if(zoneMap[i]===id)zoneMap[i]=0;}zoneSave();zoneRebuild();
  for(let j=-2;j<8;j++)for(let i=-2;i<18;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}return out;});
 check(`factories dashboard counts across the fence: ${Object.entries(zd).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(zd).every(Boolean));
 // sound: engine starts after a tap, every effect plays without errors, actions trigger the right effects, volume + mute saved, Menu section
 await p.mouse.click(5,300);await p.waitForTimeout(150);
 const au=await p.evaluate(async()=>{const out={};auStart();await new Promise(r=>setTimeout(r,200));out.ctx=!!AU.ctx&&!!AU.bus.sfx;let err='';const t=AU.ctx.currentTime;
  for(const k in SFX){try{SFX[k](t+0.01);}catch(e){err+=k+':'+e.message+' ';}}out.allPlay=err===''?true:err;
  const log=[],orig=sfx;sfx=n=>log.push(n);try{const fw=window.__fw;let X,Y;for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));if(!canPlace('smelter',x,y)&&!canPlace('smelter',x+3,y)){X=x;Y=y;break;}}
   S.inv.iron_rod=(S.inv.iron_rod||0)+20;S.inv.wire=(S.inv.wire||0)+20;setTool('smelter');tap({x:X,y:Y});setTool('del');tap({x:X,y:Y});setTool(null);ACT.rotate();buildPath('belt1',[{x:X,y:Y,d:0},{x:X+1,y:Y,d:0}]);
   for(const e of [fw.entAt(X,Y),fw.entAt(X+1,Y)])if(e&&e.k!=='core')removeEnt(e,false,true);}finally{sfx=orig;}
  out.actions=log.join(',');
  ACT.auMute('1');out.muted=OPT.mute===true&&JSON.parse(localStorage.getItem('frontierworks_opts')).mute===true;ACT.auMute('0');
  OPT.vol.sfx=0.4;saveOpt();out.vol=JSON.parse(localStorage.getItem('frontierworks_opts')).vol.sfx===0.4;OPT.vol.sfx=0.7;saveOpt();
  openPanel('menu');out.menu=document.getElementById('pbody').textContent.includes('Sound')&&document.querySelectorAll('#pbody .auvol').length===3;ACT.closePanel();return out;});
 check(`sound effects: ${Object.entries(au).map(([k,v])=>k+'='+v).join(' ')}`,au.ctx&&au.allPlay===true&&au.actions.startsWith('place,del,rotate,place')&&au.muted&&au.vol&&au.menu);
 // machine sounds: a working smelter at the screen centre makes the furnace voice audible; far zoom softer; switched off or muted = silent
 const ms=await p.evaluate(async()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true),out={};auStart();await new Promise(r=>setTimeout(r,150));let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-1;j<6&&ok;j++)for(let i=-1;i<8&&ok;i++)if(canPlace('incin',x+i,y+j))ok=false;if(ok){X=x;Y=y;break;}}
  P('smelter',X,Y,0);P('burner',X,Y+2,0);P('belt1',X+2,Y,0);P('incin',X+3,Y,0);const sm=fw.entAt(X,Y),g=fw.entAt(X,Y+2);sm.r='r_iron_ingot';
  const run=n=>{for(let i=0;i<n;i++){g.fuel={coal:50};sm.inb={iron_ore:20};tick(0.05);}};run(30);
  cam.x=camT.x=X+1;cam.y=camT.y=Y+1;cam.z=camT.z=2;mvUpdate();out.near=MV.lvl.furnace||0;out.voices=Object.keys(MV.v).length;
  cam.z=camT.z=0.4;mvUpdate();out.far=MV.lvl.furnace||0;cam.z=camT.z=2;
  sm.off=true;g.off=true;run(10);mvUpdate();out.off=MV.lvl.furnace||0;sm.off=false;g.off=false;run(30);
  OPT.mute=true;mvUpdate();out.muted=Math.max(...Object.values(MV.lvl));OPT.mute=false;
  for(let j=-1;j<6;j++)for(let i=-1;i<8;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}mvUpdate();return out;});
 check(`machine sounds: furnace ${ms.near.toFixed(2)} near, ${ms.far.toFixed(2)} zoomed out, ${ms.off.toFixed(2)} with ours switched off (others nearby), ${ms.muted} muted (${ms.voices} voices)`,ms.voices===7&&ms.near>0.3&&ms.far<ms.near*0.5&&ms.near-ms.off>0.2&&ms.muted===0);
 // music: plays after a tap (steps scheduled), stops when muted or at 0 %, menu slider no longer says "coming"
 const mu=await p.evaluate(async()=>{const out={};auStart();OPT.mute=false;OPT.vol.music=0.5;const s0=MU.step;await new Promise(r=>setTimeout(r,1200));out.plays=MU.on&&MU.step>s0;
  OPT.mute=true;await new Promise(r=>setTimeout(r,300));out.mutedStops=!MU.on;OPT.mute=false;OPT.vol.music=0;await new Promise(r=>setTimeout(r,300));out.zeroStops=!MU.on;OPT.vol.music=0.5;
  let err='';try{const c=AU.ctx,t=c.currentTime+0.1;muInit();Object.assign(MU,{sec:null,step:0,rest:0,played:0});for(let i=0;i<80;i++){muStep(t+i*0.1);MU.step++;}}catch(e){err=e.message;}out.steps=err===''?true:err;
  try{const c=AU.ctx,t=c.currentTime+0.1;Object.assign(MU,{track:0,sec:null,step:0,rest:0,played:1000});muStep(t);const rested=MU.rest>0;let n=0;while(MU.rest>0&&n<2000){muStep(t);MU.step++;n++;}
   out.switches=rested&&MU.track===1;for(let i=0;i<200;i++){muStep(t+i*0.02);MU.step++;}out.track2=MU.track===1&&!!MU.sec&&MU.sec.bp!=null;
   Object.assign(MU,{played:1000,sec:null});muStep(t);while(MU.rest>0){muStep(t);MU.step++;}for(let i=0;i<200;i++){muStep(t+i*0.02);MU.step++;}out.track3=MU.track===2&&!!MU.sec&&MU.sec.np===1;
   Object.assign(MU,{played:1000,sec:null});muStep(t);while(MU.rest>0){muStep(t);MU.step++;}out.back=MU.track===0;}catch(e){out.switches=e.message;}
  {const per={},tr=new Set();let T=0;const keep={muNote,auNoise,auOsc};muNote=()=>{per[Math.floor(T/60)]=1;};auNoise=()=>{};auOsc=()=>{};
   try{Object.assign(MU,{track:0,sec:null,step:0,rest:0,played:0});while(T<60*20){const b=muB();muStep(T);MU.step++;MU.played+=b;T+=b;tr.add(MU.track);}}finally{muNote=keep.muNote;auNoise=keep.auNoise;auOsc=keep.auOsc;}
   out.loops20min=Object.keys(per).length>=20&&tr.size===3;Object.assign(MU,{track:0,sec:null,step:0,rest:0,played:0});}
  openPanel('menu');out.boxes=document.querySelectorAll('#pbody [data-act="auOnOff"]').length===3;ACT.auOnOff('music');await new Promise(r=>setTimeout(r,300));out.musicOff=OPT.son.music===false&&!MU.on&&JSON.parse(localStorage.getItem('frontierworks_opts')).son.music===false;
  ACT.auOnOff('music');out.musicOn=OPT.son.music===true;ACT.auOnOff('sfx');const log=[],o2=SFX.click;let played=false;SFX.click=()=>{played=true;};sfx('click');out.sfxOff=!played;ACT.auOnOff('sfx');sfx('click');out.sfxOn=played;SFX.click=o2;
  ACT.auOnOff('mach');mvUpdate();out.machOff=Math.max(0,...Object.values(MV.lvl))===0;ACT.auOnOff('mach');ACT.closePanel();
  openPanel('menu');out.menu=!document.getElementById('pbody').textContent.includes('coming');ACT.closePanel();return out;});
 check(`music (3 tracks): ${Object.entries(mu).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(mu).every(v=>v===true));
 // Markus's crossing grid (Session 39j): four input columns with a splitter per row feed a fabricator; its output used to leak into the input
 // crossings, run to a dead end and block the lane bolts needed
 const xj2=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true);let X,Y;const PN=[...ents.values()].filter(isPN);
  for(let r=20;r<170&&X==null;r+=3)for(let a=0;a<64;a++){const x=Math.round(MW/2+r*Math.cos(a/10)),y=Math.round(MH/2+r*Math.sin(a/10));let ok=PN.every(e=>Math.abs(e.x-x-4)>22||Math.abs(e.y-y-4)>22);for(let j=-3;j<11&&ok;j++)for(let i=-2;i<14&&ok;i++)if(canPlace('incin',x+i,y+j)||zoneAt(x+i,y+j))ok=false;if(ok){X=x;Y=y;break;}}
  const items=['truss_frame','bolts','steel_pipe','cased_girder'],r=[];
  // four input columns going down; in row j the splitter sits in column j, crossings elsewhere; the fabricator touches column 3 on its left
  for(let c=0;c<4;c++){r.push(P('belt3',X+c,Y-1,1));for(let j=0;j<4;j++)r.push(P(j===c?'splitter':'crossing',X+c,Y+j,1));r.push(P('belt3',X+c,Y+4,1),P('belt3',X+c,Y+5,1));}
  r.push(P('incin',X,Y+6,0),P('incin',X+2,Y+6,0),P('fabricator',X+4,Y,0),P('belt3',X+8,Y+1,0),P('incin',X+9,Y+1,0),P('burner',X+4,Y+5,0),P('burner',X+6,Y+5,0));
  const fab=fw.entAt(X+4,Y),g1=fw.entAt(X+4,Y+5),g2=fw.entAt(X+6,Y+5);fab.r='r_heavy_truss';let made=0;const orig=accept;
  accept=function(e,it){const ok=orig.apply(this,arguments);if(ok&&it==='heavy_truss'&&e===fw.entAt(X+8,Y+1))made++;return ok;};
  let leaked=0;try{for(let t=0;t<20*240;t++){for(let c=0;c<4;c++){const b=fw.entAt(X+c,Y-1);if(!b.item){b.item=items[c];b.prog=0;}}g1.fuel={coal:50};g2.fuel={coal:50};tick(0.05);
   if(t%20===0)for(let c=0;c<4;c++)for(let j=0;j<4;j++){const x=fw.entAt(X+c,Y+j);if(x.k==='cross'&&x.hs==='heavy_truss')leaked++;}}}finally{accept=orig;}
  for(let j=-3;j<11;j++)for(let i=-2;i<14;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}
  return{ok:r.every(v=>v===''),made,leaked,eff:Math.round((fab._ef||0)*100)};});
 check(`crossing grid feeding a fabricator doesn't clog: ${xj2.made} Heavy Truss in 4 min (old code: 1), output never leaks into the input crossings (${xj2.leaked}), efficiency ${xj2.eff}% (bolts limit it: the splitter sends half sideways)`,xj2.ok&&xj2.made>=3&&xj2.leaked===0&&xj2.eff>=40);
 // machine input buffers hold at least 50 of each input (twice a cycle if a recipe needs more)
 const ib=await p.evaluate(()=>{const fw=window.__fw;let X,Y;for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));if(!canPlace('smelter',x,y)){X=x;Y=y;break;}}
  fw.placeEnt('smelter',X,Y,0,true);const e=fw.entAt(X,Y);e.r='r_iron_ingot';let n=0;while(n<150&&accept(e,'iron_ore',0,0))n++;
  e.inb={iron_ore:30};S.inv.iron_ore=500;openPanel('ent',e.id);const fbtn=!!document.querySelector('#pbody [data-act="fillInb"]');ACT.fillInb();const filled=fbtn&&e.inb.iron_ore===100&&S.inv.iron_ore===430;
  S.inv.iron_ore=0;e.inb={iron_ore:10};renderPanel(true);const noBtn=!document.querySelector('#pbody [data-act="fillInb"]');ACT.closePanel();removeEnt(e,false,true);let ok=true;for(const id in IT)if(!(stackOf(id)>0))ok='missing '+id;for(const r of Object.values(RC))for(const k in r.i)if(r.i[k]>stackOf(k))ok=r.id+' needs '+r.i[k]+' '+k;return{n,big:capIn(100,'bolts'),ok,filled,noBtn};});
 check(`machine input buffer = one stack, ⬆ Fill from stock tops it up (${ib.filled}, hidden with empty stock ${ib.noBtn}): holds ${ib.n} iron ore (stack 100); bolts for a Heavy Truss ${ib.big} (stack 200); every item has a stack size ≥ its largest need per cycle (${ib.ok})`,ib.n===100&&ib.big===200&&ib.ok===true&&ib.filled&&ib.noBtn);
 // Logic Splitter: front = Iron Plate, left = Any other, right = Overflow; then front backs up (plates overflow right); then left blocked
 const ls=await p.evaluate(()=>{const fw=window.__fw,P=(...a)=>fw.placeEnt(...a,true),out={};let X,Y;
  for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));let ok=true;for(let j=-5;j<6&&ok;j++)for(let i=-1;i<9&&ok;i++)if(canPlace('incin',x+i,y+j))ok=false;if(ok){X=x;Y=y;break;}}
  const r=[P('belt3',X+1,Y,0),P('lsplit',X+2,Y,0),P('belt3',X+3,Y,0),P('belt3',X+4,Y,0),P('incin',X+5,Y,0),P('belt3',X+2,Y-1,3),P('belt3',X+2,Y-2,3),P('incin',X+2,Y-4,0),P('belt3',X+2,Y+1,1),P('belt3',X+2,Y+2,1),P('incin',X+2,Y+3,0)];
  const L=fw.entAt(X+2,Y),inp=fw.entAt(X+1,Y),fr=fw.entAt(X+3,Y),le=fw.entAt(X+2,Y-1),ri=fw.entAt(X+2,Y+1);L.lr={f:['iron_plate'],l:['rest'],r:['over']};
  const cnt=new Map(),orig=accept;accept=function(e,it){const ok=orig.apply(this,arguments);if(ok&&(e===fr||e===le||e===ri)){const k=(e===fr?'f':e===le?'l':'r')+':'+it;cnt.set(k,(cnt.get(k)||0)+1);}return ok;};
  let n=0;const run=s=>{for(let t=0;t<20*s;t++){if(!inp.item){inp.item=n++%2?'copper_ingot':'iron_plate';inp.prog=0;}tick(0.05);}};
  try{run(30);const c1=Object.fromEntries(cnt);out.sorted=(c1['f:iron_plate']||0)>20&&(c1['l:copper_ingot']||0)>20&&!c1['f:copper_ingot']&&!c1['l:iron_plate']&&!c1['r:iron_plate']&&!c1['r:copper_ingot'];
   removeEnt(fw.entAt(X+5,Y),false,true);cnt.clear();run(30);const c2=Object.fromEntries(cnt);out.overflow=(c2['r:iron_plate']||0)>10&&!c2['r:copper_ingot'];
   L.lr={f:['iron_plate'],l:[],r:['over']};cnt.clear();run(20);const c3=Object.fromEntries(cnt);out.blocked=!c3['l:copper_ingot']&&(c3['r:copper_ingot']||0)>5;}finally{accept=orig;}
  openPanel('ent',L.id);const t=document.getElementById('pbody').textContent;out.panel=t.includes('Front output')&&t.includes('Overflow')&&t.includes('Blocked');ACT.lsAdd('l|any');out.add=L.lr.l.includes('any');ACT.closePanel();
  const sv=serialize();load(sv);const L2=fw.entAt(X+2,Y);out.saved=L2.lr&&L2.lr.f[0]==='iron_plate'&&L2.lr.r[0]==='over';out.unlock=MS.some(m=>m.b.includes('lsplit'));out.ok=r.every(v=>v==='');
  for(let j=-5;j<6;j++)for(let i=-1;i<9;i++){const e=fw.entAt(X+i,Y+j);if(e&&e.k!=='core')removeEnt(e,false,true);}return out;});
 check(`Logic Splitter: ${Object.entries(ls).map(([k,v])=>k+'='+v).join(' ')}`,Object.values(ls).every(Boolean));
 // signs: four sizes, placing opens the panel, text + colour, drawn in 2D, kept in saves
 const sg=await p.evaluate(()=>{const fw=window.__fw;let X,Y;for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));if(!canPlace('sign3',x,y)){X=x;Y=y;break;}}
  const sizes=SIGNS.map(id=>B[id].w).join();setTool('sign3');tap({x:X+1,y:Y+1});const e=fw.entAt(X,Y),opened=UI.panel&&UI.panel.kind==='ent'&&UI.panel.arg===e.id&&!!document.getElementById('signTxt');
  const inp=document.getElementById('signTxt');inp.value='Iron Works';inp.dispatchEvent(new Event('input',{bubbles:true}));ACT.signColor('3');ACT.closePanel();
  cam.x=camT.x=X+1.5;cam.y=camT.y=Y+1.5;cam.z=camT.z=2;const seen=[],f=ctx.fillText;ctx.fillText=function(t,...a){seen.push(String(t));return f.call(this,t,...a);};render();ctx.fillText=f;
  const sv=serialize();load(sv);const e2=fw.entAt(X,Y);const r={sizes,opened,txt:e.tx,col:e.tc,drawn:seen.join(' ').includes('Iron')&&seen.join(' ').includes('Works'),kept:e2&&e2.tx==='Iron Works'&&e2.tc===3};
  openPanel('ent',e2.id);const sb=document.querySelectorAll('#pbody [data-act="signSize"]').length===5;S.inv.iron_plate=(S.inv.iron_plate||0)+10;const pl=S.inv.iron_plate;ACT.signSize('sign1');const small=e2.d==='sign1'&&e2.w===1&&S.inv.iron_plate===pl+3&&e2.tx==='Iron Works';
  ACT.signSize('sign3');const big=e2.d==='sign3'&&e2.w===3&&fw.entAt(e2.x+2,e2.y+2)===e2&&S.inv.iron_plate===pl;ACT.closePanel();r.resize=sb&&small&&big;removeEnt(e2,false,true);return r;});
 check(`signs: sizes ${sg.sizes}, placing opens the text box, "${sg.txt}" in colour ${sg.col} is drawn and survives save/load; size changes S↔L after placing (${sg.resize})`,sg.resize&&sg.sizes==='1,2,3,4,6'&&sg.opened&&sg.txt==='Iron Works'&&sg.col===3&&sg.drawn&&sg.kept);
 // older saves get buildings added later (signs, Drone Pad) on load; signs have their own tab
 const ul=await p.evaluate(()=>{const keep=serialize();const o=JSON.parse(keep);o.S.ub=o.S.ub.filter(x=>!x.startsWith('sign')&&x!=='dpad');o.S.ms=5;load(JSON.stringify(o));
  const r={signs:SIGNS.every(ub),dpad:ub('dpad'),tab:CATS.some(c=>c[0]==='sign')&&Object.values(B).filter(d=>d.cat==='sign').length===SIGNS.length+1&&B.zone.cat==='sign'&&B.bpstation.cat==='bp'&&!Object.values(B).some(d=>d.cat==='log'&&d.k==='sign')};
  UI.cat='sign';buildCats();r.shown=document.querySelectorAll('#tools [data-act="tool"]').length===SIGNS.length+1;
  r.trans=B.dpad.cat==='trans'&&CATS.some(c=>c[0]==='trans');UI.cat='trans';buildCats();r.transShown=!!document.querySelector('#tools [data-v="dpad"]');UI.cat='log';buildCats();load(keep);return r;});
 check(`older saves get signs and the Drone Pad on load; Signs and Transport (Drone Pad) have their own tabs (${Object.values(ul).join(',')})`,Object.values(ul).every(Boolean));
 // planner maths (pure functions, no factory state)
 const pm=await p.evaluate(()=>{const f=(res,steps)=>plFwd({res,p:1,ex:'drill1',n:1,clock:100,steps:steps.map(r=>({r,share:100}))});
  const a=f('iron',['r_iron_ingot','r_iron_plate']),b=f('copper',['r_copper_ingot','r_wire','r_cable']),c=(PL.locked=true,plRev('motor',10,{}));PL.locked=false;
  const n=it=>{const r=c.rows.find(x=>x.item===it);return r&&+r.n.toFixed(3);};
  return{a:[a.srcRate,...a.steps.map(s=>s.n),a.left.iron_plate,a.used],b:[...b.steps.map(s=>s.n),b.left.cable],c:[n('motor'),n('rotor'),n('stator')]};});
 check('planner: iron node → 2 smelters, 2 presses, 40 plates ('+pm.a+')',pm.a.join()==='60,2,2,40,1');
 check('planner: copper node → 2/4/2 machines, 60 cable ('+pm.b+')',pm.b.join()==='2,4,2,60');
 check('planner: 10 motors/min → 2 motor, 5 rotor, 4 stator assemblers ('+pm.c+')',pm.c.join()==='2,5,4');
 // planner power: generators, fuel, water, waste, fuel chain
 const pw=await p.evaluate(()=>{PL.locked=true;const f=(gen,fuel,mw,self)=>plPow({gen,fuel,mw,self});
  const a=f('burner','coal',60,0),b=f('steam','coal',75,0),c=f('turbine','fuel',150,0),d=f('reactor','fuel_rod',2500,0),e=f('burner','coal',60,1);
  const ref=c.chain.rows.find(r=>r.item==='fuel');PL.locked=false;
  return{a:[a.n,a.fuelMin],b:[b.n,b.fuelMin,b.water],c:[c.fuelMin,ref&&+ref.n.toFixed(2),ref&&ref.r.m,c.chain.raw.crude],d:[d.fuelMin,d.waste,d.water],e:[+e.tot.toFixed(2),e.own>0]};});
 check('planner power: 60 MW = 2 coal burners, 24 coal/min ('+pw.a+')',pw.a.join()==='2,24');
 check('planner power: steam 75 MW = 30 coal + 45 water/min ('+pw.b+')',pw.b.join()==='1,30,45');
 check('planner power: turbine 150 MW = 12 fuel/min from 0.3 refinery, 18 crude ('+pw.c+')',pw.c.join()==='12,0.3,refinery,18');
 check('planner power: reactor = 0.2 rods, 2 waste, 240 water/min ('+pw.d+')',pw.d.join()==='0.2,2,240');
 check('planner power: own use of drills added ('+pw.e+')',pw.e[0]>60&&pw.e[0]<62&&pw.e[1]);
 // planner UI: open from Menu, add steps, switch modes
 await p.evaluate(()=>{localStorage.removeItem('frontierworks_plan');PL=plDefault();});
 await p.click('[data-act="openMenu"]');await p.waitForTimeout(200);await p.click('#pbody [data-act="openPlan"]');await p.waitForTimeout(200);
 for(let i=0;i<2;i++){await p.click('#pbody [data-act="plAdd"]');await p.waitForTimeout(100);}
 const ui1=await p.evaluate(()=>({t:document.getElementById('ptitle').textContent,steps:PL.fwd.steps.map(s=>s.r).join(),big:[...document.querySelectorAll('#pbody .plbig')].map(e=>e.textContent).join('|')}));
 check('planner opens from Menu and adds steps ('+ui1.steps+': '+ui1.big+')',ui1.t==='Production Planner'&&ui1.steps==='r_iron_ingot,r_iron_plate'&&ui1.big==='2 × Smelter|2 × Press');
 await p.selectOption('#pbody select[data-pl="f.p"]','2');await p.waitForTimeout(100);
 check('planner reacts to purity change',await p.evaluate(()=>document.querySelector('#pbody .plbig').textContent==='4 × Smelter'));
 await p.click('#pbody [data-act="plLocked"]');await p.click('#pbody [data-act="plMode"][data-v="rev"]');await p.waitForTimeout(100);
 await p.selectOption('#pbody select[data-pl="r.t.0.item"]','quantum_core');await p.waitForTimeout(100);
 check('planner reverse mode with locked recipes (quantum core chain)',await p.evaluate(()=>document.querySelectorAll('#pbody .plbig').length>10));
 check('planner reverse cards list In and Out per machine',await p.evaluate(()=>{const c=[...document.querySelectorAll('#pbody .card')].find(x=>x.querySelector('.plbig'));return !!c&&/In[\s\S]*\/min[\s\S]*Out[\s\S]*\/min/i.test(c.innerText);}));
 await p.click('#pbody [data-act="plMode"][data-v="fwd"]');await p.waitForTimeout(100);await p.click('#pbody [data-act="plPowFrom"]');await p.waitForTimeout(100);
 check('planner: "Plan the power" opens the Power tab with that demand',await p.evaluate(()=>PL.mode==='pow'&&PL.pow.mw>0&&document.querySelector('#pbody .plbig').textContent.includes('×')));
 await p.evaluate(()=>{localStorage.removeItem('frontierworks_plan');PL=plDefault();ACT.closePanel();});
 // 3D view: toggle, tap to inspect, tap to build, drag a belt line, back to 2D
 await p.evaluate(()=>{cam.z=camT.z=1.0;window.__fw.setView3D(true);});await p.waitForFunction(()=>window.__fw.V3.on,null,{timeout:20000});
 const intro0=await p.evaluate(()=>({pitch:C3.pitch,yaw:C3.yaw,orbit:V3.orbit}));await p.waitForFunction(()=>!V3.intro,null,{timeout:60000});await p.waitForTimeout(800);
 const intro1=await p.evaluate(()=>({pitch:C3.pitch,yaw:C3.yaw,intro:!!V3.intro}));
 await p.mouse.move(640,300);await p.mouse.down();await p.mouse.up();const stopped=await p.evaluate(()=>V3.orbit===0);
 check(`3D fly-in: starts top-down (${intro0.pitch.toFixed(2)}), tilts to ${intro1.pitch.toFixed(2)}, circles (yaw +${(intro1.yaw-intro0.yaw).toFixed(2)}), a touch stops it`,intro0.pitch>1.4&&intro0.orbit>0&&Math.abs(intro1.pitch-0.62)<0.03&&!intro1.intro&&intro1.yaw-intro0.yaw>0.05&&stopped);
 const W=1280,H=800,look=(x,y)=>p.evaluate(([x,y])=>{v3Stop();const C=window.__fw.C3;Object.assign(C,{x,y,dist:22,pitch:1.0,yaw:0.5,go:null,vx:0,vy:0});},[x,y]);
 const core=await p.evaluate(()=>{const e=[...window.__fw.ents().values()].find(e=>e.k==='core');return{x:e.x+e.w/2,y:e.y+e.h/2};});
 await look(core.x,core.y);await p.waitForTimeout(150);await p.mouse.click(W/2,H/2);await p.waitForTimeout(150);
 check('3D: tap opens the Base Core panel',await p.evaluate(()=>UI.panel&&UI.panel.kind==='ent'&&window.__fw.ents().get(UI.panel.arg).k==='core'));
 const spot=await p.evaluate(()=>{for(let r=6;r<30;r++)for(let a=0;a<64;a++){const x=Math.round(MW/2+r*Math.cos(a/10)),y=Math.round(MH/2+r*Math.sin(a/10));let ok=true;for(let i=0;i<7;i++)if(canPlace('belt1',x+i,y+3)||canPlace('smelter',x,y))ok=false;if(ok)return{x,y};}});
 await p.evaluate(()=>{ACT.closePanel();ACT.tool('smelter');});await look(spot.x+0.5,spot.y+0.5);await p.waitForTimeout(150);await p.mouse.click(W/2,H/2);await p.waitForTimeout(150);
 check('3D: tap builds a smelter',await p.evaluate(s=>{const e=window.__fw.entAt(s.x,s.y);return e&&e.d==='smelter'&&e.x===s.x&&e.y===s.y;},spot));
 await p.evaluate(()=>ACT.tool('belt1'));await look(spot.x+3.5,spot.y+3.5);await p.waitForTimeout(150);
 const scr=await p.evaluate(s=>{const V=window.__fw.V3,c=V.camera,f=(x,y)=>{const v=new THREE.Vector3(x,0,y).project(c);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight];};return[f(s.x+0.5,s.y+3.5),f(s.x+6.5,s.y+3.5)];},spot);
 await p.mouse.move(...scr[0]);await p.mouse.down();await p.mouse.move(...scr[1],{steps:8});await p.mouse.up();await p.waitForTimeout(150);
 check('3D: dragging lays a belt line',await p.evaluate(s=>{let n=0;for(let i=0;i<7;i++){const e=window.__fw.entAt(s.x+i,s.y+3);if(e&&e.d==='belt1'&&e.dir===0)n++;}return n===7;},spot));
 const r3=await p.evaluate(()=>{const V=window.__fw.V3;return{calls:V.r.info.render.calls,ok:!!V.cv&&V.cv.style.display==='block'};});
 check('3D: renders ('+r3.calls+' draw calls)',r3.ok&&r3.calls>10);
 const zl=await p.evaluate(async()=>{const V=window.__fw.V3;if(!zones().length){const c=[...ents.values()].find(e=>e.k==='core');zoneDrop({x:c.x+8,y:c.y},{x:c.x+12,y:c.y+3});}
  const z=zones()[0];z.name='Label Test';zoneVer++;await new Promise(r=>setTimeout(r,300));const o=V.zl&&V.zl.get(z.id);return{n:V.zl?V.zl.size:0,want:zones().length,key:o&&o.key};});
 check(`3D shows factory zone names (${zl.n} of ${zl.want} zones, renamed tag "${zl.key}")`,zl.n===zl.want&&zl.want>0&&String(zl.key).startsWith('Label Test'));
 const lk=await p.evaluate(async()=>{const V=window.__fw.V3,w=()=>new Promise(r=>setTimeout(r,250));const def=V.look==='nice';ACT.look3('classic');await w();
  const cl=!V.scene.environment&&!V.mat.map&&!V.aoP.mesh.visible&&JSON.parse(localStorage.getItem('frontierworks_view')).look==='classic';
  ACT.look3('nice');await w();const ni=V.r.toneMapping===0&&!!V.scene.environment&&!!V.mat.map&&!!V.M.smelter.geo.attributes.uv&&V.aoP.mesh.visible&&V.aoP.mesh.count>0;return{def,cl,ni};});
 check(`3D look: Enhanced by default, same light as Classic; Classic has no reflections/textures/contact shadows, back to Enhanced (${Object.values(lk).join(',')})`,lk.def&&lk.cl&&lk.ni);
 const tod=await p.evaluate(async()=>{const V=window.__fw.V3,w=()=>new Promise(r=>setTimeout(r,400));const sky=V.sky.material.type==='ShaderMaterial'&&ATM.cl.length===20&&V.tod==='day',e0=V.decP.crown.mat.envMapIntensity;
  ACT.tod3('eve');await w();const eve=ATM.lf>0.5&&V.sun.intensity<0.78&&JSON.parse(localStorage.getItem('frontierworks_view')).tod==='eve';
  ACT.tod3('cycle');ATM.t0=performance.now()/1000-180;await w();const night=ATM.nf>0.9&&V.stars.visible&&(V.decP.crown.mat.envMapIntensity<e0||e0===0);
  ACT.tod3('day');await w();const day=ATM.lf===0&&!V.stars.visible&&Math.abs(V.sun.intensity-0.78)<0.01&&V.decP.crown.mat.envMapIntensity===e0;return{sky,eve,night,day};});
 check(`3D sky, clouds and time of day: evening lamps, night stars, back to day (${Object.values(tod).join(',')})`,tod.sky&&tod.eve&&tod.night&&tod.day);
 await p.evaluate(()=>{ACT.toolNone();window.__fw.setView3D(false);});await p.waitForTimeout(200);
 check('3D: back to 2D keeps the place',await p.evaluate(s=>{const c=window.__fw.cam();return !window.__fw.V3.on&&Math.abs(c.x-(s.x+3.5))<2&&document.getElementById('cv').style.visibility==='';},spot));
 const sw=await p.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;return !!reg.active;});check('service worker active',sw);
 // saves: compact + compressed in the browser database; export/import round trip; old v1 text still imports
 const sv2=await p.evaluate(async()=>{const fw=window.__fw,ok=await fw.save(),n=ents.size,per=fw.SAVE.bytes/n;
  const t=await exportText();await importText(t);const back=ents.size;
  const v1=btoa(unescape(encodeURIComponent(JSON.stringify({v:1,S:Object.assign({},S),es:[...ents.values()].map(e=>({d:e.d,x:e.x,y:e.y,dir:e.dir}))}))));await importText(v1);const v1n=ents.size;
  await importText(t);await fw.save();return{ok,where:fw.SAVE.where,n,per:+per.toFixed(1),fw2:t.startsWith('FW2:'),back,v1n};});
 check(`save goes to the ${sv2.where}, ${sv2.per} bytes per object; FW2 export/import and old text import keep all ${sv2.n} objects`,sv2.ok&&sv2.where==='browser database'&&sv2.fw2&&sv2.back===sv2.n&&sv2.v1n===sv2.n&&sv2.per<45);   /* Session 65b: 40 → 45; with only ~26 objects the fixed game-state part (worlds, goals, dyson…) dominates */
 const before=await p.evaluate(()=>{OPT.zCol=[4242];saveOpt();return ents.size;});   // a collapsed factory card must survive a reload
 await p.waitForTimeout(500);await ctx.setOffline(true);await p.reload();await p.waitForTimeout(2000);
 check('works offline',await p.evaluate(()=>!!window.__fw&&document.getElementById('cv').width>0));
 check('reload restores the saved factory from the browser database',await p.evaluate(n=>ents.size===n,before));
 check('collapsed factory cards stay collapsed after a reload',await p.evaluate(()=>{const ok=Array.isArray(OPT.zCol)&&OPT.zCol.includes(4242);OPT.zCol=[];saveOpt();return ok;}));
 // factory size in Stats; far zoom uses simple blocks
 check('Stats shows factory size',await p.evaluate(()=>{ACT.openStats();const t=document.getElementById('pbody').innerText;ACT.closePanel();return /Factory size[\s\S]*Objects\s*[\d,]+/i.test(t);}));
 check('far zoom draws without errors (simple blocks)',await p.evaluate(()=>{cam.z=camT.z=0.3;render();cam.z=camT.z=1.2;return true;}));
 await ctx.setOffline(false);
 // phone (portrait, touch): tapping a machine opens the bottom panel under the finger; the browser's follow-up click must not pick a recipe
 {const pc=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true,deviceScaleFactor:2.6});const pp=await pc.newPage();
  await pp.goto('http://localhost:8099/');await pp.waitForFunction(()=>typeof ents!=='undefined'&&ents.size>0,null,{timeout:30000});await pp.waitForFunction(()=>!document.getElementById('loading'),null,{timeout:15000});await pp.waitForTimeout(400);   // start-up screen gone (it caught the first tap on slow runs); a new game opens the Menu by itself
  const i=await pp.evaluate(()=>{const fw=window.__fw;let X,Y;for(let r=6;r<80&&X==null;r++)for(let a=0;a<40;a++){const x=Math.round(MW/2+r*Math.cos(a/6.4)),y=Math.round(MH/2+r*Math.sin(a/6.4));if(!canPlace('press',x,y)){X=x;Y=y;break;}}
   fw.placeEnt('press',X,Y,0,true);S.ur.push('r_iron_rod','r_bolts','r_wire');fw.entAt(X,Y).r='r_wire';if(UI.panel)ACT.closePanel();cam.z=camT.z=2;return{X,Y};});
  const got=[];for(const fy of [0.42,0.5,0.58]){await pp.evaluate(([i,fy])=>{if(UI.panel)ACT.closePanel();const s=TS*cam.z;cam.x=camT.x=i.X+1;cam.y=camT.y=i.Y+1-(fy*innerHeight-innerHeight/2)/s;},[i,fy]);await pp.waitForTimeout(250);
   await pp.touchscreen.tap(206,Math.round(915*fy));await pp.waitForTimeout(500);got.push(await pp.evaluate(i=>window.__fw.entAt(i.X,i.Y).r+(UI.panel&&UI.panel.kind==='ent'?'':'(no panel)'),i));}
  check(`phone: tapping a machine opens its panel without a ghost tap changing the recipe (${got.join(', ')})`,got.every(r=>r==='r_wire'));
  // recipe list: new machine shows all; with a recipe only that one (+ Change); tapping it shows all; picking another collapses again
  const rl=await pp.evaluate(i=>{const e=window.__fw.entAt(i.X,i.Y),n=()=>document.querySelectorAll('#pbody [data-act="setRec"]').length;e.r=null;e._efT=200;e._ef=0;e._efw={recipe:1};openPanel('ent',e.id);const fresh=n();
   ACT.setRec('r_bolts');const efReset=!e._efT&&!Object.keys(e._efw).length;const one=n(),chg=document.querySelector('#pbody .rec.on').textContent.includes('Change');ACT.setRec('r_bolts');const open=n();ACT.setRec('r_wire');const again=n();
   ACT.closePanel();return{fresh,one,chg,open,again,r:e.r,efReset};},i);
  const plo=await pp.evaluate(()=>{if(UI.panel)ACT.closePanel();OPT.plLeft=false;PL.locked=true;const bad=[];const chk=m=>{const b=document.getElementById('pbody');for(const r of b.querySelectorAll('.row'))if(r.scrollWidth>r.clientWidth+2||r.getBoundingClientRect().right>b.getBoundingClientRect().right+1)bad.push(m+': '+r.textContent.slice(0,40));};
   ACT.openPlan();PL.mode='fwd';PL.fwd.steps=[];plAddStep();plAddStep();plRefresh();chk('node');PL.mode='pow';PL.pow.gen='turbine';PL.pow.fuel='fuel';PL.pow.mw=900;plFix();plRefresh();chk('power');
   PL.mode='rev';PL.rev.targets=[{item:'control_chip',rate:2},{item:'turbine_core',rate:2}];plRefresh();chk('target');ACT.closePanel();return bad;});
  const rco=await pp.evaluate(()=>{const fw=window.__fw,bad=[],ub0=S.ub.slice(),ur0=S.ur.slice();S.ur=Object.keys(RC);S.ub=Object.keys(B);
   for(const id of ['fabricator','blender']){let X,Y;for(let r=8;r<150&&X==null;r+=2)for(let a=0;a<48;a++){const x=Math.round(MW/2+r*Math.cos(a/7.6)),y=Math.round(MH/2+r*Math.sin(a/7.6));if(!canPlace(id,x,y)){X=x;Y=y;break;}}
    fw.placeEnt(id,X,Y,0,true);const e=fw.entAt(X,Y);UI.recOpen=e.id;openPanel('ent',e.id);const b=document.getElementById('pbody'),R=b.getBoundingClientRect().right;
    for(const el of b.querySelectorAll('.rec'))if(el.getBoundingClientRect().right>R+1||el.scrollWidth>el.clientWidth+2)bad.push(id+': '+el.textContent.slice(0,30));ACT.closePanel();removeEnt(e,false,true);}
   S.ub=ub0;S.ur=ur0;return bad;});
  check(`phone: recipes with many inputs wrap inside the machine panel (${rco.length?rco.join(' | '):'all fit'})`,rco.length===0);
  check(`phone: no planner line runs off the panel (${plo.length?plo.join(' | '):'all fit'})`,plo.length===0);
  check(`recipe list folds: new machine ${rl.fresh} recipes, after picking 1 (+Change ${rl.chg}), tap shows ${rl.open}, new pick folds to ${rl.again}`,rl.fresh>3&&rl.one===1&&rl.chg&&rl.open===rl.fresh&&rl.again===1&&rl.r==='r_wire');check('picking a recipe starts the machine efficiency history fresh (no old "No recipe" share)',rl.efReset);await pc.close();}
 check('no page errors',errs.length===0);
 for(const [n,v] of ok)console.log((v?'PASS ':'FAIL ')+n);if(errs.length)console.log(errs);
 await b.close();server.close();process.exit(ok.every(x=>x[1])?0:1);
})();
