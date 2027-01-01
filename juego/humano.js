"use strict";
/* Personas: anatomía esculpida para este juego, gestos por deformación, pelo que crece mechón a mechón y animación con apoyo real de los pies. */
const FR=Math.PI/2,frac=v=>v-Math.floor(v),TMPB=new Float32Array(16),TMPL=new Float32Array(16);
// ---------- datos del modelo ----------
const MB=(()=>{const s=atob(MODELO_B),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b.buffer})();
const DT={int16:Int16Array,int8:Int8Array,uint16:Uint16Array,uint8:Uint8Array},md=n=>{const[o,l,t]=MODELO[n];return new DT[t](MB,o,l)};
const SLOT=MODELO.SL,PO=MODELO.pose,CM=.01,HCM=.0111*1.46; // escala de la cabeza
// huesos: 0 pelvis 1 pecho 2 cabeza 3-5 brazo izq 6-8 brazo der 9-11 pierna izq 12-14 pierna der 15 pelo 16 libre
const PAR=[-1,0,1,1,3,4,1,6,7,0,9,10,0,12,13,2,1];
const J0=[[0,.9,0],[0,1.06,-.005],[0,1.452,-.018],[.163,1.385,-.01],[.163,1.105,-.01],[.163,.859,-.01],[-.163,1.385,-.01],[-.163,1.105,-.01],[-.163,.859,-.01],[.088,.875,0],[.09,.47,.003],[.09,.085,-.015],[-.088,.875,0],[-.09,.47,.003],[-.09,.085,-.015],[0,1.6,-.09],[0,1.32,-.1]];
// ---------- proporciones ----------
// lo esculpido es un adulto; el juego usa un deportista joven de estilo japonés: torso corto y estrecho, piernas largas, cabeza algo mayor
const curve=(...k)=>{const n=k.length/2,X=[],Y=[],D=[],m=[];for(let i=0;i<n;i++){X.push(k[i*2]);Y.push(k[i*2+1])}for(let i=0;i<n-1;i++)D.push((Y[i+1]-Y[i])/(X[i+1]-X[i]));m[0]=D[0];m[n-1]=D[n-2];for(let i=1;i<n-1;i++)m[i]=D[i-1]*D[i]<=0?0:2*D[i-1]*D[i]/(D[i-1]+D[i]);
 const T=new Float32Array(402);for(let j=0;j<=400;j++){const x=j/400*1.6;let i=0;while(i<n-2&&x>X[i+1])i++;const h=X[i+1]-X[i],t=(x-X[i])/h;T[j]=x<X[0]?Y[0]+(x-X[0])*m[0]:x>X[n-1]?Y[n-1]+(x-X[n-1])*m[n-1]:Y[i]*(1+2*t)*(1-t)*(1-t)+m[i]*h*t*(1-t)*(1-t)+Y[i+1]*t*t*(3-2*t)+m[i+1]*h*t*t*(t-1)}T[401]=T[400];
 return x=>{const q=x<0?0:x>1.6?400:x*250,i=q|0;return T[i]+(T[i+1]-T[i])*(q-i)}};
const VY=curve(0,0,.085,.088,.47,.486,.875,.904,.98,.992,1.06,1.055,1.2,1.152,1.385,1.288,1.452,1.352,1.52,1.420), // altura del cuerpo
 VS=curve(0,0,.79,.838,.90,.924,.98,.992,1.06,1.055,1.2,1.152,1.385,1.288,1.452,1.352,1.52,1.420), // bajo de la camiseta, más corto
 VW=curve(0,.93,.70,.93,.80,.86,.90,.775,1.0,.725,1.1,.715,1.22,.745,1.34,.765,1.40,.77,1.46,.755), // ancho
 VD=curve(0,.97,.70,.97,.80,.91,.92,.86,1.05,.83,1.22,.87,1.36,.90,1.46,.88); // fondo
const PRO={sh:.755,arm:.925,ar:.88,hand:.985,hipx:.885,leg:.935,foot:1.02,head:1.46};
const J=J0.map(([x,y,z],i)=>i>=3&&i<=8?[x*PRO.sh,VY(1.385)-[0,.28,.526][(i-3)%3]*PRO.arm,z]:i>=9&&i<=14?[x*PRO.hipx,VY(y),z]:i===16?[0,VY(y),z*.88]:[x,VY(y),z*.9]),HO=[0,1.517,-.002];J[15]=[0,HO[1]+.037*PRO.head,-.09*PRO.head];
const HEADY=HO[1]+.024; // altura del centro de la cara
const L1=J[9][1]-J[10][1],L2=J[10][1]-J[11][1],PY=J[0][1];
// rotación de cada hueso del brazo en la pose de modelado
const RZ=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,s,0,-s,c,0,0,0,1]},RX=a=>{const c=Math.cos(a),s=Math.sin(a);return[1,0,0,0,c,s,0,-s,c]},M3=(a,b)=>{const o=[];for(let c=0;c<3;c++)for(let r=0;r<3;r++)o[c*3+r]=a[r]*b[c*3]+a[3+r]*b[c*3+1]+a[6+r]*b[c*3+2];return o};
const BR0=(()=>{const o=[];for(const s of[1,-1]){const u=RZ(s*PO.A),f=M3(u,RX(-PO.FX));o.push(u,f,f)}return o})();
const BP=s=>[PO.SH,PO.EL,PO.WR].map(p=>[s*p[0]*CM,p[1]*CM,p[2]*CM]);
// ---------- cráneo: radio en cualquier dirección (cm, centro 0,3.2,-.6) ----------
const CR=md('cran'),[CE,CA]=MODELO.cranDim,CC=[0,3.2,-.6];
function skull(x,y,z){const l=Math.hypot(x,y,z)||1e-6,el=Math.asin(clamp(y/l,-1,1)),az=Math.abs(Math.atan2(x,z));let a=az/Math.PI*(CA-1),e=clamp((el+1.35)/(1.35+FR)*(CE-1),0,CE-1.001);a=Math.min(a,CA-1.001);const i=a|0,j=e|0;a-=i;e-=j;return((CR[j*CA+i]*(1-a)+CR[j*CA+i+1]*a)*(1-e)+(CR[(j+1)*CA+i]*(1-a)+CR[(j+1)*CA+i+1]*a)*e)*.001}
const dirS=(az,el)=>[Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)];
const scalp=(az,el,off=0)=>{const d=dirS(az,el),r=skull(...d)+off;return[CC[0]+d[0]*r,CC[1]+d[1]*r,CC[2]+d[2]*r]};
// zona con pelo (0..1), igual que la pintada en la textura
function hairZone(X,y,z){const x=Math.abs(X),fr0=sstep(-.35,.75,y-(7.3+.25*Math.cos(x*.9)-sstep(3.6,6.2,x)*3.2))*sstep(2,5,y),bk=(y>-1.4?sstep(3.1,1.9,z+.22*(y-1)):sstep(-.9,-2.3,z+.35*(y+1.4)))*sstep(-7.6,-5.8,y);let s=Math.max(fr0,bk);if(y<4.4&&z>2.9)s*=y>-1.2?sstep(4.6,2.6,z):0;return s}
// ---------- constructor de vértices ----------
// material: 0 cara 1 mucosa 2 ojo 3 pestaña 4 ceja 5 diente 6 boca 7 piel 8 camiseta 9 punto 10 tela 11 cuero 12 goma 13 guante 14 pelo 15 pelo macizo 16 prenda lisa 17 metal/plástico 18 cristal
const packN=(x,y,z)=>{const k=v=>Math.round(clamp(v,-1,1)*511)&1023;return k(x)|k(y)<<10|k(z)<<20};
class HB0{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.b=[];this.w=[];this.t=[];this.a=[];this.k=0}
 v(p,n,u,c,m,b,w,ao=1,fl=0,un=0){m|=un<<5;this.p.push(p[0],p[1],p[2]);this.n.push(n[0],n[1],n[2]);this.u.push(u[0],u[1]);this.c.push(c[0],c[1],c[2],m);this.b.push(b[0],b[1],b[2],fl);this.w.push(w[0],w[1],w[2],ao);return this.k++}
 build(){const N=this.k,buf=new ArrayBuffer(N*32),f=new Float32Array(buf),i32=new Int32Array(buf),u16=new Uint16Array(buf),u8=new Uint8Array(buf);const{p,n,u,c,b,w}=this;
  for(let i=0;i<N;i++){const o=i*32,q=i*8;f[q]=p[i*3];f[q+1]=p[i*3+1];f[q+2]=p[i*3+2];i32[q+3]=packN(n[i*3],n[i*3+1],n[i*3+2]);u16[i*16+8]=clamp(u[i*2],0,1)*65535;u16[i*16+9]=clamp(u[i*2+1],0,1)*65535;for(let k=0;k<3;k++)u8[o+20+k]=clamp(c[i*4+k],0,1)*255+.5;u8[o+23]=c[i*4+3];for(let k=0;k<3;k++){u8[o+24+k]=b[i*4+k];u8[o+28+k]=w[i*4+k]*255+.5}u8[o+27]=clamp(b[i*4+3],0,1)*255;u8[o+31]=clamp(w[i*4+3],0,1)*255}
  return humMesh(buf,this.t,this.a)}}
function humMesh(buf,t,a){const vao=gl.createVertexArray();gl.bindVertexArray(vao);const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,buf,gl.DYNAMIC_DRAW);
 for(const[l,s,ty,nm,o]of[[0,3,gl.FLOAT,false,0],[1,4,gl.INT_2_10_10_10_REV,true,12],[2,2,gl.UNSIGNED_SHORT,true,16],[3,4,gl.UNSIGNED_BYTE,true,20],[4,4,gl.UNSIGNED_BYTE,false,24],[5,4,gl.UNSIGNED_BYTE,true,28]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,ty,nm,32,o)}
 const ix=new Uint16Array(t.length+a.length);ix.set(t);ix.set(a,t.length);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);gl.bindVertexArray(null);return{vao,vb,ib,n:t.length,na:a.length,buf}}
// ---------- cabeza ----------
const HP0=md('hP'),HN0=md('hN'),HU0=md('hU'),HM0=md('hM'),HA0=md('hA'),HW0=md('hW'),HT=[md('hT0'),md('hT1'),md('hT2')],HNV=HM0.length;
const HMAT=[0,1,2,3,4,5,6,7];
// identidad: suma de rasgos sobre la cara base
function faceShape(id){const P=new Float32Array(HNV*3),N=new Float32Array(HNV*3);for(let i=0;i<HNV*3;i++){P[i]=HP0[i]/2000;N[i]=HN0[i]/32767}
 for(const k in id){const w=id[k];if(!w||!MODELO['d_'+k])continue;const d=md('d_'+k),n=md('n_'+k),s=w*MODELO['s_'+k]/127,q=w/127;for(let i=0;i<HNV*3;i++){P[i]+=d[i]*s;N[i]+=n[i]*q}}
 // la base del cuello se estrecha para entrar en el cuello de la camiseta
 for(let i=0;i<HNV*3;i+=3){const y=P[i+1];if(y<-8){const k=1-.24*sstep(-8,-11.8,y);P[i]*=k;P[i+2]=-1.4+(P[i+2]+1.4)*k}}return{P,N}}
const GEST=['cierra','sonr','abre','ceno','alza'],GD=GEST.map(k=>({d:md('d_'+k),n:md('n_'+k),s:MODELO['s_'+k]/127}));
// añade la cabeza a un constructor; devuelve la lista de vértices de origen para poder moverla después
function addHead(g,fs,lod,skin,hc,brow,hs,hw){const T=HT[lod],map=new Int32Array(HNV*2).fill(-1),src=[],WH=[.92,.72,.7];
 const put=(i,s)=>{const k=i*2+(s<0?1:0);if(map[k]>=0)return map[k];const m=HM0[i],x=fs.P[i*3]*s,y=fs.P[i*3+1],z=fs.P[i*3+2],w=HW0[i]/255,c=m===4?brow:m===3?[.05,.035,.03]:m===7||m===0||m===1?skin:[1,1,1];src.push(i,s);
  return map[k]=g.v([HO[0]+x*hs*hw,HO[1]+y*hs,HO[2]+z*hs],[fs.N[i*3]*s,fs.N[i*3+1],fs.N[i*3+2]],[HU0[i*2]/65535,HU0[i*2+1]/65535],c,HMAT[m],[2,1,0],[w,1-w,0],HA0[i]/255,0,m===0?z<-1.2&&y<-8.2?3:z<1.8&&y<-9.8?2:0:0)};
 for(let q=0;q<T.length;q+=3){const m=HM0[T[q]],L=m===3||m===4?g.a:g.t;for(const s of[1,-1]){const a=put(T[q],s),b=put(T[q+1],s),c=put(T[q+2],s);s>0?L.push(a,b,c):L.push(a,c,b)}}
 return new Int32Array(src)}
// ---------- cuerpo y ropa ----------
const SMAT={cara:0,piel:7,camiseta:8,puno:9,pantalon:10,ribete:9,media:9,mediab:9,bota:11,suela:12,guante:13,civil:10,vaquero:10,falda:10,cordon:16};
// cuánto se hunde una pieza bajo la prenda que la tapa (niveles de 8 mm hacia el fondo de la vista)
function under(n,x,y,z,o,s){let d=0;x=Math.abs(x);if(s===SLOT.puno||s===SLOT.ribete)return 0;if(n==='camiseta'||n==='larga'){if(y>1.385&&Math.hypot(x,z+.022)<.096)return 1;if(n==='larga')return x>.222&&y<.915?1:0;if(x<.17)return 0;const S=BP(1),l=sub(S[1],S[0]);return dot3(sub([x,y,z],S[0]),l)/Math.hypot(...l)>.162?1:0}if(n==='pantalon'&&y<.615)return 1;if(n==='pantalon'||n==='vaquero'||n==='falda')d=7*sstep(.772,.85,y);else if(n==='piernas')d=o.y0?0:Math.max(5*sstep(.545,.61,y),1.4*sstep(.452,.430,y));else if(n==='brazos'){const S=BP(1),l=sub(S[1],S[0]),L=Math.hypot(...l),t=dot3(sub([x,y,z],S[0]),l)/L;d=3.2*sstep(.215,.15,t)}else if(n==='escote')d=z<-.034?5:2.2*sstep(.062,.074,Math.hypot(x,z+.022));else if(n==='manos'&&o.long){const S=BP(1),l=sub(S[2],S[1]),L=Math.hypot(...l),t=dot3(sub([x,y,z],S[2]),l)/L;d=1.5*sstep(.016,-.004,t)}return Math.min(7,Math.round(d))}
// tira del cuello más baja y abierta: borde inferior (altura y radio) según el ángulo
const CUA=[0,30,60,80,100,125,150,180],CUY=[1.4075,1.4120,1.4285,1.4450,1.4620,1.4725,1.4718,1.4710],CUR=[.0855,.0925,.0945,.0940,.0915,.0835,.0770,.0755];
const itab=(X,Y,x)=>{let i=0;while(i<X.length-2&&x>X[i+1])i++;return Y[i]+(Y[i+1]-Y[i])*(x-X[i])/(X[i+1]-X[i])};
function cuello(q){const z=q[2]+.022,r=Math.hypot(q[0],z);if(q[1]<1.395||r>.098)return;const a=Math.abs(Math.atan2(q[0],z))*57.29578,yl=itab(CUA,CUY,a),ro=itab(CUA,CUR,a),r2=ro-(ro-r)*.70,k=r2/r;q[0]*=k;q[2]=z*k-.022;q[1]=yl+(q[1]-yl)*.56}
function addPart(g,name,lod,col,shape,o={}){const n=name+lod,P=md(n+'P'),N=md(n+'N'),U=md(n+'U'),S=md(n+'S'),B=md(n+'B'),W=md(n+'W'),A=md(n+'A'),F=md(n+'F'),T=md(n+'T'),b0=g.k,q=[0,0,0],nn=[0,0,0];
 for(let i=0;i<S.length;i++){q[0]=P[i*3]/200*CM;q[1]=P[i*3+1]/200*CM;q[2]=P[i*3+2]/200*CM;let wa=0;for(let c=0;c<3;c++)if(B[i*3+c]>2&&B[i*3+c]<9)wa+=W[i*3+c];nn[0]=N[i*3]/32767;nn[1]=N[i*3+1]/32767;nn[2]=N[i*3+2]/32767;const s=S[i];if(s===SLOT.puno&&(name==='camiseta'||name==='larga'))cuello(q);shape(q,name,wa/255,o,nn);g.v(q,nn,[U[i*2]/65535,U[i*2+1]/65535],col[s]||[.5,.5,.5],o.mat&&o.mat[s]!==undefined?o.mat[s]:SM[s],[B[i*3],B[i*3+1],B[i*3+2]],[W[i*3]/255,W[i*3+1]/255,W[i*3+2]/255],A[i]/255,F[i]/255,under(name,P[i*3]/200*CM,P[i*3+1]/200*CM,P[i*3+2]/200*CM,o,s))}
 const hid=(n===undefined)?0:(name==='pantalon'||name==='vaquero'||name==='falda')?.935*200/CM:0;for(let i=0;i<T.length;i+=3){if(hid&&P[T[i]*3+1]>hid&&P[T[i+1]*3+1]>hid&&P[T[i+2]*3+1]>hid)continue;g.t.push(T[i]+b0,T[i+1]+b0,T[i+2]+b0)}}
const SM=[];for(const k in SLOT)SM[SLOT[k]]=SMAT[k]??7;
// complexión: ancho, hombros y caderas según la persona, más las proporciones del juego; mueve también las articulaciones
function physique(k){const w=k.w||1,f=k.fem?1:0,q=1+(w-1)*.8,sh=(1+(w-1)*.55)*(f?.925:1),lim=(1+(w-1)*.7)*(f?.9:1),hip=(1+(w-1)*.6)*(f?1.0:1),S=BP(1),J1=J.map(p=>p.slice());
 for(const i of[3,4,5,6,7,8])J1[i][0]*=sh;for(const i of[9,10,11,12,13,14])J1[i][0]*=hip;
 // articulaciones del brazo en la pose de modelado, ya con las proporciones del juego
 const A1=[S[0][0]*PRO.sh*sh,VY(S[0][1]),S[0][2]],E1=[0,1,2].map(i=>A1[i]+(S[1][i]-S[0][i])*PRO.arm),W1=[0,1,2].map(i=>E1[i]+(S[2][i]-S[1][i])*PRO.arm),S1=[A1,E1,W1];
 const prof=y=>{const t=sstep(.93,1.12,y),u=sstep(1.14,1.34,y);return lerp(lerp(q*(f?1.02:1),q*(f?.9:1),t),lerp(q,sh,.8)*(f?.985:1),u)};
 const nk=(f?.94:1+(w-1)*.35)*.90;
 const torso=(p,n,o,N)=>{const y=p[1],top=n==='escote'||n==='camiseta'||n==='larga',sk=n==='pantalon'||n==='vaquero'||n==='falda',r=top?lerp(prof(y),nk,sstep(1.375,1.465,y)):prof(y),x0=p[0];p[0]*=r;p[2]*=lerp(1,r,.85);
  if(f&&(n==='camiseta'||n==='larga')&&p[2]>0){const x=Math.abs(x0);p[2]+=.016*Math.exp(-(((x-.070)/.060)**2)-(((y-1.262)/.060)**2))}
  if(w>1.08&&y<1.25&&y>.86&&p[2]>0&&n!=='escote')p[2]+=(w-1.08)*.14*Math.exp(-(((y-1.05)/.13)**2));
  if(top&&n!=='escote'&&y<.93){const t=1+.055*sstep(.93,.81,y);p[0]*=t;p[2]*=t}
  if(sk){const t=1-(n==='pantalon'?.13:n==='falda'?.24:.17)*sstep(n==='falda'?.72:.80,.865,y);p[0]*=t;p[2]*=t}
  const Y=top?VS:VY,a=VW(y),c=VD(y);
  if(N){const e=.012,Yd=Math.max(.3,(Y(y+e)-Y(y-e))/(2*e)),ad=(VW(y+e)-VW(y-e))/(2*e),cd=(VD(y+e)-VD(y-e))/(2*e),nx=N[0]/a,nz=N[2]/c,ny=(N[1]-p[0]*ad*nx-p[2]*cd*nz)/Yd,l=Math.hypot(nx,ny,nz)||1;N[0]=nx/l;N[1]=ny/l;N[2]=nz/l}
  p[0]*=a;p[2]*=c;
  if(n==='falda'&&o.y0){const t=clamp((1.01-y)/.6,0,1);p[1]=VY(1.01)-t*(VY(1.01)-VY(o.y0))}else p[1]=Y(y)-(n==='pantalon'?.024*sstep(.80,.60,y):0)};
 const arm=(p,n,o)=>{const s=p[0]<0?-1:1,x=p[0]*s,A=S[0],E=S[1],Wr=S[2],hd=n==='manos'||n==='guantes';
  if(hd){const r=n==='manos'?PRO.hand*(1+(lim-1)*.5):PRO.hand;p[0]=s*(W1[0]+(x-Wr[0])*r);p[1]=W1[1]+(p[1]-Wr[1])*r;p[2]=W1[2]+(p[2]-Wr[2])*r;return}
  const fo=(x-E[0])*(Wr[0]-E[0])+(p[1]-E[1])*(Wr[1]-E[1])+(p[2]-E[2])*(Wr[2]-E[2]),i=fo>0?1:0,a=S[i],c=S[i+1],a1=S1[i],c1=S1[i+1],l=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],L=l[0]*l[0]+l[1]*l[1]+l[2]*l[2],t=((x-a[0])*l[0]+(p[1]-a[1])*l[1]+(p[2]-a[2])*l[2])/L,qx=a[0]+l[0]*t,qy=a[1]+l[1]*t,qz=a[2]+l[2]*t;let r=lim*PRO.ar;
  if(n==='brazos'&&i)r*=lerp(1,1/PRO.ar*PRO.hand,sstep(.72,1.,t)); // la muñeca casa con la mano
  if(o.cap&&s>0&&n==='camiseta'&&fo<=0){const d=Math.hypot(x-qx,p[1]-qy,p[2]-qz)*r,al=Math.sqrt(L)*PRO.arm*t,k=sstep(CAPT[0]-.03,CAPT[0]+.004,al)*sstep(CAPT[1]+.03,CAPT[1]-.004,al);if(d>CAPR*lim-.003)r*=lerp(1,(CAPR*lim-.003)/d,k)}
  p[0]=s*(a1[0]+(c1[0]-a1[0])*t+(x-qx)*r);p[1]=a1[1]+(c1[1]-a1[1])*t+(p[1]-qy)*r;p[2]=a1[2]+(c1[2]-a1[2])*t+(p[2]-qz)*r};
 const q2=[0,0,0];
 const shape=(p,n,wa,o,N)=>{
  if(n==='piernas'||n==='medias'||n==='botas'){const s=p[0]<0?-1:1,c=s*lerp(J0[10][0],J0[9][0],clamp((p[1]-.47)/.4,0,1));let r=n==='botas'?(f?.94:1+(w-1)*.3)*PRO.foot:lim*PRO.leg;if(n==='medias')r*=lerp(1.05,1,sstep(.10,.2,p[1]));if(n==='piernas'&&!o.y0)r*=1-.24*sstep(.555,.64,p[1]);p[0]=c*PRO.hipx*hip+(p[0]-c)*r;p[2]*=r;p[1]=n==='botas'?p[1]*VY(.085)/.085:VY(p[1]);return}
  if(wa>.995)return arm(p,n,o);if(wa<.005)return torso(p,n,o,N);
  q2[0]=p[0];q2[1]=p[1];q2[2]=p[2];arm(q2,n,o);const n0=N?[N[0],N[1],N[2]]:null;torso(p,n,o,N);for(let i=0;i<3;i++)p[i]+=(q2[i]-p[i])*wa;if(N)for(let i=0;i<3;i++)N[i]+=(n0[i]-N[i])*wa};
 return{J:J1,shape,sh,lim,S1}}
// inversas de la pose de modelado, por hueso
function bindInv(Jp,S1){const o=[];for(let i=0;i<17;i++){const p=Jp[i];let R0=null,q=p;if(i>=3&&i<=8){const s=i<6?1:-1,k=i<6?i-3:i-6,b=S1[k];R0=BR0[(s>0?0:3)+k];q=[s*b[0],b[1],b[2]]}
  const m=new Float32Array(16);if(!R0){m[0]=m[5]=m[10]=m[15]=1;m[12]=-q[0];m[13]=-q[1];m[14]=-q[2]}else{for(let c=0;c<3;c++)for(let r=0;r<3;r++)m[c*4+r]=R0[r*3+c];m[15]=1;for(let r=0;r<3;r++)m[12+r]=-(m[r]*q[0]+m[4+r]*q[1]+m[8+r]*q[2])}o.push(m)}return o}
