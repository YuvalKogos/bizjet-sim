import * as T from 'three';
const V=(x,y,z)=>new T.Vector3(x,y,z);
// airfoil strip between chord fractions a..b, optional hinge rotation
function sec(a,b,t,rot=0,dx=0,dy=0){const N=18,yt=c=>5*t*(.2969*Math.sqrt(c)-.126*c-.3516*c*c+.2843*c**3-.1036*c**4),cam=c=>.06*t*4*c*(1-c);
 const P=[];for(let i=0;i<=N;i++){const s=i/N,c=a+(b-a)*(1-s)**2;P.push([c,cam(c)+yt(c)])}for(let i=1;i<=N;i++){const c=a+(b-a)*(i/N)**2;P.push([c,cam(c)-yt(c)])}
 const h=[a,cam(a)],C=Math.cos(rot),S=Math.sin(rot);return P.map(([c,y])=>{const u=c-h[0],v=y-h[1];return[h[0]+u*C+v*S+dx,h[1]-u*S+v*C+dy]})}
export function loft(S,n,a,b,rot,dx,dy){ // S=[{o,c,t}]
 const pos=[],idx=[],R=S.map(s=>sec(a,b,s.t,rot,dx,dy).map(([c,y])=>V(s.o.x-c*s.c,s.o.y+n.y*y*s.c,s.o.z+n.z*y*s.c)));
 const M=R[0].length,add=v=>(pos.push(v.x,v.y,v.z),pos.length/3-1);
 const q=(A,B)=>{const i0=A.map(add),i1=B.map(add);for(let i=0;i<A.length-1;i++)idx.push(i0[i],i1[i],i0[i+1],i0[i+1],i1[i],i1[i+1])};
 // shared vertices along span
 const id=R.map(r=>r.map(add));for(let k=0;k<R.length-1;k++)for(let i=0;i<M-1;i++)idx.push(id[k][i],id[k+1][i],id[k][i+1],id[k][i+1],id[k+1][i],id[k+1][i+1]);
 for(let k=0;k<R.length-1;k++)q([R[k][M-1],R[k][0]],[R[k+1][M-1],R[k+1][0]]);
 for(const r of[R[0],R[R.length-1]]){const i=r.map(add);for(let j=0;j<(M-1)/2;j++)idx.push(i[j],i[j+1],i[M-1-j],i[j+1],i[M-2-j],i[M-1-j])}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
const ST=[[14.2,.02,.02,-.35],[14.1,.16,.15,-.35],[13.8,.33,.31,-.33],[13.2,.55,.52,-.27],[12.4,.76,.73,-.2],[11.6,.91,.92,-.12],[10.8,1.03,1.08,-.05],[9.8,1.13,1.18,0],[8.5,1.2,1.22,0],[5,1.2,1.22,0],[-5,1.2,1.22,0],[-7.5,1.12,1.14,.07],[-9.5,.94,.93,.25],[-11.5,.67,.64,.5],[-13,.41,.38,.72],[-14.2,.2,.18,.9],[-14.5,.06,.06,.94]];
const X0=14.2,X1=-14.5;
function st(x){let i=0;while(i<ST.length-2&&x<ST[i+1][0])i++;const A=ST[i],B=ST[i+1],p=ST[Math.max(0,i-1)],n=ST[Math.min(ST.length-1,i+2)],f=(x-A[0])/(B[0]-A[0]);
 return[1,2,3].map(k=>{const h=B[0]-A[0],m0=i?(B[k]-p[k])/(B[0]-p[0]):(B[k]-A[k])/h,m1=(n[k]-A[k])/((n[0]-A[0])||h);const f2=f*f,f3=f2*f;return (2*f3-3*f2+1)*A[k]+(f3-2*f2+f)*h*m0+(-2*f3+3*f2)*B[k]+(f3-f2)*h*m1})}
function fuseTex(rough){const W=4096,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 const px=x=>(X0-x)/(X0-X1)*W, py=a=>a/360*H; // a: degrees from top, 0..360
 g.fillStyle=rough?'#404040':'#f4f5f6';g.fillRect(0,0,W,H);
 for(const m of[0,1]){const A=a=>py(m?360-a:a);const poly=(P,f)=>{g.fillStyle=f;g.beginPath();P.forEach(([x,a],i)=>g[i?'lineTo':'moveTo'](px(x),A(a)));g.closePath();g.fill()};
  if(!rough){ // belly navy + swoosh
   const cur=(o)=>{const P=[];for(let x=X0;x>=X1;x-=.1){const s=T.MathUtils.smoothstep(-x,3,13);P.push([x,126+o-s*92])}return P};
   poly([...cur(0),[X1,181],[X0,181]],'#14304f');const u=cur(-7),d=cur(-3.4);poly([...u,...d.reverse()],'#c49a4a');
   g.strokeStyle='#9aa3ab';g.lineWidth=3;g.strokeRect(px(8.6),Math.min(A(48),A(120)),px(7.7)-px(8.6),Math.abs(A(120)-A(48)))}
  const gl=rough?'#0a0a0a':'#0c1218';
  for(let i=0;i<7;i++){const x=6.6-i*1.62;for(const[r,f]of[[1.18,rough?'#303030':'#b9c0c6'],[1,gl]]){g.fillStyle=f;g.beginPath();g.ellipse(px(x),A(74),(px(0)-px(.33))*r,py(9.4)*r,0,0,7);g.fill()}}
  poly([[12.05,3],[11.05,3],[10.85,30],[11.95,40]],gl);poly([[11.9,43],[10.8,33],[10.35,47],[11.1,66],[11.75,64]],gl);poly([[10.7,38],[9.75,50],[9.95,64],[10.95,66],[10.3,50]],gl)}
 const t=new T.CanvasTexture(c);t.anisotropy=8;if(!rough)t.colorSpace=T.SRGBColorSpace;return t}
// Builds the aircraft. Returns {group, update(s)} where s = {flap, elev, ail, rud, spL, spR (degrees, model sign), gear 0..1}
export function buildJet(){
 const G=new T.Group(),D=Math.PI/180,dyn=[];
 const add=(g,m,p,par=G)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;if(p)o.position.set(...p);par.add(o);return o};
 const dy=(key,fn,m)=>{const o=add(fn(0),m);dyn.push({o,key,fn,v:0})};
 const ph=o=>new T.MeshPhysicalMaterial({side:2,roughness:.28,clearcoat:.45,clearcoatRoughness:.12,...o});
 const white=ph({color:0xf1f3f4}),grey=ph({color:0xc3c9ce,roughness:.4}),ctl=ph({color:0xdfe3e6}),navy=ph({color:0x14304f}),metal=new T.MeshStandardMaterial({color:0xd5d8db,metalness:1,roughness:.18,side:2}),dark=new T.MeshStandardMaterial({color:0x15181b,roughness:.7,side:2}),tyre=new T.MeshStandardMaterial({color:0x17181a,roughness:.9}),gold=ph({color:0xc49a4a});
 {const nx=220,na=72,p=[],uv=[],ix=[];for(let i=0;i<=nx;i++){const s=i/nx,x=X0+(X1-X0)*(s<.12?s*s/.12*.5+s*.5:s),[rz,ry,cy]=st(x);for(let j=0;j<=na;j++){const a=j/na*2*Math.PI;p.push(x,cy+Math.cos(a)*ry,Math.sin(a)*rz);uv.push((X0-x)/(X0-X1),1-j/na)}}
 for(let i=0;i<nx;i++)for(let j=0;j<na;j++){const a=i*(na+1)+j,b=a+na+1;ix.push(a,b,a+1,a+1,b,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 add(g,ph({map:fuseTex(0),roughnessMap:fuseTex(1),roughness:1}))}
 const up=V(0,1,0),side=V(0,0,1),legs=[];
 const cyl=(par,r,h,m,p,ax)=>{const o=add(new T.CylinderGeometry(r,r,h,28),m,p,par);if(ax)o.rotation.x=Math.PI/2;return o};
 for(const s of[1,-1]){
  const tip=13.4,W=z=>{const f=z/tip,kink=Math.max(0,1-z/4.6);return{o:V(4.1-z*.56,-.86+z*.055,s*z),c:5.6-3.75*f+kink*1.6,t:.13-.03*f}};
  const K=(z0,z1)=>{const k=[];for(let i=0;i<=6;i++)k.push(W(z0+(z1-z0)*i/6));return k},L=(z0,z1,a,b,m)=>add(loft(K(z0,z1),up,a,b),m);
  const H=.73;L(0,1.35,0,1,grey);L(1.35,8.35,0,H,grey);L(8.35,8.5,0,1,grey);L(8.5,12.1,0,H,grey);L(12.1,tip,0,1,grey);
  for(const[z0,z1]of[[1.4,4.65],[4.72,8.3]])dy('flap',v=>loft(K(z0,z1),up,H+.005,1,v*D,.085*v/40,-.022*v/40),ctl);
  dy('ail',v=>loft(K(8.55,12.05),up,H+.005,1,-s*v*D),ctl);
  for(const z of[3,5.6,7.6]){const w=W(z),o=add(new T.SphereGeometry(1,20,12),grey,[w.o.x-w.c*.86,w.o.y-.2,s*z]);o.scale.set(.95,.15,.12)}
  for(const[z0,z1]of[[2.6,4.4],[4.5,6.2],[6.3,7.9]])dy(s>0?'spR':'spL',v=>{const A=W(z0),B=W(z1),a=v*D,P=(w,l)=>V(w.o.x-(.58+Math.cos(a)*l)*w.c,w.o.y+.052*w.c+.004+Math.sin(a)*l*w.c,w.o.z);
   const q=[P(A,0),P(B,0),P(B,.14),P(A,.14)],g=new T.BufferGeometry().setFromPoints([q[0],q[1],q[2],q[0],q[2],q[3]]);g.computeVertexNormals();return g},ctl);
  const wt=W(tip),k=[];for(let i=0;i<=8;i++){const f=i/8,a=f*1.25;k.push({o:V(wt.o.x-.15*f-f*f*1.35,wt.o.y+1.75*f*f+.05*f,s*(tip+Math.sin(a)*.62)),c:wt.c*(1-.62*f),t:.09})}
  add(loft(k,V(0,.55,-.55*s),0,1),white);
  const HZ=z=>({o:V(-13.45-z*.62,5.02-z*.03,s*z),c:2.75-z*.29,t:.09}),HK=(z0,z1)=>[HZ(z0),HZ((z0+z1)/2),HZ(z1)];
  add(loft(HK(0,5.2),up,0,.68),white);add(loft(HK(5,5.2),up,.68,1),white);dy('elev',v=>loft(HK(.3,4.96),up,.685,1,v*D),ctl);
  const z=s*2.42,y=.72,x=-6.1,la=(pts,m)=>{const g=new T.LatheGeometry(pts.map(([a,r])=>new T.Vector2(r,a)),56);g.rotateZ(Math.PI/2);return add(g,m,[x,y,z])};
  la([[.35,.66],[.05,.66],[-.12,.72],[-.2,.79],[-.12,.87],[.1,.93]],metal);la([[.1,.93],[.8,1],[1.8,1],[3,.9],[4.1,.7],[4.55,.6]],white);la([[4.1,.7],[4.6,.585],[4.55,.53],[4,.55]],metal);la([[1,0],[1,.66],[.35,.66]],dark);la([[4.1,0],[4.1,.56]],dark);la([[.45,0],[.62,.12],[.95,.24]],metal);
  const fm=new T.MeshStandardMaterial({color:0x6c757d,metalness:.8,roughness:.35,side:2});for(let i=0;i<22;i++){const g=new T.PlaneGeometry(.1,.46);g.translate(0,.43,0);g.rotateY(Math.PI/2-.7);g.rotateX(i/22*2*Math.PI);add(g,fm,[x-.85,y,z])}
  la([[1.55,1.003],[1.68,1.003]],gold);
  add(loft([{o:V(-6.9,.72,s*.7),c:3.1,t:.1},{o:V(-7,.74,s*1.6),c:2.9,t:.1}],up,0,1),white);
  // main gear leg, hinged at the wing, retracts inward
  const leg=new T.Group();leg.position.set(-1.9,-.9,s*2.2);G.add(leg);legs.push({g:leg,ax:'x',k:-s*88*D});
  cyl(leg,.11,1.5,metal,[0,-.75,0]);for(const d of[-.27,.27]){cyl(leg,.44,.27,tyre,[0,-1.46,d],1);cyl(leg,.22,.29,metal,[0,-1.46,d],1)}cyl(leg,.06,.6,metal,[0,-1.46,0],1)}
 const nose=new T.Group();nose.position.set(10.1,-1.05,0);G.add(nose);legs.push({g:nose,ax:'z',k:100*D});
 cyl(nose,.08,1.3,metal,[0,-.65,0]);for(const d of[-.19,.19]){cyl(nose,.31,.18,tyre,[0,-1.44,d],1);cyl(nose,.15,.2,metal,[0,-1.44,d],1)}
 const F=y=>{const f=(y-.8)/4.3;return{o:V(-9.2-f*3.95,y,0),c:4.6-1.6*f,t:.1}},FK=(y0,y1)=>[F(y0),F((y0+y1)/2),F(y1)];
 add(loft(FK(.8,5.08),side,0,.72),navy);dy('rud',v=>loft(FK(1.55,4.85),side,.725,1,v*D),navy);add(loft(FK(.8,1.5),side,.72,1),navy);
 add(loft([{o:V(-9,1.02,0),c:4,t:.1},{o:V(-10.1,1.75,0),c:3,t:.1}],side,0,1),navy);
 {const o=add(new T.SphereGeometry(1,28,16),white,[-14.7,5.05,0]);o.scale.set(1.75,.2,.22)}
 {const o=add(new T.SphereGeometry(1,40,20),navy,[1,-1.02,0]);o.scale.set(5.2,.42,1.5)}
 const update=s=>{for(const d of dyn){const v=Math.round(s[d.key]*4)/4;if(v!==d.v){d.v=v;d.o.geometry.dispose();d.o.geometry=d.fn(v)}}
  for(const l of legs){l.g.rotation[l.ax]=(1-s.gear)*l.k;l.g.visible=s.gear>.04}};
 return{group:G,update}}
