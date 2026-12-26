// Game loop, input (keyboard + USB joystick), camera, HUD and sound. Physics: physics.js. Aircraft model: jet.js. Scenery: world.js.
import * as T from 'three';
import {Jet,D2R,KT,FT,hill} from './physics.js';
import {buildJet} from './jet.js';
import {buildWorld} from './world.js';
import {Cockpit,EYE} from './cockpit.js';
import {PhoneLink} from './link.js';
const $=id=>document.getElementById(id);
const r=new T.WebGLRenderer({antialias:true,logarithmicDepthBuffer:true,preserveDrawingBuffer:!!window.__manual});document.body.prepend(r.domElement);
r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.92;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
const sc=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.5,70000),world=buildWorld(sc,r);
// Graphics quality adapts to frame time; the physics always runs at 400 Hz regardless.
let pr=Math.min(devicePixelRatio,2),prMax=pr;
const size=()=>{r.setPixelRatio(pr);r.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};addEventListener('resize',size);size();
const jet=new Jet(),model=buildJet(),holder=new T.Group();model.group.position.set(-jet.CGX,-jet.CGY,0);holder.add(model.group);sc.add(holder);jet.obstacles=world.obstacles;
// ---------- control bindings ----------
const ACT={pitchDown:'אף למטה',pitchUp:'אף למעלה',rollL:'גלגול שמאלה',rollR:'גלגול ימינה',yawL:'הגה כיוון שמאלה',yawR:'הגה כיוון ימינה',thrUp:'הגברת מנוע',thrDn:'הורדת מנוע',flapDn:'הורדת מדפים',flapUp:'קיפול מדפים',gear:'כן נסע',brake:'בלמים וספוילרים',eng1:'כיבוי מנוע שמאל',eng2:'כיבוי מנוע ימין',trimUp:'קיזוז אף למעלה',trimDn:'קיזוז אף למטה',cam:'מצלמה',wind:'רוח',pause:'השהיה',restart:'התחלה מחדש',approach:'תרגול נחיתה',yd:'מרסן סבסוב',hold:'ייצוב עלרוד',mute:'קול',hud:'תצוגה עילית (HUD)',help:'הסתרת העזרה',settings:'הגדרות שליטה'};
const AX={roll:'גלגול',pitch:'עלרוד',yaw:'הגה כיוון',thr:'מצערת'},JB=['brake','flapDn','flapUp','gear','cam','hold','restart','approach'];
const DEF=()=>({keys:{pitchDown:'KeyW',pitchUp:'KeyS',rollL:'KeyA',rollR:'KeyD',yawL:'KeyQ',yawR:'KeyE',thrUp:'ArrowUp',thrDn:'ArrowDown',flapDn:'KeyF',flapUp:'KeyV',gear:'KeyG',brake:'KeyB',eng1:'Digit1',eng2:'Digit2',trimUp:'PageUp',trimDn:'PageDown',cam:'KeyC',wind:'KeyI',pause:'KeyP',restart:'KeyR',approach:'KeyO',yd:'KeyY',hold:'KeyT',mute:'KeyM',hud:'KeyU',help:'KeyH',settings:'KeyK'},
 axes:{roll:{i:0,inv:false},pitch:{i:1,inv:false},yaw:{i:5,inv:false},thr:{i:6,inv:true}},btn:{brake:0,cam:1,flapDn:2,gear:3,flapUp:4,hold:-1,restart:-1,approach:-1},padId:'',hud:true});
let cfg=DEF();try{const s=JSON.parse(localStorage.getItem('bizjet-controls-v1'));if(s){Object.assign(cfg.keys,s.keys);Object.assign(cfg.axes,s.axes);Object.assign(cfg.btn,s.btn);cfg.padId=s.padId||'';if(s.hud!=null)cfg.hud=s.hud}}catch(e){}
const save=()=>{try{localStorage.setItem('bizjet-controls-v1',JSON.stringify(cfg))}catch(e){}};
const keyName=c=>!c?'—':({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'רווח',PageUp:'PgUp',PageDown:'PgDn',Enter:'Enter',ShiftLeft:'Shift',ShiftRight:'Shift',ControlLeft:'Ctrl',Comma:',',Period:'.',Minus:'-',Equal:'='})[c]||c.replace(/^(Key|Digit)/,'').replace(/^Numpad/,'Num ');
// ---------- state ----------
const held={};let camMode=0,paused=false,running=false,menu=false,windMode=0,help=true,muted=false,cap=null;
const WINDS=[{w:[0,0,0],t:0,n:'רוח: שקט'},{w:[-2,6,0],t:.7,n:'רוח צד 12 קשר מצפון, מערבולות קלות'},{w:[-3,10,0],t:1.6,n:'רוח צד 20 קשר מצפון, מערבולות'}];
let msgT=0,msgP=0;const say=(t,sec=4,warn=false,pr=1)=>{if(pr<msgP&&msgT>0)return;const m=$('msg');m.textContent=t;m.className=warn?'w':'';m.style.display='block';msgT=sec;msgP=pr};
const orb={y:.35,p:.1,d:40};let st={air:false,told160:false,landed:false,stall:0};
function restart(air){if(air){jet.reset({fuel:9000,v:1});jet.flapSel=2;jet.flap=39;jet.trim(135*KT,800*FT,-3*D2R);jet.pos[0]=-1300-800*FT/Math.tan(3*D2R);say('תרגול נחיתה: 135 קשר, מדפים 39°, המסלול לפניך',6)}else{jet.reset();say('מוכן להמראה. הגבר מנוע ('+keyName(cfg.keys.thrUp)+')',8)}
 jet.wind=WINDS[windMode].w.slice();jet.turb=WINDS[windMode].t;camDir.set(1,0,0);orb.y=.35;orb.p=.1;padLever=false;st={air:false,told160:false,landed:false,stall:0}}
// one-shot actions, shared by keyboard and joystick buttons
function act(a){
 if(a=='settings'){openCfg(!menu);return}if(!running||menu)return;
 if(a=='flapDn')jet.flapSel=Math.min(2,jet.flapSel+1);if(a=='flapUp')jet.flapSel=Math.max(0,jet.flapSel-1);
 if(a=='gear'){if(jet.wow&&jet.gearSel)say('אי אפשר לקפל כן נסע על הקרקע',3);else jet.gearSel=1-jet.gearSel}
 if(a=='eng1'||a=='eng2'){const i=a=='eng1'?0:1;jet.engOn[i]=!jet.engOn[i];say((i?'מנוע ימין ':'מנוע שמאל ')+(jet.engOn[i]?'הופעל':'כבוי'),4,!jet.engOn[i],2)}
 if(a=='yd'){jet.yd=!jet.yd;say('מרסן סבסוב '+(jet.yd?'פועל':'כבוי'),3)}
 if(a=='hold'){jet.autotrim=!jet.autotrim;say('ייצוב עלרוד '+(jet.autotrim?'פועל: המטוס שומר זווית אף כשמשחררים את ההגה':'כבוי. קיזוז ידני: '+keyName(cfg.keys.trimUp)+' / '+keyName(cfg.keys.trimDn)),5)}
 if(a=='cam'){camMode=(camMode+1)%3;say(['מצלמת מרדף','מבט מתא הטייס','מבט מהמגדל'][camMode],2)}
 if(a=='wind'){windMode=(windMode+1)%3;jet.wind=WINDS[windMode].w.slice();jet.turb=WINDS[windMode].t;say(WINDS[windMode].n,4)}
 if(a=='pause'){paused=!paused;if(paused)say('מושהה. '+keyName(cfg.keys.pause)+' להמשך',1e9,false,5);else{msgT=0;msgP=0;$('msg').style.display='none'}}
 if(a=='hud'){cfg.hud=!cfg.hud;save();say('תצוגה עילית '+(cfg.hud?'פועלת':'כבויה')+(camMode==1?'':' (נראית במבט מתא הטייס)'),3)}
 if(a=='restart')restart(false);if(a=='approach')restart(true);if(a=='help'){help=!help;$('help').style.display=help?'':'none'}if(a=='mute'){muted=!muted;say(muted?'קול כבוי':'קול פועל',2)}}
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const c=e.code;if(/^(Arrow|Space|Page)/.test(c))e.preventDefault();if(e.repeat)return;
 if(cap){if(cap.type=='key'&&c!='Escape'){for(const k in cfg.keys)if(cfg.keys[k]==c)cfg.keys[k]='';cfg.keys[cap.name]=c;save()}cap=null;drawCfg();drawHelp();return}
 if(!running){if(c=='Enter')$('go').click();return}if(c=='Escape'&&menu){openCfg(false);return}if(c=='Escape'&&linkOpen){openLink(false);return}
 for(const a in cfg.keys)if(cfg.keys[a]==c){held[a]=true;if(a=='thrUp'||a=='thrDn')padLever=false;act(a)}});
addEventListener('keyup',e=>{for(const a in cfg.keys)if(cfg.keys[a]==e.code)held[a]=false});addEventListener('blur',()=>{for(const k in held)held[k]=false});
let drag=null;const cv=r.domElement;
cv.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(!drag)return;orb.y-=(e.clientX-drag[0])*.006;orb.p=Math.max(-1.2,Math.min(1.3,orb.p+(e.clientY-drag[1])*.005));drag=[e.clientX,e.clientY]});
cv.addEventListener('pointerup',()=>drag=null);cv.addEventListener('dblclick',()=>{orb.y=.35;orb.p=.1});
addEventListener('wheel',e=>{if(!menu)orb.d=Math.max(18,Math.min(160,orb.d*(1+Math.sign(e.deltaY)*.1)))},{passive:true});
// ---------- joystick (Gamepad API) ----------
let padErr=false,padBtn=[],padLever=false,lastThr=null,padAx=[0,0,0];
function getPad(){if(padErr||!navigator.getGamepads)return null;try{const ps=navigator.getGamepads();let best=null;for(const p of ps)if(p&&p.connected&&(!best||p.axes.length>best.axes.length))best=p;return best}catch(e){padErr=true;return null}}
function padDefaults(p){const n=p.axes.length;cfg.padId=p.id;if(p.mapping=='standard'){cfg.axes={roll:{i:0,inv:false},pitch:{i:1,inv:false},yaw:{i:2,inv:false},thr:{i:-1,inv:true}};cfg.btn={brake:0,cam:3,flapDn:13,gear:2,flapUp:12,hold:-1,restart:-1,approach:-1}}
 else{cfg.axes={roll:{i:0,inv:false},pitch:{i:1,inv:false},yaw:{i:n>5?5:n>2?2:-1,inv:false},thr:{i:n>6?6:n>3?3:-1,inv:true}};cfg.btn={brake:0,cam:1,flapDn:2,gear:3,flapUp:4,hold:-1,restart:-1,approach:-1}}save()}
const axv=(p,a)=>{const b=cfg.axes[a];if(!p||b.i<0||b.i>=p.axes.length)return null;const v=p.axes[b.i];return b.inv?-v:v},dz=v=>{const a=Math.abs(v);return a<.06?0:Math.sign(v)*(a-.06)/.94},expo=v=>v*(.45+.55*Math.abs(v));
function pollPad(){const p=getPad();padAx=[0,0,0];if(!p)return null;if(cfg.padId!==p.id)padDefaults(p);
 if(cap&&cap.type=='axis'){if(!cap.base)cap.base=[...p.axes];p.axes.forEach((v,i)=>{if(cap&&Math.abs(v-cap.base[i])>.55){cfg.axes[cap.name].i=i;save();cap=null;drawCfg()}})}
 p.buttons.forEach((b,i)=>{const on=b.pressed,was=padBtn[i];padBtn[i]=on;if(on&&!was){if(cap&&cap.type=='btn'){for(const k in cfg.btn)if(cfg.btn[k]==i)cfg.btn[k]=-1;cfg.btn[cap.name]=i;save();cap=null;drawCfg();return}
   if(!running&&!menu){$('go').click();return}for(const a in cfg.btn)if(cfg.btn[a]==i&&a!='brake')act(a)}});
 const pv=axv(p,'pitch'),rv=axv(p,'roll'),yv=axv(p,'yaw'),tv=axv(p,'thr');padAx=[pv==null?0:expo(dz(pv)),rv==null?0:expo(dz(rv)),yv==null?0:expo(dz(yv))];
 if(tv!=null){if(lastThr!=null&&Math.abs(tv-lastThr)>.015)padLever=true;lastThr=tv}return{p,lever:tv==null?null:(tv+1)/2,brake:cfg.btn.brake>=0&&p.buttons[cfg.btn.brake]?.pressed}}
function input(){const g=pollPad(),ph=link.get(),k=(a,b)=>(held[a]?1:0)-(held[b]?1:0),kp=k('pitchUp','pitchDown'),kr=k('rollR','rollL'),ky=k('yawR','yawL');
 const ax=[padAx[0]||(ph?ph.p:0),padAx[1]||(ph?ph.r:0),padAx[2]||(ph?ph.y:0)]; // analog sources: joystick first, then the phone
 const o={pitch:kp||ax[0],roll:kr||ax[1],yaw:ky||ax[2],thr:k('thrUp','thrDn'),brake:held.brake||(g&&g.brake)||(ph&&ph.b),trim:k('trimDn','trimUp'),analog:[!kp&&ax[0]!=0,!kr&&ax[1]!=0,!ky&&ax[2]!=0]};
 if(o.thr)link.thMoved=false;if(g&&padLever&&g.lever!=null)o.lever=g.lever;else if(ph&&link.thMoved&&ph.th!=null)o.lever=ph.th;return o}
// ---------- phone remote ----------
const link=new PhoneLink(a=>{if(['flapDn','flapUp','gear','cam','hold','restart','approach'].includes(a))act(a)},(t,on)=>{$('linkSt').textContent=t;$('linkSt').className=on?'ok':'';$('linkBtn').className=on?'ok':'';if(on){say('האייפון מחובר כשלט',4);setTimeout(()=>openLink(false),1200)}else if(running&&!linkOpen)say(t,4)});
let linkOpen=false,teleT=0;
async function openLink(on){linkOpen=on;$('link').style.display=on?'flex':'none';if(!on)return;$('linkUrl').textContent='';try{$('linkQr').innerHTML=await link.start();$('linkUrl').textContent=link.url()}catch(e){$('linkSt').textContent='לא ניתן לטעון את רכיב הקוד. בדוק את החיבור לאינטרנט.'}}
$('linkBtn').addEventListener('click',()=>{openLink(true);$('linkBtn').blur()});$('linkClose').addEventListener('click',()=>openLink(false));
// ---------- settings panel ----------
function openCfg(on){menu=on;cap=null;$('cfg').style.display=on?'flex':'none';if(on)drawCfg()}
function drawCfg(){const p=getPad(),B=(t,cls,d)=>`<button class="${cls||''}" data-a="${d}">${t}</button>`;
 let h=`<h2>שליטה וג׳ויסטיק</h2><h3>תא הטייס</h3><div class="row"><span>תצוגה עילית (HUD)</span>${B(cfg.hud?'פועלת':'כבויה',cfg.hud?'on':'','hud')}<span style="flex:1;opacity:.8">מופיעה במבט מתא הטייס (${keyName(cfg.keys.cam)})</span></div><h3>ג׳ויסטיק</h3><div id="padst"></div><h3>צירי ג׳ויסטיק</h3>`;
 for(const a in AX){const b=cfg.axes[a],c=cap&&cap.type=='axis'&&cap.name==a;h+=`<div class="row"><span>${AX[a]}</span>${B(c?'הזז את הציר…':b.i<0?'לא מוקצה':'ציר '+b.i,c?'on':'','axis:'+a)}<label><input type="checkbox" data-inv="${a}" ${b.inv?'checked':''}>הפוך</label><div class="meter"><i id="m_${a}"></i></div>${B('נקה','','axclr:'+a)}</div>`}
 h+=`<h3>כפתורי ג׳ויסטיק</h3><div class="grid">`;for(const a of JB){const c=cap&&cap.type=='btn'&&cap.name==a;h+=`<div class="row"><span>${ACT[a]}</span>${B(c?'לחץ כפתור…':cfg.btn[a]<0?'—':'כפתור '+(cfg.btn[a]+1),c?'on':'','btn:'+a)}</div>`}
 h+=`</div><h3>מקלדת</h3><div class="grid">`;for(const a in ACT){const c=cap&&cap.type=='key'&&cap.name==a;h+=`<div class="row"><span>${ACT[a]}</span>${B(c?'לחץ מקש…':keyName(cfg.keys[a]),c?'on':'','key:'+a)}</div>`}
 h+=`</div><div class="foot"><button data-a="close" class="on">סגור וחזור לטיסה</button><button data-a="reset">איפוס לברירת מחדל</button></div>`;$('cfgBox').innerHTML=h;padStatus(p)}
function padStatus(p){const e=$('padst');if(!e)return;e.textContent=padErr?'הדפדפן חוסם גישה לג׳ויסטיק בתצוגה הזאת.':p?'מחובר: '+p.id.replace(/\s*\(.*\)/,'')+' · '+p.axes.length+' צירים, '+p.buttons.length+' כפתורים':'לא זוהה ג׳ויסטיק. חבר אותו ב־USB ולחץ על אחד הכפתורים שלו.';
 for(const a in AX){const m=$('m_'+a),v=axv(p,a);if(m)m.style.left=(50+50*(v||0))+'%'}}
$('cfgBox').addEventListener('click',e=>{const d=e.target.dataset.a;if(!d)return;const[t,n]=d.split(':');
 if(t=='close'){openCfg(false);return}if(t=='hud'){cfg.hud=!cfg.hud;save()}if(t=='reset'){const hd=cfg.hud;cfg=DEF();cfg.hud=hd;const p=getPad();if(p)padDefaults(p);save();drawHelp()}
 if(t=='axclr'){cfg.axes[n].i=-1;save()}if(t=='axis'||t=='btn'||t=='key')cap=cap&&cap.name==n&&cap.type==t?null:{type:t,name:n};drawCfg()});
$('cfgBox').addEventListener('change',e=>{const a=e.target.dataset.inv;if(a){cfg.axes[a].inv=e.target.checked;save()}});
$('cfgBtn').addEventListener('click',()=>{openCfg(true);$('cfgBtn').blur()});
addEventListener('gamepadconnected',e=>{say('ג׳ויסטיק מחובר: '+e.gamepad.id.replace(/\s*\(.*\)/,''),4);if(menu)drawCfg()});addEventListener('gamepaddisconnected',()=>{say('הג׳ויסטיק נותק',3);padLever=false;if(menu)drawCfg()});
function drawHelp(){const K=a=>`<span class="k">${keyName(cfg.keys[a])}</span>`,L=(...p)=>p.join(' &nbsp;')+'<br>';
 $('help').innerHTML=L(K('pitchDown')+' אף למטה',K('pitchUp')+' אף למעלה')+L(K('rollL')+K('rollR')+' גלגול',K('yawL')+K('yawR')+' הגה כיוון')+L(K('thrUp')+K('thrDn')+' כוח מנוע')+L(K('flapDn')+' מדפים',K('flapUp')+' קיפול מדפים')+L(K('gear')+' כן נסע',K('brake')+' בלמים וספוילרים')+L(K('eng1')+K('eng2')+' כיבוי מנוע שמאל / ימין')+L(K('cam')+' מצלמה',K('wind')+' רוח',K('pause')+' השהיה')+L(K('restart')+' התחלה מחדש',K('approach')+' תרגול נחיתה')+L(K('yd')+' מרסן סבסוב',K('hold')+' ייצוב עלרוד')+L(K('settings')+' שליטה',K('hud')+' HUD',K('mute')+' קול')+L(K('help')+' הסתרת העזרה')}
// ---------- sound ----------
const snd={ctx:null,start(){try{const c=this.ctx=new AudioContext(),buf=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const ch=(type,f,q)=>{const s=c.createBufferSource();s.buffer=buf;s.loop=true;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q||.7;const g=c.createGain();g.gain.value=0;s.connect(fl).connect(g).connect(c.destination);s.start();return{fl,g}};
  this.eng=ch('bandpass',400,.8);this.wind=ch('highpass',900);this.rum=ch('lowpass',110);this.chirpN=ch('bandpass',1800,2);
  const o=c.createOscillator();o.type='sawtooth';const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1400;const g=c.createGain();g.gain.value=0;o.connect(lp).connect(g).connect(c.destination);o.start();this.wh={o,g};
  const w=c.createOscillator();w.type='square';w.frequency.value=480;const wg=c.createGain();wg.gain.value=0;w.connect(wg).connect(c.destination);w.start();this.warn=wg}catch(e){this.ctx=null}},
 update(n1,ias,roll,warn,t){if(!this.ctx)return;const c=this.ctx.currentTime,k=muted||paused||menu?0:1,set=(p,v)=>p.setTargetAtTime(v,c,.08);
  set(this.eng.g.gain,k*(.03+.5*n1*n1));set(this.eng.fl.frequency,250+1500*n1);set(this.wh.o.frequency,90+1100*n1);set(this.wh.g.gain,k*.012*n1);
  set(this.wind.g.gain,k*Math.min(.35,(ias/170)**2*.18));set(this.rum.g.gain,k*Math.min(.6,roll/60*.5));set(this.warn.gain,k*(warn&&t%.3<.15?.05:0))},
 chirp(){if(!this.ctx||muted)return;const g=this.chirpN.g.gain,c=this.ctx.currentTime;g.cancelScheduledValues(c);g.setValueAtTime(.4,c);g.exponentialRampToValueAtTime(.001,c+.35)}};
// ---------- camera ----------
const camDir=new T.Vector3(1,0,0),V=()=>new T.Vector3(),UP=new T.Vector3(0,1,0);let shake=0;
function camera(dt,P,Q){const fwd=V().set(1,0,0).applyQuaternion(Q);cam.up.copy(UP);if(camMode!=1&&cam.view)cam.clearViewOffset();
 if(camMode==0){camDir.lerp(fwd,1-Math.exp(-dt*3)).normalize();const d=camDir.clone();d.y*=.75;d.normalize();
  d.applyAxisAngle(UP,orb.y);const sd=V().crossVectors(d,UP);if(sd.lengthSq()>1e-4)d.applyAxisAngle(sd.normalize(),-orb.p);cam.fov=50;cam.near=1;
  cam.position.copy(P).addScaledVector(d,-orb.d).addScaledVector(UP,orb.d*.2);const g=hill(cam.position.x,cam.position.z)+1.2;if(cam.position.y<g)cam.position.y=g;
  if(shake>0)cam.position.add(V().set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(shake));cam.lookAt(V().copy(P).addScaledVector(d,6))}
 else if(camMode==1){cam.fov=EYE.fov;cam.near=.3;cam.position.copy(P).add(V().set(10.4-jet.CGX,.8-jet.CGY,-.48).applyQuaternion(Q));cam.up.set(0,1,0).applyQuaternion(Q);if(shake>0)cam.position.y+=(Math.random()-.5)*shake*.3;cam.lookAt(V().copy(cam.position).add(fwd));
  cam.setViewOffset(innerWidth,innerHeight,(960-EYE.x)/1920*innerWidth,(540-EYE.y)/1080*innerHeight,innerWidth,innerHeight)}
 else{cam.position.copy(world.tower);const dist=cam.position.distanceTo(P);cam.fov=Math.max(1.2,Math.min(55,2*Math.atan(34/dist)/D2R));cam.near=1;cam.lookAt(P)}
 cam.updateProjectionMatrix();holder.visible=camMode!=1;world.sky.position.copy(cam.position)}
// ---------- HUD ----------
const txt=(id,v)=>{const e=$(id);if(e.textContent!==v)e.textContent=v},H=1/400;let acc=0,clock=0;
function hud(d,dt){const kt=d.ias/KT;txt('kt',kt.toFixed(0));txt('kmh',(kt*1.852).toFixed(0));txt('alt',(Math.max(0,Math.round(d.agl-(jet.wow?2.85:2.6))/FT)).toFixed(0).replace(/\B(?=(\d{3})+$)/g,','));
 const vs=Math.round(d.vs/FT*60/10)*10||0;txt('vs',(vs>0?'+':'')+vs.toLocaleString('en'));
 $('b0').style.height=jet.lever*100+'%';txt('t0',Math.round(jet.lever*100)+'%');for(const i of[0,1]){$('b'+(i+1)).style.height=Math.max(0,jet.n1[i]*100)+'%';$('e'+(i+1)).className='bar'+(jet.engOn[i]?'':' off')}
 txt('sf',jet.flap.toFixed(0)+'°');txt('sg',jet.gear>.98?'למטה':jet.gear<.02?'למעלה':'בתנועה');txt('ss',jet.sb>.5?'פתוחים':'סגורים');txt('sn',jet.nz.toFixed(1)+' G');txt('sa',(d.V>15?d.alpha/D2R:0).toFixed(0)+'°');
 txt('sh',String(Math.round(d.hdg)%360).padStart(3,'0')+'°');txt('sk',(-jet.stab/D2R).toFixed(1));
 txt('sx',[jet.yd?'':'מרסן סבסוב כבוי',jet.autotrim?'':'ייצוב עלרוד כבוי',windMode?'רוח צד':''].filter(Boolean).join(' · '));
 const warn=!jet.wow&&d.stallMargin<2.5*D2R&&kt>40;if(warn)st.stall=.5;else st.stall-=dt;
 if(jet.crashed)say(jet.crashed+'. '+keyName(cfg.keys.restart)+' להתחלה מחדש',1e9,true,9);
 else if(st.stall>0)say(d.sepAvg<.7?'הזדקרות! הורד אף והוסף כוח':'אזהרת הזדקרות',.4,true,4);
 else if(d.M>.89)say('מהירות יתר',.4,true,3);
 if(jet.wow&&!st.told160&&kt>=160&&!st.air){st.told160=true;say('160 קשר. משוך את האף להמראה',5,false,2)}
 if(!jet.wow&&d.agl>12&&!st.air){st.air=true;st.landed=false;if(jet.gear>.9&&d.vs>1)say('באוויר. קפל כן נסע ('+keyName(cfg.keys.gear)+') ומדפים ('+keyName(cfg.keys.flapUp)+')',5)}
 for(const e of jet.events){if(e.type=='td'){snd.chirp();if(st.air){st.air=false;st.told160=true;const f=Math.round(e.fpm/10)*10,q=!e.rw?'נגעת מחוץ למסלול':f<200?'נחיתה חלקה':f<450?'נחיתה טובה':f<800?'נחיתה קשה':'נחיתה קשה מאוד';say(q+' ('+f+' ft/min). בלום עם '+keyName(cfg.keys.brake),6,f>=800,3);st.landed=true}}}jet.events.length=0;
 if(st.landed&&jet.wow&&d.gs<1){st.landed=false;st.told160=false;say('המטוס נעצר. אפשר להמריא שוב, או '+keyName(cfg.keys.restart)+' לחזרה לתחילת המסלול',8,false,3)}
 if(msgT>0){msgT-=dt;if(msgT<=0){$('msg').style.display='none';msgP=0}}
 shake=d.sepAvg<.85&&!jet.wow?(1-d.sepAvg)*.5:jet.wow&&d.gs>5&&!(Math.abs(jet.pos[1])<27&&Math.abs(jet.pos[0])<1570)?.08:0;
 snd.update((jet.n1[0]+jet.n1[1])/2,kt,jet.wow?d.gs:0,st.stall>0&&!jet.crashed,clock)}
// ---------- cockpit displays ----------
const cp=new Cockpit(),gauges=['kt','b0','alt','sf'].map(i=>$(i).closest('.p'));
function cockpitView(d,dt){const on=camMode==1;cp.show(on);for(const e of gauges)e.style.display=on?'none':'';if(!on)return;
 const kt=Math.round(d.ias/KT),vsf=d.vs/FT*60,air=!jet.wow,vb=d.vbi,mv=Math.hypot(...vb)>15&&vb[0]>5; // flight path marker uses the inertial (ground-referenced) velocity, as a real HUD does
 cp.update({pitch:d.pitch/D2R,roll:d.roll/D2R,kt,alt:Math.max(0,Math.round((d.h-2.6)/FT/10)*10),ralt:Math.max(0,Math.round((d.agl-2.6)/FT/10)*10),vs:Math.round(vsf/50)*50,hdg:d.hdg,gs:Math.round(d.gs/KT),mach:d.M,aoa:d.V>15?d.alpha/D2R:0,g:jet.nz,
  n1:jet.n1,eng:jet.engOn,flap:Math.round(jet.flap),gear:jet.gear,gearSel:jet.gearSel,splr:jet.sb>.5,fuel:Math.round(jet.fuel/10)*10,stab:(-jet.stab/D2R).toFixed(1),yd:jet.yd,hold:jet.autotrim,warn:st.stall>0&&!jet.crashed,
  wind:windMode?(windMode==1?'N 12 KT':'N 20 KT'):'CALM',dist:Math.hypot(jet.pos[0]+1500,jet.pos[1])/1852,px:jet.pos[0],py:jet.pos[1],fpx:mv?vb[1]/vb[0]:0,fpy:mv?vb[2]/vb[0]:0,
  mode:!air?(jet.lever>.5?'T/O':'GND'):jet.gear>.9&&jet.flap>15&&vsf<100?'APPR':vsf>300?'CLB':vsf<-300?'DES':'LVL'},cfg.hud,dt)}
// ---------- loop ----------
let slow=0,fast=0;
function quality(dt){if(dt<=0||dt>.5||window.__manual)return;if(dt>1/40){slow+=dt;fast=0}else if(dt<1/55){fast+=dt;slow=Math.max(0,slow-dt)}
 if(slow>1.2){slow=0;if(pr>.76){pr=Math.max(.75,pr-.25);size()}else if(world.light.castShadow){world.light.castShadow=false}}
 if(fast>8){fast=0;if(!world.light.castShadow)world.light.castShadow=true;else if(pr<prMax){pr=Math.min(prMax,pr+.25);size()}}}
function frame(dt){clock+=dt;quality(dt);const inp=input();if(running&&!paused&&!menu&&!linkOpen){acc+=Math.min(dt,.1);while(acc>=H){jet.step(inp,H);acc-=H}}if(menu)padStatus(getPad());
 const d=jet.info(),P=holder.position.set(jet.pos[0],-jet.pos[2],jet.pos[1]),q=jet.q;holder.quaternion.set(q[1],-q[3],q[2],q[0]);
 model.update({flap:jet.flap,elev:-jet.de/D2R,ail:jet.da/D2R,rud:-jet.dr/D2R,spL:jet.spL*52,spR:jet.spR*52,gear:jet.gear});
 camera(dt,P,holder.quaternion);const L=world.light,far=260+Math.min(12000,Math.max(0,d.agl+40)/world.sun.y);
 L.target.position.copy(P);L.position.copy(P).addScaledVector(world.sun,150);if(Math.abs(L.shadow.camera.far-far)>5){L.shadow.camera.far=far;L.shadow.camera.updateProjectionMatrix();L.shadow.bias=-.25/far}
 world.sea.material.uniforms.t.value=clock;teleT-=dt;if(teleT<=0){teleT=.2;link.send({kt:Math.round(d.ias/KT),alt:Math.max(0,Math.round((d.agl-2.6)/FT/10)*10),th:+jet.lever.toFixed(2)})}hud(d,dt);cockpitView(d,dt);r.render(sc,cam)}
drawHelp();restart(false);$('msg').style.display='none';msgT=0;
$('go').addEventListener('click',()=>{$('start').style.display='none';running=true;snd.start();say('מוכן להמראה. הגבר מנוע ('+keyName(cfg.keys.thrUp)+')',8)});
let last=0;document.addEventListener('visibilitychange',()=>{last=0});
if(!window.__manual)requestAnimationFrame(function loop(t){frame(last?Math.min((t-last)/1000,.1):0);last=t;requestAnimationFrame(loop)});
window.__sim={link,openLink,sc,world,jet,cam3:cam,holder,EYE,frame,keys:held,restart,set cam(v){camMode=v},orb,go:()=>$('go').click(),openCfg};
