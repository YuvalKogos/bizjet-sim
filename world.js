// Scenery: sky dome with sun, grass terrain with hills, sea, runway 09/27 (3000 x 45 m), airport buildings, houses, clouds.
import * as T from 'three';import {land,SEA,shore} from './physics.js';
export function buildWorld(sc,renderer){
 const sun=new T.Vector3().setFromSphericalCoords(1,(90-50)*Math.PI/180,.9);
 const sky=new T.Mesh(new T.SphereGeometry(50000,48,32),new T.ShaderMaterial({side:1,depthWrite:false,uniforms:{s:{value:sun}},vertexShader:`varying vec3 d;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,fragmentShader:`varying vec3 d;uniform vec3 s;
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
vec3 n=normalize(d);float h=max(n.y,0.),k=max(dot(n,s),0.);vec3 hz=vec3(.56,.79,1.0),c=mix(hz,vec3(.05,.28,.82),pow(h,.5));c=mix(c,hz,smoothstep(0.,-.02,n.y));c+=vec3(1.,.93,.78)*(pow(k,10.)*.22+pow(k,350.)*1.2+smoothstep(.99965,.99985,k)*40.);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));sky.renderOrder=-10;
 {const s=new T.Scene();s.add(sky);const gg=new T.Mesh(new T.CircleGeometry(40000,40),new T.MeshBasicMaterial({color:0x55703a}));gg.rotation.x=-Math.PI/2;gg.position.y=-40;s.add(gg);sc.environment=new T.PMREMGenerator(renderer).fromScene(s,0,1,60000).texture;sc.environmentIntensity=1}
 sc.add(sky);sc.fog=new T.FogExp2(new T.Color().setRGB(.56,.79,1.0),.00005);
 const L=new T.DirectionalLight(0xfff4e2,4.3);L.castShadow=true;L.shadow.mapSize.set(2048,2048);Object.assign(L.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:400});L.shadow.bias=-.0005;L.shadow.normalBias=.04;sc.add(L,L.target);sc.add(new T.HemisphereLight(0xcfe4ff,0x7d9455,.8));
 let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const tex=(n,f,rep)=>{const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');f(g,n);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;t.repeat.set(...rep);return t};
 const wrap=(n,x,y,d)=>{for(const a of[-n,0,n])for(const b of[-n,0,n])if(x+a>-60&&x+a<n+60&&y+b>-60&&y+b<n+60)d(x+a,y+b)};
 const NO=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}`;
 const gt=tex(1024,(g,n)=>{g.fillStyle='#55882e';g.fillRect(0,0,n,n);for(let i=0;i<26000;i++){const x=R()*n,y=R()*n,a=R()*6.3,l=6+R()*14;g.strokeStyle=`hsla(${84+R()*22},${46+R()*18}%,${26+R()*24}%,.55)`;g.lineWidth=1+R()*1.4;wrap(n,x,y,(X,Y)=>{g.beginPath();g.moveTo(X,Y);g.lineTo(X+Math.cos(a)*l,Y+Math.sin(a)*l);g.stroke()})}},[1,1]);
 {const g=new T.PlaneGeometry(40000,40000,400,400);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,land(p.getX(i),p.getZ(i)));g.computeVertexNormals();
  const m=new T.MeshStandardMaterial({map:gt,roughness:1,envMapIntensity:.5});m.onBeforeCompile=s=>{s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='varying vec3 wp;\n'+NO+'\n'+s.fragmentShader.replace('#include <map_fragment>',`vec3 c1=texture2D(map,wp.xz/5.).rgb,c2=texture2D(map,wp.zx/37.).rgb;float d=distance(wp,cameraPosition);vec3 c=mix(c1,c2,smoothstep(20.,260.,d)*.65+.15);float a=fb(wp.xz/260.),b=fb(wp.xz/38.+9.);c*=.72+.62*a;c=mix(c,c*vec3(1.28,1.1,.72),smoothstep(.42,.72,b)*.6);float st=step(.5,fract(wp.z/24.));c*=mix(1.,mix(.93,1.07,st),1.-smoothstep(150.,190.,abs(wp.z)));float sh=wp.z-(800.+120.*sin(wp.x*.0011)+60.*sin(wp.x*.0037));c=mix(c,vec3(.93,.86,.66)*(.9+.2*b),smoothstep(-75.,-30.,sh));diffuseColor.rgb*=c;`)};
  const o=new T.Mesh(g,m);o.receiveShadow=true;sc.add(o);
  const far=new T.Mesh(new T.CircleGeometry(60000,48),new T.MeshBasicMaterial({color:0x5a8a34}));far.rotation.x=-Math.PI/2;far.position.y=-120;sc.add(far)}
 const RL=3000,as=tex(1024,(g,n)=>{g.fillStyle='#4a4c4f';g.fillRect(0,0,n,n);for(let i=0;i<60000;i++){const v=45+R()*65|0;g.fillStyle=`rgba(${v},${v},${v+3},.5)`;g.fillRect(R()*n,R()*n,2,2)}g.strokeStyle='#33353766';g.lineWidth=2;g.strokeRect(0,0,n,n)},[RL/15,3.6]);
 const flat=(w,d,x,z,y,m)=>{const g=new T.PlaneGeometry(w,d);g.rotateX(-Math.PI/2);const o=new T.Mesh(g,m);o.position.set(x,y,z);o.receiveShadow=true;sc.add(o);return o};
 flat(RL+140,54,0,0,.02,new T.MeshStandardMaterial({color:0x6d6f6c,roughness:1}));flat(RL,45,0,0,.04,new T.MeshStandardMaterial({map:as,roughness:.92,envMapIntensity:1.5}));
 const wm=new T.MeshStandardMaterial({color:0xe9e9e4,roughness:.8}),b=(w,d,x,z)=>flat(w,d,x,z,.06,wm);
 for(const s of[1,-1]){b(RL,.9,0,s*21.6);b(1.8,42,s*(RL/2-3),0);for(let i=0;i<6;i++)for(const k of[1,-1])b(30,1.8,s*(RL/2-25),k*(2.9+i*3.4));
  b(45,6,s*(RL/2-400),9.5);b(45,6,s*(RL/2-400),-9.5);for(const[d,n]of[[150,3],[550,2],[700,1]])for(let i=0;i<n;i++)for(const k of[1,-1])b(22,1.8,s*(RL/2-d),k*(8+i*3));
  const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');g.fillStyle='#e9e9e4';g.font='700 400px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s<0?'09':'27',256,270);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;const o=flat(17,20,s*(RL/2-63),0,.06,new T.MeshStandardMaterial({map:t,transparent:true,roughness:.8}));o.rotation.y=s<0?-Math.PI/2:Math.PI/2;
  const c2=document.createElement('canvas');c2.width=1024;c2.height=128;const q=c2.getContext('2d');for(let i=0;i<260;i++){const x=R()*700+100,y=64+(R()<.5?-1:1)*(15+R()*9);q.fillStyle=`rgba(12,12,13,${.05+R()*.08})`;q.fillRect(x,y,60+R()*150,2+R()*4)}const t2=new T.CanvasTexture(c2);t2.anisotropy=16;flat(700,18,s*(RL/2-450),0,.075,new T.MeshStandardMaterial({map:t2,transparent:true,roughness:.7}))}
 for(let x=-RL/2+110;x<RL/2-100;x+=60)b(36,.9,x,0);
 {const lg=new T.InstancedMesh(new T.SphereGeometry(.16,10,8),new T.MeshBasicMaterial({color:0xfff6d8}),104),m=new T.Matrix4;let n=0;for(let i=0;i<=50;i++)for(const s of[1,-1])lg.setMatrixAt(n++,m.makeTranslation(-RL/2+i*60,.25,s*24));lg.count=n;sc.add(lg)}
 {const t=tex(512,(g,n)=>{for(let i=0;i<150;i++){const a=R()*6.3,d=Math.sqrt(R())*130,x=256+Math.cos(a)*d*1.35,y=270+Math.sin(a)*d*.5,q=30+R()*50,k=g.createRadialGradient(x,y,0,x,y,q),v=y>300?236:255;k.addColorStop(0,`rgba(${v},${Math.min(255,v+3)},255,.2)`);k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(0,0,n,n)}},[1,1]);
  for(let i=0;i<34;i++){const a=R()*6.3,d=6000+R()*13000,s=1200+R()*2000,o=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,opacity:.95,depthWrite:false,fog:false,toneMapped:false}));o.position.set(Math.cos(a)*d,2200+R()*1300,Math.sin(a)*d);o.scale.set(s,s*.55,1);sc.add(o)}}
 // ---------- sea: clear shallow turquoise fading to deep blue, sky reflection and sun glint ----------
 const sea=new T.Mesh(new T.PlaneGeometry(70000,36000).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},s:{value:sun},fc:{value:sc.fog.color},fd:{value:sc.fog.density}},vertexShader:`varying vec3 wp;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
#include <logdepthbuf_vertex>
}`,fragmentShader:`varying vec3 wp;uniform float t,fd;uniform vec3 s,fc;
#include <logdepthbuf_pars_fragment>
`+NO+`
void main(){
#include <logdepthbuf_fragment>
float sh=wp.z-(800.+120.*sin(wp.x*.0011)+60.*sin(wp.x*.0037)),dep=max(sh,0.)*.03,dist=distance(wp,cameraPosition);
vec2 p=wp.xz;float e=.6,w0=fb(p*.07+vec2(t*.5,t*.3))+.5*fb(p*.23-vec2(t*.7,t*.2));
vec3 n=normalize(vec3(w0-(fb((p+vec2(e,0.))*.07+vec2(t*.5,t*.3))+.5*fb((p+vec2(e,0.))*.23-vec2(t*.7,t*.2))),.5+dist*.004,w0-(fb((p+vec2(0.,e))*.07+vec2(t*.5,t*.3))+.5*fb((p+vec2(0.,e))*.23-vec2(t*.7,t*.2)))));
vec3 v=normalize(cameraPosition-wp),r=reflect(-v,n);float fr=.03+.97*pow(1.-max(dot(n,v),0.),5.);
vec3 water=mix(vec3(.30,.92,.86),vec3(.02,.32,.72),1.-exp(-dep/5.));water=mix(water,vec3(.01,.16,.50),1.-exp(-dep/40.));
vec3 sky=mix(vec3(.56,.79,1.),vec3(.05,.28,.82),pow(max(r.y,0.),.5));
vec3 c=mix(water,sky,fr)+vec3(1.,.95,.8)*pow(max(dot(r,s),0.),900.)*2.5;
float foam=smoothstep(.9,.0,dep+ .5*fb(p*.15+t*.2))*smoothstep(-.02,.1,dep);c=mix(c,vec3(1.),foam*.8);
float a=mix(.55,1.,smoothstep(0.,2.5,dep))*smoothstep(-.05,.05,sh+1.);
c=mix(c,fc,1.-exp(-fd*fd*dist*dist));gl_FragColor=vec4(c,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));sea.position.set(0,SEA,600+18000);sea.renderOrder=2;sc.add(sea);
 // ---------- buildings: airport, town north of the runway, village by the beach ----------
 const obstacles=[],sdir=new T.Vector2(-sun.x,-sun.z).normalize(),slen=sun.y/Math.hypot(sun.x,sun.z),shm=new T.MeshBasicMaterial({color:0x10200c,transparent:true,opacity:.38,depthWrite:false});
 const shadow=(x,z,w,d,h,rot)=>{const L=h/slen+(Math.abs(sdir.x)*w+Math.abs(sdir.y)*d)/2,g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);const o=new T.Mesh(g,shm);o.scale.set(Math.max(w,d)*.9,1,L);o.rotation.y=Math.atan2(sdir.x,sdir.y);o.position.set(x+sdir.x*L/2,.09,z+sdir.y*L/2);o.renderOrder=1;sc.add(o)};
 const box=(x,z,w,h,d,col,o={})=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:col,roughness:o.rough??.85,metalness:o.metal??0}));m.position.set(x,h/2+(o.y||0),z);m.castShadow=m.receiveShadow=true;sc.add(m);if(!o.y){shadow(x,z,w,d,h);obstacles.push({x,y:z,r:Math.max(w,d)/2,h})}return m};
 const asph=new T.MeshStandardMaterial({color:0x55585c,roughness:.95});flat(340,110,-300,-110,.03,asph);flat(24,45,-300,-40,.03,asph);flat(24,45,-140,-40,.03,asph);
 // control tower
 {const x=-300,z=-150,conc=new T.MeshStandardMaterial({color:0xe6e2d8,roughness:.9}),glass=new T.MeshStandardMaterial({color:0x2d6f86,roughness:.08,metalness:.9}),red=new T.MeshStandardMaterial({color:0xd8322a,roughness:.6});
  const cy=(r1,r2,h,y,m,seg=24)=>{const o=new T.Mesh(new T.CylinderGeometry(r1,r2,h,seg),m);o.position.set(x,y+h/2,z);o.castShadow=true;sc.add(o);return o};
  cy(2.6,3.3,24,0,conc);cy(5.2,3.2,1.6,24,conc);cy(6.2,5.4,4.2,25.6,glass,10);cy(6.8,6.8,.6,29.8,conc,10);cy(1.2,1.2,1.6,30.4,conc);cy(.12,.12,7,32,red,6);
  for(const a of[0,1,2,3,4]){const o=new T.Mesh(new T.BoxGeometry(.25,4.2,.25),conc);o.position.set(x+Math.cos(a*1.257)*5.9,27.7,z+Math.sin(a*1.257)*5.9);sc.add(o)}
  box(x+14,z+2,20,6,12,0xe6e2d8);shadow(x,z,8,8,30);obstacles.push({x,y:z,r:7,h:40})}
 box(-170,-160,70,10,22,0xf0ede6);box(-170,-146.5,66,5,5,0x6fa9c4,{rough:.1,metal:.8,y:1});
 for(const hx of[-420,-470]){box(hx,-165,42,11,36,0xd9dde0);const rf=new T.Mesh(new T.CylinderGeometry(21,21,36,24,1,false,0,Math.PI),new T.MeshStandardMaterial({color:0xb8c1c8,roughness:.5,metalness:.4}));rf.rotation.set(Math.PI/2,0,Math.PI/2);rf.scale.y=1;rf.scale.x=.3;rf.position.set(hx,11,-165);rf.castShadow=true;sc.add(rf)}
 // houses: instanced walls and roofs with per-house colours, plus flat sun shadows
 {const H=[],put=(x,z,rot)=>{if(Math.abs(z)<70||(x>-560&&x<-60&&z>-260&&z<-40))return;H.push({x,z,rot,w:9+R()*7,d:8+R()*5,h:3.6+R()*3.2+(R()<.12?5:0)})};
  for(let gx=-700;gx<2300;gx+=46)for(let gz=-1380;gz<-380;gz+=42)if(R()<.42&&fb2(gx,gz)>.42)put(gx+R()*12,gz+R()*10,R()<.5?0:Math.PI/2);
  for(let gx=-2500;gx<-1100;gx+=40)for(let gz=330;gz<560;gz+=38)if(R()<.6)put(gx+R()*10,gz+R()*8,(R()-.5)*.5);
  for(let gx=1700;gx<2700;gx+=40)for(let gz=300;gz<520;gz+=38)if(R()<.45)put(gx+R()*10,gz+R()*8,(R()-.5)*.5);
  const wg=new T.BoxGeometry(1,1,1);wg.translate(0,.5,0);const rg=new T.ConeGeometry(.74,1,4,1);rg.rotateY(Math.PI/4);rg.translate(0,.5,0);
  const W=new T.InstancedMesh(wg,new T.MeshStandardMaterial({roughness:.9}),H.length),Rf=new T.InstancedMesh(rg,new T.MeshStandardMaterial({roughness:.75}),H.length),Sh=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shm,H.length),o=new T.Object3D,c=new T.Color;
  const wc=[0xfbf7ee,0xf4ecd8,0xfff3e0,0xe9eef2,0xf7e3c9],rc=[0xc2553a,0xb9462f,0xd06a45,0x8f4a3a,0x6d7780];
  H.forEach((h,i)=>{o.position.set(h.x,0,h.z);o.rotation.set(0,h.rot,0);o.scale.set(h.w,h.h,h.d);o.updateMatrix();W.setMatrixAt(i,o.matrix);W.setColorAt(i,c.setHex(wc[i%5]));
   o.position.y=h.h;o.scale.set(h.w*1.08,h.h*.55,h.d*1.08);o.updateMatrix();Rf.setMatrixAt(i,o.matrix);Rf.setColorAt(i,c.setHex(rc[(i*7)%5]));
   const L=(h.h*1.3)/slen+Math.max(h.w,h.d)/2;o.position.set(h.x+sdir.x*L/2,.08,h.z+sdir.y*L/2);o.rotation.set(0,Math.atan2(sdir.x,sdir.y),0);o.scale.set(Math.max(h.w,h.d)*.95,1,L);o.updateMatrix();Sh.setMatrixAt(i,o.matrix);
   obstacles.push({x:h.x,y:h.z,r:Math.max(h.w,h.d)/2,h:h.h*1.5})});
  Sh.renderOrder=1;sc.add(W,Rf,Sh);
  const road=new T.MeshStandardMaterial({color:0x7b7e80,roughness:1});flat(3100,7,800,-400,.05,road);flat(7,1000,300,-880,.05,road);flat(7,1000,1500,-880,.05,road);flat(3100,7,800,-900,.05,road);flat(7,330,-300,-250,.05,road)}
 return{sky,sun,light:L,sea,obstacles,tower:new T.Vector3(-300,31.5,-150)}}
function fb2(x,z){return .5+.5*Math.sin(x*.004+1.3)*Math.cos(z*.006+.4)+.15*Math.sin(x*.013+z*.011)}
