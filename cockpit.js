// Cockpit view: a 2D business-jet flight deck drawn over the cockpit camera, with live displays and an optional head-up display.
import {shore} from './physics.js';
const D=Math.PI/180,C='#e8f3ff',Mg='#ff6bf0',Gr='#4ee06a',Am='#ffb43a',Dm='#9aa7b4',G='#63ff7e';
// principal point of the pilot's view inside the 1920 x 1080 drawing, and the camera's vertical field of view
export const EYE={x:620,y:445,fov:55};
const F=540/Math.tan(EYE.fov/2*D);
const t=(x,y,v,o={})=>`<text x="${x}" y="${y}" font-size="${o.s||14}" fill="${o.c||C}" text-anchor="${o.a||'middle'}" font-family="${o.f||'Arial,sans-serif'}" font-weight="${o.w||400}">${v}</text>`;
const pad3=v=>String(Math.round(v)%360).padStart(3,'0');
function pfd(s){const ho=140+s.pitch*5;let b=`<g transform="rotate(${-s.roll} 300 140)"><rect x="-600" y="-900" width="1800" height="${ho+900}" fill="url(#cpSky)"/><rect x="-600" y="${ho}" width="1800" height="1200" fill="url(#cpGnd)"/><path d="M-600 ${ho}H1200" stroke="#fff" stroke-width="2"/>`;
 for(const a of[-20,-15,-10,-5,5,10,15,20])b+=`<path d="M${a%10?282:266} ${ho-a*5}H${a%10?318:334}" stroke="#fff" stroke-width="1.6"/>`+(a%10?'':t(346,ho-a*5+4,Math.abs(a),{s:11,a:'start'}));
 b+=`</g><path d="M232 140h44v9M368 140h-44v9" stroke="#ffe14a" stroke-width="4" fill="none"/><rect x="296" y="136" width="8" height="8" fill="#ffe14a"/>`;
 b+=`<rect x="0" y="0" width="86" height="300" fill="#05080c"/>`+t(43,18,'N1',{s:11,c:Dm});
 s.n1.forEach((v,i)=>{const x=20+i*34,c=s.eng[i]?Gr:'#e04545';b+=`<rect x="${x}" y="26" width="14" height="80" fill="#18222c" stroke="#56606b"/><rect x="${x}" y="${106-80*v}" width="14" height="${80*v}" fill="${c}"/>`+t(x+7,121,(v*100).toFixed(0),{s:11,c})});
 b+=t(43,148,'FLAPS',{s:10,c:Dm})+t(43,164,s.flap+'°',{s:13,c:Gr})+t(43,188,'GEAR',{s:10,c:Dm})+t(43,204,s.gear>.98?'▼ ▼ ▼':s.gear<.02?'UP':'- - -',{s:12,c:s.gear>.98?Gr:s.gear<.02?C:Am})+t(43,228,'FUEL KG',{s:10,c:Dm})+t(43,244,s.fuel.toLocaleString('en'),{s:13})+t(43,268,'TRIM',{s:10,c:Dm})+t(43,284,s.stab,{s:13});
 b+=`<rect x="118" y="36" width="62" height="208" fill="#0008"/><rect x="420" y="36" width="70" height="208" fill="#0008"/>`;
 const k0=Math.round(s.kt/20)*20,a0=Math.round(s.alt/200)*200;
 for(let i=-3;i<=3;i++){const kv=k0+i*20,av=a0+i*200,ky=145-(kv-s.kt)*2.1,ay=145-(av-s.alt)*.21;if(kv>=0&&ky>48&&ky<240)b+=t(149,ky,kv,{s:13});if(av>=0&&ay>48&&ay<240)b+=t(455,ay,av,{s:13})}
 b+=`<rect x="112" y="126" width="72" height="30" fill="#000" stroke="${C}" stroke-width="1.5"/>`+t(148,148,s.kt,{s:19,w:700})+`<rect x="412" y="126" width="84" height="30" fill="#000" stroke="${C}" stroke-width="1.5"/>`+t(454,148,s.alt,{s:18,w:700});
 b+=`<rect x="196" y="4" width="208" height="22" rx="4" fill="#000b"/>`+t(300,20,s.mode+(s.hold?'   CWS':'')+(s.yd?'   YD':''),{s:12,c:Gr,w:700})+t(508,145,(s.vs>0?'+':'')+s.vs,{s:11,a:'end'})+t(149,262,'M .'+String(Math.round(s.mach*100)).padStart(2,'0'),{s:11});
 if(s.warn)b+=`<rect x="236" y="186" width="128" height="26" rx="4" fill="#a31515"/>`+t(300,204,'STALL',{s:15,w:700});
 b+=`<circle cx="300" cy="430" r="160" fill="#0009" stroke="${C}" stroke-width="1.5"/>`;for(let a=-30;a<=30;a+=10){const r=(a-(s.hdg%10))*D-Math.PI/2;b+=`<path d="M${300+160*Math.cos(r)} ${430+160*Math.sin(r)}L${300+150*Math.cos(r)} ${430+150*Math.sin(r)}" stroke="${C}" stroke-width="1.5"/>`}
 return b+`<rect x="274" y="246" width="52" height="22" fill="#000" stroke="${Mg}"/>`+t(300,262,pad3(s.hdg)+'°',{s:13,c:Mg})}
// static top-down map of the world in metres (X along the runway, Y towards the sea); only its transform changes in flight
function worldMap(){let c='';for(let x=-26000;x<=26000;x+=250)c+=`${x} ${shore(x).toFixed(0)} `;const ns='vector-effect="non-scaling-stroke"';
 let b=`<rect x="-40000" y="-40000" width="80000" height="80000" fill="#1d63b4"/><path d="M-26000 -40000L${c}L26000 -40000Z" fill="#3f7d3a"/><path d="M${c}" stroke="#e9dcae" stroke-width="4" fill="none" ${ns}/>`;
 for(const[x,y,w,h]of[[-700,-1380,3000,1000],[-2500,330,1400,230],[1700,300,1000,220]])b+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#c9987f" opacity=".55"/>`;
 return b+`<rect x="-470" y="-165" width="340" height="110" fill="#55585c"/><path d="M-1500 0H1500" stroke="#fff" stroke-width="5" ${ns}/><path d="M-1500 0H1500" stroke="#30343a" stroke-width="3" ${ns}/><circle cx="-300" cy="-150" r="60" fill="#fff"/>`}
function sys(s){const dial=(cx,v,lab,on)=>{const a0=-220*D,a1=a0+260*D*v,r=32,P=a=>`${cx+r*Math.cos(a)} ${62+r*Math.sin(a)}`,c=on?Gr:'#e04545';return`<path d="M${P(a0)}A${r} ${r} 0 1 1 ${P(a0+260*D)}" stroke="#56606b" stroke-width="4" fill="none"/><path d="M${P(a0)}A${r} ${r} 0 ${v>.69?1:0} 1 ${P(a1)}" stroke="${c}" stroke-width="4" fill="none"/><path d="M${cx} 62L${cx+(r-5)*Math.cos(a1)} ${62+(r-5)*Math.sin(a1)}" stroke="#fff" stroke-width="2"/>`+t(cx,84,on?(v*100).toFixed(1):'OFF',{s:12,c})+t(cx,108,lab,{s:10,c:Dm})};
 const row=(y,l,v,c)=>t(350,y,l,{s:11,c:Dm,a:'start'})+t(510,y,v,{s:12,c:c||C,a:'end'});
 return t(428,18,'ENGINES  N1 %',{s:11,c:Dm})+dial(386,s.n1[0],'L',s.eng[0])+dial(470,s.n1[1],'R',s.eng[1])+`<path d="M344 122H514" stroke="#2c3036"/>`+row(144,'FLAPS',s.flap+'°',Gr)+row(168,'GEAR',s.gear>.98?'DOWN':s.gear<.02?'UP':'MOVING',s.gear>.98?Gr:s.gear<.02?C:Am)+row(192,'SPOILERS',s.splr?'EXT':'RET',s.splr?Am:Gr)+row(216,'FUEL',s.fuel.toLocaleString('en')+' KG')+row(240,'YAW DAMPER',s.yd?'ON':'OFF',s.yd?Gr:Am)+row(264,'PITCH HOLD',s.hold?'ON':'OFF',s.hold?Gr:Am)+row(288,'WIND',s.wind)
  +`<rect x="0" y="0" width="336" height="22" fill="#000a"/>`+t(8,16,'GS '+s.gs+'   TRK '+pad3(s.hdg)+'°',{s:12,a:'start'})+t(328,16,'RW09  '+s.dist.toFixed(1)+' NM',{s:12,c:Mg,a:'end'})+t(328,292,'2.5 NM',{s:11,a:'end'})}
function hud(s){const m={f:'DejaVu Sans Mono,Consolas,monospace',c:G},py=a=>-F*Math.tan((a-s.pitch)*D);let b=`<g transform="rotate(${-s.roll})">`;
 const lo=Math.floor((s.pitch-14)/5)*5,hi=lo+35;for(let a=lo;a<=hi;a+=5){const y=py(a);if(a==0)b+=`<path d="M-170 ${y}H-40M40 ${y}H170" stroke="${G}" stroke-width="2.5"/>`;else if(Math.abs(a)<=90){const k=a>0?9:-9;b+=`<path d="M-104 ${y+k}V${y}H-40M40 ${y}H104V${y+k}" stroke="${G}" stroke-width="2.2" fill="none" ${a<0?'stroke-dasharray="13 8"':''}/>`+t(-122,y+6,Math.abs(a),{...m,s:17})+t(122,y+6,Math.abs(a),{...m,s:17})}}
 b+='</g>';const rx=s.fpx*F,ry=s.fpy*F,fx=Math.max(-200,Math.min(200,rx)),fy=Math.max(-170,Math.min(170,ry)),lim=fx!=rx||fy!=ry?'stroke-dasharray="5 4"':''; // dashed when the true flight path is outside the glass
 b+=`<circle cx="${fx}" cy="${fy}" r="10" stroke="${G}" stroke-width="2.5" fill="none" ${lim}/><path d="M${fx-34} ${fy}H${fx-10}M${fx+10} ${fy}H${fx+34}M${fx} ${fy-10}V${fy-22}" stroke="${G}" stroke-width="2.5"/><path d="M-18 0l18 -12l18 12" stroke="${G}" stroke-width="2" fill="none"/>`;
 b+=`<rect x="-234" y="-112" width="76" height="36" fill="none" stroke="${G}" stroke-width="2"/>`+t(-196,-85,s.kt,{...m,s:25})+`<rect x="146" y="-112" width="90" height="36" fill="none" stroke="${G}" stroke-width="2"/>`+t(191,-85,s.alt,{...m,s:25});
 b+=t(-234,-52,'α '+s.aoa.toFixed(1),{...m,s:16,a:'start'})+t(-234,-30,'G '+s.g.toFixed(1),{...m,s:16,a:'start'})+t(-234,-8,'M .'+String(Math.round(s.mach*100)).padStart(2,'0'),{...m,s:16,a:'start'})+t(236,-52,(s.vs>0?'+':'')+s.vs,{...m,s:16,a:'end'})+t(236,-30,'R '+s.ralt,{...m,s:16,a:'end'});
 const h0=Math.round(s.hdg/5)*5;for(let i=-4;i<=4;i++){const hv=h0+i*5,x=(hv-s.hdg)*9;if(Math.abs(x)>190)continue;b+=`<path d="M${x} -158v${hv%10?6:11}" stroke="${G}" stroke-width="2"/>`+(hv%10?'':t(x,-164,String(Math.round(((hv+360)%360)/10)).padStart(2,'0'),{...m,s:16}))}
 return b+`<path d="M0 -142l-7 11h14z" fill="${G}"/>`+t(0,146,s.mode,{...m,s:16})+(s.warn?t(0,120,'STALL',{...m,s:24,w:700,c:'#ff5b5b'}):'')}
export class Cockpit{
 constructor(){const e=this.el=document.createElement('div');e.id='cp';e.style.cssText='position:fixed;inset:0;pointer-events:none;display:none';document.body.insertBefore(e,document.getElementById('hud'));
  const scr=(id,x,y,w,h)=>`<rect x="${x-9}" y="${y-9}" width="${w+18}" height="${h+18}" rx="9" fill="#090a0c" stroke="#2c3036" stroke-width="2"/><svg id="${id}" x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 520 300" preserveAspectRatio="none"></svg><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#cpGlare)"/>`;
  const tc=x=>{let b=`<rect x="${x}" y="1004" width="118" height="90" rx="8" fill="#0c0e11" stroke="#30353c" stroke-width="2"/>`;for(let i=0;i<4;i++)for(let j=0;j<3;j++)b+=`<rect x="${x+9+i*26}" y="${1014+j*23}" width="22" height="18" rx="3" fill="${['#1f6fd0','#18a7c9','#2456a8','#1b8a6b'][(i+j)%4]}"/>`;return b};
  const yoke=m=>`<g transform="${m?'translate(1920 0) scale(-1 1)':''}"><path d="M-20 1100Q10 1010 80 990Q150 975 170 1020Q178 1050 150 1100" fill="#3b4047" stroke="#565c64" stroke-width="3"/><circle cx="96" cy="1022" r="9" fill="#15171a"/></g>`;
  const win=m=>`M${m(64)} 660L${m(36)} 352Q${m(52)} 300 ${m(140)} 284Q${m(520)} 212 ${m(852)} 226Q${m(878)} 228 ${m(882)} 256L${m(918)} 660Z`,L=x=>x,R=x=>1920-x;
  const dots=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="url(#cpGrille)" stroke="#cfcdc7" stroke-width="2"/>`,gx=EYE.x,gy=EYE.y;
  e.innerHTML=`<svg viewBox="0 0 1920 1080" width="100%" height="100%" preserveAspectRatio="none" style="position:absolute;inset:0;direction:ltr">
 <defs><linearGradient id="cpSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f6fd6"/><stop offset="1" stop-color="#78b8f5"/></linearGradient><linearGradient id="cpGnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f7f3c"/><stop offset="1" stop-color="#4c4a26"/></linearGradient>
 <linearGradient id="cpHl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8d6d0"/><stop offset=".45" stop-color="#f1efea"/><stop offset="1" stop-color="#c9c6bf"/></linearGradient>
 <linearGradient id="cpPost" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#bfbcb5"/><stop offset=".35" stop-color="#f3f1ec"/><stop offset="1" stop-color="#aeaba4"/></linearGradient>
 <linearGradient id="cpGsh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2e33"/><stop offset=".5" stop-color="#17191c"/><stop offset="1" stop-color="#0e0f11"/></linearGradient>
 <linearGradient id="cpGlare" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></linearGradient>
 <pattern id="cpGrille" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#e4e2dc"/><circle cx="4.5" cy="4.5" r="1.7" fill="#a9a69f"/></pattern>
 <clipPath id="cpHc"><rect x="${gx-244}" y="${gy-190}" width="488" height="372" rx="22"/></clipPath><clipPath id="cpMc"><rect width="336" height="300"/></clipPath></defs>
 <g id="cpHudG" style="display:none"><path d="M${gx-262} ${gy+186}L${gx-250} ${gy-196}Q${gx} ${gy-214} ${gx+250} ${gy-196}L${gx+262} ${gy+186}" fill="none" stroke="#3a4048" stroke-width="10" stroke-linejoin="round"/><path d="M${gx-150} ${gy-204}L${gx-120} 150M${gx+150} ${gy-204}L${gx+120} 150" stroke="#3a4048" stroke-width="12"/>
  <rect x="${gx-244}" y="${gy-190}" width="488" height="372" rx="22" fill="#9dffb0" opacity=".05"/><g clip-path="url(#cpHc)"><g id="cpHud"></g></g></g>
 <path fill-rule="evenodd" d="M0 0H1920V700H0Z ${win(L)} ${win(R)}" fill="url(#cpHl)"/>
 <path d="${win(L)}" fill="none" stroke="#9f9c95" stroke-width="5"/><path d="${win(R)}" fill="none" stroke="#9f9c95" stroke-width="5"/>
 <path d="M852 226Q878 228 882 256L918 660H1002L1038 256Q1042 228 1068 226Q960 150 852 226Z" fill="url(#cpPost)"/>
 ${dots(170,40,470,150)}${dots(1280,40,470,150)}
 <g transform="rotate(-4 860 60)"><rect x="700" y="-20" width="330" height="150" rx="16" fill="#23262a"/>${[30,48,66,84,102].map((y,i)=>`<rect x="${740+i*4}" y="${y}" width="${230-i*18}" height="6" rx="3" fill="#8f949b"/>`).join('')}</g>
 ${[[800,196],[1120,196]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="44" fill="#d9d6cf" stroke="#aeaba4" stroke-width="3"/><circle cx="${x}" cy="${y}" r="30" fill="#3a3d42"/><circle cx="${x+5}" cy="${y+4}" r="15" fill="#15171a"/>`).join('')}
 <path d="M0 660Q960 548 1920 660V740H0Z" fill="url(#cpGsh)"/><path d="M0 660Q960 548 1920 660" stroke="#4a4f57" stroke-width="3" fill="none"/>
 <rect x="0" y="700" width="1920" height="380" fill="#131517"/>
 <rect x="740" y="640" width="440" height="42" rx="8" fill="#0b0c0e" stroke="#30353c" stroke-width="2"/>${[0,1,2,3,4,5,6,7].map(i=>`<rect x="${756+i*52}" y="650" width="40" height="22" rx="4" fill="#1b1e22" stroke="#474d55"/>`).join('')}
 ${scr('cpL',84,716,496,272)}${scr('cpM',712,716,496,272)}${scr('cpR',1340,716,496,272)}
 <rect x="606" y="760" width="80" height="96" rx="8" fill="#090a0c" stroke="#2c3036" stroke-width="2"/><svg x="614" y="768" width="64" height="80" viewBox="-32 -40 64 80"><g id="cpSb"><rect x="-200" y="-400" width="400" height="400" fill="#2e86e0"/><rect x="-200" y="0" width="400" height="400" fill="#6b5a2a"/></g><path d="M-20 0h40" stroke="#ffe14a" stroke-width="3"/></svg>
 <rect x="1250" y="752" width="46" height="120" rx="8" fill="#090a0c" stroke="#2c3036" stroke-width="2"/><rect id="cpGear" x="1262" y="820" width="22" height="40" rx="6" fill="#d9dde0"/>
 ${tc(832)}${tc(970)}${yoke(0)}${yoke(1)}</svg>`;
  const q=i=>e.querySelector('#'+i);this.L=q('cpL');this.M=q('cpM');this.R=q('cpR');this.hud=q('cpHud');this.hudG=q('cpHudG');this.sb=q('cpSb');this.gear=q('cpGear');
  this.M.innerHTML=`<rect width="520" height="300" fill="#04070b"/><g clip-path="url(#cpMc)"><g id="cpMap">${worldMap()}</g><circle cx="150" cy="236" r="85" fill="none" stroke="#fff8" stroke-dasharray="5 6"/><path d="M150 224l-10 24l10 -6l10 6z" fill="#fff" stroke="#000"/></g><path d="M336 0V300" stroke="#2c3036" stroke-width="3"/><g id="cpSys"></g>`;
  this.map=q('cpMap');this.sys=q('cpSys');this.on=false;this.tick=0}
 show(on){if(on!==this.on){this.on=on;this.el.style.display=on?'block':'none'}}
 // s: flight state (see game.js); hudOn: draw the head-up display; dt: frame time
 update(s,hudOn,dt){this.hudG.style.display=hudOn?'':'none';
  if(hudOn){const sx=1920*innerHeight/(1080*innerWidth);this.hud.setAttribute('transform',`translate(${EYE.x} ${EYE.y}) scale(${sx} 1)`);this.hud.innerHTML=hud(s)}
  this.tick-=dt;if(this.tick>0)return;this.tick=.08;const p=pfd(s);this.L.innerHTML=p;this.R.innerHTML=p;this.sys.innerHTML=sys(s);
  const k=85/4630;this.map.setAttribute('transform',`translate(150 236) scale(${k}) rotate(${90-s.hdg}) matrix(0 -1 1 0 0 0) translate(${-s.px} ${-s.py})`);
  this.sb.setAttribute('transform',`rotate(${-s.roll}) translate(0 ${s.pitch*2})`);this.gear.setAttribute('y',s.gearSel?820:764)}}
