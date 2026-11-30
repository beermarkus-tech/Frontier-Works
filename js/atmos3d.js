'use strict';
/* ================= 3D ATMOSPHERE (Session 66) =================
   Sky shader (gradient + sun glow), drifting clouds, per-world light, trees and reeds that sway in the wind,
   and the optional 3D time of day V3.tod: 'day' (default) | 'eve' (fixed evening) | 'cycle' (one day = ATM_CYCLE s).
   At dusk/night: warm low sun → dim blue moonlight, stars, lamps on power poles, soft halos around glowing machine parts.
   Visual only: nothing here changes the simulation or the save. Hooks: atmInit (end of v3Init), atmFrame (render3D),
   atmHalo (v3Anim, glow parts), atmLampC (pole models). */
const ATM={nf:0,df:0,lf:0,t0:0,sw:{value:0},hn:0};
const ATM_CYCLE=600;
/* colours per world as [day, dusk, night]; si/hi = sun/hemisphere intensity, el = sun height (shadow length) */
const ATM_PAL={
 home:{top:['#3f7fcf','#3d5f9c','#060c1a'],hor:['#c6dcea','#f0b07c','#18233a'],bot:['#16324c','#2a2a40','#05080f'],sun:['#ffe9c8','#ff9a55','#8fa8d8'],si:[0.78,0.74,0.32],
  hemi:['#d6e6ff','#c9a8a0','#5a6ea8'],hg:['#5c6a4c','#5a4a3c','#2a3248'],hi:[0.5,0.5,0.56],glow:['#fff1cf','#ffae66','#000000'],cl:['#ffffff','#ffc49a','#2c3650'],ca:0.8,el:70},
 rime:{top:['#6c9bd2','#5a6aa0','#0a1224'],hor:['#dce9f3','#ecc4c8','#1c2840'],bot:['#9fb6c8','#5a5a70','#0a0f1a'],sun:['#eef4ff','#ffb0a0','#9ab4e8'],si:[0.72,0.68,0.32],
  hemi:['#e4efff','#d8c0d0','#6074a8'],hg:['#8a96a4','#6a6070','#202838'],hi:[0.52,0.5,0.58],glow:['#ffffff','#ffc0a0','#000000'],cl:['#ffffff','#f4c8d0','#34405a'],ca:0.95,el:42},
 moon:{top:['#020306','#020306','#020306'],hor:['#05070c','#05070c','#05070c'],bot:['#020306','#020306','#020306'],sun:['#ffffff','#ffeedd','#a0b0d0'],si:[0.92,0.8,0.34],
  hemi:['#d8dce6','#d8dce6','#506080'],hg:['#3a3a40','#3a3a40','#15151a'],hi:[0.4,0.36,0.34],glow:['#000000','#000000','#000000'],cl:null,ca:0,el:70}};
const atmW=()=>S&&S.gen===3?'moon':S&&S.gen===4?'rime':'home';
function atmCol(a,out){const c=out.set(a[0]);if(ATM.df>0)c.lerp(ATM.c1.set(a[1]),ATM.df);if(ATM.nf>0)c.lerp(ATM.c1.set(a[2]),ATM.nf);return c;}
function atmNum(a){return (a[0]+(a[1]-a[0])*ATM.df)*(1-ATM.nf)+a[2]*ATM.nf;}
const atmSm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
/* night factor nf (0 day … 1 night) and dusk factor df (warm low light) for the chosen time of day */
function atmTime(){const m=V3.tod||'day';if(m==='eve')return[0.22,0.9];if(m!=='cycle')return[0,0];
 const u=((performance.now()/1000-ATM.t0)/ATM_CYCLE+0.5)%1;ATM.u=u;   /* starts mid-afternoon: dusk after about a minute */
 const nf=atmSm(0.62,0.74,u)*(1-atmSm(0.9,0.99,u));
 const df=Math.min(1,Math.max(0,1-Math.abs(u-0.635)/0.075)+0.8*Math.max(0,1-Math.abs(u-0.955)/0.05));
 return[nf,df];}

function atmInit(){
 ATM.c1=new T3.Color();ATM.c2=new T3.Color();
 // sky: gradient with a soft sun glow (direction matches the Dyson sun, low in the north-west)
 ATM.skyU={top:{value:new T3.Color()},hor:{value:new T3.Color()},bot:{value:new T3.Color()},sc:{value:new T3.Color()},sa:{value:0.5},sd:{value:new T3.Vector3(-40,5,-28).normalize()}};
 V3.sky.material.dispose();
 V3.sky.material=new T3.ShaderMaterial({uniforms:ATM.skyU,side:T3.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'uniform vec3 top,hor,bot,sc,sd;uniform float sa;varying vec3 vD;void main(){vec3 d=normalize(vD);float y=d.y;'+
   'vec3 c=y>0.0?mix(hor,top,pow(clamp(y,0.0,1.0),0.55)):mix(hor,bot,clamp(-y*6.0,0.0,1.0));float s=max(dot(d,sd),0.0);'+
   'c+=sc*sa*(pow(s,6.0)*0.35+pow(s,48.0)*0.45+pow(s,900.0)*1.2);gl_FragColor=vec4(c,1.0);}'});
 // clouds: soft painted puffs on sprites in a ring around the camera
 const tex=new T3.CanvasTexture(v3Canvas(256,128,(g,w,h)=>{const r=(a,b)=>{const x=Math.sin(a*12.9898+b*78.233)*43758.5453;return x-Math.floor(x);};
  for(let i=0;i<22;i++){const x=w*(0.18+0.64*r(i,1)),y=h*(0.42+0.22*r(i,2))+(Math.abs(x-w/2)/w)*h*0.25,rad=h*(0.16+0.18*r(i,3)),gr=g.createRadialGradient(x,y-rad*0.2,0,x,y,rad);
   gr.addColorStop(0,'rgba(255,255,255,0.95)');gr.addColorStop(0.6,'rgba(250,250,252,0.55)');gr.addColorStop(1,'rgba(240,244,250,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);}
  const sh=g.createLinearGradient(0,h*0.45,0,h);sh.addColorStop(0,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(0,0,0,1)');g.globalCompositeOperation='destination-out';g.globalAlpha=0.35;g.fillStyle=sh;g.fillRect(0,0,w,h);}));
 ATM.cMat=new T3.SpriteMaterial({map:tex,transparent:true,depthWrite:false,fog:false,opacity:0.8});
 ATM.cl=[];for(let i=0;i<20;i++){const s=new T3.Sprite(ATM.cMat);s.renderOrder=-8;s.userData={a:i/20*Math.PI*2+Math.sin(i*7.1)*0.25,e:0.05+0.11*((Math.sin(i*3.7)+1)/2),w:150+90*((Math.sin(i*5.3)+1)/2)};V3.scene.add(s);ATM.cl.push(s);}
 // halos around glowing parts at dusk/night (additive points, like the smoke)
 const N=500,g=new T3.BufferGeometry();ATM.hp=new Float32Array(N*3);ATM.hc=new Float32Array(N*3);ATM.hs=new Float32Array(N);ATM.hN=N;
 g.setAttribute('position',new T3.BufferAttribute(ATM.hp,3));g.setAttribute('color',new T3.BufferAttribute(ATM.hc,3));g.setAttribute('size',new T3.BufferAttribute(ATM.hs,1));
 ATM.hU={scale:{value:600}};
 ATM.halo=new T3.Points(g,new T3.ShaderMaterial({uniforms:ATM.hU,transparent:true,depthWrite:false,blending:T3.AdditiveBlending,
  vertexShader:'attribute float size;attribute vec3 color;uniform float scale;varying vec3 vC;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=size*scale/max(0.5,-mv.z);gl_Position=projectionMatrix*mv;vC=color;}',
  fragmentShader:'varying vec3 vC;void main(){float r=length(gl_PointCoord-0.5)*2.0;if(r>1.0)discard;float a=pow(1.0-r,2.2);gl_FragColor=vec4(vC*a,1.0);}'}));
 ATM.halo.frustumCulled=false;ATM.halo.renderOrder=6;ATM.halo.visible=false;V3.scene.add(ATM.halo);
 // trees and reeds sway in the wind
 atmSway(V3.decP.crown.mat,0.035);atmSway(V3.decP.reed.mat,0.13);
 if(V3.stars){V3.stars.material.transparent=true;}
 ATM.t0=performance.now()/1000;
}
function atmSway(mat,amp){
 mat.onBeforeCompile=sh=>{sh.uniforms.uSw=ATM.sw;sh.vertexShader='uniform float uSw;\n'+sh.vertexShader.replace('#include <begin_vertex>',
  '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec2 swP=vec2(instanceMatrix[3][0],instanceMatrix[3][2]);\n#else\nvec2 swP=vec2(0.0);\n#endif\n'+
  'float swH=max(0.0,position.y-0.45);float swA=sin(uSw*1.7+swP.x*0.43+swP.y*0.29)+0.45*sin(uSw*2.9+swP.x*0.17-swP.y*0.31);'+
  'transformed.x+=swA*'+amp.toFixed(3)+'*swH;transformed.z+=swA*'+(amp*0.5).toFixed(3)+'*swH;');};
 mat.customProgramCacheKey=()=>'sway'+amp;mat.needsUpdate=true;}

/* lamp colour on power poles: dark bulb by day, warm light at dusk and night */
function atmLampC(){return ATM.c2.set('#57534a').lerp(ATM.c1.set('#ffd78c'),ATM.lf).getHex();}
/* called from v3Anim for every glow part instance (matrix m, colour c) while lights are on */
function atmHalo(m,c,big){if(ATM.hn>=ATM.hN)return;const b=Math.max(c.r,c.g,c.b);if(b<0.3)return;const i=ATM.hn++,e=m.elements,k=ATM.lf*0.55;
 ATM.hp[i*3]=e[12];ATM.hp[i*3+1]=e[13];ATM.hp[i*3+2]=e[14];ATM.hc[i*3]=c.r*k;ATM.hc[i*3+1]=c.g*k;ATM.hc[i*3+2]=c.b*k;ATM.hs[i]=big?2.6:1.5;}

function atmFrame(el){
 const w=atmW(),P=ATM_PAL[w],[nf,df]=atmTime();ATM.nf=nf;ATM.df=df*(1-nf);
 ATM.lf=Math.min(1,(nf+df*0.5)*1.6);
 ATM.sw.value+=Math.min(0.1,el||0);
 // sun & sky light
 const sun=V3.sun,el0=P.el*(1-0.55*ATM.df);sun.position.y=el0+(55-el0)*nf;
 atmCol(P.sun,sun.color);sun.intensity=atmNum(P.si);atmCol(P.hemi,V3.hemi.color);atmCol(P.hg,V3.hemi.groundColor);V3.hemi.intensity=atmNum(P.hi);
 if(w!=='moon'){const U=ATM.skyU;atmCol(P.top,U.top.value);atmCol(P.hor,U.hor.value);atmCol(P.bot,U.bot.value);atmCol(P.glow,U.sc.value);U.sa.value=0.55+0.9*ATM.df;
  V3.scene.fog.color.copy(U.hor.value);V3.fogC.copy(U.hor.value);}
 // stars come out at night (always on the Moon)
 if(V3.stars){const on=w==='moon'||nf>0.12;V3.stars.visible=on;V3.stars.material.opacity=w==='moon'?1:Math.min(1,(nf-0.12)*1.6);}
 // clouds drift slowly around the horizon
 const cl=P.cl&&V3.sky.visible;if(ATM.cl){const cp=V3.camera.position,k=V3.camera.far/1500,dr=ATM.sw.value*0.004;
  if(cl){atmCol(P.cl,ATM.cMat.color);ATM.cMat.opacity=P.ca*(1-0.35*nf);}
  for(const s of ATM.cl){s.visible=cl;if(!cl)continue;const u=s.userData,a=u.a+dr,R=640*k,ce=Math.cos(u.e);
   s.position.set(cp.x+Math.cos(a)*ce*R,cp.y+Math.sin(u.e)*R,cp.z+Math.sin(a)*ce*R);s.scale.set(u.w*k,u.w*0.42*k,1);}}
 // Dyson sun fades a little at night
 if(V3.dy&&V3.dy.g.children[0])V3.dy.g.children[0].material.opacity=1-0.7*nf;
 // halos gathered by v3Anim this frame
 if(ATM.halo){const n=ATM.lf>0.02?ATM.hn:0,G=ATM.halo.geometry;ATM.halo.visible=n>0;
  if(n){G.setDrawRange(0,n);G.attributes.position.needsUpdate=G.attributes.color.needsUpdate=G.attributes.size.needsUpdate=true;ATM.hU.scale.value=V3.r.domElement.height/(2*Math.tan(22.5*Math.PI/180));}}
 ATM.hn=0;
 // sky reflections (Enhanced look) fade with the light; base values kept while it is not full day
 const k=Math.max(0.45,1-0.55*nf-0.2*ATM.df);
 if(k<0.999||ATM.kOn){ATM.ek=(ATM.ek||0)-1;if(ATM.ek<=0||k>=0.999){ATM.ek=20;V3.scene.traverse(o=>{const m=o.material;if(!m||m.envMapIntensity===undefined)return;
   if(m.userData.env0===undefined)m.userData.env0=m.envMapIntensity;m.envMapIntensity=m.userData.env0*k;if(k>=0.999)delete m.userData.env0;});ATM.kOn=k<0.999;}}
}
