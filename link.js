// Phone remote: pairs an iPhone (phone.html) with the game through a QR code. The two browsers talk directly over WebRTC (PeerJS).
const LIB=window.__libBase||'https://cdn.jsdelivr.net/npm/';
const PEER=LIB+'peerjs@1.5.5/dist/peerjs.min.js',QR=LIB+'qrcode-generator@2.0.4/dist/qrcode.mjs';
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('load'));document.head.appendChild(s)});
// Local network only: no STUN or TURN servers are used, so the browsers can only reach each other directly on the same network.
// As a second check, once connected, the route actually chosen must be a direct one between local addresses; anything else is dropped.
export const isLocalAddr=a=>/\.local$/i.test(a)||/^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a)||/^(fe[89ab]|f[cd])[0-9a-f]*:/i.test(a)||a=='::1';
export async function localOnly(pc){try{const st=await pc.getStats();let pair=null;st.forEach(r=>{if(r.type=='transport'&&r.selectedCandidatePairId)pair=st.get(r.selectedCandidatePairId)||pair});
  if(!pair)st.forEach(r=>{if(r.type=='candidate-pair'&&(r.selected||(r.nominated&&r.state=='succeeded')))pair=r});if(!pair)return true;
  for(const id of[pair.localCandidateId,pair.remoteCandidateId]){const c=st.get(id);if(!c)continue;if(c.candidateType&&c.candidateType!='host')return false;const a=c.address||c.ip||'';if(a&&!isLocalAddr(a))return false}return true}catch(e){return true}}
const LAN='אפשר לחבר רק טלפון שנמצא באותה רשת Wi-Fi כמו המחשב.';
const BLOCKED='החיבור לטלפון חסום בדף הזה. הוא עובד רק כשהמשחק מתארח באתר משלו (למשל GitHub Pages), לא בתוך Claude.';
export class PhoneLink{
 // onAction(name): one-shot actions from the phone; onStatus(text, connected): status for the UI
 constructor(onAction,onStatus){this.onAction=onAction;this.onStatus=onStatus;this.conn=null;this.peer=null;this.id='';this.s={p:0,r:0,y:0,th:null,b:false,tr:0};this.at=-9;this.v=Date.now().toString(36);this.thMoved=false;this.connected=false;this.view='';this.onView=null;this.onLook=null;this.call=null}
 // the v= part changes on every pairing so the phone always loads the newest phone.html instead of a cached copy
 url(){return new URL('phone.html',location.href).href.split(/[?#]/)[0]+'?v='+this.v+'#'+this.id}
 // creates the pairing id and returns the QR code as an SVG string
 async start(){if(!this.id)this.id='bizjet-'+Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>(b%36).toString(36)).join('');
  const qr=(await import(QR)).default,c=qr(0,'M');c.addData(this.url());c.make();const svg=c.createSvgTag({cellSize:6,margin:3,scalable:true});
  if(!this.peer)this.listen();return svg}
 async listen(){try{if(!window.RTCPeerConnection)throw new Error('rtc');if(!window.Peer)await script(PEER);this.onStatus('מתחבר לשירות הצימוד…',false);
   const p=this.peer=new window.Peer(this.id,{config:{iceServers:[]}});p.on('open',()=>this.onStatus('מוכן. סרוק את הקוד באייפון שמחובר לאותה רשת Wi-Fi.',false));
   p.on('connection',c=>{this.conn=c;c.on('open',async()=>{if(!(await localOnly(c.peerConnection))){try{c.close()}catch(e){}this.conn=null;this.onStatus(LAN,false);return}this.connected=true;this.onStatus('האייפון מחובר',true)});c.on('data',d=>this.data(d));c.on('close',()=>{this.connected=false;this.conn=null;this.view='';this.stopVideo();if(this.onView)this.onView('');this.onStatus('האייפון התנתק. סרוק שוב כדי לחבר.',false)})});
   p.on('disconnected',()=>{try{p.reconnect()}catch(e){}});p.on('error',e=>{if(!this.connected)this.onStatus(e.type=='unavailable-id'?'הקוד כבר בשימוש. רענן את הדף.':window.top!==window.self?BLOCKED:'אין חיבור לשירות הצימוד. בדוק את החיבור לאינטרנט.',false)})}
  catch(e){this.peer=null;this.onStatus(BLOCKED,false)}}
 data(d){if(!d||typeof d!='object')return;if(d.a){this.onAction(String(d.a));return}if(d.v){this.view=String(d.v);if(this.onView)this.onView(this.view);return}if(Array.isArray(d.ld)&&this.onLook)this.onLook(+d.ld[0]||0,+d.ld[1]||0);const n=v=>Math.max(-1,Math.min(1,+v||0)),s=this.s;s.p=n(d.p);s.r=n(d.r);s.y=n(d.y);s.b=!!d.b;s.tr=Math.sign(+d.tr||0);
  if(d.th!=null){const th=Math.max(0,Math.min(1,+d.th||0));if(s.th!=null&&Math.abs(th-s.th)>.004)this.thMoved=true;s.th=th}this.at=performance.now()/1000}
 // current phone inputs, or null when no fresh data
 get(){return this.connected&&performance.now()/1000-this.at<.6?this.s:null}
 // sends a live picture (a canvas stream) to the phone as a one-way video call
 startVideo(stream){if(this.call||!this.conn||!this.peer)return;try{this.call=this.peer.call(this.conn.peer,stream)}catch(e){this.call=null}}
 stopVideo(){if(this.call){try{this.call.close()}catch(e){}this.call=null}}
 send(o){if(this.connected&&this.conn)try{this.conn.send(o)}catch(e){}}}
