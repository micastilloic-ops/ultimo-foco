"use strict";
/* Física del balón y de las redes. Valores de un balón real: 0,43 kg y 11 cm de radio; el aire frena más
   por debajo de unos 12 m/s; el césped devuelve alrededor de un 60-70 % de la velocidad de caída y frena la rodadura. */
const BR=.125,GRAV=9.81,AIRK=.5*1.2*Math.PI*.11*.11/.43,MAGK=AIRK*.11;
const dragC=v=>lerp(.44,.19,sstep(8,17,v));
class Ball{
 constructor(){this.x=0;this.y=BR;this.z=0;this.vx=this.vy=this.vz=0;this.wx=this.wy=this.wz=0;this.rot=[1,0,0,0,1,0,0,0,1];this.posts=[];this.box=null;this.nets=[];this.ev=null;this.hot=0;this.air=0;this.sq=this.sv=0;this.sn=[0,1,0]}
 // el cuero se aplasta contra lo que golpea y recupera con un par de temblores
 toca(n,k){if(k<Math.abs(this.sq)*.6)return;this.sq=Math.min(.34,k);this.sv=0;this.sn=n}
 speed(){return Math.hypot(this.vx,this.vy,this.vz)}
 stop(){this.vx=this.vy=this.vz=this.wx=this.wy=this.wz=0}
 // fuerzas del vuelo: gravedad, resistencia del aire y efecto (Magnus). hot>0 = supertiro, apenas le afecta el peso
 fly(dt){const v=this.speed(),k=AIRK*dragC(v)*v*(1-this.hot*.8),g=GRAV*(1-this.hot*.82),m=MAGK*1.15;const ax=(this.wy*this.vz-this.wz*this.vy)*m-this.vx*k,ay=(this.wz*this.vx-this.wx*this.vz)*m-this.vy*k-g,az=(this.wx*this.vy-this.wy*this.vx)*m-this.vz*k;
  this.vx+=ax*dt;this.vy+=ay*dt;this.vz+=az*dt;this.x+=this.vx*dt;this.y+=this.vy*dt;this.z+=this.vz*dt;const s=Math.exp(-.22*dt);this.wx*=s;this.wy*=s;this.wz*=s}
 step(dt){const n=Math.max(1,Math.ceil(this.speed()*dt/(BR*.6))),h=dt/n;for(let i=0;i<n;i++)this.sub(h);this.spinRot(dt)}
 sub(h){
  const roll=this.y<=BR+.004&&Math.abs(this.vy)<.45;
  if(roll){this.y=BR;this.vy=0;this.air=0;
   const sx=this.vx+this.wz*BR,sz=this.vz-this.wx*BR,s=Math.hypot(sx,sz);if(s>.02){const j=Math.min(s/2.5,.55*GRAV*h)/s;this.vx-=sx*j;this.vz-=sz*j;this.wz-=1.5*sx*j/BR;this.wx+=1.5*sz*j/BR}
   const v=Math.hypot(this.vx,this.vz);if(v>0){const d=Math.min(v,(.85+.035*v+AIRK*.4*v*v)*h),f=(v-d)/v;this.vx*=f;this.vz*=f;this.wx*=f;this.wz*=f}this.wy*=Math.exp(-2.2*h);this.x+=this.vx*h;this.z+=this.vz*h}
  else{this.fly(h);this.air+=h;if(this.y<BR&&this.vy<0){const vn=-this.vy,e=clamp(.72-.014*vn,.46,.7);this.y=BR;this.vy=vn*e;if(vn>1.2)this.toca([0,1,0],vn*.026);
    // el roce en el bote cambia velocidad por giro
    const sx=this.vx+this.wz*BR,sz=this.vz-this.wx*BR,s=Math.hypot(sx,sz);if(s>.01){const j=Math.min(s/2.5,.5*(1+e)*vn)/s;this.vx-=sx*j;this.vz-=sz*j;this.wz-=1.5*sx*j/BR;this.wx+=1.5*sz*j/BR}
    if(vn>.9&&this.ev)this.ev('bounce',clamp(vn/9,.1,1));if(this.vy<.5)this.vy=0}}
  for(const p of this.posts)this.capsule(p);
  if(this.box){const b=this.box;for(const[k,v,l]of[['x','vx',b.x],['z','vz',b.z]]){const s=Math.sign(this[k]);if(Math.abs(this[k])>l-BR&&this[v]*s>0){if(this.y<b.h+.05){this[k]=s*(l-BR);const f=Math.abs(this[v]);this[v]*=-.55;this.vx*=k==='x'?1:.85;this.vz*=k==='z'?1:.85;if(f>1.5&&this.ev)this.ev('board',clamp(f/14,.1,1))}else if(Math.abs(this[k])>l+3){this[k]=s*(l+3);this[v]*=-.3}}}}
  for(const n of this.nets)n.hit(this,h)}
 capsule(p){const[a,b,r]=p,d=sub(b,a),l=dot3(d,d),q=[this.x-a[0],this.y-a[1],this.z-a[2]],t=clamp(dot3(q,d)/l,0,1),n=[q[0]-d[0]*t,q[1]-d[1]*t,q[2]-d[2]*t],k=Math.hypot(...n),R0=r+BR;if(k>=R0||k<1e-5)return;const u=n.map(v=>v/k),vn=this.vx*u[0]+this.vy*u[1]+this.vz*u[2];if(vn<-2)this.toca(u,-vn*.02);this.x+=u[0]*(R0-k);this.y+=u[1]*(R0-k);this.z+=u[2]*(R0-k);
  if(vn<0){const j=-(1+.7)*vn;this.vx+=u[0]*j;this.vy+=u[1]*j;this.vz+=u[2]*j;this.wx*=.6;this.wy*=.6;this.wz*=.6;if(vn<-1.2&&this.ev)this.ev('post',clamp(-vn/16,.2,1))}}
 spinRot(dt){{const h=Math.min(dt,.033)/3;for(let i=0;i<3;i++){this.sv+=(-this.sq*5200-this.sv*26)*h*.5;this.sq+=this.sv*h*.5}if(Math.abs(this.sq)<.002&&Math.abs(this.sv)<.05)this.sq=this.sv=0}const w=Math.hypot(this.wx,this.wy,this.wz),a=w*dt;if(a<1e-5)return;const x=this.wx/w,y=this.wy/w,z=this.wz/w,c=Math.cos(a),s=Math.sin(a),t=1-c,m=[t*x*x+c,t*x*y+s*z,t*x*z-s*y,t*x*y-s*z,t*y*y+c,t*y*z+s*x,t*x*z+s*y,t*y*z-s*x,t*z*z+c],r=this.rot,o=[];
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*3+j]=m[j]*r[i*3]+m[3+j]*r[i*3+1]+m[6+j]*r[i*3+2];const X=norm(o.slice(0,3)),Y0=o.slice(3,6),d=dot3(X,Y0),Y=norm(sub(Y0,X.map(v=>v*d))),Z=cross(X,Y);this.rot=[...X,...Y,...Z]}
 // a mucha velocidad el balón se estira en la dirección del vuelo, como en la animación dibujada
 matrix(){const r=this.rot.slice(),v=this.speed(),k=(this.hot?.55:.38)*sstep(15,34,v);if(k>.01){const d=[this.vx/v,this.vy/v,this.vz/v];for(let i=0;i<9;i+=3){const q=r[i]*d[0]+r[i+1]*d[1]+r[i+2]*d[2];for(let j=0;j<3;j++)r[i+j]=(r[i+j]+d[j]*q*(k*1.35))*(1-k*.28)}}{const q0=clamp(this.sq,-.25,.34);if(Math.abs(q0)>.003){const d=this.sn;for(let i=0;i<9;i+=3){const q=r[i]*d[0]+r[i+1]*d[1]+r[i+2]*d[2];for(let j=0;j<3;j++)r[i+j]=(r[i+j]-d[j]*q*q0*1.45)*(1+q0*.45)}}}return new Float32Array([r[0],r[1],r[2],0,r[3],r[4],r[5],0,r[6],r[7],r[8],0,this.x,this.y,this.z,1])}
 // giro que corresponde a rodar sin deslizar
 rollSpin(k=1){this.wx=this.vz/BR*k;this.wz=-this.vx/BR*k}
}
// posición tras T segundos de vuelo libre
function flight(p,v,w,T,hot=0){const b=new Ball();b.x=p[0];b.y=p[1];b.z=p[2];b.vx=v[0];b.vy=v[1];b.vz=v[2];b.wx=w[0];b.wy=w[1];b.wz=w[2];b.hot=hot;const n=Math.max(6,Math.ceil(T*90)),h=T/n;for(let i=0;i<n;i++)b.fly(h);return[b.x,b.y,b.z]}
// velocidad inicial para llegar de a hasta c en T segundos, con efecto w (se corrige simulando el vuelo)
function solveKick(a,c,T,w=[0,0,0],hot=0){let v=[(c[0]-a[0])/T,(c[1]-a[1])/T+GRAV*(1-hot*.82)*T/2,(c[2]-a[2])/T];for(let i=0;i<6;i++){const e=sub(c,flight(a,v,w,T,hot));v=add(v,e,1/T);if(Math.hypot(...e)<.01)break}return v}
// golpeo a ras de césped: rapidez necesaria para llegar rodando a d metros con velocidad final vf
function rollSpeed(d,vf=5){let v=vf;for(let i=0;i<40;i++){const s=d/40;v=Math.sqrt(v*v+2*s*(.85+.035*v+AIRK*.4*v*v))}return v}

// ---------- red: tela de partículas ----------
class Net{
 constructor(gw,gh,zl,side0,depth){ // paños: fondo+laterales en un solo tejido, y techo
  this.s=side0;this.zl=zl;this.P=[];this.L=[];this.act=0;const D=depth,g=new Geo(),s=side0,TB=gh*.86,Db=D*.45;
  const wall=(u)=>{// u 0..1 recorre lateral izquierdo, fondo y lateral derecho
   const per=D*2+gw*2,q=u*per;return q<D?[-gw,q]:q<D+gw*2?[-gw+q-D,D]:[gw,per-q]};
  const NU=30,NV=9,TU=18,TV=4,id=(i,j)=>i*(NV+1)+j;
  for(let i=0;i<=NU;i++)for(let j=0;j<=NV;j++){const[x,d]=wall(i/NU),v=j/NV,top=lerp(gh,TB,clamp(d/D,0,1)),dz=lerp(d*(Db/D),d,v);this.add([x,top*(1-v),zl+s*dz],i===0||i===NU||j===NV||(j===0&&(i%5===0||d<D*.9)))}
  this.o2=this.P.length;for(let i=0;i<=TU;i++)for(let j=0;j<=TV;j++){const v=j/TV;this.add([lerp(-gw,gw,i/TU),lerp(gh,TB,v),zl+s*Db*v],j===0||i===0||i===TU||j===TV)}
  const lk=(a,b)=>{const A=this.P[a],B=this.P[b];this.L.push([a,b,Math.hypot(A.x-B.x,A.y-B.y,A.z-B.z)*1.045])};
  for(let i=0;i<=NU;i++)for(let j=0;j<=NV;j++){if(i<NU)lk(id(i,j),id(i+1,j));if(j<NV)lk(id(i,j),id(i,j+1))}const i2=(i,j)=>this.o2+i*(TV+1)+j;for(let i=0;i<=TU;i++)for(let j=0;j<=TV;j++){if(i<TU)lk(i2(i,j),i2(i+1,j));if(j<TV)lk(i2(i,j),i2(i,j+1))}
  const c=[.9,.92,.94],M0=.13,per=D*2+gw*2;for(let i=0;i<=NU;i++)for(let j=0;j<=NV;j++)g.vert(this.pos(id(i,j)),c,22,[i/NU*per/M0,j/NV*gh/M0],[0,0,1]);for(let i=0;i<=TU;i++)for(let j=0;j<=TV;j++)g.vert(this.pos(i2(i,j)),c,22,[i/TU*gw*2/M0,j/TV*Db/M0],[0,0,1]);
  const q=(a,b,c2,d)=>{g.tri(a,b,c2);g.tri(c2,b,d)};for(let i=0;i<NU;i++)for(let j=0;j<NV;j++)q(id(i,j),id(i+1,j),id(i,j+1),id(i+1,j+1));for(let i=0;i<TU;i++)for(let j=0;j<TV;j++)q(i2(i,j),i2(i+1,j),i2(i,j+1),i2(i+1,j+1));
  this.mesh=g.build(true);this.act=1.2;for(let i=0;i<50;i++)this.sim(1/60);this.act=0;this.sync()}
 pos(i){const p=this.P[i];return[p.x,p.y,p.z]}
 add(p,pin){this.P.push({x:p[0],y:p[1],z:p[2],px:p[0],py:p[1],pz:p[2],pin})}
 hit(b,h){const dz=(b.z-this.zl)*this.s;if(dz<-.4||dz>4.5||Math.abs(b.x)>7)return;let n=0;const R0=BR+.05;for(const p of this.P){const x=p.x-b.x,y=p.y-b.y,z=p.z-b.z,d=x*x+y*y+z*z;if(d>.11)continue;const l=Math.sqrt(d)||.001,ux=x/l,uy=y/l,uz=z/l,vn=b.vx*ux+b.vy*uy+b.vz*uz;
   if(l<.33){if(l<R0+.05&&!p.pin){const k=R0+.05-l;p.x+=ux*k;p.y+=uy*k;p.z+=uz*k}if(vn>0){const f=Math.min(.5,(p.pin?9:4.2)*h*(1+vn*.35));b.vx-=ux*vn*f;b.vy-=uy*vn*f;b.vz-=uz*vn*f;if(!p.pin){const m=vn*h*.62;p.x+=ux*m;p.y+=uy*m;p.z+=uz*m}n++}}}
  if(n){if(this.act<=0&&b.speed()>2&&b.ev)b.ev('net',clamp(b.speed()/22,.2,1));this.act=2.4;const f=Math.exp(-3.5*h*Math.min(n,4));b.vx*=f;b.vz*=f;b.vy*=f}
  // la red no se atraviesa
  const lim=this.D||2.6;if(dz>lim){b.z=this.zl+this.s*lim;b.vz*=-.15}}
 sim(dt){const h=Math.min(dt,.02),g=GRAV*h*h*.55;for(const p of this.P){if(p.pin)continue;const x=p.x,y=p.y,z=p.z;p.x+=(p.x-p.px)*.965;p.y+=(p.y-p.py)*.965-g;p.z+=(p.z-p.pz)*.965;p.px=x;p.py=y;p.pz=z;if(p.y<.02)p.y=.02}
  for(let k=0;k<4;k++)for(const[a,b,r]of this.L){const A=this.P[a],B=this.P[b],x=B.x-A.x,y=B.y-A.y,z=B.z-A.z,d=Math.hypot(x,y,z)||.001;if(d<=r)continue;const f=(d-r)/d/(A.pin||B.pin?1:2);if(!A.pin){A.x+=x*f;A.y+=y*f;A.z+=z*f}if(!B.pin){B.x-=x*f;B.y-=y*f;B.z-=z*f}}}
 sync(){const d=this.mesh.data;this.P.forEach((p,i)=>{d[i*15]=p.x;d[i*15+1]=p.y;d[i*15+2]=p.z});updateMesh(this.mesh)}
 step(dt){if(this.act<=0)return;this.act-=dt;this.sim(dt);this.sync()}
}
