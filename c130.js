// C-130 style four-engine turboprop transport. Returns {group, update(s)}; s = {flap, elev, ail, rud (degrees), gear 0..1, props:[0..1 per engine], on:[bool], dt}
import * as T from 'three';
import {loft} from './jet.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),D=Math.PI/180;
// fuselage stations: x, half width, half height, centre height. Blunt nose, constant cargo section, tail swept up over the ramp
const ST=[[13.6,.05,.05,-.75],[13.45,.42,.4,-.72],[13.1,.8,.75,-.62],[12.5,1.22,1.15,-.48],[11.7,1.65,1.6,-.28],[10.8,1.95,1.95,-.1],[9.8,2.12,2.12,0],[8.5,2.15,2.15,0],[-4,2.15,2.15,0],[-6.5,2.12,2.02,.14],[-9,1.85,1.7,.52],[-11.5,1.4,1.3,1.05],[-13.5,.95,.95,1.55],[-15.3,.5,.55,1.98],[-16.2,.08,.1,2.2]],X0=13.6,X1=-16.2;
function st(x){let i=0;while(i<ST.length-2&&x<ST[i+1][0])i++;const A=ST[i],B=ST[i+1],f=(x-A[0])/(B[0]-A[0]),k=f*f*(3-2*f),g=i==7?f:k;return[1,2,3].map(n=>A[n]+(B[n]-A[n])*(i<2?f:g))}
function fuseTex(){const W=4096,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),px=x=>(X0-x)/(X0-X1)*W,py=a=>a/360*H;
 g.fillStyle='#8f979d';g.fillRect(0,0,W,H);g.fillStyle='#868e94';g.fillRect(0,py(120),W,py(120)); // slightly darker belly
 g.fillStyle='#26292c';g.fillRect(0,0,px(12.75),H); // radome
 for(const m of[0,1]){const A=a=>py(m?360-a:a),poly=(P,f)=>{g.fillStyle=f;g.beginPath();P.forEach(([x,a],i)=>g[i?'lineTo':'moveTo'](px(x),A(a)));g.closePath();g.fill()},gl='#0d1216';
  poly([[11.75,4],[10.95,4],[10.85,26],[11.6,30]],gl);poly([[11.55,33],[10.85,29],[10.6,52],[11.25,56]],gl);poly([[11.15,59],[10.55,55],[10.3,74],[10.85,78]],gl);poly([[10.5,56],[9.75,56],[9.75,74],[10.25,76]],gl);
  poly([[11.9,64],[11.4,62],[11.1,84],[11.7,88]],gl);poly([[11.0,82],[10.5,80],[10.4,96],[10.9,100]],gl); // lower "chin" windows
  for(const x of[6,2.5,-2.5])poly([[x+.22,62],[x-.22,62],[x-.22,70],[x+.22,70]],gl);
  g.strokeStyle='#6f777d';g.lineWidth=3;g.strokeRect(px(-3.4),Math.min(A(58),A(118)),px(-4.6)-px(-3.4),Math.abs(A(118)-A(58)));g.strokeRect(px(9.2),Math.min(A(70),A(120)),px(8.3)-px(9.2),Math.abs(A(120)-A(70)));
  g.fillStyle='#5d656b';g.fillRect(px(7.5),Math.min(A(86),A(88)),px(-6)-px(7.5),Math.abs(A(88)-A(86)))}
 const t=new T.CanvasTexture(c);t.anisotropy=8;t.colorSpace=T.SRGBColorSpace;return t}
export function buildC130(){
 const G=new T.Group(),dyn=[],props=[],legs=[];
 const add=(g,m,p,par=G)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;if(p)o.position.set(...p);par.add(o);return o},dy=(key,fn,m)=>{const o=add(fn(0),m);dyn.push({o,key,fn,v:0})};
 const M=o=>new T.MeshStandardMaterial({side:2,roughness:.62,metalness:.15,...o}),grey=M({color:0x8f979d}),ctl=M({color:0x99a1a7}),dark=M({color:0x24272a,roughness:.8}),metal=new T.MeshStandardMaterial({color:0xb8bec3,metalness:.9,roughness:.3,side:2}),tyre=new T.MeshStandardMaterial({color:0x17181a,roughness:.9}),blade=M({color:0x1b1d1f,roughness:.5});
 {const nx=200,na=64,p=[],uv=[],ix=[];for(let i=0;i<=nx;i++){const s=i/nx,x=X0+(X1-X0)*(s<.1?s*s/.1*.5+s*.5:s),[rz,ry,cy]=st(x);for(let j=0;j<=na;j++){const a=j/na*2*Math.PI,sq=1+.06*Math.abs(Math.sin(2*a));p.push(x,cy+Math.cos(a)*ry*sq,Math.sin(a)*rz*sq);uv.push((X0-x)/(X0-X1),1-j/na)}}
  for(let i=0;i<nx;i++)for(let j=0;j<na;j++){const a=i*(na+1)+j,b=a+na+1;ix.push(a,b,a+1,a+1,b,b+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();add(g,M({map:fuseTex()}))}
 const up=V(0,1,0),side=V(0,0,1),cyl=(par,r,h,m,p,ax)=>{const o=add(new T.CylinderGeometry(r,r,h,24),m,p,par);if(ax)o.rotation.x=Math.PI/2;return o};
 const chord=z=>z<4.9?4.88:4.88-1.98*(z-4.9)/15.3,le=z=>1.72-.012*Math.max(0,z-4.9),wy=z=>1.75+.044*z;
 for(const s of[1,-1]){const W=z=>({o:V(le(z),wy(z),s*z),c:chord(z),t:.16-.04*z/20.2}),K=(z0,z1)=>{const k=[];for(let i=0;i<=6;i++)k.push(W(z0+(z1-z0)*i/6));return k},L=(z0,z1,a,b,m)=>add(loft(K(z0,z1),up,a,b),m),H=.72;
  L(0,2.2,0,1,grey);L(2.2,11.2,0,H,grey);L(11.2,11.35,0,1,grey);L(11.35,19.6,0,.74,grey);L(19.6,20.2,0,1,grey);
  for(const[z0,z1]of[[2.25,6.6],[6.7,11.15]])dy('flap',v=>loft(K(z0,z1),up,H+.005,1,v*D,.11*v/36,-.03*v/36),ctl);
  dy('ail',v=>loft(K(11.4,19.55),up,.745,1,-s*v*D),ctl);
  const HZ=z=>({o:V(-12.55-.18*z,2.3,s*z),c:3.3-.2375*z,t:.11}),HK=(z0,z1)=>[HZ(z0),HZ((z0+z1)/2),HZ(z1)];
  add(loft(HK(0,8),up,0,.64),grey);add(loft(HK(7.75,8),up,.64,1),grey);dy('elev',v=>loft(HK(.9,7.7),up,.645,1,v*D),ctl);
  // main gear pod on the fuselage side; the wheels retract straight up into it
  {const o=add(new T.SphereGeometry(1,28,16),grey,[-1.3,-1.6,s*2.2]);o.scale.set(4.4,.8,.62)}
  const leg=new T.Group();leg.position.set(0,0,s*2.17);G.add(leg);legs.push({g:leg,dy:.75});for(const x of[-.75,-2.35]){cyl(leg,.7,.5,tyre,[x,-2.05,0],1);cyl(leg,.32,.52,metal,[x,-2.05,0],1)}
  for(const z of[4.95,9.9]){ // nacelle, spinner, six-blade propeller
   const y=1.55,n=(pts,m,x=0)=>{const g=new T.LatheGeometry(pts.map(([a,r])=>new T.Vector2(r,a)),40);g.rotateZ(Math.PI/2);return add(g,m,[4.45+x,y,s*z])};
   n([[0,.42],[.25,.62],[1,.74],[2.6,.72],[4.4,.58],[5.6,.4],[6.2,.22]],grey);n([[5.9,.3],[6.4,.26],[6.4,.2],[5.9,.22]],dark);
   {const o=add(new T.BoxGeometry(1.6,.34,.55),grey,[3.5,y-.78,s*z]);o.rotation.z=.05}{const o=add(new T.BoxGeometry(.06,.3,.5),dark,[4.31,y-.78,s*z])}
   add(loft([{o:V(le(z)+.3,wy(z)-.05,s*z),c:3.2,t:.5},{o:V(le(z)+.3,y+.5,s*z),c:3.2,t:.5}],side,0,1),grey);
   const P=new T.Group();P.position.set(4.6,y,s*z);G.add(P);const sp=new T.LatheGeometry([[0,.0],[.12,.2],[.35,.33],[.62,.4],[.8,.42]].map(([a,r])=>new T.Vector2(r,-a)),24);sp.rotateZ(-Math.PI/2);add(sp,dark,[.78,0,0],P);
   const hub=new T.Group();P.add(hub);for(let b=0;b<6;b++){const g=new T.BufferGeometry(),pts=[];const N=8;for(let i=0;i<=N;i++){const r=.4+1.65*i/N,w=.17+.14*Math.sin(Math.PI*Math.min(1,i/N*1.15))-.06*(i/N)**4,tw=(52-34*i/N)*D;pts.push([r,w,tw])}
     const vv=[],id=[];pts.forEach(([r,w,tw])=>{vv.push(Math.sin(tw)*w,r,Math.cos(tw)*w,-Math.sin(tw)*w,r,-Math.cos(tw)*w)});for(let i=0;i<N;i++){const a=i*2;id.push(a,a+1,a+2,a+1,a+3,a+2)}
     g.setAttribute('position',new T.Float32BufferAttribute(vv,3));g.setIndex(id);g.computeVertexNormals();const o=add(g,blade,null,hub);o.rotation.x=b*Math.PI/3}
   const disc=new T.Mesh(new T.CircleGeometry(2.05,40),new T.MeshBasicMaterial({color:0x30343a,transparent:true,opacity:.16,side:2,depthWrite:false}));disc.rotation.y=Math.PI/2;P.add(disc);
   props[s<0?(z>6?0:1):(z>6?3:2)]={hub,disc,a:0,w:0}}}
 const F=y=>{const f=(y-2.2)/6.1;return{o:V(-10.1-3.3*f,y,0),c:5.6-3*f,t:.11}},FK=(y0,y1)=>[F(y0),F((y0+y1)/2),F(y1)];
 add(loft(FK(1.6,8.3),side,0,.66),grey);dy('rud',v=>loft(FK(2.7,8.15),side,.665,1,v*D),ctl);add(loft(FK(1.6,2.65),side,.66,1),grey);
 add(loft([{o:V(-4.2,2.05,0),c:7,t:.04},{o:V(-9.6,3.6,0),c:3,t:.08}],side,0,1),grey); // dorsal fin
 const nose=new T.Group();nose.position.set(9.3,-1.5,0);G.add(nose);legs.push({g:nose,rot:95*D});cyl(nose,.09,.9,metal,[0,-.45,0]);for(const d of[-.24,.24]){cyl(nose,.5,.3,tyre,[0,-.75,d],1);cyl(nose,.22,.32,metal,[0,-.75,d],1)}
 const update=s=>{for(const d of dyn){const v=Math.round(s[d.key]*4)/4;if(v!==d.v){d.v=v;d.o.geometry.dispose();d.o.geometry=d.fn(v)}}
  for(const l of legs){if(l.dy!=null)l.g.position.y=(1-s.gear)*l.dy;else l.g.rotation.z=(1-s.gear)*l.rot;l.g.visible=s.gear>.04}
  props.forEach((p,i)=>{if(!p)return;const on=s.on?s.on[i]:true,tg=on?26:0;p.w+=(tg-p.w)*Math.min(1,(s.dt||0)*1.2);p.a+=p.w*(s.dt||0);p.hub.rotation.x=p.a;p.disc.visible=p.w>8;p.disc.material.opacity=.1+.1*(s.props?s.props[i]:0)})};
 return{group:G,update}}
