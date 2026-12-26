// Flight dynamics: 6-DOF rigid body, strip-theory aerodynamics. Body axes: x fwd, y right, z down. World: X north, Y east, Z down.
export const D2R=Math.PI/180,KT=.514444,FT=.3048,G0=9.80665;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],norm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]};
const clamp=(x,a,b)=>x<a?a:x>b?b:x,sig=x=>1/(1+Math.exp(-x)),toward=(c,t,r)=>c+clamp(t-c,-r,r);
export const SEA=-.6,shore=x=>800+120*Math.sin(x*.0011)+60*Math.sin(x*.0037);
// raw terrain height: flat airfield, hills further out, a beach sloping into the sea on the +Y side
export function land(x,y){const d=Math.hypot(Math.max(0,Math.abs(x)-2600),y),t=clamp((d-1500)/6000,0,1),k=t*t*(3-2*t);
 let h=k*(150+130*Math.sin(x*.0009+1)*Math.cos(y*.0011)+90*Math.sin(x*.0021+y*.0017)+40*Math.sin(y*.004-x*.003));
 const s=y-shore(x),b=clamp((s+500)/500,0,1);h*=1-b*b*(3-2*b);return s>0?h-Math.min(60,s*.03):h}
export const hill=(x,y)=>Math.max(land(x,y),SEA);
export function atmos(h){const T=288.15-.0065*clamp(h,-500,11000);return{rho:1.225*Math.pow(T/288.15,4.256),a:Math.sqrt(401.87*T)}}
const SREF=106,SPAN=28.5,AR=SPAN*SPAN/SREF,MAC=4.4,FLAPS=[0,20,39];
export class Jet{
 constructor(){this.kP=.35;this.kQ=3000;this.kD=2.5;this.CGX=-.95;this.CGY=.05;this.build();this.reset()}
 M2B(x,y,z){return[x-this.CGX,z,-(y-this.CGY)]}
 build(){const E=this.els=[],mk=(o,n0,eo)=>{const ci=Math.cos(o.inc||0),si=Math.sin(o.inc||0),c=[ci+n0[0]*si,n0[1]*si,n0[2]*si],n=[n0[0]*ci-si,n0[1]*ci,n0[2]*ci],cl=Math.cos(o.sweep),sl=Math.sin(o.sweep);
   o.c=norm(add([c[0]*cl,c[1]*cl,c[2]*cl],eo,sl));o.n=norm(n);o.cosL=cl;o.sep=1;E.push(o)};
  const edges=[0,1.35,3,4.65,6.5,8.4,10.2,12.1,13.4],chord=z=>5.6-3.75*z/13.4+Math.max(0,1-z/4.6)*1.6,DI=3.15*D2R;
  for(const s of[1,-1])for(let i=0;i<8;i++){const z0=edges[i],z1=edges[i+1],zc=(z0+z1)/2,c=chord(zc);
   mk({kind:'w',side:s,r:this.M2B(4.1-.56*zc-.25*c,-.86+.055*zc,s*zc),S:c*(z1-z0),chord:c,sweep:27*D2R,inc:(1.5-2.5*zc/13.4)*D2R,flap:i>=1&&i<=4,ail:i==5||i==6,sp:i>=2&&i<=4,
    a:4.6,a0:-2*D2R,as:17*D2R,asn:-13*D2R,cd0:.0075,ki:1/(Math.PI*.85*AR)},[0,-s*Math.sin(DI),-Math.cos(DI)],[0,s*Math.cos(DI),-Math.sin(DI)])}
  const he=[0,1.8,3.5,5.2];for(const s of[1,-1])for(let i=0;i<3;i++){const zc=(he[i]+he[i+1])/2,c=2.75-.29*zc;
   mk({kind:'h',side:s,r:this.M2B(-13.45-.62*zc-.25*c,5.02,s*zc),S:c*(he[i+1]-he[i]),chord:c,sweep:30*D2R,a:3.75,a0:0,as:14*D2R,asn:-14*D2R,cd0:.008,ki:1/(Math.PI*.8*5.2)},[0,0,-1],[0,s,0])}
  const ve=[.8,2.2,3.6,5.08];for(let i=0;i<3;i++){const yc=(ve[i]+ve[i+1])/2,f=(yc-.8)/4.3,c=4.6-1.6*f;
   mk({kind:'v',side:0,r:this.M2B(-9.2-f*3.95-.25*c,yc,0),S:c*(ve[i+1]-ve[i]),chord:c,sweep:38*D2R,a:2.2,a0:0,as:20*D2R,asn:-20*D2R,cd0:.008,ki:1/(Math.PI*.7*1.76)},[0,1,0],[0,0,-1])}
  this.eng=[{r:this.M2B(-6,.72,-2.42)},{r:this.M2B(-6,.72,2.42)}]; // 0 = left, 1 = right
  this.gearPts=[{r:this.M2B(-1.9,-3.05,-2.2),k:7.2e5,c:1.15e5,main:1},{r:this.M2B(-1.9,-3.05,2.2),k:7.2e5,c:1.15e5,main:1},{r:this.M2B(10.1,-2.91,0),k:3e5,c:4e4,nose:1}];
  const B=(x,y,z,t)=>({r:this.M2B(x,y,z),t});
  this.bodyPts=[B(14,-.3,0,'nose'),B(-13.5,.6,0,'tail'),B(2,-1.45,0,'belly'),B(-7,-.6,0,'belly'),B(-3.6,-.1,13.4,'tip'),B(-3.6,-.1,-13.4,'tip'),B(-6,-.3,2.42,'belly'),B(-6,-.3,-2.42,'belly'),B(-14,5.2,0,'top'),B(9,1.3,0,'top'),B(-4.6,1.7,13.9,'tip'),B(-4.6,1.7,-13.9,'tip')];
  this.obstacles=[];this.fus=[{r:this.M2B(9,0,0),A:20},{r:this.M2B(0,0,0),A:27},{r:this.M2B(-9,0,0),A:20}]}
 reset(o={}){this.pos=[o.x??-1395,o.y??0,-(o.h??2.85)];this.q=[1,0,0,0];this.vel=[o.v||0,0,0];this.w=[0,0,0];this.fuel=o.fuel??18000;
  this.n1=[.25,.25];this.engOn=[true,true];this.lever=o.lever||0;this.flapSel=o.flapSel??1;this.flap=FLAPS[this.flapSel];this.gearSel=1;this.gear=1;this.sb=0;this.spL=0;this.spR=0;
  this.de=0;this.da=0;this.dr=0;this.stab=(o.stab??3)*D2R;this.stick=[0,0,0];this.steer=0;this.brake=0;this.park=!o.v;this.autotrim=true;this.yd=true;this.rw=0;this.qw=0;this.hold=false;this.clLag=0;
  this.crashed=null;this.wow=true;this.t=0;this.nz=1;this.wind=[0,0,0];this.turb=0;this.gust=[0,0,0];this.events=[];this.gearPts.forEach(g=>{g.d=0;g.on=false});this.els.forEach(e=>e.sep=1);this.diag={};this.info()}
 get mass(){return 22500+this.fuel}
 R(){const[w,x,y,z]=this.q;return[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y),2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x),2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]}
 // aerodynamic + thrust forces in body axes
 aero(dt,R){const b2w=v=>[R[0]*v[0]+R[1]*v[1]+R[2]*v[2],R[3]*v[0]+R[4]*v[1]+R[5]*v[2],R[6]*v[0]+R[7]*v[1]+R[8]*v[2]],w2b=v=>[R[0]*v[0]+R[3]*v[1]+R[6]*v[2],R[1]*v[0]+R[4]*v[1]+R[7]*v[2],R[2]*v[0]+R[5]*v[1]+R[8]*v[2]];
  const h=-this.pos[2],{rho,a:snd}=atmos(h),agl=h-hill(this.pos[0],this.pos[1]),vb=add(w2b(add(this.vel,this.wind,-1)),this.gust,-1),V=Math.hypot(...vb),M=V/snd,qinf=.5*rho*V*V;
  const pg=1/Math.sqrt(1-Math.min(M,.8)**2),wave=20*Math.max(0,M-.8)**3,tuck=-.6*Math.max(0,M-.82);
  let F=[0,0,0],Mo=[0,0,0],Lw=0,sepL=0,sepR=0,amax=-9,warn=0;const up=[-R[6],-R[7],-R[8]]; // world up in body
  const alpha=Math.atan2(vb[2],vb[0]),fl=this.flap/39,k0=.314;
  // T-tail blanketing by the separated wing wake (deep stall)
  const wsep=1-(this.diag.sepAvg??1),bump=clamp((alpha-24*D2R)/(8*D2R),0,1)*clamp((52*D2R-alpha)/(10*D2R),0,1),qTail=1-.62*bump*wsep;
  const gph=clamp(agl/SPAN,0,3),eps=.065*this.clLag*(.4+.6*((16*gph)**2/(1+(16*gph)**2)));
  for(const e of this.els){const v=add(vb,cross(this.w,e.r)),vc=dot(v,e.c),vn=dot(v,e.n),V2=vc*vc/(e.cosL*e.cosL)+vn*vn;if(V2<.01)continue;
   let al=Math.atan2(-vn*e.cosL,vc),dc=0,df=0,cdx=0,cm=0,ast=e.as,gl=1,phi=1,qf=1,dcl=0;
   if(e.kind=='w'){const hh=Math.max(.3,agl+dot(e.r,up)),x=(16*hh/SPAN)**2;phi=x/(1+x);gl=(1+k0)/(1+phi*k0);
    if(e.flap){df=.30*this.flap*D2R;cdx+=.115*Math.pow(fl,1.7);ast-=1*D2R*fl;cm-=.2*4.6*.30*this.flap*D2R}
    if(e.ail){const d=-e.side*this.da;dc+=.42*d;cdx+=.012*Math.abs(d)/(20*D2R)}
    if(e.sp){const s=e.side>0?this.spR:this.spL;dcl=-.6*s;cdx+=.085*s}
    cm+=tuck;cdx+=wave}
   else if(e.kind=='h'){al+=this.stab-eps;dc=-.55*this.de;qf=qTail*.95}
   else dc=-.55*this.dr;
   const st=al+.5*dc,tgt=sig((ast-(e.sep<.5?3*D2R:0)-st)/(1.3*D2R))*sig((st-e.asn-(e.sep<.5?-3*D2R:0))/(1.3*D2R));
   if(dt>0)e.sep+=(tgt-e.sep)*Math.min(1,dt/clamp(4*e.chord/Math.sqrt(V2),.03,.5));
   const f=e.sep,cla=e.a*pg*gl*(al+dc+df-e.a0)+dcl,clf=1.1*Math.sin(2*(al+.3*dc+.25*df)),cl=f*cla+(1-f)*clf,s2=Math.sin(al)**2;
   const cd=e.cd0+cdx+(1-f)*1.8*s2+e.ki*cl*cl*phi;cm=cm*f-(1-f)*.1*Math.sin(2*al);
   const q=.5*rho*V2*qf,vh=norm(v),nv=dot(e.n,vh);let l=add(e.n,vh,-nv);l=Math.hypot(...l)>1e-3?norm(l):e.n;
   const fe=add([l[0]*q*e.S*cl,l[1]*q*e.S*cl,l[2]*q*e.S*cl],vh,-q*e.S*cd);F=add(F,fe);Mo=add(Mo,cross(e.r,fe));if(e.kind!='v')Mo[1]+=q*e.S*e.chord*cm;
   if(e.kind=='w'){Lw+=q*e.S*cl;if(e.side>0)sepR+=f/8;else sepL+=f/8;amax=Math.max(amax,st-ast);}}
  if(dt>0)this.clLag+=(Lw/(Math.max(qinf,50)*SREF)-this.clLag)*Math.min(1,dt/clamp(14.5/Math.max(V,10),.03,.5));
  // fuselage: cross-flow drag at three stations + Munk moments, parasite drag, gear drag
  for(const s of this.fus){const v=add(vb,cross(this.w,s.r)),vp=Math.hypot(v[1],v[2]),fe=[0,-.5*rho*.8*s.A*vp*v[1],-.5*rho*.8*s.A*vp*v[2]];F=add(F,fe);Mo=add(Mo,cross(s.r,fe))}
  Mo[1]+=rho*60*vb[0]*vb[2];Mo[2]-=rho*60*vb[0]*vb[1];
  const dr=(A,r)=>{const fe=[-.5*rho*A*V*vb[0],-.5*rho*A*V*vb[1],-.5*rho*A*V*vb[2]];F=add(F,fe);if(r)Mo=add(Mo,cross(r,fe))};
  dr(.75);if(this.gear>.02)dr(2*this.gear,[1,0,2.3]);
  // engines
  let thr=0;const sg=Math.pow(rho/1.225,.75),lapse=1-.9*M+.6*M*M;
  this.eng.forEach((en,i)=>{const T=this.engOn[i]?68400*sg*lapse*Math.pow(this.n1[i],2.8):0;thr+=T;F[0]+=T;Mo=add(Mo,cross(en.r,[T,0,0]));if(!this.engOn[i])dr(.3,en.r)});
  this.diag={V,M,rho,qinf,alpha,beta:Math.asin(clamp(vb[1]/Math.max(V,1),-1,1)),agl,h,thr,sepL,sepR,sepAvg:(sepL+sepR)/2,stallMargin:-amax,CL:Lw/(Math.max(qinf,1)*SREF),ias:V*Math.sqrt(rho/1.225),qTail,vb};
  return{F,Mo,b2w,w2b}}
 ground(R,b2w,w2b){let F=[0,0,0],Mo=[0,0,0];this.wow=false;const onRwy=p=>Math.abs(p[1])<27&&Math.abs(p[0])<1570;
  const contact=(g,k,c,isGear)=>{const p=add(this.pos,b2w(g.r)),gz=-hill(p[0],p[1]);let d=p[2]-gz;if(d<=0){g.d=0;g.on=false;return}
   const vp=add(this.vel,b2w(cross(this.w,g.r))),rw=onRwy(p),spd=Math.hypot(vp[0],vp[1]);
   if(!g.on){g.on=true;if(isGear){if(vp[2]>6.5)this.crashed='כן הנסע קרס בנגיעה קשה מדי';else if(g.main)this.events.push({type:'td',fpm:vp[2]/FT*60,rw})}
    else if(vp[2]>5||((g.t=='nose'||g.t=='top'||g.t=='tip')&&(spd>25||vp[2]>2.5)))this.crashed=g.t=='tip'?'קצה הכנף פגע בקרקע':'המטוס התרסק'}
   if(!rw&&isGear)d+=.03*Math.sin(p[0]*1.7)*Math.sin(p[1]*1.3)*Math.min(1,spd/10);
   let N=Math.max(0,k*d+c*vp[2]+(d>.45?6e6*(d-.45):0));N=Math.min(N,k*d*3+4e5);g.d=d;
   let fw=b2w(g.nose?[Math.cos(this.steer),Math.sin(this.steer),0]:[1,0,0]);fw=norm([fw[0],fw[1],0]);const lt=[-fw[1],fw[0],0],vl=dot(vp,fw),vs=dot(vp,lt);
   let mu,ms;if(isGear){mu=(rw?.018:.08)+(g.main?.5*Math.max(this.brake,this.park?1:0)*(rw?1:.6):0);ms=rw?.75:.5}else{mu=ms=.45}
   let Fl=-N*mu*Math.tanh(vl/.4),Fs=isGear?-N*ms*Math.tanh(vs/(.06*Math.abs(vl)+.5)):-N*ms*Math.tanh(vs/.4);
   const fwd=[fw[0]*Fl+lt[0]*Fs,fw[1]*Fl+lt[1]*Fs,-N],fb=w2b(fwd);F=add(F,fwd);Mo=add(Mo,cross(g.r,fb));if(isGear&&g.main)this.wow=true};
  if(this.gear>.98)for(const g of this.gearPts)contact(g,g.k,g.c,true);else this.gearPts.forEach(g=>{g.on=false;g.d=0});
  for(const g of this.bodyPts)contact(g,2e6,2.5e5,false);
  if(this.pos[2]>-hill(this.pos[0],this.pos[1])-.3)this.crashed=this.crashed||'המטוס התרסק';
  for(const o of this.obstacles)if(-this.pos[2]<o.h+2&&Math.hypot(this.pos[0]-o.x,this.pos[1]-o.y)<o.r+7)this.crashed='המטוס פגע במבנה';
  if(this.crashed&&land(this.pos[0],this.pos[1])<SEA)this.crashed='המטוס נפל לים';
  return{F,Mo}}
 controls(inp,dt){const d=this.diag,q=d.qinf||0,S=this.stick,tg=[inp.pitch||0,inp.roll||0,inp.yaw||0];
  for(let i=0;i<3;i++)S[i]=toward(S[i],tg[i],inp.analog&&inp.analog[i]?8*dt:(tg[i]==0||tg[i]*S[i]<0?3:i==1?3:i==0?(tg[0]>0?this.kP:.9):2.2)*dt);
  const lE=Math.min(1,Math.pow(this.kQ/Math.max(q,1),.8)),lA=Math.min(1,9000/Math.max(q,1)),lR=Math.min(1,2600/Math.max(q,1));
  const Rm=this.R(),th=Math.asin(clamp(-Rm[6],-1,1)),ph=Math.atan2(Rm[7],Rm[8]),cph=Math.cos(ph),thd=this.w[1]*cph-this.w[2]*Math.sin(ph);let hold=0;
  // pitch attitude hold (control-wheel-steering style) while the stick is released
  if(this.autotrim&&!this.wow&&tg[0]==0&&Math.abs(S[0])<.05&&cph>.3&&Math.abs(th)<1.1&&(d.sepAvg??1)>.8&&d.agl>3){if(!this.hold){this.hold=true;this.th0=th+thd*.35}
   hold=clamp(4*(this.th0-th)-2.5*thd,-.7,.7)*cph;this.stab=clamp(this.stab-hold*.4*D2R*dt,-8*D2R,7*D2R)}else this.hold=false;
  const sp=S[0]+hold;this.de=toward(this.de,clamp((sp>0?24:15)*D2R*sp*lE-this.kD*(this.w[1]-this.qw),-15*D2R,24*D2R),60*D2R*dt);this.da=toward(this.da,20*D2R*S[1]*lA,70*D2R*dt);
  this.rw+=(this.w[2]-this.rw)*Math.min(1,dt/3);this.qw+=(this.w[1]-this.qw)*Math.min(1,dt/4);const yd=this.yd&&!this.wow?clamp(-1.6*(this.w[2]-this.rw),-8*D2R,8*D2R):0;
  this.dr=toward(this.dr,25*D2R*S[2]*lR+yd,80*D2R*dt);
  if(this.autotrim&&!this.wow)this.stab=clamp(this.stab-S[0]*.25*D2R*dt,-8*D2R,7*D2R);this.stab=clamp(this.stab+(inp.trim||0)*.8*D2R*dt,-8*D2R,7*D2R);
  const gs=Math.hypot(this.vel[0],this.vel[1]);this.steer=S[2]*(6+34*clamp((18-gs)/14,0,1))*D2R;
  this.lever=inp.lever!=null?toward(this.lever,clamp(inp.lever,0,1),2*dt):clamp(this.lever+(inp.thr||0)*.45*dt,0,1);if(this.lever>.03)this.park=false;this.brake=toward(this.brake,inp.brake?1:0,3*dt);
  this.sb=toward(this.sb,inp.brake?1:0,2.5*dt);this.spR=Math.max(this.sb,S[1]>0?S[1]*.5*lA:0);this.spL=Math.max(this.sb,S[1]<0?-S[1]*.5*lA:0);
  this.flap=toward(this.flap,FLAPS[this.flapSel],5*dt);if(this.wow&&this.gear>.98)this.gearSel=1;this.gear=toward(this.gear,this.gearSel,dt/5);
  for(let i=0;i<2;i++){const t=this.engOn[i]&&this.fuel>0?.25+.75*this.lever:Math.min(.12,d.ias/900),n=this.n1[i],tau=t>n?2.6-2.3*clamp((n-.25)/.5,0,1):1.3;this.n1[i]+=(t-n)*Math.min(1,dt/tau)}
  if(this.fuel<=0)this.engOn=[false,false]}
 step(inp,dt){if(this.crashed)return;const R=this.R(),{F,Mo,b2w,w2b}=this.aero(dt,R);this.controls(inp,dt);const g=this.ground(R,b2w,w2b),m=this.mass,k=m/40500;
  if(this.turb>0){const V=Math.max(this.diag.V,20),L=150;for(let i=0;i<3;i++)this.gust[i]+=(-this.gust[i]*V/L)*dt+this.turb*Math.sqrt(2*V/L*dt)*(Math.random()+Math.random()+Math.random()-1.5)*2}else this.gust=[0,0,0];
  const Fw=add(b2w(F),g.F),acc=[Fw[0]/m,Fw[1]/m,Fw[2]/m+G0];this.nz=-dot(w2b(Fw),[0,0,1])/(m*G0);
  this.vel=add(this.vel,acc,dt);this.pos=add(this.pos,this.vel,dt);
  const Ix=7e5*k,Iy=1.05e6*k,Iz=1.6e6*k,Ixz=5e4*k,w=this.w,T=add(Mo,g.Mo),Hx=Ix*w[0]-Ixz*w[2],Hy=Iy*w[1],Hz=Iz*w[2]-Ixz*w[0];
  const rx=T[0]-(w[1]*Hz-w[2]*Hy),ry=T[1]-(w[2]*Hx-w[0]*Hz),rz=T[2]-(w[0]*Hy-w[1]*Hx),det=Ix*Iz-Ixz*Ixz;
  this.w=[w[0]+(Iz*rx+Ixz*rz)/det*dt,w[1]+ry/Iy*dt,w[2]+(Ixz*rx+Ix*rz)/det*dt];
  const[qw,qx,qy,qz]=this.q,[p,qq,r]=this.w,h=.5*dt;let n=[qw-(qx*p+qy*qq+qz*r)*h,qx+(qw*p+qy*r-qz*qq)*h,qy+(qw*qq+qz*p-qx*r)*h,qz+(qw*r+qx*qq-qy*p)*h];const l=Math.hypot(...n);this.q=n.map(v=>v/l);
  this.fuel=Math.max(0,this.fuel-1.1e-5*this.diag.thr*dt);this.t+=dt}
 info(){const R=this.R();this.aero(0,R);const d=this.diag;d.pitch=Math.asin(clamp(-R[6],-1,1));d.roll=Math.atan2(R[7],R[8]);d.hdg=(Math.atan2(R[3],R[0])/D2R+90+360)%360;d.vs=-this.vel[2];const v=this.vel;d.vbi=[R[0]*v[0]+R[3]*v[1]+R[6]*v[2],R[1]*v[0]+R[4]*v[1]+R[7]*v[2],R[2]*v[0]+R[5]*v[1]+R[8]*v[2]];d.gs=Math.hypot(this.vel[0],this.vel[1]);return d}
 // trimmed level/descending flight for air starts and tests: returns {alpha,stab,lever}
 trim(V,h,gamma=0){this.pos[2]=-h;this.w=[0,0,0];this.de=this.da=this.dr=0;let al=3*D2R,lev=.5;this.stab=-2*D2R;const set=()=>{const th=al+gamma;this.q=[Math.cos(th/2),0,Math.sin(th/2),0];this.vel=[V*Math.cos(gamma),0,-V*Math.sin(gamma)];this.n1=[.25+.75*lev,.25+.75*lev];this.els.forEach(e=>e.sep=1);this.clLag=this.diag.CL||0};
  const ev=()=>{set();const R=this.R(),{F,Mo,b2w}=this.aero(0,R);this.clLag=this.diag.CL;const r=this.aero(0,R),Fw=r.b2w(r.F),W=this.mass*G0;return{x:Fw[0]*Math.cos(gamma)-(Fw[2]+W)*Math.sin(gamma),z:Fw[2]+W,m:r.Mo[1]}};
  for(let i=0;i<60;i++){let e=ev();const a0=al;al+=.002;const e2=ev();al=a0-clamp(e.z/((e2.z-e.z)/.002),-.02,.02);e=ev();const s0=this.stab;this.stab+=.002;const e3=ev();this.stab=clamp(s0-clamp(e.m/((e3.m-e.m)/.002),-.02,.02),-.14,.12);e=ev();const l0=lev;lev+=.02;const e4=ev();lev=clamp(l0-clamp(e.x/((e4.x-e.x)/.02),-.1,.1),0,1)}
  set();this.lever=lev;this.rw=0;this.wow=false;this.gearPts.forEach(g=>{g.on=false});return{alpha:al,stab:this.stab,lever:lev}}}
