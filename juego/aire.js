"use strict";
/* Luz que rebota, aire y huellas.
   - desdeArriba: el mapa visto desde el cielo, ya iluminado. De ahí salen la luz rebotada del suelo y lo que tapan casas y copas.
   - aire: rayos de sol entre árboles y tejados, halo de las farolas y bruma baja que se abre al pasar.
   - huellas: hierba pisada que se levanta sola y marcas en la arena. */
const ALT={u:new Float32Array([0,0,80,0]),n:256,raw:null,t:null,k:null};
const nubK=()=>{const e=R.env;if(e.night||Q.tier>3||R.hub===0&&!R.field[0])return 0;return clamp(e.cov*1.15,0,.52)};
const altP=prog(FSQ,`in vec2 q;out vec4 o;uniform sampler2D t,dp;uniform float y0,y1;void main(){vec3 c=vec3(0);float h=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 u=vec2(q.x,q.y)+vec2(x,y)/256.;c+=min(texture(t,u).rgb,vec3(2.));h+=mix(y1,y0,texture(dp,u).r);}o=vec4(c/9.,h/9.);}`);
function desdeArriba(f){const dentro=R.hub===0&&!R.field[0];if(!HDR||Q.tier>4||dentro||R.sinAlt){ALT.u[3]=0;return}
 const x=Math.round(f[0]/5)*5,z=Math.round(f[2]/5)*5,o=ALT.k,e=R.env;
 if(o&&o.x===x&&o.z===z&&o.e===e&&o.st===R.statics&&o.n===R.statics.length&&!(R.dark>.02!==o.dk&&false)){gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,ALT.t.t);return}
 // no coincide con el repaso de la sombra lejana, para repartir el trabajo entre cuadros
 if(o&&o.st===R.statics&&o.e===e&&o.n===R.statics.length&&Math.abs(o.x-x)<=5&&Math.abs(o.z-z)<=5&&R.lej&&R.lej.fr===R.fr){gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,ALT.t.t);return}
 const n=ALT.n,S=40,Y0=-4,Y1=44;
 if(!ALT.raw){const c=target(n,n),d=target(n,n,gl.DEPTH_COMPONENT24);gl.bindFramebuffer(gl.FRAMEBUFFER,c.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,d.t,0);ALT.raw=c;ALT.d=d;
  const t=gl.createTexture(),fb=gl.createFramebuffer();gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,7,gl.RGBA16F,n,n);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);ALT.t={t,f:fb,w:n,h:n}}
 // vista ortográfica hacia abajo: u crece con x, v con z
 const s=1/S,d=2/(Y1-Y0),M=new Float32Array([s,0,0,0, 0,0,-d,0, 0,s,0,0, -x*s,-z*s,(Y1+Y0)/(Y1-Y0),1]);
 const ey=R.eye,dk=R.dark,fe=R.env,fl=R.lampN;R.eye=[x,Y1+30,z];R.dark=0;R.lampN=fl;ALT.u[3]=0;
 gl.bindFramebuffer(gl.FRAMEBUFFER,ALT.raw.f);gl.viewport(0,0,n,n);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);frustum(M);gl.disable(gl.CULL_FACE);gl.frontFace(gl.CW);
 R.env={...fe,fd:0};common(envP,M);const lo=R.fr;R.sinMov=1;drawEnv(envP,false);R.sinMov=0;R.env=fe;gl.enable(gl.CULL_FACE);gl.frontFace(gl.CCW);R.eye=ey;R.dark=dk;void lo;
 gl.disable(gl.DEPTH_TEST);gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,ALT.d.t);gl.useProgram(altP.p);gl.uniform1f(altP.u.y0,Y0);gl.uniform1f(altP.u.y1,Y1);full(altP,ALT.t.f,ALT.raw.t,n,n);
 gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,ALT.t.t);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,skyTex);gl.enable(gl.DEPTH_TEST);
 ALT.u[0]=x;ALT.u[1]=z;ALT.u[2]=S*2;ALT.u[3]=e.night?.6:1;ALT.k={x,z,e,st:R.statics,n:R.statics.length}}

// ---------- huellas: 32 m de suelo alrededor de la cámara que se repiten en mosaico ----------
// rg = hacia dónde se tumba, b = pisada (se levanta en unos segundos), a = marca que tarda en borrarse
const HU={n:384,a:null,b:null,c:[1e4,1e4],t:-1,st:null},NP=14,huA=new Float32Array(NP*4),huD=new Float32Array(NP*2);
const hueP=prog(FSQ,`in vec2 q;out vec4 o;uniform sampler2D t;uniform vec2 c,c0;uniform float dt;uniform int n;uniform vec4 st[${NP}];uniform vec2 di[${NP}];
void main(){vec2 w=(q+floor(c/32.-q+.5))*32.,w0=(q+floor(c0/32.-q+.5))*32.;vec4 v=texture(t,q);if(distance(w,w0)>1.)v=vec4(0);v.rgb*=exp(-dt*.75);v.a*=exp(-dt*.045);
 for(int i=0;i<n;i++){vec2 d=w-st[i].xy;float l=length(d);if(l>st[i].z)continue;float k=smoothstep(st[i].z,st[i].z*.3,l)*st[i].w;v.rg=mix(v.rg,d/(l+.02)*.55+di[i]*.75,k);v.b=max(v.b,k);v.a=min(1.,v.a+k*dt*2.2*min(1.,length(di[i])*2.));}o=v;}`);
function huellas(f){if(!HDR||Q.tier>4){if(!HU.z){HU.z=target(4,4,gl.RGBA8);gl.bindFramebuffer(gl.FRAMEBUFFER,HU.z.f);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,HU.z.t);return}
 if(!HU.a){for(const k of['a','b']){HU[k]=target(HU.n,HU.n);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}}
 if(HU.st!==R.statics){HU.st=R.statics;HU.c=[1e4,1e4]}
 const dt=clamp(R.time-HU.t,0,.1),P=R.pisa||[];if(dt>0||HU.c[0]>9e3){HU.t=R.time;gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(hueP.p);const u=hueP.u,n=Math.min(NP,P.length);for(let i=0;i<n;i++){const p=P[i];huA.set([p[0],p[1],p[2],p[3]],i*4);huD.set([p[4]||0,p[5]||0],i*2)}
  gl.uniform2f(u.c,f[0],f[2]);gl.uniform2f(u.c0,HU.c[0],HU.c[1]);gl.uniform1f(u.dt,dt);gl.uniform1i(u.n,n);gl.uniform4fv(u.st,huA);gl.uniform2fv(u.di,huD);gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,null);full(hueP,HU.b.f,HU.a.t,HU.n,HU.n);[HU.a,HU.b]=[HU.b,HU.a];HU.c=[f[0],f[2]]}
 gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,HU.a.t)}

// ---------- aire ----------
const AIR={a:null,b:null};
const airP=prog(FSQ,`in vec2 q;out vec4 o;`+LIGHT+ANIME+`uniform sampler2D dp;uniform vec3 X,Y,Z;uniform vec2 tn;uniform float nr,fr,vol,bru,gy;
void main(){vec2 k=(q*2.-1.)*tn;vec3 r=X*k.x+Y*k.y-Z;float e=texture(dp,q).r,z=2.*nr*fr/(fr+nr-(e*2.-1.)*(fr-nr)),l=length(r),len=z*l;r/=l;
 float D=min(len,40.),sd=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),dt=D/12.,a=0.,m=0.;
 for(int i=0;i<12;i++){vec3 p=cam+r*dt*(float(i)+sd);float h=max(p.y-gy,0.);a+=sh0(p)*(.30+.70*exp(-h*.16));
  if(bru>.02&&h<3.){vec2 w=p.xz*.17+vec2(time*.05,-time*.03);float n=vn2(w)*.6+vn2(w*2.7+vec2(0.,h*.6)-time*.06)*.4;vec4 hu=textureLod(hue,(p.xz-vec2(0.,h*.1))/32.,2.);m+=exp(-h*1.5)*smoothstep(.34,.78,n)*(1.-.85*hu.b*exp(-h));}}
 float c0=max(dot(r,L),0.),ph=.16+.5*pow(c0,3.)+1.5*pow(c0,14.);vec3 s=sunc*a*dt*vol*ph;
 m=1.-exp(-m*dt*bru*.10);vec3 mc=skyL(vec3(r.x,.12,r.z),5.)*amb*.9+sunc*.10;
 // halo de cada farola: suma exacta de su luz a lo largo de la mirada
 float DL=min(len,90.);vec3 g=vec3(0);for(int i=0;i<nl;i++){vec3 v=cam-pl[i].xyz;float b=dot(v,r),c=1./sqrt(max(dot(v,v)-b*b,.03));g+=pc[i]*c*(atan((DL+b)*c)-atan(b*c))*(pl[i].w>40.?.0006:.0021);}
 mc+=min(g*4.,vec3(.35));o=vec4((s+g*(.5+vol*40.)*.8+mc*m)*(1.-dark*.92),m*(1.-dark*.92));}`);
const airB=prog(FSQ,`in vec2 q;out vec4 o;uniform sampler2D t,dp;uniform vec2 d;void main(){float z=1./(1.0006-texture(dp,q).r),w=0.;vec4 s=vec4(0);for(int i=-3;i<=3;i++){vec2 u=q+d*float(i);float k=exp(-float(i*i)*.16)/(.02+abs(1./(1.0006-texture(dp,u).r)-z)/z);s+=texture(t,u)*k;w+=k;}o=s/w;}`);
function aire(X,Y,Z,tx,ty,nr,fr){const e=R.env;if(Q.tier>2||!HDR||e.fd===0||R.hub===0&&!R.field[0]&&R.sinAire)return 0;
 if(!AIR.a){AIR.a=target(W>>2,H>>2);AIR.b=target(W>>2,H>>2)}
 common(airP,R.VP);const u=airP.u,bajo=1-sstep(.35,.9,e.L[1]);gl.uniform3fv(u.X,X);gl.uniform3fv(u.Y,Y);gl.uniform3fv(u.Z,Z);gl.uniform2f(u.tn,tx,ty);gl.uniform1f(u.nr,nr);gl.uniform1f(u.fr,fr);gl.uniform1f(u.gy,R.gy||0);
 const dentro=R.hub===0&&!R.field[0];gl.uniform1f(u.vol,e.vol??(dentro?.012:e.night?.010:(.0028+.0085*bajo)*(R.field[0]?.6:1)));gl.uniform1f(u.bru,dentro?0:e.bru??clamp((e.fd-.0026)*150,0,.8)*(R.field[0]?.45:1));
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,skyTex);gl.bindFramebuffer(gl.FRAMEBUFFER,AIR.a.f);gl.viewport(0,0,AIR.a.w,AIR.a.h);gl.bindVertexArray(emptyV);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.useProgram(airB.p);gl.uniform2f(airB.u.d,1/AIR.a.w,0);full(airB,AIR.b.f,AIR.a.t,AIR.a.w,AIR.a.h);gl.uniform2f(airB.u.d,0,1/AIR.a.h);full(airB,AIR.a.f,AIR.b.t,AIR.a.w,AIR.a.h);return 1}

// altura del terreno, para que la hierba siga las cuestas
const HG={t:gl.createTexture()};gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,HG.t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.R16F,256,256);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
function alturaGPU(h){const d=new Float32Array(65536);for(let j=0;j<256;j++)for(let i=0;i<256;i++)d[j*256+i]=h(((i+.5)/256-.5)*150,((j+.5)/256-.5)*150);gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,HG.t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,256,gl.RED,gl.FLOAT,d)}
