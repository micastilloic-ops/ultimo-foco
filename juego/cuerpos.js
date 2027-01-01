"use strict";
/* Física de lo suelto: macetas que se rompen, conos, cajas y latas que se empujan, el balón de la calle,
   banderas de tela y caídas del cuerpo entero. */
const GRA=9.81,viento=(x,z,t)=>{const a=Math.sin(t*.9+x*.11+z*.07)+.6*Math.sin(t*2.1+x*.23-z*.17)+.35*Math.sin(t*4.7+z*.4);return .55+.45*clamp(a*.62,-1,1.3)};
// ---------- sólidos rígidos ----------
const TIPOS={
 maceta:{m:5,r:.27,h:.21,rompe:4.3,e:.12,mu:.6,g(g){g.loft([[0,.17],[.05,.18],[.32,.25],[.36,.28],[.41,.28],[.4,.24],[.34,.22]].map(r=>({c:[0,r[0]-.21,0],r:[r[1]],col:[.72,.38,.24],m:9})),14);SU.mata(g,.21)},p:[[.17,-.21,0],[-.17,-.21,0],[0,-.21,.17],[0,-.21,-.17],[.28,.18,0],[-.28,.18,0],[0,.18,.28],[0,.18,-.28],[0,.62,0]]},
 cono:{m:.9,r:.2,h:.1,e:.35,mu:.7,g(g){g.loft([[0,.2],[.03,.2],[.04,.13],[.42,.03]].map(r=>({c:[0,r[0]-.1,0],r:[r[1]],col:[.95,.42,.14],m:10})),12);g.loft([[.17,.101],[.27,.072]].map(r=>({c:[0,r[0]-.1,0],r:[r[1]],col:[.95,.94,.9],m:10})),12,{open:true})},p:[[.2,-.1,0],[-.2,-.1,0],[0,-.1,.2],[0,-.1,-.2],[.14,-.1,.14],[-.14,-.1,.14],[.14,-.1,-.14],[-.14,-.1,-.14],[0,.32,0]]},
 caja:{m:1.6,r:.3,h:.19,e:.15,mu:.55,g(g){const c=[.74,.56,.36];g.box(0,-.19,0,.52,.38,.40,c,2);g.box(0,.185,0,.07,.012,.405,[.86,.78,.60],10);g.box(.262,-.06,0,.004,.1,.16,[.93,.90,.82],10)},p:[-1,1].flatMap(a=>[-1,1].flatMap(b=>[-1,1].map(c=>[a*.26,b*.19,c*.20])))},
 cubo:{m:1.1,r:.2,h:.17,e:.25,mu:.5,g(g){g.loft([[0,.13],[.02,.14],[.32,.18],[.34,.19],[.34,.17],[.06,.12]].map(r=>({c:[0,r[0]-.17,0],r:[r[1]],col:[.20,.46,.58],m:10})),14)},p:[[.14,-.17,0],[-.14,-.17,0],[0,-.17,.14],[0,-.17,-.14],[.19,.17,0],[-.19,.17,0],[0,.17,.19],[0,.17,-.19]]},
 lata:{m:.2,r:.09,h:.06,e:.4,mu:.4,g(g){g.loft([[0,.030],[.006,.034],[.114,.034],[.12,.028]].map((r,i)=>({c:[0,r[0]-.06,0],r:[r[1]],col:i%3?[.84,.24,.16]:[.8,.82,.84],m:23})),10)},p:[[.034,-.06,0],[-.034,-.06,0],[0,-.06,.034],[0,-.06,-.034],[.034,.06,0],[-.034,.06,0],[0,.06,.034],[0,.06,-.034]]},
 casco:{m:.25,r:.1,h:.02,e:.3,mu:.5,frag:1,g(g,k){const a=.09+.02*(k%3),c=[.72,.38,.24],d=[.46,.24,.15],P=[[-a,-.012,-.05],[a*.9,-.012,-.07],[a*.5,-.012,.07],[-a*.6,-.012,.06]],Q0=P.map(p=>[p[0]*.92,.016,p[2]*.92]);g.quad(Q0[3],Q0[2],Q0[1],Q0[0],c,9);g.quad(P[0],P[1],P[2],P[3],d,9);for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(P[j],P[i],Q0[i],Q0[j],d,9)}},p:[[-.1,-.012,-.05],[.09,-.012,-.07],[.05,-.012,.07],[-.06,-.012,.06],[-.09,.016,-.04],[.08,.016,-.06],[.045,.016,.06],[-.05,.016,.05]]},
 planta:{m:.8,r:.2,h:.12,e:.1,mu:.8,frag:1,g(g){g.loft([[-.12,.13],[-.04,.17],[.03,.16],[.06,.05]].map(r=>({c:[0,r[0],0],r:[r[1]],col:[.20,.13,.08],m:20})),9);SU.mata(g,-.08)},p:[[.14,-.12,0],[-.14,-.12,0],[0,-.12,.14],[0,-.12,-.14],[.28,.2,0],[-.28,.2,0],[0,.2,.28],[0,.2,-.28],[0,.45,0]]}};
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
class Cuerpo{
 constructor(t,x,y,z,ry=0){const T=TIPOS[t];this.t=t;this.T=T;this.x=x;this.y=y+T.h+.002;this.z=z;this.q=[0,Math.sin(ry/2),0,Math.cos(ry/2)];this.v=[0,0,0];this.w=[0,0,0];this.zz=1;this.qt=0;this.life=0;let i=0;for(const p of T.p)i+=p[0]*p[0]+p[1]*p[1]+p[2]*p[2];this.iI=1/(T.m*Math.max(.0006,i/T.p.length*.62));this.iM=1/T.m;this.R=null;this.mat()}
 mat(){const[x,y,z,w]=this.q,s=this.s??1;this.R=[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y),2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x),2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)];const R0=this.R;if(!this.M)this.M=new Float32Array(16);const M=this.M;for(let c=0;c<3;c++)for(let r=0;r<3;r++)M[c*4+r]=R0[c*3+r]*s;M[12]=this.x;M[13]=this.y;M[14]=this.z;M[15]=1}
 empuja(j,r){const v=this.v,w=this.w;for(let i=0;i<3;i++)v[i]+=j[i]*this.iM;if(r){const t=cross(r,j);for(let i=0;i<3;i++)w[i]+=t[i]*this.iI}this.zz=0;this.qt=0}
 step(h,piso){const v=this.v,w=this.w,T=this.T;v[1]-=GRA*h;const a=Math.exp(-.25*h),b=Math.exp(-.9*h);for(let i=0;i<3;i++){v[i]*=a;w[i]*=b}const wl=Math.hypot(...w);if(wl>22)for(let i=0;i<3;i++)w[i]*=22/wl;
  this.x+=v[0]*h;this.y+=v[1]*h;this.z+=v[2]*h;const dq=qmul([w[0]*h*.5,w[1]*h*.5,w[2]*h*.5,0],this.q),q=this.q;for(let i=0;i<4;i++)q[i]+=dq[i];const l=Math.hypot(...q)||1;for(let i=0;i<4;i++)q[i]/=l;this.mat();
  let hit=0,pen=0,n=0;const R0=this.R,gy=piso(this.x,this.z),agua=gy<-.35&&TH_AGUA;
  if(agua){const d=-.75-this.y+.05;if(d>-.1){const k=clamp(d/.16+.6,0,1.6);v[1]+=(k*GRA-v[1]*2.6)*h;for(const i of[0,2])v[i]*=Math.exp(-1.1*h);for(let i=0;i<3;i++)w[i]*=Math.exp(-2*h);w[0]+=Math.sin(R.time*1.7+this.z)*.25*h;w[2]+=Math.cos(R.time*1.4+this.x)*.25*h}}
  for(const p of T.p){const r=[R0[0]*p[0]+R0[3]*p[1]+R0[6]*p[2],R0[1]*p[0]+R0[4]*p[1]+R0[7]*p[2],R0[2]*p[0]+R0[5]*p[1]+R0[8]*p[2]],d=gy-(this.y+r[1]);if(d<=0)continue;pen=Math.max(pen,d);n++;const c=[w[1]*r[2]-w[2]*r[1],w[2]*r[0]-w[0]*r[2],w[0]*r[1]-w[1]*r[0]],vx=v[0]+c[0],vy=v[1]+c[1],vz=v[2]+c[2];
   if(vy<0){hit=Math.max(hit,-vy);const jn=-(1+(vy<-1?T.e:0))*vy/(this.iM+(r[0]*r[0]+r[2]*r[2])*this.iI),vt=Math.hypot(vx,vz);let jx=0,jz=0;if(vt>1e-4){const jt=Math.min(T.mu*jn,vt/(this.iM+(r[1]*r[1]+.5*(r[0]*r[0]+r[2]*r[2]))*this.iI));jx=-vx/vt*jt;jz=-vz/vt*jt}const J0=[jx,jn,jz];for(let i=0;i<3;i++)v[i]+=J0[i]*this.iM;const t=cross(r,J0);for(let i=0;i<3;i++)w[i]+=t[i]*this.iI}}
  if(pen>0){this.y+=pen*.55;this.M[13]=this.y}
  if(n>=2&&Math.hypot(...v)<.09&&Math.hypot(...w)<.35){if((this.qt+=h)>.35&&!agua){this.zz=1;v.fill(0);w.fill(0)}}else this.qt=0;return hit}
}
// ---------- conjunto de cosas del lugar ----------
const SU={L:[],E:[],telas:[],b:null,pend:[],tn:0,
 mata(g,y){const rd=srand(7);for(let i=0;i<14;i++){const a=rd()*6.28,e=rd();g.leaf([Math.cos(a)*.2*e,y+.08+rd()*.35,Math.sin(a)*.2*e],.42,norm([Math.cos(a)*e,.8,Math.sin(a)*e]),C(0x4f7f30),rd)}for(let i=0;i<8;i++){const a=rd()*6.28;g.ball(Math.cos(a)*.26,y+.18+rd()*.32,Math.sin(a)*.26,.045,C([0xe2455a,0xffd23f,0xffffff,0xf08fc0][rd()*4|0]),2,6)}},
 vaciar(){this.L=[];this.E=[];this.telas=[];this.b=null;this.pend=[]},
 pide(t,x,z,ry=0,y=0){this.pend.push([t,x,z,ry,y])},
 // crea las mallas del lugar; esp = -1 si el mapa va en espejo
 monta(esp=1){const ms={},mk=(t,k=0)=>ms[t+k]||(ms[t+k]=(()=>{const g=new Geo();TIPOS[t].g(g,k);return g.build()})());
  const add=(t,x,z,ry,y,k=0)=>{const o=new Cuerpo(t,x,y,z,ry),e={mesh:mk(t,k),M:o.M,cast:1,nofar:1,two:1,mov:1,hide:0};o.e=e;R.statics.push(e);this.L.push(o);return o};
  let nm=0;for(const[t,x,z,ry,y]of this.pend){const X=x*esp;add(t,X,z,ry*esp,Math.max(y,hgt(X,z)));if(t==='maceta')nm++}
  if(nm){for(let i=0;i<30;i++){const o=add('casco',0,0,0,-50,i%5);o.libre=1;o.e.hide=1}for(let i=0;i<3;i++){const o=add('planta',0,0,0,-50);o.libre=1;o.e.hide=1}}this.pend=[];this.ini=this.L.map(o=>[o.x,o.y,o.z,o.q.slice()])},
 balon(x,z){const g=new Geo();ballGeo(g);const b=new Ball();b.x=b.x0=x;b.z=b.z0=z;b.gy=footY(x,z);b.y=BR+b.gy;b.ev=(k,v)=>{const d=Math.hypot(b.x-HB.x,b.z-HB.z);if(d<22)Snd.play(k==='board'?'bounce':k,v*(1-d/24))};b.e={mesh:g.build(),M:b.matrix(),cast:1,nofar:1,mov:1,hide:0};b.cd=0;R.statics.push(b.e);this.b=b},
 rompe(o,vx,vz){if(o.roto)return;o.roto=1;o.e.hide=1;const D=Math.hypot(o.x-R.cam.t[0],o.z-R.cam.t[2]),vol=clamp(1.2-D/24,0,1);if(vol>0){for(const[f,t]of[[2300,0],[3100,.02],[1750,.045],[2700,.08]])Snd.tone(f*rnd(.9,1.1),t,.09,.07*vol,'triangle',f*.7);Snd.noise(0,.16,.3*vol,2400,.7,700)}
  burst(o.x,o.y,o.z,16,{c:0x4a3222,dust:1,sp:2.2,up:2.2,g:8,size:.07,life:.8,a:.9});burst(o.x,o.y+.3,o.z,12,{c:0xe2455a,shard:1,dust:1,sp:1.6,up:2.4,g:3,size:.07,life:1.6,a:.95});burst(o.x,o.y,o.z,7,{c:0xc98a63,dust:1,sp:.8,up:.6,size:.28,grow:.5,life:.9,a:.3});
  let n=10,p=1;for(const q of this.L){if(!q.libre)continue;const pl=q.t==='planta';if(pl?p<=0:n<=0)continue;pl?p--:n--;const a=rnd(6.283),r=pl?0:rnd(.05,.2);q.libre=0;q.life=pl?24:rnd(14,20);q.s=1;q.x=o.x+Math.cos(a)*r;q.z=o.z+Math.sin(a)*r;q.y=o.y+(pl?.1:rnd(-.1,.18));q.q=norm4([rnd(-1,1),rnd(-1,1),rnd(-1,1),rnd(-1,1)]);if(pl)q.q=o.q.slice();q.v=[vx*.45+Math.cos(a)*rnd(.5,2.1),rnd(.3,1.7),vz*.45+Math.sin(a)*rnd(.5,2.1)];q.w=[rnd(-9,9),rnd(-9,9),rnd(-9,9)];if(pl){q.v=[vx*.35,1,vz*.35];q.w=[rnd(-2,2),0,rnd(-2,2)]}q.zz=0;q.qt=0;q.e.hide=0;q.mat()}},
 // mov: quién empuja [x,z,vx,vz,radio,y]
 step(dt,mov,px,pz){if(dt<=0)return;const n=Math.max(1,Math.ceil(dt/.009)),h=dt/n,L=this.L;
  for(const o of L){if(o.roto||o.libre)continue;const T=o.T;if(o.life>0&&(o.life-=dt)<.5){o.s=Math.max(.02,o.life*2);o.mat();if(o.life<=0){o.libre=1;o.e.hide=1;continue}}
   if(Math.abs(o.x-px)>34||Math.abs(o.z-pz)>34)continue;
   for(const q of mov){const dx=o.x-q[0],dz=o.z-q[1],d=Math.hypot(dx,dz),m=q[4]+T.r*.85;if(d>=m||Math.abs(o.y-.5-(q[5]||0))>1.1||d<1e-4)continue;const nx=dx/d,nz=dz/d,vn=(q[2]-o.v[0])*nx+(q[3]-o.v[2])*nz,sp=Math.hypot(q[2],q[3]);if(T.rompe&&vn>T.rompe+.4){this.rompe(o,q[2],q[3]);break}o.x+=nx*(m-d)*.6;o.z+=nz*(m-d)*.6;
     if(vn>.05){const j=vn*(T.frag?.7:1.12)*T.m,y=T.frag?0:(T.h>.15?.5:.3)*T.r+Math.max(0,sp-4)*-.03;o.empuja([nx*j,Math.min(2.4,sp*.22)*T.m*(T.m<2?1:.35),nz*j],[-nx*T.r*.6,y-.06,-nz*T.r*.6]);if(vn>1.2)Snd.play('touch',T.m>3?1.6:.9)}else{o.zz=0}}
   if(o.zz||o.roto)continue;const v0=Math.hypot(...o.v);let hit=0;for(let i=0;i<n;i++)hit=Math.max(hit,o.step(h,footY));
   {const[a,b]=collide(o.x,o.z,T.r*.7),ex=a-o.x,ez=b-o.z,e=Math.hypot(ex,ez);if(e>1e-4){o.x=a;o.z=b;const nx=ex/e,nz=ez/e,vn=o.v[0]*nx+o.v[2]*nz;if(vn<0){const k=-(1+T.e)*vn;o.v[0]+=nx*k;o.v[2]+=nz*k;hit=Math.max(hit,-vn)}o.mat()}}
   if(T.rompe&&hit>T.rompe)this.rompe(o,o.v[0],o.v[2]);else if(hit>1.3&&v0>.8&&R.time-(o.ts||0)>.12){o.ts=R.time;const D=Math.hypot(o.x-px,o.z-pz);if(D<16){const k=clamp(hit/7,.1,.8)*(1-D/17);o.t==='casco'?Snd.tone(rnd(1900,3000),0,.05,.05*k,'triangle',1500):o.t==='lata'?Snd.tone(rnd(900,1300),0,.09,.10*k,'triangle',820):Snd.noise(0,.07,.22*k,T.m>3?300:620,.9)}}}
  // entre ellos
  for(let i=0;i<L.length;i++){const a=L[i];if(a.roto||a.libre||a.zz)continue;for(let j=0;j<L.length;j++){const b=L[j];if(i===j||b.roto||b.libre||(a.T.frag&&b.T.frag))continue;const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,m=(a.T.r+b.T.r)*.82,d2=dx*dx+dy*dy+dz*dz;if(d2>=m*m||d2<1e-6)continue;const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,nz=dz/d,vn=(a.v[0]-b.v[0])*nx+(a.v[1]-b.v[1])*ny+(a.v[2]-b.v[2])*nz,k=(m-d)/(a.iM+b.iM)*.5;a.x-=nx*k*a.iM;a.z-=nz*k*a.iM;b.x+=nx*k*b.iM;b.z+=nz*k*b.iM;if(vn>0){if(b.T.rompe&&vn>b.T.rompe){this.rompe(b,a.v[0],a.v[2]);continue}const q=vn*1.15/(a.iM+b.iM);a.empuja([-nx*q,-ny*q,-nz*q]);b.empuja([nx*q,ny*q,nz*q],[-nx*b.T.r*.5,.05,-nz*b.T.r*.5])}}}
  for(const o of L)if(!o.zz&&!o.libre)o.M[12]=o.x,o.M[14]=o.z;
  if(this.b)this.bstep(dt,mov,px,pz);
  for(const t of this.telas)if(Math.hypot(t.x-px,t.z-pz)<38)t.step(dt,mov,this.b)},
 // el balón que hay por la calle: se conduce a toques, bota en las paredes y rompe macetas
 bstep(dt,mov,px,pz){const b=this.b;b.cd-=dt;const gy0=footY(b.x,b.z);
  for(const q of mov){const dx=b.x-q[0],dz=b.z-q[1],d=Math.hypot(dx,dz),y=b.y-(q[5]||0);if(d>q[4]+.24||y>1.5||d<1e-4)continue;const sp=Math.hypot(q[2],q[3]),nx=dx/d,nz=dz/d;b.x=q[0]+nx*(q[4]+.25);b.z=q[1]+nz*(q[4]+.25);if(b.cd<=0&&sp>.6){b.cd=.22;const fx=q[2]/sp,fz=q[3]/sp,k=sp>5?sp*1.45+1:sp*1.18+.5;b.vx=(fx*.8+nx*.2)*k;b.vz=(fz*.8+nz*.2)*k;b.vy=sp>5?rnd(1.4,2.8):Math.min(b.vy,0);b.rollSpin(.6);b.toca&&b.toca([nx,0,nz],sp*.03);Snd.play('kick',sp>5?.7:.3)}else if(sp<=.6){const vn=b.vx*nx+b.vz*nz;if(vn<0){b.vx-=1.3*vn*nx;b.vz-=1.3*vn*nz}}}
  const e=.35,sx=(footY(b.x+e,b.z)-footY(b.x-e,b.z))/(2*e),sz=(footY(b.x,b.z+e)-footY(b.x,b.z-e))/(2*e);if(b.y-gy0<BR+.05&&Math.abs(sx)<1.2&&Math.abs(sz)<1.2){b.vx-=sx*GRA*.66*dt;b.vz-=sz*GRA*.66*dt}
  b.y-=gy0;const n=Math.max(1,Math.ceil(b.speed()*dt/.12));for(let i=0;i<n;i++){b.step(dt/n);const[a,c]=b.y<2.6?collide(b.x,b.z,BR):[b.x,b.z],ex=a-b.x,ez=c-b.z,l=Math.hypot(ex,ez);if(l>1e-5){b.x=a;b.z=c;const nx=ex/l,nz=ez/l,vn=b.vx*nx+b.vz*nz;if(vn<0){b.vx-=1.62*vn*nx;b.vz-=1.62*vn*nz;if(vn<-1.5){b.ev('board',clamp(-vn/12,.1,1));b.toca&&b.toca([nx,0,nz],-vn*.022)}}}}
  const gy=footY(b.x,b.z);b.y=Math.max(b.y+gy0,gy+BR);
  for(const o of this.L){if(o.roto||o.libre)continue;const dx=b.x-o.x,dy=b.y-o.y,dz=b.z-o.z,m=BR+o.T.r*.85,d=Math.hypot(dx,dy*.8,dz);if(d>=m||d<1e-4)continue;const nx=dx/d,ny=dy/d,nz=dz/d,vn=(b.vx-o.v[0])*nx+(b.vy-o.v[1])*ny+(b.vz-o.v[2])*nz;b.x+=nx*(m-d);b.z+=nz*(m-d);if(vn<0){const V=-vn;if(o.T.rompe&&V>5.5){this.rompe(o,b.vx*.6,b.vz*.6);b.vx*=.5;b.vz*=.5;continue}const j=1.45*V/(1/.43+o.iM);b.vx+=nx*j/.43;b.vy+=ny*j/.43*.6;b.vz+=nz*j/.43;o.empuja([-nx*j,0,-nz*j],[nx*o.T.r*.7,.1,nz*o.T.r*.7])}}
  // perdido o en el agua: vuelve a su sitio cuando nadie mira
  if(Math.hypot(b.x-px,b.z-pz)>34||gy<-.4&&TH_AGUA||!isFinite(b.x)){if((b.lost=(b.lost||0)+dt)>5){b.stop();b.x=b.x0;b.z=b.z0;b.y=footY(b.x,b.z)+BR;b.lost=0}}else b.lost=0;
  b.e.M=b.matrix()}
};
const norm4=q=>{const l=Math.hypot(...q)||1;return q.map(v=>v/l)};

// ---------- telas: banderas y pendones ----------
class Tela{
 // o: esquina superior fija; u: dirección del lado que se sujeta; d: dirección en la que cae o vuela
 constructor(o,u,d,w,h,nx,ny,col,pin,k={}){this.nx=nx;this.ny=ny;this.x=o[0];this.z=o[2];this.P=[];this.L=[];this.pin=pin;this.k=k;this.acc=0;this.t=rnd(9);const g=new Geo(),id=(i,j)=>i*(ny+1)+j;
  for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){const a=i/nx*w,b=j/ny*h,p=[0,1,2].map(q=>o[q]+u[q]*a+d[q]*b);this.P.push({x:p[0],y:p[1],z:p[2],px:p[0],py:p[1],pz:p[2],pin:pin(i,j,nx,ny)});g.vert(p,col(i/nx,j/ny),2,[i/nx,j/ny])}
  const lk=(a,b)=>{const A=this.P[a],B=this.P[b];this.L.push([a,b,Math.hypot(A.x-B.x,A.y-B.y,A.z-B.z)])};
  for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){if(i<nx)lk(id(i,j),id(i+1,j));if(j<ny)lk(id(i,j),id(i,j+1));if(i<nx&&j<ny){lk(id(i,j),id(i+1,j+1));lk(id(i+1,j),id(i,j+1))}}
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){g.tri(id(i,j),id(i+1,j),id(i,j+1));g.tri(id(i+1,j),id(i+1,j+1),id(i,j+1))}
  this.mesh=g.build(true);this.mesh.bs=[o[0]+u[0]*w/2+d[0]*h/2,o[1]+d[1]*h/2,o[2]+u[2]*w/2+d[2]*h/2,Math.max(w,h)*1.2+.3];for(let i=0;i<40;i++)this.sim(1/60,[],null)}
 mueve(f){for(const p of this.P)if(p.pin)f(p)}
 sim(h,mov,b){this.t+=h;const P=this.P,nx=this.nx,ny=this.ny,f=this.k.f??5.5,W0=viento(this.x,this.z,this.t)*f,dr=this.k.dir||[.85,0,.53];
  for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){const q=i*(ny+1)+j,p=P[q];if(p.pin)continue;const A=P[Math.min(nx,i+1)*(ny+1)+j],B=P[Math.max(0,i-1)*(ny+1)+j],C0=P[i*(ny+1)+Math.min(ny,j+1)],D=P[i*(ny+1)+Math.max(0,j-1)];const n=norm(cross([A.x-B.x,A.y-B.y,A.z-B.z],[C0.x-D.x,C0.y-D.y,C0.z-D.z]));
   const vx=(p.x-p.px)/h,vy=(p.y-p.py)/h,vz=(p.z-p.pz)/h,tu=Math.sin(this.t*7+i*.9+j*1.3)*.35,wn=(dr[0]*W0-vx)*n[0]+(dr[1]*W0-vy)*n[1]+(dr[2]*W0-vz)*n[2]+tu*W0*.5,F=wn*Math.abs(wn)*.16+wn*.9,x=p.x,y=p.y,z=p.z;
   p.x+=(p.x-p.px)*.992+(F*n[0]+dr[0]*W0*.35)*h*h;p.y+=(p.y-p.py)*.992+(F*n[1]-GRA*.75)*h*h;p.z+=(p.z-p.pz)*.992+(F*n[2]+dr[2]*W0*.35)*h*h;p.px=x;p.py=y;p.pz=z;
   for(const m of mov){const ex=p.x-m[0],ez=p.z-m[1],l=Math.hypot(ex,ez),y0=p.y-(m[5]||0);if(l<m[4]-.04&&y0<1.75&&y0>0&&l>1e-4){const k=(m[4]-.04-l)/l;p.x+=ex*k;p.z+=ez*k}}
   if(b){const ex=p.x-b.x,ey=p.y-b.y,ez=p.z-b.z,l=Math.hypot(ex,ey,ez);if(l<BR+.06&&l>1e-4){const k=(BR+.06-l)/l;p.x+=ex*k;p.y+=ey*k;p.z+=ez*k}}}
  for(let k=0;k<5;k++)for(const[a,c,r]of this.L){const A=P[a],B=P[c],x=B.x-A.x,y=B.y-A.y,z=B.z-A.z,d=Math.hypot(x,y,z)||1e-4,f2=(d-r)/d;if(A.pin&&B.pin||f2<0&&f2>-.25)continue;const g=f2/(A.pin||B.pin?1:2)*(f2<0?.3:1);if(!A.pin){A.x+=x*g;A.y+=y*g;A.z+=z*g}if(!B.pin){B.x-=x*g;B.y-=y*g;B.z-=z*g}}}
 step(dt,mov,b){this.acc=Math.min(.05,this.acc+dt);if(this.acc<1/60)return;while(this.acc>=1/60){this.sim(1/60,mov,b);this.acc-=1/60}
  const d=this.mesh.data,P=this.P,nx=this.nx,ny=this.ny;for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){const q=i*(ny+1)+j,p=P[q],o=q*15,A=P[Math.min(nx,i+1)*(ny+1)+j],B=P[Math.max(0,i-1)*(ny+1)+j],C0=P[i*(ny+1)+Math.min(ny,j+1)],D=P[i*(ny+1)+Math.max(0,j-1)],n=norm(cross([A.x-B.x,A.y-B.y,A.z-B.z],[C0.x-D.x,C0.y-D.y,C0.z-D.z]));d[o]=p.x;d[o+1]=p.y;d[o+2]=p.z;d[o+3]=n[0];d[o+4]=n[1];d[o+5]=n[2]}updateMesh(this.mesh)}
}
const ponTela=t=>{R.statics.push({mesh:t.mesh,cast:1,nofar:1,two:1,mov:1});SU.telas.push(t);return t};
// pendón colgado de una farola, con los colores de la ciudad
function pendon(x,z,a,y,c1,c2,g){const u=[Math.cos(a),0,Math.sin(a)],w=.62,h=1.35,o=[x+u[0]*.12,y,z+u[2]*.12];for(const q of[y+.03])g.beam([x,q,z],[x+u[0]*(w+.2),q,z+u[2]*(w+.2)],.022,hierro,23,6);
 return()=>ponTela(new Tela(o,u,[0,-1,0],w,h,5,10,(i,j)=>j>.80&&Math.abs(i-.5)>(1-j)*2.6+.02?c2:Math.abs(j-.34)<.17?c2:c1,(i,j)=>j===0,{f:4.2}))}

// ---------- caídas: el cuerpo se desploma con su peso y luego se recompone ----------
const RJ=[[0,1],[1,2],[2,15],[3,4],[4,5],[6,7],[7,8],[9,10],[10,11],[11,16],[12,13],[13,14],[14,17],[1,3],[1,6],[3,6],[0,9],[0,12],[9,12],[1,9],[1,12],[3,9],[6,12],[3,12],[6,9],[2,3],[2,6],[15,3],[15,6]],
 RR0=[.10,.11,.07,.06,.045,.04,.06,.045,.04,.085,.06,.05,.085,.06,.05,.10,.03,.03],MIN3=[[3,5,.26],[6,8,.26],[9,11,.40],[12,14,.40],[10,13,.13],[11,14,.12],[5,0,.17],[8,0,.17]];
const puntos=c=>{const p=[];for(let i=0;i<15;i++)p.push(c.joint(i));const e=(i,v)=>{const m=c.w[i];return[0,1,2].map(r=>m[r]*v[0]+m[4+r]*v[1]+m[8+r]*v[2]+m[12+r])};p.push(e(2,[0,.2,0]),e(11,[0,-.05,.13]),e(14,[0,-.05,.13]));return p};
class Derrumbe{
 constructor(c,vx,vz){const A=puntos(c);this.c=c;this.t=0;this.w=1;this.out=0;this.x=c.x;this.z=c.z;const s=c.scale;this.s=s;
  const l=Math.hypot(vx,vz)||1,gi=rnd(-1,1);this.P=A.map((p,i)=>{const h=clamp((p[1]-c.y)/1.5/s,0,1),k=.25+1.15*h;return{x:p[0],y:p[1],z:p[2],vx:vx*k+(-vz/l)*gi*(i%3-1)*.6,vy:.5+.5*h*Math.min(1.5,l*.3),vz:vz*k+(vx/l)*gi*(i%3-1)*.6}});
  this.L=RJ.map(([a,b])=>[a,b,Math.hypot(...sub(A[a],A[b]))])}
 // anim: puntos de la postura animada, hacia la que tira el cuerpo para acabar tumbado de forma natural
 step(dt,anim){const c=this.c,P=this.P,n=Math.max(1,Math.ceil(dt/.0085)),h=dt/n,dx=c.x-this.x,dz=c.z-this.z;this.x=c.x;this.z=c.z;if(Math.hypot(dx,dz)>2){for(let i=0;i<18;i++){const p=P[i];p.x+=dx;p.z+=dz}}else for(const p of P){p.x+=dx;p.z+=dz}
  this.t+=dt;if(this.out)this.w=Math.max(0,this.w-dt/.42);const gan=this.t<.28?4:lerp(4,34,sstep(.28,1.1,this.t)),am=this.t<.28?.5:lerp(.5,7,sstep(.28,1.1,this.t));
  for(let q=0;q<n;q++){const ox=P.map(p=>[p.x,p.y,p.z]);for(let i=0;i<18;i++){const p=P[i],a=anim[i];p.vx+=((a[0]-p.x)*gan-p.vx*am)*h;p.vz+=((a[2]-p.z)*gan-p.vz*am)*h;p.vy+=((a[1]-p.y)*gan*.35-p.vy*am*.4-GRA)*h;p.x+=p.vx*h;p.y+=p.vy*h;p.z+=p.vz*h}
   for(let k=0;k<7;k++){for(const[a,b,r]of this.L){const A=P[a],B=P[b],x=B.x-A.x,y=B.y-A.y,z=B.z-A.z,d=Math.hypot(x,y,z)||1e-4,f=(d-r)/d*.5;A.x+=x*f;A.y+=y*f;A.z+=z*f;B.x-=x*f;B.y-=y*f;B.z-=z*f}
    for(const[a,b,r0]of MIN3){const A=P[a],B=P[b],r=r0*this.s,x=B.x-A.x,y=B.y-A.y,z=B.z-A.z,d=Math.hypot(x,y,z)||1e-4;if(d>=r)continue;const f=(d-r)/d*.5;A.x+=x*f;A.y+=y*f;A.z+=z*f;B.x-=x*f;B.y-=y*f;B.z-=z*f}
    for(let i=0;i<18;i++){const p=P[i],y=c.y+RR0[i]*this.s;if(p.y<y)p.y=y}}
   for(let i=0;i<18;i++){const p=P[i],o=ox[i],su=p.y<=c.y+RR0[i]*this.s+.004;p.vx=(p.x-o[0])/h;p.vy=(p.y-o[1])/h;p.vz=(p.z-o[2])/h;if(su){const f=Math.exp(-9*h);if(p.vy<-1.6&&!this.pum){this.pum=1;c.dist<20&&(burst(p.x,c.y+.06,p.z,10,{c:R.suelo===1?0xc9a468:0x5d8a36,dust:1,sp:1.8,up:1.3,g:7,size:.05,life:.5,a:.85}),Snd.noise(0,.12,.18*clamp(1-c.dist/22,0,1),220,.8))}p.vx*=f;p.vz*=f;p.vy=Math.max(p.vy,-p.vy*.12)}const v=Math.hypot(p.vx,p.vy,p.vz);if(v>9){p.vx*=9/v;p.vy*=9/v;p.vz*=9/v}}}}
 // lleva los huesos a los puntos del cuerpo caído
 aplica(anim){const c=this.c,w=this.w*this.w*(3-2*this.w),N=this.P.map((p,i)=>[lerp(anim[i][0],p.x,w),lerp(anim[i][1],p.y,w),lerp(anim[i][2],p.z,w)]),D=[],marco=(Q,a,b,o,u)=>{const x=norm(sub(Q[a],Q[b]));let y=sub(Q[u],Q[o]);const k=dot3(x,y);y=norm(y.map((v,i)=>v-x[i]*k));const z=cross(x,y);return[...x,...y,...z]},
   por=(A,B)=>{/* A·Bᵀ */const o=[];for(let r=0;r<3;r++)for(let q=0;q<3;q++)o[q*3+r]=A[r]*B[q]+A[3+r]*B[3+q]+A[6+r]*B[6+q];return o},ap=(M,v)=>[0,1,2].map(r=>M[r]*v[0]+M[3+r]*v[1]+M[6+r]*v[2]),mm=(A,B)=>{const o=[];for(let q=0;q<3;q++){const v=ap(A,[B[q*3],B[q*3+1],B[q*3+2]]);o.push(...v)}return o},
   giro=(a,b)=>{const v=cross(a,b),k=dot3(a,b);if(k<-.9995)return[1,0,0,0,1,0,0,0,1];const e=1/(1+k),[x,y,z]=v;return[1-e*(y*y+z*z),e*x*y+z,e*x*z-y,e*x*y-z,1-e*(x*x+z*z),e*y*z+x,e*x*z+y,e*y*z-x,1-e*(x*x+y*y)]};
  D[0]=por(marco(N,9,12,0,1),marco(anim,9,12,0,1));D[1]=por(marco(N,3,6,1,2),marco(anim,3,6,1,2));
  const hijo=(i,j,p)=>{const a=ap(D[p],norm(sub(anim[j],anim[i]))),b=norm(sub(N[j],N[i]));D[i]=mm(giro(a,b),D[p])};hijo(2,15,1);for(const[a,b,p]of[[3,4,1],[4,5,3],[6,7,1],[7,8,6],[9,10,0],[10,11,9],[11,16,10],[12,13,0],[13,14,12],[14,17,13]])hijo(a,b,p);D[5]=D[4];D[8]=D[7];D[15]=D[2];D[16]=D[1];
  const O=c.bones,pv=[2,1];for(let i=0;i<17;i++){const M=D[i],q=i<15?i:pv[i-15],o=anim[q],t=N[q];for(const[B,k]of[[O,i*16],[c.w[i],0]])for(let col=0;col<4;col++){const a=k+col*4,v=[B[a]-(col===3?o[0]:0),B[a+1]-(col===3?o[1]:0),B[a+2]-(col===3?o[2]:0)],r=ap(M,v);for(let e=0;e<3;e++)B[a+e]=r[e]+(col===3?t[e]:0)}}}
}
// golpes: el tronco acusa el choque y vuelve con un muelle
function sacude(c,dx,dz,f){const s=Math.sin(c.face),k=Math.cos(c.face),G=c.gol||(c.gol=[0,0,0,0]);G[2]+=clamp((dx*s+dz*k)*f,-9,9);G[3]+=clamp(-(dx*k-dz*s)*f,-9,9)}
// la pisada de cada pie sobre hierba, arena y bruma
function pisadas(L,c){const P=[];L.sort((a,b)=>a.dist-b.dist);for(const k of L){if(P.length>11)break;if(k.hide)continue;const sp=Math.hypot(k.vx,k.vz),d=sp>.2?[k.vx/sp,k.vz/sp]:[0,0];if(k.rag&&k.rag.w>.5){P.push([k.x,k.z,.75,.9,0,0]);continue}for(const i of[11,14]){const j=k.joint?k.joint(i):null;if(j&&j[1]-(k.y||0)<.17)P.push([j[0]+Math.sin(k.face)*.06,j[2]+Math.cos(k.face)*.06,.24,.95,d[0]*.6,d[1]*.6])}}void c;return P}
