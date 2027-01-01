"use strict";
/* Motor 3D propio (WebGL2). Luz HDR, cielo con reflejos, materiales procedurales, sombras en dos niveles,
   oclusión ambiental, césped con briznas, follaje, desenfoque y brillo. */
const cv=document.getElementById('gl');
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
if(!gl){document.getElementById('ui').innerHTML='<p style="padding:40px;text-align:center">Este navegador no permite gráficos 3D (WebGL2). Prueba con otro.</p>';throw new Error('webgl2')}
// el móvil puede quitarle la tarjeta gráfica a la página al cambiar de aplicación: al recuperarla se vuelve a la portada con la partida guardada
cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',()=>location.reload());
const HDR=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
const ANI=gl.getExtension('EXT_texture_filter_anisotropic');

// ---------- matemáticas (matrices por columnas) ----------
const mul=(a,b,o=new Float32Array(16))=>{for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const ident=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function trInto(o,x,y,z,ex,ey,ez){const a=Math.cos(ex),b=Math.sin(ex),c=Math.cos(ey),d=Math.sin(ey),e=Math.cos(ez),f=Math.sin(ez);
 o[0]=c*e+d*b*f;o[1]=a*f;o[2]=-d*e+c*b*f;o[3]=0;o[4]=-c*f+d*b*e;o[5]=a*e;o[6]=d*f+c*b*e;o[7]=0;o[8]=d*a;o[9]=-b;o[10]=c*a;o[11]=0;o[12]=x;o[13]=y;o[14]=z;o[15]=1;return o}
const trRot=(x,y,z,ex,ey,ez)=>trInto(new Float32Array(16),x,y,z,ex,ey,ez);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]};
const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function persp(fov,asp,n,f){const t=1/Math.tan(fov/2),o=new Float32Array(16);o[0]=t/asp;o[5]=t;o[10]=(f+n)/(n-f);o[11]=-1;o[14]=2*f*n/(n-f);return o}
function ortho(s,n,f){const o=ident();o[0]=1/s;o[5]=1/s;o[10]=-2/(f-n);o[14]=-(f+n)/(f-n);return o}
function look(e,t,up=[0,1,0]){const z=norm(sub(e,t)),x=norm(cross(up,z)),y=cross(z,x);
 return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot3(x,e),-dot3(y,e),-dot3(z,e),1])}
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k,rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255],css=h=>'#'+h.toString(16).padStart(6,'0');
const shade=(h,k)=>{const c=hex(h).map(v=>clamp(k<1?v*k:v+(1-v)*(k-1),0,1)*255|0);return c[0]<<16|c[1]<<8|c[2]};
const lin=c=>c.map(v=>Math.pow(v,2.2));

// ---------- programas ----------
function prog(vs,fs){
 const p=gl.createProgram();
 for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);
  gl.shaderSource(h,'#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;precision highp sampler2DArray;\n'+s);gl.compileShader(h);
  if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i),k=a.name.replace('[0]','');u[k]=gl.getUniformLocation(p,a.name)}
 gl.useProgram(p);for(const[k,i]of[['sky',0],['t',0],['mt',1],['s0',2],['s1',3],['tex',4],['bl',4],['splat',5],['bb',5],['dp',6],['ao',7],['sg',9],['mur',15],['fd',10],['fm',11],['rd',12],['ht',13],['fn',14],['alt',8],['at',8],['hue',7],['hg',6]])if(u[k])gl.uniform1i(u[k],i);
 return{p,u};
}
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn2(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
const FSQ='out vec2 q;void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(q*2.-1.,.99999,1);}';
const emptyV=gl.createVertexArray();
// vértices: 0 fijo, 1 con huesos, 2 público, 3 vegetación
const VERT=`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 c;layout(location=3)in vec2 uv;layout(location=4)in vec3 b;
layout(location=5)in vec4 ip;layout(location=6)in vec3 ic;
uniform mat4 VP,M,B[17];uniform int mode;uniform float outline,time,cheer;uniform vec3 cam,wob;
out vec3 wp,vn,vb;out vec4 vc;out vec2 vuv;out float bz;
float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn2v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
void main(){vec4 q=vec4(p,1);vec3 m=n;vc=c;vuv=uv;bz=n.z;vb=b;float fl=fract(c.a+.02)-.02;int mt0=int(c.a+.5);
 if(mode==1){mat4 K=B[int(b.x)]*(1.-b.z)+B[int(b.y)]*b.z;q=K*q;m=mat3(K)*n;if(fl>.05){float w=fl*2.5;q.xyz+=w*(wob+.013*length(wob)*vec3(sin(time*19.+p.x*21.+p.y*9.),sin(time*23.+p.z*17.),cos(time*17.+p.x*13.)));}}
 else if(mode==2){float s=sin(ip.w),k=cos(ip.w),j=hh(ip.xz)*6.28,aw=abs(b.x),sd=sign(b.x),up=max(0.,sin(time*(5.+j*.25)+j));
  if(b.y>1.5&&b.y<2.5)q.x-=sd*aw*aw*.055*(.5+.5*cos(time*(8.+j*.3)+j))*(.25+cheer);
  else if(b.y>.5){q.x+=aw*aw*(.02+.10*cheer)*sin(time*(3.2+j*.2)+j);q.z+=aw*aw*(.02+.05*cheer)*cos(time*(2.6+j*.2)+j);}
  else q.y+=aw*.03*cheer*up;
  q.y+=cheer*.17*abs(sin(time*5.5+j))*step(.02,p.y)*step(.35,fract(j*3.7));q.x+=.012*sin(time*.9+j)*smoothstep(.05,.8,p.y);
  q.xyz=vec3(k*q.x+s*q.z,q.y,-s*q.x+k*q.z)*vec3(1.,.95+.1*fract(j*5.3),1.)+ip.xyz;m=vec3(k*n.x+s*n.z,n.y,-s*n.x+k*n.z);
  float r=hh(ip.zx+3.1),r2=hh(ip.xz+7.7),r3=hh(ip.zx+13.7);if(c.r>.98&&c.g>.98&&c.b>.98)vc.rgb=ic;else if(c.r>.98&&c.b>.98)vc.rgb=mix(vec3(.45,.28,.19),vec3(.95,.76,.62),sqrt(r));else if(c.g>.98&&c.b>.98)vc.rgb=r2<.52?vec3(.10,.08,.08):r2<.78?vec3(.30,.18,.11):r2<.90?vec3(.72,.55,.30):r2<.95?vec3(.55,.20,.30):vec3(.32,.45,.62);else if(c.r>.98&&c.g>.98)vc.rgb=r3<.45?vec3(.13,.17,.27):r3<.7?vec3(.10,.10,.12):r3<.88?vec3(.42,.36,.28):vec3(.30,.33,.36);}
 else if(mode==3){float s=sin(ip.w),k=cos(ip.w);vec3 v=p*ic.x;float sw=v.y*v.y*.0042*(mt0==15?1.6:.7);float ra=.35+1.9*vn2v(ip.xz*.085-vec2(time*.55,time*.34));vec2 wd=vec2(sin(time*1.1+ip.x*.13+ip.z*.17),cos(time*.9+ip.z*.15))*.6*ra+vec2(.55,.34)*(ra-.6);
  q.xyz=vec3(k*v.x+s*v.z,v.y,-s*v.x+k*v.z)+ip.xyz;m=vec3(k*n.x+s*n.z,n.y,-s*n.x+k*n.z);q.xz+=wd*sw;if(mt0==15)q.xyz+=(.012+.030*ra)*min(ic.x,1.5)*vec3(sin(time*3.1+q.x*2.+q.y),sin(time*2.7+q.z*3.),cos(time*3.3+q.z*2.));vc.rgb*=ic.y;}
 else{q=M*q;m=mat3(M)*n;}
 m=normalize(m);
 if(outline>0.){float d=distance(q.xyz,cam);q.xyz+=m*outline*clamp(d*.2,.4,2.6);}
 wp=q.xyz;vn=m;gl_Position=VP*vec4(q.xyz,1);}`;

// ---------- texturas de materiales, generadas en la GPU ----------
// rg = relieve, b = tono (0.5 neutro), a = rugosidad (o recorte en hojas)
const ML=20,MS=512,mtTex=gl.createTexture();
(function(){
 const P=prog(FSQ,`in vec2 q;out vec4 o;uniform int L;
float ph(vec2 p,float r){p=mod(p,r);return fract(sin(dot(p,vec2(127.1,311.7))+r*.37)*43758.5453);}
float pn(vec2 u,float r){vec2 p=u*r,i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(ph(i,r),ph(i+vec2(1,0),r),f.x),mix(ph(i+vec2(0,1),r),ph(i+1.,r),f.x),f.y);}
float p2(vec2 i,vec2 r){return fract(sin(dot(mod(i,r),vec2(127.1,311.7)))*43758.5453);}
float pn2(vec2 u,vec2 r){vec2 p=u*r,i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(p2(i,r),p2(i+vec2(1,0),r),f.x),mix(p2(i+vec2(0,1),r),p2(i+1.,r),f.x),f.y);}
float pf(vec2 u,float r){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*pn(u,r);r*=2.;a*=.5;}return s;}
vec3 vo(vec2 u,float r){vec2 p=u*r,i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=i+g;vec2 h=vec2(ph(c,r),ph(c+37.,r))*.76+.12;float d=length(g+h-f);if(d<a){b=a;a=d;id=ph(c+11.,r);}else b=min(b,d);}return vec3(a,b,id);}
vec3 tone;
float H(vec2 u){float h=0.;tone=vec3(.5,.85,1.);
 if(L==0){float w=pf(u,5.),d=pn(u,120.);h=w*.35+d*.06+smoothstep(.55,.8,pf(u+.3,9.))*.08;tone.x=.5+(w-.5)*.16-smoothstep(.6,.85,pf(u+.7,4.))*.06;}
 else if(L==1){float a=sin(u.x*6.2832*96.),b=sin(u.y*6.2832*96.);h=(a*b*.5+.5)*.03+pf(u,3.)*.5;tone.x=.5+a*b*.018;tone.y=.9;}
 else if(L==2){vec2 g=u*vec2(4.,10.);float r=floor(g.y);g.x+=mod(r,2.)*.5;vec2 i=floor(g),f=fract(g);i.x=mod(i.x,4.);float e=min(min(f.x,1.-f.x)*2.5,min(f.y,1.-f.y));float m=smoothstep(.04,.13,e+pn(u,60.)*.03),id=ph(i+3.,40.);h=m*(.5+id*.2)+pf(u,16.)*.16;tone.x=mix(.4,.36+id*.26,m)+(pf(u,24.)-.5)*.12;tone.y=mix(.95,.78,m);}
 else if(L==3){vec2 g=u*vec2(8.,6.);float r=floor(g.y),of=.25*mod(r,2.);vec2 i=vec2(mod(floor(g.x+of),8.),r),f=vec2(fract(g.x+of),fract(g.y));float c=sin(f.x*3.14159),s=1.-f.y;h=c*.6+s*.42+pn(u,70.)*.04;float id=ph(i+5.,48.);tone.x=.36+id*.24+c*.04-smoothstep(.75,1.,f.y)*.12+(pf(u,20.)-.5)*.14;tone.y=.72;}
 else if(L==4){float g=u.x*6.,i=floor(g),f=fract(g);float id=ph(vec2(i,2.),6.);float gr=pn2(u,vec2(90.,5.))*.6+pn2(u,vec2(200.,8.))*.4;float m=smoothstep(0.,.05,min(f,1.-f));h=m*.5+gr*.14;tone.x=mix(.24,.4+id*.18+(gr-.5)*.26,m);tone.y=.72;}
 else if(L==5){vec3 v=vo(u,9.);float e=v.y-v.x,m=smoothstep(.03,.2,e);h=m*(.62+.2*v.z)-v.x*v.x*.3+pf(u,30.)*.1;tone.x=mix(.27,.4+v.z*.2,m)+(pf(u,22.)-.5)*.12;tone.y=mix(.95,.66,m);}
 else if(L==6){float al=0.,br=0.,z=0.;for(int i=0;i<72;i++){float k=float(i);vec2 c=vec2(ph(vec2(k,1.),97.),ph(vec2(k,2.),97.));c=.5+(c-.5)*.84;if(length(c-.5)>.42)continue;float a=ph(vec2(k,3.),97.)*6.283;vec2 d=u-c;d=vec2(cos(a)*d.x+sin(a)*d.y,-sin(a)*d.x+cos(a)*d.y);float ln=.08+.03*ph(vec2(k,4.),97.);if(abs(d.x)>ln)continue;float w=ln*.46*(1.-pow(abs(d.x/ln),1.7));if(abs(d.y)<w){al=1.;br=.34+.32*ph(vec2(k,5.),97.)-abs(d.y)/ln*.12+smoothstep(.009,.0,abs(d.y))*.1;z=k/72.+(1.-abs(d.y)/w)*.1;}}h=z*.8;tone=vec3(br,.6,al);}
 else if(L==7){float r=abs(pn2(u,vec2(14.,3.))-.5)*2.,r2=abs(pn2(u,vec2(28.,6.))-.5)*2.;h=(r*.65+r2*.35)+pf(u,20.)*.2;tone.x=.3+h*.3;tone.y=.95;}
 else if(L==8){float a=pf(u,8.),b=pn(u,180.);h=a*.14+b*.07-smoothstep(.78,.86,pn(u,60.))*.15;tone.x=.5+(a-.5)*.18+(b-.5)*.07;tone.y=.88;vec2 g=abs(fract(u*2.)-.5);float s=smoothstep(.49,.497,max(g.x,g.y));h-=s*.3;tone.x-=s*.14;}
 else if(L==9){float a=pf(u,6.),b=pf(u,40.);h=a*.25+b*.4;tone.x=.5+(a-.5)*.3+(b-.5)*.34;tone.y=.97;}
 else if(L==10){float a=0.,k=.55,r=3.;for(int i=0;i<6;i++){a+=k*(1.-abs(pn(u,r)*2.-1.));r*=2.;k*=.52;}h=a*1.1;tone.x=.3+a*.24+(pn(u,5.)-.5)*.1;tone.y=.9;}
 else if(L==11){h=pf(u,6.)*.7+pf(u.yx,14.)*.35;tone.x=h;}
 else if(L==12){float a=pn2(u,vec2(130.,9.)),b=pn2(u,vec2(70.,6.));h=a*.5+b*.4;tone.x=.32+a*.24+b*.14;tone.y=.95;}
 else if(L==13){float a=pn2(u,vec2(56.,2.)),b=pn2(u,vec2(140.,3.));h=a*.6+b*.35;tone.x=.36+a*.2+b*.1;tone.y=.5;}
 else if(L==14){float a=pn(u,150.),b=pf(u,10.);h=a*.08+b*.12;tone.x=.5+(b-.5)*.07;tone.y=.55;}
 else if(L==16){vec3 v=vo(u,46.),w=vo(u+.37,23.);float p=smoothstep(.0,.42,v.x),f=smoothstep(.02,.16,v.y-v.x);h=p*.30+f*.16+smoothstep(.0,.5,w.x)*.14+pf(u,12.)*.12;tone.x=.5+(p-.7)*.12+(pf(u+.2,7.)-.5)*.16;tone.y=.5+(pf(u+.6,9.)-.5)*.3;}
 else if(L==17){vec2 g=u*vec2(44.,52.);g.x+=mod(floor(g.y),2.)*.5;vec2 f=fract(g)-.5;float r=length(f*vec2(1.,1.15));h=smoothstep(.13,.36,r)*.10+.03*sin(u.x*6.2832*132.)*sin(u.y*6.2832*156.);tone.x=.5-.16*smoothstep(.30,.12,r);tone.y=.86;}
 else if(L==18){vec2 g=u*vec2(7.,20.);float r=floor(g.y);g.x+=mod(r,2.)*.5;vec2 i=floor(g),f=fract(g);i.x=mod(i.x,7.);float m=smoothstep(.02,.055,min(f.x,1.-f.x))*smoothstep(.06,.16,min(f.y,1.-f.y)+pn(u,90.)*.03),id=ph(i+3.,60.);h=m*(.45+id*.12)+pf(u,40.)*.12;tone.x=mix(.60,.34+id*.24,m)+(pf(u,30.)-.5)*.12;tone.y=mix(.95,.84,m);}
 else if(L==19){vec2 g=u*4.,i=floor(g),f=fract(g)-.5;float e=max(abs(f.x),abs(f.y)),r=length(f),a=atan(f.y,f.x),p=smoothstep(.015,-.015,abs(r-.30-.05*cos(a*8.))-.030);p=max(p,smoothstep(.015,-.015,r-.12-.05*cos(a*4.)));vec2 k=abs(f)-.5;p=max(p,smoothstep(.015,-.015,length(k)-.17));p=max(p,smoothstep(.012,-.012,abs(length(k)-.24)-.018));h=.4-smoothstep(.475,.49,e)*.4+pn(u,30.)*.02;tone.x=e>.482?.5:mix(.0,1.,p);tone.y=.16;}
 else{float a=pf(u,4.),b=pn(u,210.),r=sin((u.y*14.+pf(u,5.)*1.3)*6.2832);h=a*.3+r*.05+b*.06;tone.x=.5+(a-.5)*.14+(b-.5)*.16;tone.y=.96;}
 return h;}
void main(){float e=1./512.;float a=H(q);vec3 t=tone;float b=H(q+vec2(e,0)),c=H(q+vec2(0,e));float k=L==11?22.:L==1?5.:L==16?7.:L==17?14.:L==14?5.:L==6?3.:11.;vec2 n=clamp(vec2(a-b,a-c)*k,-1.,1.);o=vec4(n*.5+.5,clamp(t.x,0.,1.),L==6?t.z:t.y);}`);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,mtTex);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,10,gl.RGBA8,MS,MS,ML);
 const f=gl.createFramebuffer();gl.bindVertexArray(emptyV);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,MS,MS);gl.useProgram(P.p);
 for(let i=0;i<ML;i++){gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,mtTex,0,i);gl.uniform1i(P.u.L,i);gl.drawArrays(gl.TRIANGLES,0,3)}
 gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(ANI)gl.texParameterf(gl.TEXTURE_2D_ARRAY,ANI.TEXTURE_MAX_ANISOTROPY_EXT,4);
 gl.deleteFramebuffer(f);gl.deleteProgram(P.p);
})();

// ---------- cielo panorámico con nubes iluminadas ----------
const SKW=2048,SKH=1024,skyTex=gl.createTexture(),skyF=gl.createFramebuffer();
gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,skyTex);gl.texStorage2D(gl.TEXTURE_2D,11,HDR?gl.RGBA16F:gl.RGBA8,SKW,SKH);
for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
const skyG=prog(FSQ,NOISE+`in vec2 q;out vec4 o;uniform vec3 L,top,hor,sunc,gnd;uniform float night,cov,est,ecl;
float fb(vec2 p){float s=0.,a=.5;mat2 r=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){s+=a*vn2(p);p=r*p*2.07+3.1;a*=.5;}return s;}
float wo(vec2 p){vec2 i=floor(p),f=fract(p);float d=1.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 h=vec2(h21(i+g),h21(i+g+57.));d=min(d,length(g+h*.8+.1-f));}return 1.-d;}
float puff(vec2 p){float s=0.,a=.56;for(int i=0;i<5;i++){s+=a*wo(p);p=p*2.13+vec2(4.7,1.9);a*=.48;}return s;}
// cúmulos: bancos sobre el horizonte y nubes altas sueltas
float cu(vec2 p,float el){float big=fb(p*vec2(.55,.8)+2.3),pf=puff(p*vec2(1.05,1.75));float d=big*1.15+pf*.62-(1.42-cov*.72);d-=smoothstep(.16,.02,el)*.25*(1.-smoothstep(.45,.8,big));return d;}
void main(){float a=(q.x-.5)*6.2831853,t=q.y*3.14159265;vec3 d=vec3(cos(a)*sin(t),cos(t),sin(a)*sin(t));float h=d.y;
 vec3 c=mix(hor,top,pow(clamp(h*1.15,0.,1.),.50));float s=max(dot(d,L),0.);
 c+=sunc*(pow(s,6.)*.06+pow(s,40.)*.15)*(1.-night*.6);c=mix(c,hor*1.05+sunc*.04*pow(s,3.),exp(-max(h,0.)*11.)*.5);
 if(night>0.&&h>.03){vec2 z=vec2(a*180.,t*180.);vec2 g=floor(z);float r=h21(g),k0=1.-.01*est;if(r>k0){vec2 f=fract(z)-.5;c+=night*smoothstep(.26,.0,length(f*vec2(max(.3,sin(t)),1.)))*(.25+(r-k0)/(1.-k0))*1.5*vec3(.8,.9,1.);}}
 if(h>-.02&&cov>.01){float el=asin(clamp(h,0.,1.));float A=6.;vec2 p=vec2(a/6.2831853*24.,el*5.2+pow(el,.5)*1.3);float wr=smoothstep(.44,.5,abs(q.x-.5));vec2 p2=p+vec2(q.x>.5?-24.:24.,0.);
  float k0=cu(p,el);if(wr>0.)k0=mix(k0,.5*(cu(p,el)+cu(p2,el)),wr);float al=smoothstep(0.,.09,k0)*smoothstep(.0,.045,h);
  if(al>.003){vec2 sd=normalize(vec2(atan(L.z,L.x)-a,asin(L.y)-el)+1e-4);sd=normalize(sd+vec2(0,.9));float o1=cu(p+sd*.16,el),o2=cu(p+sd*.42,el+.05);float lit=clamp(.5-(o1-k0)*2.6,0.,1.)*.65+clamp(.6-(o2-k0)*1.5,0.,1.)*.35;float core=smoothstep(.05,.7,k0);
   vec3 li=mix(hor*.7+top*.32,sunc*.36+hor*.62,smoothstep(.12,.72,lit));li*=mix(1.06,.86,core*(1.-lit));li+=sunc*pow(s,10.)*.35*(1.-core);c=mix(c,li*mix(1.,.3,night),al*mix(.96,.75,exp(-h*14.)));}
  float ci=smoothstep(.52,.8,fb(d.xz/(h+.22)*vec2(2.6,1.1)+7.))*smoothstep(.25,.6,h)*.3*min(cov*2.,1.);c=mix(c,hor+sunc*.12,ci*(1.-night*.8));}
 if(ecl>0.){float an=acos(clamp(dot(d,L),-1.,1.)),R0=.088;vec3 u=normalize(cross(L,vec3(0.,1.,0.))),w=cross(u,L);float th=atan(dot(d,w),dot(d,u)),ry=fb(vec2(cos(th),sin(th))*2.3+4.),r2=fb(vec2(cos(th),sin(th))*7.+9.);float co=exp(-max(an-R0,0.)*mix(22.,5.5,smoothstep(.25,.75,ry)))*(.55+.9*r2)+exp(-max(an-R0,0.)*95.)*2.6;c+=(vec3(1.,.80,.56)*co*1.15+vec3(1.,.30,.22)*exp(-max(an-R0,0.)*160.)*2.*step(.62,r2))*ecl;c=mix(c,vec3(.0015,.0012,.003),smoothstep(R0+.0035,R0-.0035,an));}
 else c+=sunc*smoothstep(.9996,.99985,s)*(night>.5?4.:16.);
 if(h<0.){vec3 g=gnd*(hor*.55+sunc*max(L.y,0.)*.3);c=mix(mix(hor,g,.4),g,smoothstep(0.,-.18,h));}
 o=vec4(min(c,vec3(60.)),1);}`);
function bakeSky(e){const u=skyG.u;gl.bindFramebuffer(gl.FRAMEBUFFER,skyF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,skyTex,0);gl.viewport(0,0,SKW,SKH);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.useProgram(skyG.p);gl.bindVertexArray(emptyV);
 gl.uniform3fv(u.L,e.L);gl.uniform3fv(u.top,lin(e.top).map(v=>v*e.si));gl.uniform3fv(u.hor,lin(e.hor).map(v=>v*e.si));gl.uniform3fv(u.sunc,lin(e.sun).map(v=>v*e.sp));gl.uniform3fv(u.gnd,lin(e.gnd));gl.uniform1f(u.night,e.night);if(u.est)gl.uniform1f(u.est,e.est??1);gl.uniform1f(u.cov,e.cov);gl.uniform1f(u.ecl,e.ecl||0);
 // el motor no debe leer la textura mientras la pinta
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindTexture(gl.TEXTURE_2D,skyTex);gl.generateMipmap(gl.TEXTURE_2D);R.skyFor=e}

// ---------- iluminación común ----------
const LIGHT=NOISE+`uniform sampler2D sky;uniform sampler2DArray mt;uniform sampler2DShadow s0,s1;uniform mat4 L0,L1;uniform vec3 L,sunc,cam;uniform float fogd,time,dark,flash,amb;uniform int nl;uniform vec4 pl[8];uniform vec3 pc[8];uniform sampler2D alt,hue;uniform vec4 altc;uniform float nub,moj;
// mapa visto desde arriba: color iluminado de alrededor (rgb) y altura (a). Da la luz rebotada y el cielo que tapan casas y copas
vec2 auv(vec2 p){return (p-altc.xy)/altc.z+.5;}
float aok(vec2 u){vec2 e=abs(u-.5);return altc.w*smoothstep(.49,.42,max(e.x,e.y));}
float cielo(vec3 p,vec3 N){if(altc.w<.5)return 1.;vec2 u=auv(p.xz+N.xz*1.3),v=auv(p.xz+N.xz*3.2);float a=textureLod(alt,u,2.).a-p.y,b=textureLod(alt,v,4.).a-p.y;return 1.-(.26*clamp((a-.35)/2.4,0.,1.)+.36*clamp((b-.2)/7.,0.,1.))*aok(v);}
vec3 rebote(vec3 p,vec3 N){if(altc.w<.5)return vec3(0);vec2 u=auv(p.xz+N.xz*2.2);vec4 c=textureLod(alt,u,2.6);return min(c.rgb,vec3(1.6))*smoothstep(1.2,-.3,c.a-p.y)*(.55-.45*N.y)*exp(-max(p.y-c.a,0.)*.14)*aok(u);}
// sombra de las nubes, que cruza despacio el mapa
float nubes(vec2 p){if(nub<.01)return 1.;vec2 q=p*.021+vec2(time*.013,time*.008);float v=vn2(q)*.66+vn2(q*2.7+4.)*.34;return 1.-nub*smoothstep(.47,.66,v);}
// rachas de viento compartidas por hierba, copas y suelo
float racha(vec2 p){return vn2(p*.085-vec2(time*.55,time*.34))*.65+vn2(p*.23-vec2(time*1.0,time*.5))*.35;}
vec2 eq(vec3 d){return vec2(atan(d.z,d.x)*.15915494+.5,acos(clamp(d.y,-1.,1.))*.31830989);}
vec3 skyL(vec3 d,float l){return textureLod(sky,eq(d),l).rgb;}
float sh1(sampler2DShadow s,vec3 c,float r,float b){float v=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)v+=texture(s,vec3(c.xy+vec2(x,y)*r,c.z-b));return v/9.;}
float shadow0(vec3 p,vec3 N){vec3 a=(L0*vec4(p+N*.035,1)).xyz*.5+.5;vec2 e=abs(a.xy-.5);float m=max(e.x,e.y);vec3 b=(L1*vec4(p+N*.12,1)).xyz*.5+.5;vec2 f=abs(b.xy-.5);float far=max(f.x,f.y)>.49||b.z>.999?1.:sh1(s1,b,.0007,.0009);if(m>.49||a.z>.999)return far;return mix(sh1(s0,a,.00075,.0006),far,smoothstep(.42,.49,m));}
float shadow(vec3 p,vec3 N){float s=shadow0(p,N);return s<.004?s:s*nubes(p.xz);}
vec3 lamps(vec3 p,vec3 N){vec3 s=vec3(0);for(int i=0;i<nl;i++){vec3 d=pl[i].xyz-p;float r=length(d),k=clamp(1.-pow(r/pl[i].w,4.),0.,1.);s+=pc[i]*k*k/(1.+r*r*.35)*(max(dot(N,d/r),0.)*.85+.15);}return s;}
vec3 fogI(vec3 c,vec3 p){vec3 v=p-cam;float d=length(v);vec3 k=normalize(vec3(v.x,max(v.y,0.)+d*.02,v.z));float f=1.-exp(-pow(d*fogd,1.35));float sg=max(dot(v/max(d,.01),L),0.);return mix(c,(skyL(k,3.5)+sunc*(pow(sg,5.)*.16+.005))*(1.-dark*.8),f*.92);}
vec3 lampS(vec3 p,vec3 N,vec3 V,float ro){vec3 s=vec3(0);float e=mix(420.,10.,sqrt(ro)),g=(1.-ro)*(1.-ro);for(int i=0;i<nl;i++){vec3 d=pl[i].xyz-p;float r=length(d),k=clamp(1.-pow(r/(pl[i].w*1.5),4.),0.,1.);s+=pc[i]*k/(1.+r*r*.16)*pow(max(dot(N,normalize(d/r+V)),0.),e)*g*(.25+1.6*pow(1.-max(dot(N,V),0.),3.));}return s;}
float G1(float x,float k){return x/(x*(1.-k)+k);}
vec3 pbr(vec3 P,vec3 a,vec3 N,vec3 V,float ro,float me,float ao,float sh){float ci=cielo(P,N);vec3 H=normalize(L+V);float nl0=max(dot(N,L),0.),nv=max(dot(N,V),.02),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.),al=ro*ro,q=nh*nh*(al*al-1.)+1.,D=al*al/(3.14159*q*q+1e-5),k=(ro+1.)*(ro+1.)*.125;vec3 F0=mix(vec3(.04),a,me),F=F0+(1.-F0)*pow(1.-vh,5.);
 vec3 sp=min(D*G1(nl0,k)*G1(nv,k)/(4.*nl0*nv+.02)*F,vec3(12.)),df=a*(1.-me);vec3 c=(df+sp)*sunc*nl0*sh;
 vec3 irr=skyL(N,8.7)*amb;irr=mix(irr,vec3(dot(irr,vec3(.3,.55,.15)))*vec3(1.03,1.,.97),.62);c+=df*(irr*ao*ci+rebote(P,N)*.62+lamps(P,N));if(ro<.72)c+=lampS(P,N,V,ro);vec3 R=reflect(-V,N);vec3 fr=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);c+=skyL(R,ro*8.2)*amb*fr*(1.-ro*.45)*(1.-.8*(1.-me)*smoothstep(.45,.8,ro))*ao*mix(.35,1.,ci)*(.35+.65*smoothstep(-.3,.2,R.y));return c;}
`;
// Dibujo de los personajes: luz de dos tonos con borde limpio, como el anime en tres dimensiones. Los colores se calculan ya como se verán en pantalla (D) y al final se deshace el revelado.
const ANIME=`uniform float ex;
vec3 sq(vec3 v){return pow(v,vec3(2.2));}
vec3 amb3(vec3 N){vec3 i=mix(skyL(N,8.7),skyL(vec3(0,1,0),8.6),.35)*amb;return mix(i,vec3(dot(i,vec3(.3,.55,.15)))*vec3(1.03,1.,.97),.5);}
vec3 tmf(vec3 x){return (x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);}
vec3 itm(vec3 y){y=clamp(y,0.,.905);vec3 b=.03-.59*y,a=2.51-2.43*y;return (-b+sqrt(b*b+a*y*.56))/(2.*a);}
float sh0a(vec3 p){vec3 a=(L0*vec4(p,1)).xyz*.5+.5;vec2 e=abs(a.xy-.5);if(max(e.x,e.y)<.49&&a.z<.999)return texture(s0,vec3(a.xy,a.z-.001));vec3 b=(L1*vec4(p,1)).xyz*.5+.5;vec2 f=abs(b.xy-.5);return max(f.x,f.y)>.49||b.z>.999?1.:texture(s1,vec3(b.xy,b.z-.0012));}
float sh0(vec3 p){return sh0a(p)*nubes(p.xz);}
vec3 ambP(vec3 p,vec3 N){return amb3(N)*mix(.55,1.,cielo(p+vec3(0,.3,0),vec3(0)))+rebote(p,vec3(N.x,-.2,N.z))*.34;}
float esc(float x,float k,float w){w=max(w,fwidth(x)*.8);return smoothstep(k-w,k+w,x);}
`;
// ---------- escenario ----------
const envP=prog(VERT,`in vec3 wp,vn,vb;in vec4 vc;in vec2 vuv;in float bz;out vec4 o;`+LIGHT+ANIME+`uniform sampler2D splat,sg,mur;uniform vec2 fs;uniform vec3 g1,g2,g3;uniform vec4 isl;uniform int hub,suelo;
float ln2(float d,float h){float w=fwidth(d);return 1.-smoothstep(h,h+w*1.4,abs(d));}
float ln(float d){float w=fwidth(d);return 1.-smoothstep(.055,.055+w*1.4,abs(d));}
vec4 T(float l,vec2 u){return texture(mt,vec3(u,l));}
void main(){int m=int(vc.a+.5);vec3 a=pow(vc.rgb,vec3(2.2)),N=normalize(vn),V=normalize(cam-wp);if(!gl_FrontFacing&&m!=15&&m!=35)N=-N;float ro=.85,me=0.,cov=1.,ns=1.,vid=0.,luzv=0.,tvz=0.,ch=0.;vec4 t=vec4(.5,.5,.5,.85);bool nm=true;
 vec3 Tn,Bn;vec2 u;if(abs(N.y)>.7){Tn=normalize(vec3(1,0,0)-N*N.x);Bn=normalize(vec3(0,0,1)-N*N.z);u=wp.xz;}else{Tn=normalize(cross(vec3(0,1,0),N));Bn=vec3(0,1,0);u=vec2(dot(wp,Tn),wp.y);}
 if(m==15||m==35){vec4 l=m==35?vec4(.5,.5,.5,1.):T(6.,vuv);cov=clamp((l.a-.42)/max(fwidth(l.a),.02)+.5,0.,1.);if(cov<.02)discard;a*=l.b*2.05;float sh=shadow(wp,vec3(0)),wr=.5+.5*dot(N,L),bk=pow(max(dot(-V,L),0.),3.)*1.05+.10;float ci=cielo(wp,vec3(0));vec3 ai=skyL(normalize(N+vec3(0,.5,0)),8.6)*amb;ai=mix(ai,vec3(dot(ai,vec3(.3,.55,.15))),.5);a*=.86+.28*vn2(wp.xz*.9+wp.y*.7);vec3 c=a*(ai*(1.25+.35*N.y)*mix(.42,1.,ci)+rebote(wp,vec3(0,-.6,0))*.5+sunc*sh*wr*wr*.95+sunc*sh*bk*vec3(.45,.6,.18)+lamps(wp,N));c+=.03*sunc*sh*pow(max(dot(reflect(-V,N),L),0.),8.);
  o=vec4(fogI(c*(1.-dark*.8),wp)+flash,cov);return;}
 if(m>=25&&m<=27){// público: mismo dibujo de dos tonos que los personajes
  vec3 Lc=normalize(L*1.1+V*.6+vec3(0,.06,0)),I=amb3(normalize(vec3(V.x,.45,V.z)))+lamps(wp,normalize(V+vec3(0,.4,0)))*.8,eL=tmf((I*.95+sunc*.62)*.8*ex)/.85,eS=tmf((I*1.15+sunc*.34)*.8*ex)/.85;float lt=smoothstep(.06,.20,dot(N,Lc))*smoothstep(.25,.7,shadow(wp,N));vec3 D=a*mix(eS*(m==25?vec3(.78,.49,.52):m==26?vec3(.50,.36,.48):vec3(.84,.76,.80)),eL,lt);
  if(m==25&&vuv.y>.01){vec2 f=vec2(abs(vuv.x)*16.,vuv.y*24.-12.);float w=max(fwidth(f.y),.06)*1.2,dx=f.x-3.36;vec2 q=f-vec2(3.36,-.18);D=mix(D,mix(D,vec3(.88)*mix(eS,eL,.7),smoothstep(1.1,.35,w)),smoothstep(1.+w,1.-w,length(q/vec2(1.68,1.62))));D=mix(D,vec3(.035,.025,.030)*eL,smoothstep(1.+w,1.-w,length((q-vec2(-.05,.05))/vec2(1.02,1.42))));D=mix(D,vec3(.9)*eL,smoothstep(.34+w,.34-w,length(q-vec2(-.32,.50))));
   float ink=max(smoothstep(.26+w,.26-w,abs(f.y-(1.50-.30*dx*dx)))*step(abs(dx),1.95),max(smoothstep(.27+w,.27-w,abs(f.y-(2.72-.07*dx*dx)))*step(abs(dx),1.75),smoothstep(.11+w,.11-w,abs(f.y+5.02-.16*f.x*f.x))*step(f.x,1.7)));D=mix(D,vec3(.030,.018,.018)*eL,ink*.95);}
  o=vec4(fogI(itm(D)/ex*(1.-dark*.6),wp)+flash,1.);return;}
 if(m==30){// hierro forjado: barandillas y rejas
  vec2 q=vuv;float fw=max(max(fwidth(q.x),fwidth(q.y)),1e-4),H=vb.y,W0=vb.x,d,sp=vb.z>2.5?.17:vb.z>.5?.135:.118,bx=abs(fract(q.x/sp+.5)-.5)*sp,cx=(fract(q.x/sp)-.5)*sp;
  if(vb.z<.5){float yr=H-.075;d=q.y>H-.135?1.:bx-.0075;d=min(d,abs(q.y-H+.012)-.016);d=min(d,abs(q.y-H+.135)-.008);d=min(d,abs(q.y-.05)-.011);d=min(d,abs(length(vec2(cx,q.y-yr))-.046)-.0065);float b3=abs(fract(q.x/(sp*2.)+.5)-.5)*sp*2.;d=min(d,abs(length(vec2(b3,q.y-H*.42))-.036)-.006);}
  else if(vb.z<1.5){d=bx-.0095;float yk=H/max(1.,floor(H/.46+.5));d=min(d,abs(fract(q.y/yk+.5)-.5)*yk-.013);float b3=abs(fract(q.x/(sp*2.)+.5)-.5)*sp*2.;d=min(d,abs(length(vec2(b3,(fract(q.y/yk)-.5)*yk))-.045)-.007);d=min(d,min(min(q.x,W0-q.x),min(q.y,H-q.y))-.014);}
  else if(vb.z>2.5){d=bx-(.022+.013*sin(q.y*21.));d=min(d,abs(q.y-.05)-.03);}
  else{d=abs(fract(q.x/.42+.5)-.5)*.42-.018;d=min(d,abs(q.y-H+.02)-.024);d=min(d,abs(q.y-.09)-.018);vec2 c=vec2((fract(q.x/.42)-.5)*.42,q.y-H*.5);float r=length(c),an=atan(c.y,c.x);d=min(d,abs(r-.165)-.012);d=min(d,abs(r-.085-.025*cos(an*6.))-.010);d=min(d,r-.03);if(r>.165)d=min(d,abs(c.x)-.010);}
  cov=mix(clamp(.5-d/fw,0.,1.),.24,smoothstep(.35,1.1,fw/sp*1.6));if(cov<.05)discard;nm=false;ro=.45;}
 if(m==31){// carpintería: ventanas, balcones, galerías y escaparates
  vec2 q=vuv,S=vb.xy;float z=vb.z,lit=step(10.,z),fw=max(max(fwidth(q.x),fwidth(q.y)),1e-4);z-=10.*lit;int k=int(z+.001);float r=fract(z+.001),r2=fract(r*17.31+.13),r3=fract(r*91.7+.41),e=min(min(q.x,S.x-q.x),min(q.y,S.y-q.y)),d=e-.055,base=0.,n;vec3 wd=a;
  if(k==1){n=max(3.,floor(S.x/.44+.5));float px=S.x/n,x0=abs(fract(q.x/px+.5)-.5)*px,x3=abs(fract(q.x/(px*3.)+.5)-.5)*px*3.;d=min(d,x0-.017);d=min(d,x3-.04);d=min(d,abs(fract((q.y-.5)/.52+.5)-.5)*.52-.015);d=min(d,abs(q.y-.5)-.04);d=min(d,abs(q.y-S.y+.55)-.03);base=.46;}
  else if(k==2){n=max(2.,floor(S.x/1.25+.5));float px=S.x/n;d=min(d,abs(fract(q.x/px+.5)-.5)*px-.026);d=min(d,abs(q.y-S.y*.80)-.024);}
  else{n=max(2.,floor(S.y/.52+.5));float py=S.y/n;d=min(d,abs(q.x-S.x*.5)-.048);d=min(d,abs(fract(q.y/py+.5)-.5)*py-.014);if(k==3)base=.58;}
  float mk=clamp(.5-d/fw,0.,1.),lp=smoothstep(base+fw,base-fw,q.y)*step(.01,base);
  float cu=k==2?0.:smoothstep(S.x*.30,S.x*.26,min(q.x,S.x-q.x)+.05*sin(q.y*2.+r*9.))*step(.32,r2);vec3 gg=mix(vec3(.030,.045,.055),vec3(.075,.105,.125),q.y/S.y);gg=mix(gg,vec3(.50,.49,.45)*(.72+.28*sin(q.x*74.+r*6.)),cu*.75);
  if(k==2){float ab=step(q.y,S.y*.78);vec2 c=vec2(q.x*4.4+r*7.,q.y*2.15),i=floor(c),f=fract(c);float h0=h21(i+floor(r*50.)),h2=h21(i*1.7+3.1),al=.34+.44*h2,an=.20+.24*h21(i+9.3);vec3 hc=mix(vec3(.55,.50,.42),.42+.40*cos(6.283*(h0+vec3(0.,.33,.62))),.62);float ob=smoothstep(an+.03,an-.03,abs(f.x-.5)*(1.+.5*smoothstep(al-.16,al,f.y)*step(.5,h2)))*smoothstep(al+.03,al-.02,f.y)*step(.09,f.y)*step(.14,h0);gg=mix(gg*1.5+vec3(.035,.028,.018),hc*(.26+.30*f.y),ob*ab);gg=mix(gg,vec3(.22,.17,.12),smoothstep(.09,.07,f.y)*ab);gg*=.55+.75*q.y/S.y;}
  gg*=mix(.42,1.,smoothstep(.0,.20,S.y-.05-q.y))*mix(.62,1.,smoothstep(.0,.09,q.x-.05));
  tvz=step(.88,r2);luzv=lit*(1.-mk)*(1.-lp)*(.42+.58*cu)*(.55+.45*q.y/S.y)*(.55+.6*r3);
  float pb=abs(fract((q.x-S.x*.0)/(S.x*.5))-.5)*S.x*.5,bev=smoothstep(.02,.0,abs(max(pb-S.x*.25+.13,abs(q.y-base*.5)-base*.5+.12)));wd*=1.-.35*bev*lp;
  a=mix(gg,wd,max(mk,lp));vid=1.-max(mk,lp);ro=mix(.06,.5,1.-vid);
  float pl=(k==0||k==3)&&r3<.55?S.y*(.18+.62*r2):0.;if(pl>0.){float on=smoothstep(S.y-pl-fw,S.y-pl+fw,q.y)*step(.03,e),sl=fract(q.y/.052);vec3 pc=r<.34?vec3(.055,.16,.085):r<.62?vec3(.50,.44,.33):vec3(.17,.085,.045);a=mix(a,pc*(.66+.5*smoothstep(0.,.35,sl)*smoothstep(1.,.75,sl)),on);vid*=1.-on;luzv*=1.-on;ro=mix(ro,.6,on);}
  nm=false;}
 if(m==22){vec2 g=abs(fract(vuv)-.5);vec2 w2=max(fwidth(vuv),1e-4),d=.5-g;float hx=vb.z>.5?.062:.05;vec2 cz=clamp((hx+w2*.5-d)/w2,0.,1.)*min(vec2(1.),2.*hx/w2);cz=mix(cz,vec2(2.*hx),smoothstep(.45,1.3,w2));cov=1.-(1.-cz.x)*(1.-cz.y);if(cov<.02)discard;vec3 c=a*(vb.z>.5?1.25:1.55)*(skyL(vec3(0,1,0),8.6)*amb*.8+sunc*shadow(wp,vec3(0))*.5+lamps(wp,N));o=vec4(fogI(c*(1.-dark*.7),wp)+flash,cov);return;}
 if(m==4){o=vec4(a*3.2*mix(1.,.6,dark)+flash,1);return;}
 if(m==24){vec3 s=pow(texture(sg,vuv,-.4).rgb,vec3(2.2));float e=vc.r;vec3 c=s*(skyL(N,8.3)*amb+sunc*max(dot(N,L),0.)*shadow(wp,N)*.9+lamps(wp,N))*(1.-e*.5)+s*e*2.1;o=vec4(fogI(c*(1.-dark*.6),wp)+flash,1);return;}
 if(m==8){float d0=isl.w>.5?-wp.z:length(wp.xz-isl.xy),dp=clamp((d0-isl.z)/26.,0.,1.),ds=length(cam-wp),at=1./(1.+ds*.018);vec2 w1=wp.xz*.045+vec2(time*.012,time*.008),w2=wp.xz*.11-vec2(time*.017,-time*.011),w3=wp.xz*.4+vec2(-time*.05,time*.04);
  vec2 n2=(T(11.,w1).xy-.5)*1.1+(T(11.,w2).xy-.5)*.9+(T(11.,w3).xy-.5)*.5*at;N=normalize(vec3(n2.x*at*1.25,1.,n2.y*at*1.25));float nv=max(dot(N,V),.02),fr=.02+.98*pow(1.-nv,5.);vec3 deep=a*.4,shal=mix(a*1.5+vec3(.02,.16,.16),vec3(.35,.62,.55),.25);vec3 b=mix(shal,deep,smoothstep(0.,1.,dp))*(skyL(vec3(0,1,0),8.6)*amb*.9+sunc*.25);
  vec3 R=reflect(-V,N);R.y=abs(R.y)+.02;vec3 c=mix(b,skyL(normalize(R),1.6+2.5*(1.-at))*amb,fr);{vec2 w4=wp.xz*1.3+vec2(time*.10,-time*.13);vec3 Nf=normalize(N+vec3(T(11.,w4).xy-.5,0.).xzy*.55*at);vec3 Hw=normalize(L+V);float sh=shadow(wp,vec3(0,1,0));c+=sunc*sh*(pow(max(dot(N,Hw),0.),420.)*7.+pow(max(dot(Nf,Hw),0.),900.)*9.);/* la ola deja pasar la luz por la cresta */c+=a*vec3(.25,.9,.75)*sunc*sh*pow(max(dot(-V,L),0.),3.)*max(n2.x+n2.y,0.)*.5;c+=lampS(wp,N,V,.12)*.8;}
  float n0=fbm(wp.xz*.12),sw=sin(time*.7+n0*5.)*.9,fo=smoothstep(2.6,0.,abs(d0-isl.z-1.2-sw-fbm(wp.xz*.5)*2.2))*smoothstep(.38,.62,fbm(wp.xz*1.5+time*.15));fo+=smoothstep(1.6,0.,abs(d0-isl.z-6.-sw*1.6))*smoothstep(.5,.72,fbm(wp.xz*.9-time*.1))*.6;if(isl.w>1.5)fo*=.10;c=mix(c,vec3(.85)*(skyL(vec3(0,1,0),8.6)*amb+sunc*.5),clamp(fo,0.,1.)*.85);o=vec4(fogI(c*(1.-dark*.8),wp)+flash,1);return;}
 if(m==5){float d=distance(cam,wp),st=smoothstep(-.05,.05,sin(wp.z*3.14159/(max(fs.y,1.)/8.)));a=pow(mix(g1,g2,st),vec3(2.2));t=T(9.,u*.42);vec4 t2=suelo==1?T(15.,u*.5):suelo==2?T(8.,u*.55):T(12.,u*.9);if(suelo==1)a*=.86+.30*fbm(wp.xz*.55);float nr=exp(-d*.045);a*=.72+.56*t.b;a*=mix(1.,.5+t2.b,nr*.9);a*=.88+.24*fbm(wp.xz*.16);
  if(fs.x>1.){vec2 k=vec2(wp.x*.22,(abs(wp.z)-fs.y+4.)*.14);float wr=exp(-dot(k,k)*1.4)*.7+exp(-dot(wp.xz,wp.xz)*.03)*.35;wr*=smoothstep(.3,.75,fbm(wp.xz*.8)+.18);a=mix(a,vec3(.16,.13,.055)*(.6+.8*t.b),wr*.38);}
  {vec4 hu=texture(hue,wp.xz/32.);float rg=racha(wp.xz);if(suelo==0){a*=mix(.80,1.20,smoothstep(.32,.72,rg));a*=.84+.32*vn2(wp.xz*1.7+t.b);a*=1.-.20*hu.b;a=mix(a,vec3(.17,.14,.06)*(.6+.8*t.b),clamp(hu.a*smoothstep(.35,.62,t2.b+.12*hu.a),0.,1.)*.42);}else a*=1.-.16*hu.b-.14*hu.a;}
  if(suelo==0){float lg=dot(a,vec3(.3,.59,.11));a=max(mix(vec3(lg),a,.80),vec3(0.))*vec3(1.16,1.02,1.02)*mix(.98,1.30,st);float gk=exp(-d*.035);vec2 hx=dFdx(u)*3.1,hy=dFdy(u)*3.1;if(d<20.){/* hierba con fondo: se recorre la mirada entre las puntas y el suelo */vec2 pv=V.xz/max(V.y,.12);pv*=min(1.,3.2/length(pv));float hs=0.;for(int i=1;i<6;i++){float h=float(i)*.2;float n=textureGrad(mt,vec3((u+pv*h*.05)*3.1+.37,12.),hx,hy).b;hs=max(hs,h*smoothstep(h*.55+.18,h*.55+.30,n));}a*=mix(1.,.54+1.02*hs,smoothstep(20.,7.,d));a=mix(a,a*vec3(1.22,1.10,.80),hs*hs*smoothstep(14.,4.,d)*.6);}a=mix(a,a*vec3(1.35,1.16,.62),smoothstep(.58,.80,vn2(wp.xz*3.1)*.5+t2.b*.5)*.35*gk);}
  vec2 q=abs(wp.xz);float l=0.;if(fs.x>1.&&q.x<fs.x+.1&&q.y<fs.y+.1){float k=fs.y/44.;l=max(l,max(ln(q.x-fs.x),ln(q.y-fs.y)));l=max(l,ln(wp.z));l=max(l,ln(length(wp.xz)-7.*k));l=max(l,1.-smoothstep(.18,.22,length(wp.xz)));
   float ax=14.*k,az=fs.y-13.*k,bx=7.5*k,b2=fs.y-5.5*k;if(q.x<ax+.1&&q.y>az-.1)l=max(l,max(ln(q.x-ax),ln(q.y-az)));if(q.x<bx+.1&&q.y>b2-.1)l=max(l,max(ln(q.x-bx),ln(q.y-b2)));if(q.y<az)l=max(l,ln(length(vec2(q.x,q.y-(fs.y-9.*k)))-7.*k));}
  a=mix(a,vec3(.78,.8,.76)*(.75+.5*t2.b),l*(.72+.28*t.b));ro=.92;ns=.55*nr+.1;t.xy=t2.xy;}
 else if(m==19){vec4 s=texture(splat,wp.xz/150.+.5);float n0=fbm(wp.xz*1.3)-.5,pa=smoothstep(.36,.62,s.r+n0*.3),sa=smoothstep(.36,.62,s.g+n0*.4);vec4 tg=T(9.,u*.32),tf=T(12.,u*.7),tc=hub==3?T(15.,u*.24):hub>=4?T(8.,hub==5?vec2(u.x*.40,u.y*.62):u*.36):texture(mt,vec3(u*.5,5.),1.4),ts=T(15.,u*.3);vec3 gr=pow(g3,vec3(2.2))*(.6+.8*tg.b)*(.6+.8*tf.b)*(.75+.5*fbm(wp.xz*.13))*mix(vec3(.94,1.,.95),vec3(1.38,1.10,.72),smoothstep(.40,.70,vn2(wp.xz*.07+9.)));
  vec3 co=a*(.56+.8*tc.b)*(.9+.2*fbm(wp.xz*.35)),sn=vec3(.68,.52,.29)*(.55+.9*ts.b);if(hub==3)co=a*(.50+.95*tc.b)*(.86+.28*fbm(wp.xz*.35));if(hub==5){float as=1.-s.a,ed=smoothstep(.12,.42,as)*smoothstep(.88,.58,as);vec4 ta=T(9.,u*1.1);vec2 w=wp.xz;float par=smoothstep(.50,.56,fbm(floor(w*.31)*7.3+3.)),rod=.5+.5*cos(min(abs(w.x),abs(w.y))*3.6);vec3 ac=vec3(.118,.120,.130)*(.62+.8*ta.b)*(.82+.4*fbm(w*.22))*mix(1.,.80,par)*mix(.90,1.05,rod);float gst=.62+.55*smoothstep(.35,.7,fbm(w*2.7)),ej=max(ln2(w.x,.07)*step(.5,fract(w.y*.26))*step(19.5,abs(w.y)),ln2(w.y,.07)*step(.5,fract(w.x*.26))*step(19.5,abs(w.x)));vec2 zb=abs(w.x)<abs(w.y)?w:w.yx;float zc=step(16.,abs(zb.y))*step(abs(zb.y),18.5)*smoothstep(.02,.06,abs(fract(zb.x*1.05+.25)-.5)-.25);vec2 al=abs(w.x)<abs(w.y)?vec2(abs(w.x)-1.25,mod(w.y+5.,19.)-9.):vec2(abs(w.y)-1.25,mod(w.x+5.,19.)-9.);float ra=length(al);ac=mix(ac,vec3(.075)*(.6+.9*step(.5,fract(al.x*7.))),smoothstep(.36,.34,ra));ac=mix(ac,vec3(.05),smoothstep(.03,.0,abs(ra-.36)));ac=mix(ac,vec3(.62,.62,.59)*gst,clamp(ej+zc,0.,1.)*.86);co=mix(co,ac,smoothstep(.55,.72,as));co=mix(co,vec3(.52,.51,.49)*(.8+.3*tc.b),ed);pa=max(pa,smoothstep(.2,.5,as));}if(hub==4)sn=vec3(.5,.56,.6)*(.6+.8*ts.b);t=mix(tg,ts,sa);a=mix(gr,sn,sa);float wet=smoothstep(.32,-.12,wp.y);a=mix(a,a*.42,wet*sa);ro=mix(.94,.3,wet*sa);a=mix(a,co,pa);t=mix(t,tc,pa);ro=mix(ro,max(.8,tc.a),pa);ns=mix(.8,.75,pa);
  {vec4 hu=texture(hue,wp.xz/32.);float hb=max(hu.a*.9,hu.b*.5);a*=1.-(1.-pa)*mix(.22*hu.b,.42*hb,sa);a*=mix(1.,.88+.26*smoothstep(.35,.75,racha(wp.xz)),(1.-pa)*(1.-sa));if(sa>.3&&hb>.02)t.xy+=clamp(vec2(dFdx(hb),dFdy(hb))*.8,-.10,.10)*sa;}
  if(moj>.01){float cv=fbm(wp.xz*.33+3.),pu=pa*smoothstep(.55,.63,cv+(.5-tc.b)*.22)*moj;a*=mix(1.,.66,pa*moj);ro=mix(ro,ro*.62,pa*moj);a*=mix(1.,.55,pu);ro=mix(ro,.045,pu);vec2 rz=(T(11.,wp.xz*.5+time*.03).xy-.5)*.10+.5;t.xy=mix(t.xy,rz,pu);ch=pu;}
  float rk=smoothstep(.84,.7,N.y)*(1.-pa);if(rk>0.){vec4 tr=T(10.,vec2(dot(wp,normalize(vec3(N.z,0.,-N.x)+1e-4)),wp.y)*.16);a=mix(a,vec3(.2,.18,.16)*(.4+1.3*tr.b),rk);t=mix(t,tr,rk);}}
 else if(m==12){u=vuv;t=T(3.,u);a*=.3+1.4*t.b;ro=t.a;vec3 dx=dFdx(wp),dy=dFdy(wp);vec2 ux=dFdx(u),uy=dFdy(u);Tn=normalize(dx*uy.y-dy*ux.y+1e-5);Bn=cross(N,Tn);ns=1.2;}
 else if(m==36){vec4 z=texture(mur,vuv,-.3);cov=clamp((z.a-.3)/max(fwidth(z.a),.05)+.5,0.,1.);if(cov<.04)discard;vec4 t1=T(0.,u*.5);t=t1;a=pow(z.rgb,vec3(2.2))*(.62+.76*t1.b);ro=.82;ns=.6;}
 else if(m==33){float yb=fract(wp.y/1.06+.02),br=smoothstep(.215,.205,yb);vec4 r0=T(5.,u*.40),r1=T(18.,u*.60);t=mix(r0,r1,br);a=mix(a*(.30+1.30*r0.b),vec3(.42,.17,.10)*(.40+1.30*r1.b),br);ro=.9;ns=1.1;}
 else if(m<30){float la=0.,sc=.35;
  if(m==9||m==20){la=10.;sc=m==20?.11:.22;ns=1.3;}else if(m==11){la=2.;sc=.4;ns=1.1;}else if(m==13){la=4.;sc=.55;if(abs(N.y)>.7)u=u.yx;}else if(m==14){la=5.;sc=.4;ns=1.2;}else if(m==16){la=7.;sc=.5;ns=1.4;}else if(m==18){la=8.;sc=.28;ns=.8;}else if(m==10){la=14.;sc=1.;ns=.15;}else if(m==2){la=1.;sc=1.4;}else if(m==23){la=14.;sc=.7;ns=.2;}else if(m==28){la=18.;sc=.42;ns=1.1;}else if(m==29){la=19.;sc=1.15;ns=.25;}
  if(m==1&&vuv.y>.01){vec2 f=vec2(abs(vuv.x)*16.,vuv.y*24.-12.);float wh=exp(-pow(abs((f.x-3.2)/1.75),4.)-pow(abs((f.y-.62)/1.10),4.)),e=exp(-pow(abs((f.x-3.1)/1.05),4.)-pow(abs((f.y-.66)/1.08),4.))+.8*exp(-pow(abs((f.x-3.2)/2.0),4.)-pow((f.y-1.75)/.34,2.)),br=exp(-pow(abs((f.x-3.3)/1.9),4.)-pow((f.y-3.55)/.45,2.)),mo=exp(-pow(abs(f.x/1.6),4.)-pow((f.y+4.6)/.42,2.)),no=exp(-pow(f.x/.9,2.)-pow((f.y+2.6)/.45,2.));a*=(1.-.62*br)*(1.-.30*no);a=mix(a,vec3(.72,.74,.76),wh*.9);a=mix(a,vec3(.035,.03,.035),min(e,1.)*.93);a=mix(a,a*vec3(.62,.30,.28),mo*.8);}
  t=T(la,u*sc);if(m==29){a=mix(vec3(.80,.79,.73),a,t.b);ro=.17;}else if(m==17){nm=false;ro=.06;a*=.35;if(N.y>.9&&wp.y<1.3){/* agua de las fuentes */vec2 w=wp.xz;float r=length(w),an=atan(w.y,w.x);vec2 k0=(T(11.,w*.55+time*.05).xy-.5)+(T(11.,w*1.3-time*.07).xy-.5)*.6;float rz=0.;for(int i=0;i<3;i++){float f=float(i),tt=time*.9+f*.37;vec2 c0=vec2(cos(f*2.1+floor(tt)*1.7),sin(f*2.1+floor(tt)*1.7))*1.35;float d=length(w-c0),ph=fract(tt);rz+=sin((d-ph*1.3)*34.)*smoothstep(.22,.0,abs(d-ph*1.3))*(1.-ph);}N=normalize(vec3(k0.x*.55+rz*w.x/max(r,.1)*.12,1.,k0.y*.55+rz*w.y/max(r,.1)*.12));a=mix(a,vec3(.05,.20,.21),.5)*(1.+.5*rz);}}else{a*=m==10||m==23?.86+.28*t.b:.32+1.36*t.b;ro=m==10?.32:m==23?.28:t.a;me=m==23?.9:0.;if(m==0)a*=1.-.22*smoothstep(1.2,.0,wp.y)*smoothstep(.35,.7,fbm(u*1.7));}}
 if(nm){vec2 k=(t.xy*2.-1.)*ns*mix(1.,.25,smoothstep(15.,70.,distance(cam,wp)));N=normalize(N+Tn*k.x+Bn*k.y);}
 float sh=shadow(wp,normalize(vn));if(m==19)N=normalize(mix(normalize(vn),N,.45+.55*sh));vec3 c=pbr(wp,a,N,V,clamp(ro,.05,1.),me,1.,sh);if(m==5)c+=a*dot(skyL(vec3(0,1,0),8.6),vec3(.3,.5,.2))*amb*.55*(1.-sh);
 if(ch>.02&&altc.w>.5){// charco: refleja las fachadas de enfrente, no solo el cielo
  vec3 R=reflect(-V,N);R.y=max(R.y,.02);float fr=.04+.96*pow(1.-max(dot(N,V),0.),5.);for(int i=1;i<5;i++){vec3 q=wp+R*float(i*i)*1.1;vec4 s=textureLod(alt,auv(q.xz),1.5);if(s.a>q.y){c=mix(c,s.rgb*.75,ch*fr*aok(auv(q.xz))*.85);break;}}}
 if(m==17||vid>0.){vec3 R=reflect(-V,N);c+=skyL(normalize(R+vec3(0,.05,0)),1.5)*amb*(m==17?.42:.34*vid);}
 if(luzv>0.)c+=mix(vec3(1.,.60,.26),vec3(.30,.55,1.),tvz)*luzv*1.15;
 o=vec4(fogI(c*(1.-dark*.8),wp)+flash,cov);}`);
// ---------- personajes, animales y objetos ----------
const chrP=prog(VERT,`in vec3 wp,vn;in vec4 vc;in vec2 vuv;in float bz;out vec4 o;`+LIGHT+`uniform sampler2D tex;uniform float outline;uniform int face;uniform vec3 fwd;
void main(){int m=int(vc.a+.5);vec3 a=pow(vc.rgb,vec3(2.2)),N=normalize(vn),V=normalize(cam-wp);
 if(outline>0.){o=vec4(a*.09*mix(1.,.5,dark)+flash*.5,1);return;}
 if(m==4){o=vec4(a*2.6+flash,1);return;}
 vec3 dx=dFdx(wp),dy=dFdy(wp);vec2 ux=dFdx(vuv),uy=dFdy(vuv);float ro=.8,sp=0.;
 if(m==6&&bz>.1&&vuv.x>0.&&vuv.x<1.&&vuv.y>0.&&vuv.y<1.){vec4 t=texture(tex,vec2((vuv.x*.96+.02+float(face))*.25,(vuv.y*.96+.02)*.5),-.6);a=mix(a,pow(t.rgb/max(t.a,.01),vec3(2.2)),t.a);}
 if(m==7){vec2 k=clamp(vuv,0.02,.98);if(bz<0.)k.x=1.-k.x;vec4 t=texture(tex,vec2((k.x+(bz<0.?1.:0.))*.25,.5+k.y*.5),-.4);a=mix(a,pow(t.rgb/max(t.a,.01),vec3(2.2)),t.a);}
 if(m==7||m==2){vec2 u=m==7?vuv*vec2(1.,1.3):vec2(atan(vn.z,vn.x)*.6,wp.y*1.6);vec4 t=texture(mt,vec3(u*.9,1.)),w=texture(mt,vec3(u*5.,1.));vec3 tn=normalize(cross(vec3(0,1,0),N)+1e-4);N=normalize(N+(tn*(t.x-.5)+vec3(0,1,0)*(t.y-.5))*1.5+(tn*(w.x-.5)+vec3(0,1,0)*(w.y-.5))*.35);a*=.9+.2*w.b;ro=.82;}
 if(m==21){vec4 t=texture(mt,vec3(vuv,12.));a*=.45+1.1*t.b;vec3 tt=normalize(dx*uy.y-dy*ux.y+1e-5);N=normalize(N+(tt*(t.x-.5)+cross(N,tt)*(t.y-.5))*1.1);}
 if(m==9||m==13||m==16||m==20){vec4 t=texture(mt,vec3(wp.xy*.7+wp.z*.3,m==13?4.:m==16?7.:10.));a*=.35+1.3*t.b;}
 vec3 Nl=N;if(m==6)Nl=normalize(N*.55+fwd*1.0+vec3(0,.25,0));float n0=dot(Nl,L),nv=max(dot(N,V),0.),sh=shadow(wp,normalize(vn));
 float t=(m==21||m==3?clamp((n0+.25)/1.25,0.,1.):max(n0,0.))*sh*1.06;
 vec3 up=skyL(vec3(0,1,0),8.6)*amb,irr=mix(up,skyL(normalize(Nl*vec3(1.,.4,1.)+vec3(0,.6,0)),8.4)*amb,.45),lt=irr*(.86+.2*N.y)+sunc*t*.9+lamps(wp,N),c=a*lt,H=normalize(L+V);
 if(m==1||m==6){float ed=t*(1.-t)*4.;c+=a*sunc*vec3(.42,.08,.03)*ed*.28;c+=a*irr*vec3(.16,.045,.03)*(1.-t);ro=.5;sp=.22;}
 else if(m==3){vec4 h=texture(mt,vec3(vuv*vec2(1.6,.8),13.));a*=.72+.56*h.b;c=a*lt;vec3 tg=dx*uy.x-dy*ux.x;tg=length(tg)>1e-9?normalize(tg):vec3(0,1,0);if(tg.y<0.)tg=-tg;float th=dot(normalize(tg+N*(h.b-.5)*.5),H),s1=pow(sqrt(max(1.-th*th,0.)),64.),k=smoothstep(-.05,.25,n0)*sh;c+=(a*1.1+.05)*sunc*k*smoothstep(.42,.62,s1)*.42;c+=a*up*pow(1.-nv,3.)*.6;ro=1.;}
 else if(m==10){ro=.28;sp=1.;}else if(m==23){ro=.25;sp=2.4;}else if(m==21){c+=a*(irr+sunc*sh*.6)*pow(1.-nv,2.5)*.7;}else if(m!=9){c+=(a*.6+.02)*(irr+sunc*sh*max(n0+.2,0.))*pow(1.-nv,3.)*.5;}
 if(sp>0.){float nh=max(dot(N,H),0.),al=ro*ro,q=nh*nh*(al*al-1.)+1.;c+=sunc*sh*max(n0,0.)*min(al*al/(3.14159*q*q+1e-4),9.)*.045*sp;c+=skyL(reflect(-V,N),ro*7.2)*amb*(.04+.5*pow(1.-nv,5.))*sp;}
 c+=pow(1.-nv,3.5)*(.05+.3*t)*sunc*.35*(.25+a);
 o=vec4(fogI(c*(1.-dark*.1),wp)+flash,1);}`);
const depP=prog(VERT,`in vec3 wp,vn,vb;in vec4 vc;in vec2 vuv;in float bz;uniform sampler2DArray mt;void main(){int m=int(vc.a+.5);if(m==15&&texture(mt,vec3(vuv,6.),-1.).a<.5)discard;if(m==22)discard;if(m==30&&abs(fract(vuv.x/.125+.5)-.5)>.17&&vuv.y>.07&&vuv.y<vb.y-.05)discard;}`);
// ---------- personas: piel, ojos, tela y cabello ----------
const HVERT=`layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec2 uv;layout(location=3)in vec4 c;layout(location=4)in vec4 b;layout(location=5)in vec4 w;
uniform mat4 VP,B[21];uniform float time;uniform vec3 cam,wob;out vec3 wp,nb,bp,col;out mat3 K3;out vec2 vuv;out float vao;flat out int mid;
void main(){vec3 W=w.xyz/dot(w.xyz,vec3(1));mat4 K=B[int(b.x+.5)]*W.x+B[int(b.y+.5)]*W.y+B[int(b.z+.5)]*W.z;vec4 q=K*vec4(p,1);float fl=b.w/255.;
 if(fl>.02)q.xyz+=fl*(wob+.013*length(wob)*vec3(sin(time*19.+p.x*21.+p.y*9.),sin(time*23.+p.z*17.),cos(time*17.+p.x*13.)));
 wp=q.xyz;nb=n.xyz;bp=p;col=c.rgb;K3=mat3(K);vuv=uv;vao=w.w;int m=int(c.a*255.+.5);mid=m&31;gl_Position=VP*vec4(q.xyz+normalize(q.xyz-cam)*float(m>>5)*.008,1);}`;
const humP=prog(HVERT,`in vec3 wp,nb,bp,col;in mat3 K3;in vec2 vuv;in float vao;flat in int mid;out vec4 o;`+LIGHT+ANIME+`uniform sampler2D tex,fd,fm,rd,ht;uniform vec3 hcol,eyec,kitA,ho;uniform vec2 gaze;uniform vec4 lk;uniform vec4 brw;uniform float lod;
vec4 T(float l,vec2 u){return texture(mt,vec3(u,l));}
// pliegue de dibujo: cuña que nace ancha donde tira la tela y muere en punta
float cu1(vec2 p,vec2 a,vec2 b,float w,float c){vec2 d=b-a,n=normalize(vec2(-d.y,d.x));float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);float e=dot(p-a-d*t,p-a-d*t),s=dot(p-a,n)-c*sin(t*3.1416);e=t>0.&&t<1.?abs(s):sqrt(e);float z=w*(1.-t)*smoothstep(-.25,.25,t),f=max(fwidth(s),.0009);return smoothstep(z+f,z-f,e)*smoothstep(0.,f,z);}
float plieC(vec3 b){float s=b.x<0.?-1.:1.,k=s*(b.z<0.?-1.:1.);vec2 p=vec2(abs(b.x),b.y+k*.010);if(b.y>1.27||p.x>.19)return 0.;
 return max(max(max(cu1(p,vec2(.128,1.198),vec2(.050,1.140),.0085,.008),cu1(p,vec2(.126,1.150),vec2(.060,1.030),.0100,-.010)),max(cu1(p,vec2(.118,1.030),vec2(.030,.990),.0075,.008),cu1(p,vec2(.120,.985),vec2(.045+k*.012,.915),.0095,.008))),max(cu1(p,vec2(.078,.845),vec2(.058,.955),.0100,.006),cu1(p,vec2(.022,.845),vec2(.034,.925),.0075,-.004)));}
float plieP(vec3 b){float s=b.x<0.?-1.:1.,k=s*(b.z<0.?-1.:1.);vec2 p=vec2(abs(b.x),b.y+k*.008);
 return max(max(cu1(p,vec2(.010,.765),vec2(.088,.800),.0085,-.006),cu1(p,vec2(.012,.730),vec2(.082,.725),.0080,.006)),max(cu1(p,vec2(.118,.590),vec2(.104,.700),.0100,.006),cu1(p,vec2(.058,.590),vec2(.070,.665),.0085,-.004)));}
void main(){vec3 V=normalize(cam-wp),a=sq(col),Nb=nb,D=vec3(0);float dc=distance(cam,wp),sd=bp.x<0.?-1.:1.,cov=1.;vec3 Ng=normalize(K3*nb);if(!gl_FrontFacing&&mid!=14)Ng=-Ng;
 vec3 Lc=normalize(L*1.1+V*.60+vec3(0,.06,0)),I=ambP(wp,normalize(vec3(V.x,.45,V.z)))+lamps(wp,normalize(V+vec3(0,.4,0)))*.8;
 vec3 eL=tmf((I*.95+sunc*.62)*.8*ex)/.85,eS=tmf((I*.95+sunc*.26)*.8*ex)/.85;
 float nlg=dot(Ng,L),shB=smoothstep(.2,.8,sh0(wp+L*.9)),shS=mix(1.,smoothstep(.22,.62,shadow(wp,Ng)),smoothstep(.02,.22,nlg)),som=shS*shB,nv=max(dot(Ng,V),0.),m;
 if(mid==0||mid==7){vec3 q=bp-ho,N=Ng;float ink=0.,nz=0.;
  if(mid==0){vec4 d=texture(fd,vuv),t0=texture(fm,vuv);
   vec3 hc=sq(hcol);a*=mix(vec3(1.),vec3(1.06,.74,.70),clamp(t0.g*lk.x,0.,1.)*.55);
   if(lk.y>0.){float wr=smoothstep(.46,.36,abs(fract(q.y*150.+1.2*sin(q.x*40.))-.5))*0.,cf=smoothstep(.052,.060,abs(q.x))*smoothstep(.078,.066,abs(q.x))*smoothstep(-.016,-.006,q.y)*smoothstep(.026,.014,q.y)*smoothstep(.36,.46,abs(fract(q.y*110.+q.x*50.*sd)-.5)),nl0=smoothstep(.0022,.0010,abs(abs(q.x)-.030+(q.y+.044)*.45))*smoothstep(-.074,-.066,q.y)*smoothstep(-.034,-.044,q.y)*step(.03,q.z);a*=1.-lk.y*(.45*cf+.45*nl0+wr);}
   if(lk.w>0.&&q.z>.04){vec2 z=vec2((abs(q.x)-.050)*105.,(q.y+.032)*105.),i=floor(z+.5),f=z-i;float r=h21(i+vec2(sd*3.,5.));f+=(vec2(h21(i+3.),h21(i+8.))-.5)*.35;a*=mix(vec3(1.),vec3(.74,.50,.40),smoothstep(.30,.20,length(f))*step(length(i*vec2(.75,1.)),1.7)*step(.25,r)*lk.w);}
   a=mix(a,mix(a*.40,hc*.62,.80),smoothstep(.35,.65,t0.b)*brw.w);
   vec2 fu=vec2(q.x/.165+.5,.5-(q.y+.028)/.165);if(q.z>.02&&fu.x>.01&&fu.x<.99&&fu.y>.01&&fu.y<.99){vec4 t=texture(tex,vec2(fu.x*.25,.66667+fu.y*.33333));a=mix(a,sq(t.rgb/max(t.a,.02)),t.a*.95*(1.-t0.b));}
   float ab=smoothstep(.45,.85,-nb.y)*smoothstep(-.066,-.086,q.y),nk=smoothstep(-.092,-.102,q.y);vec3 Np=normalize(vec3(q.x,q.y*.22,q.z+.022));N=normalize(K3*normalize(mix(Np,nb,mix(.20,1.,max(ab,nk)))));
   m=esc(dot(N,normalize(vec3(Lc.x,Lc.y*mix(.45,1.,nk),Lc.z))),.10,.018);
   m*=1.-max(smoothstep(.50,.62,ab),nk*smoothstep(-.158,-.150,q.y+q.z*.10));nz=smoothstep(.40,.60,t0.r);{float mo=smoothstep(-.050,-.058,q.y)*smoothstep(.055,.045,abs(q.x)),k=max(mo,.25);ink=smoothstep(mix(.40,.14,k),mix(.60,.36,k),t0.a*2.-1.);}m*=1.-smoothstep(.40,.60,1.-d.a)*lk.z;}
  else m=esc(dot(N,Lc)+(vao-1.)*.30,.13,.018);
  if(mid==0)som=mix(som,shB,smoothstep(.092,.080,abs(q.x))*smoothstep(-.112,-.102,q.y)*smoothstep(.030,.020,q.y)*smoothstep(-.01,.015,q.z));m*=som;float fq=0.;if(mid==0){fq=smoothstep(.020,.030,q.y+.006*sin(q.x*95.+hcol.r*9.)+.010*cos(q.x*31.))*step(.02,q.z);m*=1.-fq*.62;}D=a*mix(eS*vec3(.80,.53,.55),eL*(.95+.06*nv),m);if(mid==0){float ch=exp(-pow((abs(q.x)-.050)/.022,2.)-pow((q.y+.040)/.016,2.))*step(.02,q.z);D=mix(D,D*vec3(1.05,.80,.77),ch*.55);D*=1.+.07*smoothstep(-.09,.03,q.y)-.05*smoothstep(.02,-.10,q.y);}D=mix(D,D*vec3(.80,.52,.48),nz);D=mix(D,a*a*vec3(.16,.05,.05)*eL+vec3(.012,.004,.004),ink);
  D+=(1.-D)*a*eL*smoothstep(.55,.75,pow(1.-nv,2.2)*(dot(N,L)*.5+.5))*.30*som;}
 else if(mid==1){D=bp.y<ho.y-.045?vec3(.20,.035,.035)*eL:a*vec3(.50,.27,.24)*eS;}
 else if(mid==2){// ojo dibujado: blanco, iris alto con degradado, pupila y dos brillos
  vec2 e=(vuv-.5)*5.3;e.x*=sd;vec2 g=vec2(clamp(sin(gaze.x)*1.45,-.46,.46),clamp(sin(gaze.y)*1.3,-.24,.24)),q=e-g-vec2(0.,.13);float r=length(q/vec2(1.12,1.58)),w=max(fwidth(e.y),.02)*.9;
  vec3 ic=sq(eyec),sc=mix(vec3(.93,.93,.95),vec3(.56,.57,.70),smoothstep(.70,.98,e.y+.10*e.x*e.x));
  vec3 ir=mix(ic*1.30+.05,ic*.42,smoothstep(-.80,.55,q.y));ir=mix(ir,ic*2.1+.10,smoothstep(.80,.55,length((q-vec2(0.,-.90))/vec2(.66,.40)))*.55);
  ir=mix(ir,ic*.10+vec3(.004,.003,.006),smoothstep(.60-w,.60+w,1.-abs(0.)-length(q/vec2(1.05,1.50))+.02)*0.+smoothstep(1.+w*2.,1.-w*2.,length((q-vec2(0.,.03))/vec2(.52,.82))));
  ir=mix(ir,ic*.10+vec3(.006,.004,.008),smoothstep(.80,.92,r));D=mix(sc,ir,smoothstep(1.+w,1.-w,r));
  float h1=length((q-vec2(-.36,.52))/vec2(.41,.52)),h2=length((q-vec2(.42,-.80))/vec2(.18,.22));D=mix(D,vec3(.95),max(smoothstep(1.+w*2.,1.-w*2.,h1),.80*smoothstep(1.+w*3.,1.-w*3.,h2)));
  D*=mix(eS*.92,eL,.35+.65*som);}
 else if(mid==3){bool up=vuv.y<.5;float t=fract(vuv.y*2.02),x=vuv.x,f=brw.z,l;
  if(up){l=.20+.31*smoothstep(0.,.36,x)+.06*f+.14*smoothstep(.60,.95,x)+max(0.,1.-abs(x-.975)/.055)*(.26+.12*f)+f*(max(0.,1.-abs(x-.85)/.055)*.30+max(0.,1.-abs(x-.72)/.05)*.20);}else l=(.42*smoothstep(.30,.75,x)+.16*f*smoothstep(.6,1.,x));
  float w=max(fwidth(t)*.8,.01);cov=smoothstep(l+w,l-w,t)*smoothstep(-.004,.02,x+(up?0.:-.30));if(cov<.04)discard;D=mix(vec3(.010,.007,.012),sq(hcol)*.10,.35)*eL;}
 else if(mid==4){float u=vuv.x,v=vuv.y-.5,th=brw.x*.27*smoothstep(-.02,.07,u+v*.10)*pow(max(0.,1.-u),.62)*(1.+.35*sin(u*2.6))*smoothstep(1.02,.90,u);v+=brw.y*(u-.45)*(u-.45)*.5+.05*u;float w=max(fwidth(v)*.8,.012);cov=smoothstep(th+w,th-w,abs(v));if(cov<.05)discard;D=mix(sq(hcol)*.22,vec3(.012,.008,.010),.45)*mix(eS,eL,.5+.5*som);}
 else if(mid==5){D=vec3(.88,.88,.86)*mix(eS,eL,.6)*(1.-.18*smoothstep(.5,1.,vuv.x));}
 else if(mid==6){D=(vuv.y<.5?vec3(.72,.17,.16)*(.80+.20*esc(dot(Ng,normalize(V+vec3(0,.6,0))),.62,.03)):vec3(.105,.022,.026))*mix(eS,eL,.6);}
 else if(mid==14||mid==15){vec3 N=Ng;if(mid==14){vec4 t=texture(ht,vuv);cov=clamp((t.r-.38)/max(fwidth(t.r),.03)+.5,0.,1.);if(cov<.04)discard;if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.6);}
  float nl=dot(N,Lc)+(vao-1.)*.75,st=T(13.,vec2(vuv.x*2.3,.18+vuv.y*.10)).b-.5;{float g=abs(fract(vuv.x*(vuv.x<.5?44.:7.)+.35*sin(vuv.y*5.))-.5),c=smoothstep(.035+fwidth(vuv.x*44.)*.5,.0,g)*(vuv.x<.5?smoothstep(.95,.5,vuv.y):smoothstep(.0,.25,vuv.y)*.7)*smoothstep(5.,1.5,dc);a*=1.-.38*c;if(vuv.x>.5)a*=mix(.86,1.28,smoothstep(.15,1.,vuv.y));}m=esc(nl+st*.16,.20,.022)*som;float m2=esc(nl+st*.10,-.24,.03);
  {float al=clamp((bp.y-ho.y+.02)/.16,0.,1.);a=mix(a*1.28+vec3(.012,.009,.014),a*.92,al);}D=a*mix(eS*vec3(.58,.44,.58)*mix(vec3(.60,.45,.62),vec3(1.),m2),eL,m);
  vec3 Hh=normalize(Lc*.55+V+vec3(0,.62,0));float zz=abs(fract(vuv.x*(vuv.x<.5?30.:5.)+.25)-.5),ny=normalize(N+V*.35).y-zz*.10,hl=esc(ny,.50,.006)*(1.-esc(ny,.66-zz*.14,.006))*esc(dot(N,V),.40,.02)*esc(abs(fract(vuv.x*(vuv.x<.5?6.:2.)+.1)-.5),.12,.02);hl*=m*smoothstep(.55,.72,vao);D=mix(D,D*1.25+(1.-D)*(vec3(.13,.14,.17)+.34*sqrt(a))*eL,hl);{float br=smoothstep(.30,.62,ny)*(1.-smoothstep(.62,.95,ny))*m;D+=(1.-D)*(a*.8+.018)*eL*br*.35;}
  D+=(1.-D)*a*eL*smoothstep(.60,.78,pow(1.-nv,2.)*(dot(N,L)*.5+.5))*.34*som;}
 else if(mid==8||mid==10||mid==9||mid==16||mid==13){vec4 d=vec4(.5,.5,.5,1.);float ao=vao;
  if(mid==8||mid==10){d=texture(rd,vuv,.4);Nb=normalize(nb+(d.rgb-.5)*2.*(mid==10?.45:.72)*(1.-.5*lod));ao*=mix(1.,d.a,.8);}
  if(vuv.y<.5&&(mid==10?vuv.x>=.5:mid==8&&vuv.x<.4999)){vec4 t=texture(tex,vec2((mid==10?vuv.x-.5:vuv.x)*2.,vuv.y*1.33333),-.5);a=sq(t.rgb/max(t.a,.01));}
  float nr=smoothstep(3.6,1.0,dc);vec3 an=abs(nb);vec2 u=an.x>.72?bp.zy:bp.xy;
  if(mid==8&&nr>0.){vec4 t=T(17.,u*5.2);a*=mix(1.,.74+.52*t.b,nr);Nb=normalize(Nb+vec3(t.xy-.5,0.)*.55*nr);}else if((mid==10||mid==16)&&nr>0.){vec4 t=T(1.,u*7.);a*=mix(1.,.78+.44*t.b,nr);Nb=normalize(Nb+vec3(t.xy-.5,0.)*.6*nr);}
  else if(mid==9){if(bp.y>1.25&&abs(bp.x)<.12)Nb=normalize(mix(nb,normalize(vec3(bp.x,.030,bp.z+.016)),.75));float th=bp.y<.5?atan(bp.z,abs(bp.x)-.09)*26.:atan(nb.x,nb.z)*30.,rb=sin(th),kk=smoothstep(2.2,.8,fwidth(th))*(bp.y>1.22&&abs(bp.x)<.12?0.:1.);a*=1.-.16*kk*smoothstep(-.2,-.8,rb);}
  else if(mid==13){float s=abs(fract((bp.y)*46.)-.5);a*=1.-.35*smoothstep(.44,.5,s);}
  vec3 N=normalize(K3*Nb);if(!gl_FrontFacing)N=-N;float nl=dot(N,Lc)+(ao-1.)*.55;m=esc(nl,.17,.035)*som;float pg=dot(N-normalize(K3*nb)*(gl_FrontFacing?1.:-1.),Lc),pl=0.,pb=0.;if(mid==8||mid==10){float cu=.85,sx=bp.x<0.?-1.:1.,yy=mid==8?bp.y:bp.y+.9,w0=vn2(bp.xy*vec2(11.,8.)+bp.z*7.+5.),w1=sin((abs(bp.x)*1.15-yy*.9)*44.+w0*5.5+sx)*.75+(vn2(vec2(bp.x*16.+bp.z*9.,yy*7.))-.5)*1.5;pl=mid==8?plieC(bp):plieP(bp);pl=max(pl,smoothstep(.95,1.15,w1)*.5*cu);pb=smoothstep(.75,.95,-w1)*cu;}float pf=clamp(smoothstep(-.03,-.16,pg)*.8+pl*.55,0.,1.);m*=1.-pf*.85;D=a*mix(eS*vec3(.72,.63,.68)*mix(.78,1.,esc(nl,-.30,.06)),eL*(.90+.13*max(dot(N,Lc),0.)),m);D*=1.+.10*smoothstep(1.0,1.45,bp.y)*m;D+=(1.-D)*(a*.5+.03)*eL*(smoothstep(.05,.22,pg)*.35+pb*.20)*m;
  D+=(1.-D)*(a*.6+.06)*eL*smoothstep(.62,.80,pow(1.-nv,2.)*(dot(N,L)*.5+.5))*.34*som;}
 else{float hsp=mid==11?.955:mid==12?2.:mid==17?.93:.90;
  if(mid==11){float x=vuv.x,y=vuv.y,wv=.36+.16*sin(x*7.+.6)-.16*x,l=smoothstep(.055,.040,abs(y-wv))*smoothstep(.10,.2,x)*smoothstep(.80,.70,x);a=mix(a,sq(kitA),l);float sm=smoothstep(.012,.004,abs(y-(.17+.10*smoothstep(.55,.95,x))))+smoothstep(.012,.004,abs(x-.13-.03*sin(y*8.)))*step(.2,y);a*=1.-.45*clamp(sm,0.,1.);}
  vec3 N=normalize(K3*Nb);if(!gl_FrontFacing)N=-N;float nl=dot(N,Lc)+(vao-1.)*.5;m=esc(nl,.17,.025)*som;D=a*mix(eS*vec3(.60,.54,.66),eL,m);float hl=esc(dot(N,normalize(Lc*.8+V)),hsp,.006)*m;D=mix(D,D*.6+vec3(.42)*eL,hl*(mid==17?.75:.45));
  if(mid==18){vec2 z=(bp-ho).xy;z.x=abs(z.x)-.054;float t=z.x*sd+z.y*.8;if(abs(t-.020)>.0065&&abs(t-.034)>.0022)discard;D=vec3(.95)*eL;cov=1.;}}
 bool op=mid==3||mid==4||mid==14||mid==18;
 o=vec4(fogI(itm(D)/ex*(1.-dark*.1),wp)+flash,op?cov:.5);}`);
// contorno: la misma figura algo hinchada, vista por dentro, en tinta oscura
const humO=prog(HVERT.replace('uniform float time;','uniform float time,olw,olm;').replace('gl_Position=VP*vec4(q.xyz+normalize(q.xyz-cam)*float(m>>5)*.008,1);',`float ds=distance(q.xyz,cam),th=min(max(olw*ds,min(.0018,olw*ds*2.7)),olm),ps=.007;if(mid==0){ps=.006;th*=1.15;if((m>>5)>0){ps=.045;th=0.;}}else if(mid==7)ps=.009;else if(mid==15)ps=.0035;if(mid!=0&&(mid==12||(m>>5)>0)){th=0.;ps=.05;}if((mid>0&&mid<7)||mid==14||mid==18)gl_Position=vec4(2,2,2,1);else gl_Position=VP*vec4(q.xyz+normalize(mat3(K)*n.xyz)*th+normalize(q.xyz-cam)*ps,1);`),`in vec3 wp,nb,bp,col;in mat3 K3;in vec2 vuv;in float vao;flat in int mid;out vec4 o;`+LIGHT+ANIME+`void main(){vec3 a=sq(col),I=amb3(vec3(0,.5,.8)),eL=tmf((I+sunc*.45)*.8*ex)/.85;vec3 D=(mid==0||mid==7?a*vec3(.13,.05,.045):a*a*.16)+vec3(.010,.007,.012);o=vec4(fogI(itm(D*eL)/ex,wp)+flash,.5);}`);
const humD=prog(HVERT,`in vec3 wp,nb,bp,col;in mat3 K3;in vec2 vuv;in float vao;flat in int mid;uniform sampler2D ht;void main(){if(mid==3||mid==4||mid==18)discard;if(mid==14&&texture(ht,vuv,-1.).r<.42)discard;}`);
// ---------- animales: pelaje por capas ----------
const FVERT=`layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec2 uv;layout(location=3)in vec4 c;layout(location=4)in vec4 b;layout(location=5)in vec4 w;
uniform mat4 VP,B[21];uniform float sh;uniform vec3 wob;out vec3 wp,nb,bp,cm,fd;out mat3 K3;out vec2 vuv;out float vao;flat out int mid;
void main(){vec3 W=w.xyz/dot(w.xyz,vec3(1));mat4 K=B[int(b.x+.5)]*W.x+B[int(b.y+.5)]*W.y+B[int(b.z+.5)]*W.z;mid=int(c.a*255.+.5);vec2 e=uv*2.-1.;vec3 f=vec3(e,1.-abs(e.x)-abs(e.y));if(f.z<0.)f.xy=(1.-abs(f.yx))*vec2(f.x>=0.?1.:-1.,f.y>=0.?1.:-1.);f=normalize(f);
 float l=mid==19?c.b*.04*sh:0.;vec4 q=K*vec4(p+(n.xyz*(1.-.34*sh)+f*sh*1.05)*l,1);q.xyz+=(vec3(0,-.20,0)+wob*1.6)*l*sh;wp=q.xyz;nb=n.xyz;bp=p;cm=c.rgb;fd=f;K3=mat3(K);vuv=uv;vao=w.w;gl_Position=VP*vec4(q.xyz,1);}`;
const furP=prog(FVERT,`in vec3 wp,nb,bp,cm,fd;in mat3 K3;in vec2 vuv;in float vao;flat in int mid;out vec4 o;`+LIGHT+`uniform vec3 cA,cB,cD,cE;uniform vec2 eye;uniform float sh,dens,ns;
vec3 amb3(vec3 N){vec3 i=mix(skyL(N,8.7),skyL(vec3(0,1,0),8.6),.35)*amb;return mix(i,vec3(dot(i,vec3(.3,.55,.15)))*vec3(1.03,1.,.97),.5);}
float ggx(float nh,float r){float a=r*r;a*=a;float q=nh*nh*(a-1.)+1.;return a/(3.14159*q*q+1e-5);}
void main(){vec3 V=normalize(cam-wp),N=normalize(K3*nb),a,c;float ao=vao,cov=1.,sd=bp.x<0.?-1.:1.;vec3 H=normalize(L+V);
 if(mid==19){vec3 an=abs(nb);vec2 u=an.y>max(an.x,an.z)?bp.xz:an.x>an.z?bp.zy:bp.xy;float cl=vn2(u*24.)*.6+vn2(u*63.+5.)*.4;vec2 g=u*dens,i=floor(g),f=fract(g)-.5;float r=h21(i),hg=(.46+.54*r)*(.60+.58*cl);
  if(sh>0.){vec2 j=(vec2(h21(i+7.3),h21(i+13.7))-.5)*.62;float d=length(f-j),k=sh/hg,wd=.60*(1.-.80*k*k),aa=max(fwidth(g.x),fwidth(g.y))*.5;cov=k>1.?0.:smoothstep(wd+.10+aa,wd-.10-aa*.5,d);if(cov<.10)discard;}
  a=mix(cA,cB,clamp(cm.r+(r-.5)*.30*step(.02,cm.r)*step(cm.r,.98),0.,1.));a=mix(a,cD,clamp(cm.g+(r-.5)*.35*step(.02,cm.g),0.,1.)*.92);float dp=ns>0.?mix(.40,1.10,smoothstep(0.,.75,sh)):.80;a*=(.78+.44*r)*(.84+.32*cl)*dp;
  vec3 Tg=normalize(K3*fd);float nl=dot(N,L),s=shadow(wp+N*.01,N),tl=dot(Tg,L),k=mix(clamp((nl+.30)/1.30,0.,1.),sqrt(max(0.,1.-tl*tl))*smoothstep(-.45,.35,nl),.34),nv=max(dot(N,V),0.);
  c=a*(amb3(normalize(N+vec3(0,.2,0)))*ao*1.02+sunc*k*mix(.08,1.,s)*mix(ao,1.,.4)*.92+lamps(wp,N)*ao);float th=dot(normalize(Tg+N*(.05+(r-.5)*.25)),H),s2=pow(max(0.,1.-th*th),16.);c+=sunc*s*smoothstep(-.1,.3,nl)*ao*s2*(.05+.30*a)*(.3+.7*sh);c+=(a*.8+.012)*(amb3(N)*.8+sunc*s*max(nl+.25,0.)*.7)*pow(1.-nv,3.)*(.35+.65*sh)*ao;c+=a*sunc*s*pow(max(dot(-V,L),0.),4.)*.4*sh;}
 else if(mid==20){vec3 d=normalize(nb),g=normalize(vec3(sin(eye.x)*sd,.04,cos(eye.x))),gx=normalize(cross(vec3(0,1,0),g)),gy=cross(g,gx);vec2 q=vec2(dot(d,gx),dot(d,gy));float r=length(q),pr=eye.y<.5?length(q)/.30:eye.y<1.5?length(q*vec2(2.6,.92))/.34:length(q*vec2(.90,2.4))/.36,an=atan(q.y,q.x);
  a=cE*(.55+.8*vn2(vec2(an*9.,r*7.)))*(1.-.7*smoothstep(.52,.72,r));a=mix(a,vec3(.0035),smoothstep(1.05,.92,pr));a=mix(a,vec3(.10,.07,.055),smoothstep(.70,.80,r));float s=shadow(wp,N);c=a*(amb3(N)*.8+sunc*clamp(dot(N,L)*.7+.3,0.,1.)*s+lamps(wp,N));vec3 Rf=reflect(-V,N);float fr=.035+.6*pow(1.-max(dot(N,V),0.),5.);c+=sunc*s*min(ggx(max(dot(N,H),0.),.16),60.)*.02;c+=skyL(normalize(Rf+vec3(0,.1,0)),2.)*amb*fr*1.5;vec3 U=normalize(vec3(0,1,0)-V*V.y),Rr=cross(U,V);c+=vec3(1.,.98,.95)*smoothstep(.968,.984,dot(Rf,normalize(V+U*.62+Rr*.42)))*.8*(.3+dot(amb3(vec3(0,1,0)),vec3(.33)));}
 else{float ro=.34,F0=.05;if(mid==17){a=mix(vec3(.018,.013,.012),cB*.10,.2);float w=vn2(bp.xy*2600.)+vn2(bp.xz*2100.);N=normalize(N+vec3(w-1.,vn2(bp.zy*2300.)-.5,0.)*.35);ro=.36;}else if(mid==12){a=vec3(.030,.024,.020)*(1.+.5*sin(bp.y*900.));ro=.5;}else if(mid==21){float t=vuv.y*46.;a=mix(vec3(.17,.135,.10),vec3(.045,.036,.03),vuv.y)*(.75+.4*vn2(vec2(t*.5,vuv.x*20.)));N=normalize(N+vec3(0,1,0)*.45*cos(t*2.2));ro=.5;}else{a=mix(vec3(.15,.10,.066),vec3(.36,.30,.22),smoothstep(.6,1.,vuv.y))*(.65+.6*vn2(vec2(vuv.x*26.,vuv.y*9.)));N=normalize(N+vec3(vn2(vec2(vuv.x*40.,vuv.y*12.))-.5)*.5);ro=.62;}
  float nl=max(dot(N,L),0.),s=shadow(wp,normalize(K3*nb)),nv=max(dot(N,V),.02),F=F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.);c=a*(amb3(N)*ao+sunc*nl*s+lamps(wp,N)*ao);c+=sunc*s*nl*min(ggx(max(dot(N,H),0.),ro)*F*.25/(nl*.6+nv*.4+.1),8.);c+=skyL(reflect(-V,N),ro*8.)*amb*(F0+.5*pow(1.-nv,5.))*ao;}
 o=vec4(fogI(c*(1.-dark*.1),wp)+flash,cov);}`);
const furD=prog(FVERT,'in vec3 wp;void main(){}');
// texturas horneadas: relieve y zonas de la cara, y pliegues de la ropa
const humReady=Promise.all([['cara_d.webp',10,[128,128,128,255]],['cara_m.webp',11,[0,0,0,80]],['ropa_d.webp',12,[128,128,128,255]]].map(([f,u,d])=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(d));
 return new Promise(r=>{const i=new Image();i.onload=()=>{try{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.BROWSER_DEFAULT_WEBGL);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)}catch(e){console.warn('textura',f,e.message)}r()};i.onerror=()=>r();i.src=f})}));
// ---------- césped con briznas ----------
const blaP=prog(NOISE+`uniform mat4 VP;uniform vec3 cam,g1,g2;uniform vec4 foc;uniform vec2 fs;uniform float time;uniform int n,hub;uniform sampler2D splat;uniform vec4 bend[4];uniform sampler2D hue,hg;uniform float lej;out vec3 wp,co,no;out float hh2;
void main(){int id=gl_InstanceID,v=gl_VertexID;float D=foc.w,ce=D/float(n);vec2 b=vec2(id%n,id/n)*ce;vec2 w=mod(b-foc.xz+D*.5,D)-D*.5+foc.xz;vec2 ci=floor(w/ce+.5);float r=h21(ci*.731+3.),r2=h21(ci*.377+11.),r3=h21(ci*1.13+5.);w+=(vec2(r,r2)-.5)*ce*1.7;
 float d=distance(w,foc.xz),ed=1.-smoothstep(D*.32,D*.5,d);if(lej>.5)ed*=smoothstep(5.,9.,d);float ht=.055+.035*r3,wd=.0075;vec3 g=mix(g1,g2,hub>0?fbm(w*.13):smoothstep(-.05,.05,sin(w.y*3.14159/(max(fs.y,1.)/8.))));
 if(hub>0){vec4 s=textureLod(splat,w/150.+.5,0.);ed*=1.-smoothstep(.12,.4,max(s.r,max(s.g,s.b)));ht=(.11+.24*r3*r3+.06*r3)*(.40+1.2*fbm(w*.35));wd=.015;}
 else{vec2 k=vec2(w.x*.22,(abs(w.y)-fs.y+4.)*.14);ed*=1.-.6*exp(-dot(k,k)*1.4);}
 if(lej>.5){ht*=1.25;wd*=1.9;}ht*=ed;float cd=length(cam.xz-w);wd*=1.+cd*.09;float t=v<2?0.:v<4?.5:1.,sd=v==4?0.:(v%2==0?-1.:1.),an=r*6.283;vec2 dr=vec2(cos(an),sin(an)),le=vec2(sin(r2*6.283),cos(r2*6.283))*(.35+.4*r3);float ra=vn2(w*.085-vec2(time*.55,time*.34))*.65+vn2(w*.23-vec2(time*1.0,time*.5))*.35;float rk=smoothstep(.35,.75,ra);if(hub==0)le*=.62;le+=vec2(.85,.53)*(rk*1.05-.12)*(hub>0?1.:.30)+vec2(sin(time*(2.2+r)+w.x*.9+r2*6.),cos(time*(1.9+r2)+w.y*.8+r*6.))*(.07+.16*rk);{vec4 hu=textureLod(hue,w/32.,0.);le+=hu.xy*1.5;ht*=1.-.58*hu.b;}
 for(int i=0;i<4;i++){if(bend[i].w<=0.)continue;vec2 e=w-bend[i].xz;float q=length(e);le+=e/(q+.05)*smoothstep(bend[i].w,0.,q)*1.6;ht*=1.-.45*smoothstep(bend[i].w*.8,0.,q);}
 {float q=length(le);le*=min(1.,1.75/max(q,.01));}float y0=foc.y;if(hub>0){y0=textureLod(hg,w/150.+.5,0.).r-.02;if(y0<-.03)ht=0.;}vec3 p=vec3(w.x,y0+ht*t*(1.-.18*dot(le,le)*t),w.y);p.xz+=dr*sd*wd*(1.-t*.75)*.5+le*ht*t*t*.8;wp=p;no=normalize(vec3(le.x*.4+dr.y*sd*.35,1.,le.y*.4-dr.x*sd*.35));
 vec3 c=pow(g,vec3(2.2))*(.7+.7*r3)*mix(vec3(1),vec3(1.25,1.12,.6),step(.86,r2)*.7)*(1.+.30*rk);if(hub>0)c*=mix(vec3(.94,1.,.95),vec3(1.38,1.10,.72),smoothstep(.40,.70,vn2(w*.07+9.)));
 if(fs.x>1.){vec2 q=abs(w);float k=fs.y/44.,l=0.;
#define E(x) step(abs(x),.055)
  if(q.x<fs.x+.1&&q.y<fs.y+.1){l=max(E(q.x-fs.x),max(E(q.y-fs.y),max(E(w.y),E(length(w)-7.*k))));float ax=14.*k,az=fs.y-13.*k,bx=7.5*k,b2=fs.y-5.5*k;if(q.x<ax+.1&&q.y>az-.1)l=max(l,max(E(q.x-ax),E(q.y-az)));if(q.x<bx+.1&&q.y>b2-.1)l=max(l,max(E(q.x-bx),E(q.y-b2)));}c=mix(c,vec3(.76,.78,.74),l*.85);}
 co=c*(.42+.95*t);hh2=t;gl_Position=VP*vec4(p,1);if(ht<.004)gl_Position=vec4(9,9,9,1);}`,
 `in vec3 wp,co,no;in float hh2;out vec4 o;`+LIGHT+`void main(){vec3 N=normalize(no),V=normalize(cam-wp);float sh=shadow(wp,vec3(0));vec3 c=co*(skyL(N,6.4)*amb*(.55+.45*hh2)+sunc*sh*(.35+.65*max(dot(N,L),0.))+lamps(wp,N));c*=mix(.5,1.,cielo(wp,vec3(0)));c+=co*dot(skyL(vec3(0,1,0),8.6),vec3(.3,.5,.2))*amb*.4*(1.-sh);c+=co*vec3(1.1,1.,.5)*sunc*sh*(pow(max(dot(-V,L),0.),3.)*1.25+.08)*hh2;c+=sunc*sh*.02*hh2*pow(max(dot(N,normalize(L+V)),0.),24.);o=vec4(fogI(c*(1.-dark*.8),wp)+flash,1);}`);
const skyP=prog(FSQ,`in vec2 q;out vec4 o;uniform vec3 X,Y,Z;uniform vec2 tn;uniform float dark;uniform sampler2D sky;void main(){vec2 k=(q*2.-1.)*tn;vec3 d=normalize(X*k.x+Y*k.y-Z);o=vec4(textureLod(sky,vec2(atan(d.z,d.x)*.15915494+.5,acos(clamp(d.y,-1.,1.))*.31830989),0.).rgb*(1.-dark*.88),1);}`);
// fondo de dibujo animado: tapa lo que queda más lejos que el jugador y se pinta con el motivo de su afinidad
const fonP=prog(`uniform float zd;out vec2 q;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);q=p*.5+.5;gl_Position=vec4(p,zd,1);}`,NOISE+`in vec2 q;out vec4 o;uniform vec3 a;uniform vec2 ce;uniform float ti,al,asp,rap;uniform int el;
void main(){vec2 p=(q-ce)*vec2(asp,1.);float r=length(p),an=atan(p.y,p.x),t=ti,tt=floor(ti*15.)/15.;vec3 A=pow(a,vec3(2.2)),K=A*A*.10+A*.012;vec3 c=mix(A*.95,K,smoothstep(.0,.85,r));
 if(el==0){float f=fbm(vec2(p.x*3.2,p.y*2.-t*2.6))-(q.y-.30)*.75;c=mix(c,A*1.25,smoothstep(.42,.46,f));c=mix(c,vec3(1.9,1.1,.35),smoothstep(.60,.64,f));}
 else if(el==1){float s=sin(an*3.+log(r+.05)*5.-t*7.);c=mix(c,A*1.15,smoothstep(.45,.6,s)*.75);c+=vec3(1.)*smoothstep(.93,.98,s)*.6;}
 else if(el==2){vec2 g=vec2(an*3.1831,pow(r,.45)*5.-t*.9),f=fract(g),i=floor(g);float h=fract(sin(dot(vec2(mod(i.x,20.),i.y),vec2(12.99,78.23)))*43758.5),w=step(f.x+f.y*.6,.55+h*.5);c=mix(c,A*(.35+h*.95),w*.8);c+=A*.9*step(.93,h)*w;}
 else if(el==3){float y=p.y*9.+sin(p.x*4.+t*2.4)*.8+sin(p.x*9.-t*3.1)*.3,s=fract(y*.5-t*.7);c=mix(c,A*1.1,smoothstep(.5,.54,s)*.6);c+=vec3(1.1,1.3,1.4)*smoothstep(.5,.52,s)*smoothstep(.60,.56,s);}
 else{float ray=fbm(vec2(cos(an),sin(an))*7.+t*.3);c=vec3(.004,.002,.01)+A*.9*smoothstep(.16,.0,abs(r-.46))*(.4+ray)+A*pow(ray,3.)*2.2*smoothstep(.3,.7,r);}
 float s=fbm(vec2(cos(an),sin(an))*26.+tt*31.);c+=vec3(1.5)*smoothstep(.60,.70,s)*smoothstep(.34,.85,r)*rap;c=mix(c,c*.25,smoothstep(.42,.36,s)*smoothstep(.4,.9,r)*rap);o=vec4(c*al,al);}`);
const fxP=prog(VERT,NOISE+`in vec3 wp,vn;in vec4 vc;in vec2 vuv;in float bz;out vec4 o;uniform vec3 cam,col;uniform float time,al,solid;
void main(){vec3 N=normalize(vn),V=normalize(cam-wp),cl=pow(col,vec3(2.2)),vv=pow(vc.rgb,vec3(2.2));int m=int(vc.a+.5);float f=pow(1.-abs(dot(N,V)),1.6),n=fbm(wp.xy*1.4+wp.z+vec2(0,-time*2.4));
 if(m==30){/* llama: se deshace hacia arriba en lenguas de borde duro */float h=vc.r,an=atan(vn.x,vn.z),k=fbm(vec2(sin(an)*2.2+cos(an*2.)*.9,wp.y*.95-time*3.6))+.34-h*.95;float s1=smoothstep(.16,.20,k),s2=smoothstep(.34,.38,k),s3=smoothstep(.52,.56,k);vec3 c=cl*1.1*s1+cl*1.3*s2+(cl*.8+.5)*s3;float e=mix(.07,1.,smoothstep(.10,.60,f)),a=al*(.30*s1+.25*s2+.35*s3)*e;o=vec4(c*al*e*.8,a*.8);return;}
 if(m==31){/* suelo partido: grietas de luz que crecen desde el centro */vec2 p=vc.rg*2.-1.;float r=length(p),an=atan(p.y,p.x);vec2 d=vec2(cos(an),sin(an));float w=fbm(d*3.3+r*.7)-.5,j=fbm(p*5.5)-.5,l=min(abs(w),abs(j)*1.5);float g=smoothstep(.030*(1.15-r),.0,l)*smoothstep(al,al-.25,r);float z=smoothstep(.10,.0,l)*smoothstep(al,al-.3,r);o=vec4(cl*(g*5.+z*.8)+vec3(1.3)*g*g,z*.55);return;}
 if(m==33){/* esfera de energía: borde encendido y centro limpio */float r0=smoothstep(.20,.95,f),s=smoothstep(.50,.56,n+f*.35);vec3 c=cl*(r0*3.2+s*.55)+vec3(1.4)*smoothstep(.75,.98,f)+cl*.16;o=vec4(c*al,al*.10);return;}
 if(m==32){/* cabellera: hilos que corren hacia atrás */float h=vc.r,k=fbm(vn.xy*2.3+vn.z*1.7+vec2(h*3.4-time*.0,time*7.))+.42-h*.95;float s1=smoothstep(.20,.25,k),s2=smoothstep(.42,.47,k),s3=smoothstep(.62,.67,k);vec3 c=cl*1.3*s1+cl*1.6*s2+vec3(2.2)*s3;o=vec4(c*al,al*(.35*s1+.25*s2+.35*s3));return;}
 if(solid>.9){if(!gl_FrontFacing)N=-N;float d=.5+.5*dot(N,normalize(vec3(.4,.8,-.4)));vec3 c=m==4?vv*cl*4.:vv*cl*(.35+1.1*d)+f*.5*cl;o=vec4(c*al,al);return;}
 vec3 b=mix(cl,vv*cl*1.3,solid);vec3 c=(b*(.35+.65*solid+.5*n)+f*mix(cl,vec3(1),.45))*2.2;float a=al*clamp(mix(f*1.1+n*.45,1.,solid*.85),0.,1.);if(m==4){c=cl*4.5+.3;a=al;}o=vec4(c*a,a*.5);}`);
const parP=prog(`layout(location=0)in vec2 k;layout(location=1)in vec4 ps;layout(location=2)in vec4 co;layout(location=3)in float rt;uniform mat4 VP;uniform vec3 X,Y;out vec2 q;out vec4 c;out float r;
void main(){q=k;c=co;r=rt;float s=sin(rt),z=cos(rt);vec2 e=vec2(k.x*z-k.y*s,k.x*s+k.y*z);gl_Position=VP*vec4(ps.xyz+(X*e.x+Y*e.y)*ps.w,1);}`,
`in vec2 q;in vec4 c;in float r;out vec4 o;void main(){float d=length(q),a=r==0.?exp(-d*d*3.5)*(1.-smoothstep(.8,1.,d)):(1.-smoothstep(.55,.7,abs(q.x)*1.8+abs(q.y)*.7));if(a<.01)discard;vec3 cl=pow(c.rgb,vec3(2.2));if(c.a<0.){float k=-c.a;o=vec4(cl*a*k*.9,a*k);return;}vec3 k=mix(cl*2.6,vec3(3),r==0.?exp(-d*d*14.)*.7:.15);o=vec4(k*a*c.a,0.);}`);
// ---------- posproceso ----------
const aoP=prog(FSQ,`in vec2 q;out vec4 o;uniform sampler2D dp;uniform vec2 tn,px;uniform float nr,fr;float Z(vec2 u){float d=texture(dp,u).r;return 2.*nr*fr/(fr+nr-(d*2.-1.)*(fr-nr));}vec3 P(vec2 u){float z=Z(u);return vec3((u*2.-1.)*tn*z,-z);}
void main(){vec3 p=P(q);if(-p.z>90.){o=vec4(1);return;}vec3 a1=P(q+vec2(px.x,0)),a2=P(q-vec2(px.x,0)),b1=P(q+vec2(0,px.y)),b2=P(q-vec2(0,px.y));vec3 dx=abs(a1.z-p.z)<abs(a2.z-p.z)?a1-p:p-a2,dy=abs(b1.z-p.z)<abs(b2.z-p.z)?b1-p:p-b2;vec3 N=normalize(cross(dx,dy));
 float r0=fract(52.9829189*fract(dot(floor(q/px),vec2(.06711056,.00583715))))*6.283,R=.55,s=0.,sc=min(R/(-p.z)/tn.y*.5,.12);for(int i=0;i<10;i++){float k=(float(i)+.5)/10.,a=r0+float(i)*2.39996;vec3 v=P(q+vec2(cos(a)*tn.y/tn.x,sin(a))*sc*sqrt(k))-p;float d=length(v);s+=max(dot(v/(d+.001),N)-.12,0.)*(1.-smoothstep(R*.6,R*1.7,d));}
 o=vec4(mix(clamp(1.-s*.21,0.,1.),1.,smoothstep(40.,90.,-p.z)),0,0,1);}`);
const downP=prog(FSQ,`in vec2 q;out vec4 o;uniform sampler2D t,dp;uniform vec2 d;uniform int br;uniform float foc,nr,fr;void main(){if(br==2){vec4 s=vec4(0);for(int x=0;x<2;x++)for(int y=0;y<2;y++){vec2 p=q+(vec2(x,y)-.5)*d*2.;float e=texture(dp,p).r,z=2.*nr*fr/(fr+nr-(e*2.-1.)*(fr-nr)),w=clamp((z-foc-.55)*(.55/foc),0.,1.);w=w*w*(3.-2.*w)+.0005;s+=vec4(min(texture(t,p).rgb,vec3(24.))*w,w);}o=s*.25;return;}vec3 c=vec3(0);for(int x=0;x<2;x++)for(int y=0;y<2;y++)c+=min(texture(t,q+(vec2(x,y)-.5)*d*2.).rgb,vec3(24.));c*=.25;if(br==1){float l=max(c.r,max(c.g,c.b));c*=smoothstep(2.3,4.8,l);}o=vec4(c,1);}`);
const blurP=prog(FSQ,'in vec2 q;out vec4 o;uniform sampler2D t;uniform vec2 d;void main(){vec4 s=vec4(0);float w=0.;for(int i=-4;i<=4;i++){float k=exp(-float(i*i)*.13);s+=texture(t,q+d*float(i))*k;w+=k;}o=s/w;}');
// último paso: suaviza los bordes siguiendo su dirección, amplía a la resolución de la pantalla y afila
const finP=prog(FSQ,`in vec2 q;out vec4 o;uniform sampler2D t;uniform vec2 px;uniform float af;
float lu(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec3 m=texture(t,q).rgb;vec3 a=texture(t,q+px*vec2(-.5,-.5)).rgb,b=texture(t,q+px*vec2(.5,-.5)).rgb,c=texture(t,q+px*vec2(-.5,.5)).rgb,d=texture(t,q+px*vec2(.5,.5)).rgb;
 float la=lu(a),lb=lu(b),lc=lu(c),ld=lu(d),lm=lu(m),mn=min(lm,min(min(la,lb),min(lc,ld))),mx=max(lm,max(max(la,lb),max(lc,ld)));vec3 r=m;
 if(mx-mn>max(.035,mx*.10)){vec2 g=vec2(-((la+lb)-(lc+ld)),(la+lc)-(lb+ld));float k=max((la+lb+lc+ld)*.03,.008),i=1./(min(abs(g.x),abs(g.y))+k);g=clamp(g*i,-6.,6.)*px;
  vec3 A=.5*(texture(t,q+g*(1./3.-.5)).rgb+texture(t,q+g*(2./3.-.5)).rgb),B=A*.5+.25*(texture(t,q-g*.5).rgb+texture(t,q+g*.5).rgb);float l=lu(B);r=l<mn||l>mx?A:B;}
 vec3 e1=texture(t,q+vec2(px.x,0.)).rgb,e2=texture(t,q-vec2(px.x,0.)).rgb,e3=texture(t,q+vec2(0.,px.y)).rgb,e4=texture(t,q-vec2(0.,px.y)).rgb;vec3 lo=min(r,min(min(e1,e2),min(e3,e4))),hi=max(r,max(max(e1,e2),max(e3,e4)));
 vec3 s=r+(r-(e1+e2+e3+e4)*.25)*af;o=vec4(clamp(s,mix(lo,r,.35),mix(hi,r,.35)),1.);}`);
const postP=prog(FSQ,`in vec2 q;out vec4 o;uniform sampler2D t,bl,bb,dp,ao,at;uniform float imp,ab,uat;uniform vec3 impc;uniform float zoom,fl,dof,foc,ex,nr,fr,sat,uao;uniform vec3 tint;
vec3 tm(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=vec3(0);if(zoom>.001){for(int i=0;i<8;i++)c+=min(texture(t,mix(q,vec2(.5),float(i)*.012*zoom)).rgb,vec3(20.));c/=8.;}else{c=texture(t,q).rgb;/* nitidez adaptativa */vec2 e=1./vec2(textureSize(t,0));vec3 n1=texture(t,q+vec2(e.x,0)).rgb,n2=texture(t,q-vec2(e.x,0)).rgb,n3=texture(t,q+vec2(0,e.y)).rgb,n4=texture(t,q-vec2(0,e.y)).rgb;vec3 m=c/(1.+c),a=(n1/(1.+n1)+n2/(1.+n2)+n3/(1.+n3)+n4/(1.+n4))*.25,d=clamp((m-a)*.30,-.03,.03);m=clamp(m+d,0.,.985);c=m/(1.-m);}
 if(ab>.001){vec2 v0=(q-.5)*ab*.05;c.r=mix(c.r,texture(t,q-v0).r,.9);c.b=mix(c.b,texture(t,q+v0).b,.9);}
 if(uao>.5){float hm=smoothstep(.90,.55,texture(t,q).a);vec2 p=1./vec2(textureSize(ao,0));float a=(texture(ao,q+p*vec2(.5,.5)).r+texture(ao,q+p*vec2(-1.5,.5)).r+texture(ao,q+p*vec2(.5,-1.5)).r+texture(ao,q+p*vec2(-1.5,-1.5)).r)*.25;a=mix(a,1.,hm*.72);c*=mix(vec3(a),vec3(1),clamp(c*.22,0.,.4));}
 if(dof>.01){float d=texture(dp,q).r,z=2.*nr*fr/(fr+nr-(d*2.-1.)*(fr-nr));float k=clamp((z-foc-.55)*(.55/foc),0.,1.);vec4 B=texture(bb,q);c=mix(c,B.rgb/max(B.a,1e-4),k*dof*smoothstep(.0,.04,B.a));}
 if(uat>.5){/* el aire va a menos resolución: se reparte sin manchar los bordes */vec2 as=vec2(textureSize(at,0)),b0=floor(q*as-.5);float zq=texture(dp,q).r,w0=0.;zq=1./(1.0006-zq);vec4 A=vec4(0);for(int i=0;i<4;i++){vec2 u=(b0+vec2(i&1,i>>1)+.5)/as,f=1.-abs(q*as-.5-b0-vec2(i&1,i>>1));float zi=1./(1.0006-texture(dp,u).r),w=(f.x*f.y+.002)/(.02+abs(zi-zq)/min(zi,zq));A+=texture(at,u)*w;w0+=w;}A/=w0;c=c*(1.-A.a)+A.rgb;}c+=texture(bl,q).rgb*.5;c*=ex*tint;c=tm(c);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),.20);{float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));c=mix(vec3(l),c,1.+.16*(1.-(mx-mn)));c+=vec3(.006,.007,.013)*(1.-smoothstep(0.,.45,l));}vec2 v=q-.5;c*=1.-dot(v,v)*.26;
 c+=(fract(sin(dot(q*vec2(1213.,917.),vec2(12.9898,78.233)))*43758.5)-.5)*.012;c=mix(c,vec3(1),fl);if(imp>.01){/* cuadro de impacto: dos tintas */float y=dot(c,vec3(.3,.59,.11)),k=smoothstep(.40,.46,y);if(imp>1.5)k=1.-k;c=mix(impc*.10,mix(vec3(1),impc,.12),k);}o=vec4(c,1);}`);

// ---------- constructor de geometría ----------
/* material: 0 enlucido, 1 piel, 2 tela, 3 pelo, 4 emisivo, 5 césped del campo, 6 cara, 7 camiseta, 8 agua, 9 piedra, 10 pintado brillante,
   11 sillería, 12 tejas (uv), 13 madera, 14 adoquín, 15 hojas, 16 corteza, 17 cristal, 18 hormigón, 19 terreno, 20 acantilado, 21 pelaje, 22 red, 23 metal.
   fl (0..1) = cuánto se agita la tela */
class Geo{
 constructor(){this.v=[];this.i=[]}
 vert(p,c,m=0,uv=[0,0],b=[0,0,0]){this.v.push({p,n:[0,0,0],c,m,uv,b});return this.v.length-1}
 tri(a,b,c){this.i.push(a,b,c);const A=this.v[a].p,n=cross(sub(this.v[b].p,A),sub(this.v[c].p,A));for(const k of[a,b,c]){const q=this.v[k].n;q[0]+=n[0];q[1]+=n[1];q[2]+=n[2]}}
 quad(a,b,c,d,col,m=0,uv){const k=[a,b,c,d].map((p,i)=>this.vert(p,col,m,uv?uv[i]:[[0,0],[1,0],[1,1],[0,1]][i]));this.tri(k[0],k[1],k[2]);this.tri(k[0],k[2],k[3]);return this}
 loft(rs,seg=12,o={}){
  const down=rs[rs.length-1].c[1]<rs[0].c[1],base=this.v.length;
  rs.forEach((r,ri)=>{for(let j=0;j<seg;j++){const t=j/seg*Math.PI*2,u=r.u||[1,0,0],w=r.v||[0,0,down?-1:1],rp=r.w?1+r.w[0]*Math.sin(r.w[1]*t+r.w[2]):1,x=Math.cos(t)*r.r[0]*rp,y=Math.sin(t)*(r.r[1]??r.r[0])*rp;
   const p=[0,1,2].map(k=>r.c[k]+u[k]*x+w[k]*y);this.vert(p,r.col,(r.m||0)+(r.fl||0)*.4,o.uv?o.uv(p):o.suv?[Math.abs(j/seg*2-1)*(o.us||1),ri/(rs.length-1)*(o.vs||1)]:[0,0],r.b||[0,0,0])}});
  for(let i=0;i<rs.length-1;i++)for(let j=0;j<seg;j++){const a=base+i*seg+j,c=base+i*seg+(j+1)%seg,b=a+seg,d=c+seg;this.tri(a,b,c);this.tri(c,b,d)}
  if(!o.open){const f=rs[0],l=rs[rs.length-1],a=this.vert(f.c.slice(),f.col,f.m||0,o.uv?o.uv(f.c):[0,0],f.b||[0,0,0]),z=this.vert(l.c.slice(),l.col,l.m||0,o.uv?o.uv(l.c):[0,o.vs||1],l.b||[0,0,0]),e=base+(rs.length-1)*seg;
   for(let j=0;j<seg;j++){this.tri(a,base+j,base+(j+1)%seg);this.tri(z,e+(j+1)%seg,e+j)}}
  return this}
 lock(p0,p1,p2,w,th,col,m=3,b=[2,2,0],seg=6,n=5){const rs=[];
  for(let i=0;i<=n;i++){const t=i/n,q=[0,1,2].map(k=>(1-t)*(1-t)*p0[k]+2*t*(1-t)*p1[k]+t*t*p2[k]),d=norm([0,1,2].map(k=>2*(1-t)*(p1[k]-p0[k])+2*t*(p2[k]-p1[k])));
   let out=norm([q[0],0.001,q[2]]);let u=norm(cross(d,out));if(!isFinite(u[0])||Math.hypot(...cross(d,out))<.05)u=norm(cross(d,[0,0,1]));const v=cross(u,d);
   const s=(t<.25?.75+t:1)*Math.pow(1-t,.7)+.02;rs.push({c:q,r:[w*s,th*s],col,m,b,u,v})}
  return this.loft(rs,seg,{suv:1})}
 box(x,y,z,w,h,d,col,m=0,ry=0,b){const c=Math.cos(ry),s=Math.sin(ry),P=(a,e,f)=>[x+(a*w*c+f*d*s)/2,y+(e+1)*h/2,z+(-a*w*s+f*d*c)/2];
  for(const[n,u,v]of[[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]]){
   const k=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,e])=>this.vert(P(n[0]+u[0]*a+v[0]*e,n[1]+u[1]*a+v[1]*e,n[2]+u[2]*a+v[2]*e),col,m,[(a+1)/2,(e+1)/2],b));this.tri(k[0],k[1],k[2]);this.tri(k[0],k[2],k[3])}
  return this}
 cyl(x,y,z,r0,r1,h,col,seg=12,m=0){return this.loft([{c:[x,y,z],r:[r0,r0],col,m},{c:[x,y+h,z],r:[r1,r1],col,m}],seg)}
 ball(x,y,z,r,col,m=0,seg=12,b,sy=1){const rs=[],n=Math.max(5,seg*.6|0);for(let i=0;i<=n;i++){const f=-Math.PI/2+Math.PI*i/n;rs.push({c:[x,y+Math.sin(f)*r*sy,z],r:[Math.cos(f)*r+.0005,Math.cos(f)*r+.0005],col,m,b})}return this.loft(rs,seg)}
 disc(x,y,z,r,col,m,seg=48){const c=this.vert([x,y,z],col,m),b=this.v.length;for(let j=0;j<seg;j++){const t=j/seg*Math.PI*2;this.vert([x+Math.cos(t)*r,y,z+Math.sin(t)*r],col,m)}for(let j=0;j<seg;j++)this.tri(c,b+(j+1)%seg,b+j);return this}
 torus(R,r,col,m=0,seg=40,s2=8){const b=this.v.length;for(let i=0;i<seg;i++)for(let j=0;j<s2;j++){const a=i/seg*6.28319,t=j/s2*6.28319;this.vert([Math.cos(a)*(R+Math.cos(t)*r),Math.sin(t)*r,Math.sin(a)*(R+Math.cos(t)*r)],col,m)}
  for(let i=0;i<seg;i++)for(let j=0;j<s2;j++){const a=b+i*s2+j,c=b+((i+1)%seg)*s2+j,d=b+i*s2+(j+1)%s2,e=b+((i+1)%seg)*s2+(j+1)%s2;this.tri(a,d,c);this.tri(c,d,e)}return this}
 beam(a,b,r,col,m=0,seg=6){const d=norm(sub(b,a)),u=norm(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),v=cross(u,d);return this.loft([{c:a,r:[r],col,m,u,v},{c:b,r:[r],col,m,u,v}],seg)}
 build(dyn){const d=new Float32Array(this.v.length*15);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;this.v.forEach((v,k)=>{const n=norm(v.n),p=v.p;x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);z0=Math.min(z0,p[2]);z1=Math.max(z1,p[2]);d.set([p[0],p[1],p[2],n[0],n[1],n[2],v.c[0],v.c[1],v.c[2],v.m,v.uv[0],v.uv[1],v.b?v.b[0]:0,v.b?v.b[1]:0,v.b?v.b[2]:0],k*15)});
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);const vb=gl.createBuffer(),ib=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,d,dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
  let o=0;[3,3,4,2,3].forEach((s,l)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,60,o);o+=s*4});
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(this.i),gl.STATIC_DRAW);gl.bindVertexArray(null);
  return{vao,n:this.i.length,vb,ib,inst:0,data:dyn?d:null,idx:dyn?this.i.slice():null,bs:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,Math.hypot(x1-x0,y1-y0,z1-z0)/2]}}
 // reparte la malla en trozos por zonas para no dibujar lo que no se ve
 trozos(cel=20){const C0=new Map();for(let i=0;i<this.i.length;i+=3){const a=this.v[this.i[i]].p,b=this.v[this.i[i+1]].p,c=this.v[this.i[i+2]].p,k=Math.floor((a[0]+b[0]+c[0])/3/cel)+','+Math.floor((a[2]+b[2]+c[2])/3/cel);let g=C0.get(k);if(!g){g=new Geo();g.mp=new Map();C0.set(k,g)}for(let q=0;q<3;q++){const o=this.i[i+q];let n=g.mp.get(o);if(n===undefined){n=g.v.length;g.v.push(this.v[o]);g.mp.set(o,n)}g.i.push(n)}}const out=[];for(const g of C0.values()){g.mp=null;out.push(g.build())}return out}
}
function instanced(mesh,list,mode=2){ // público [x,y,z,giro,r,g,b]; vegetación [x,y,z,giro,escala,tono,0]
 gl.bindVertexArray(mesh.vao);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(list.flat()),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(5);gl.vertexAttribPointer(5,4,gl.FLOAT,false,28,0);gl.vertexAttribDivisor(5,1);
 gl.enableVertexAttribArray(6);gl.vertexAttribPointer(6,3,gl.FLOAT,false,28,16);gl.vertexAttribDivisor(6,1);gl.bindVertexArray(null);mesh.inst=list.length;mesh.mode=mode;mesh.xb=b;
 let c=[0,0,0];for(const l of list)c=add(c,l,1/list.length);let r=0,s=1;for(const l of list){r=Math.max(r,Math.hypot(l[0]-c[0],l[1]-c[1],l[2]-c[2]));if(mode===3)s=Math.max(s,l[4])}mesh.bs=[c[0],c[1],c[2],r+(mesh.bs[3]+Math.abs(mesh.bs[1]))*s];return mesh}
function freeMesh(m){if(!m)return;gl.deleteVertexArray(m.vao);gl.deleteBuffer(m.vb);gl.deleteBuffer(m.ib);if(m.xb)gl.deleteBuffer(m.xb)}
const drawMesh=m=>{gl.bindVertexArray(m.vao);m.inst?gl.drawElementsInstanced(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0,m.inst):gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0)};
function updateMesh(m){gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.data)}

// ---------- calidad y destinos de dibujo ----------
const mob=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
const Q={dpr:Math.min(devicePixelRatio||1,mob?1.5:1.75),ao:1,sm:mob?1536:2048,blades:mob?116:170,dof:1,tier:0};
// si va lento, baja la calidad por pasos
// niveles de calidad, del más nítido al más ligero: [resolución, sombra de contacto, sombras, hierba, desenfoque]
const QN=[[mob?1.9:2,1,mob?1536:2048,1,1],[1.5,1,mob?1536:2048,1,1],[1.5,0,1536,.6,1],[1.25,0,1024,.5,0],[1.05,0,1024,0,0],[.9,0,1024,0,0],[.78,0,1024,0,0]];
function setQ(n){n=clamp(n,0,QN.length-1);const q=QN[n],sm=Q.sm;Q.tier=n;Q.dpr=Math.min(devicePixelRatio||1,q[0]);Q.ao=q[1];Q.dof=q[4];Q.blades=Math.round((mob?116:170)*q[3]);if(q[2]!==sm)setShadow(q[2])}
const lowerQ=()=>setQ(Q.tier+1);
// regulador: mira la mediana (un tirón suelto al cargar no cuenta), baja si va lento y vuelve a subir si sobra
const QG={m:'auto',f:[],t:0,top:0,ok:0,sube:-1};
function modoQ(m){QG.m=m;QG.f=[];QG.top=0;QG.sube=-1;setQ(m==='nitida'?0:m==='fluida'?4:mob?1:0);try{localStorage.setItem('uf-graficos',m)}catch(e){}}
function reguladorQ(raw,t){if(QG.m==='nitida'||raw>.5||document.visibilityState!=='visible')return;QG.f.push(raw);if(QG.f.length<75||t<QG.t)return;const f=QG.f.sort((a,b)=>a-b),md=f[f.length>>1];QG.f=[];
 if(md>1/29){QG.ok=0;if(QG.sube>=0&&t-QG.sube<9000)QG.top=Q.tier+1;if(Q.tier<QN.length-1){setQ(Q.tier+1);QG.t=t+900}}
 else if(md<1/50){if(++QG.ok>=5&&Q.tier>Math.max(QG.top,QG.m==='fluida'?3:0)){QG.ok=0;QG.sube=t;setQ(Q.tier-1);QG.t=t+600}}else QG.ok=0}
const smT=[gl.createTexture(),gl.createTexture()],smF=[gl.createFramebuffer(),gl.createFramebuffer()];
function setShadow(s){Q.sm=s;smT.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE2+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,s,s,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 gl.bindFramebuffer(gl.FRAMEBUFFER,smF[i]);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE])})}
setShadow(Q.sm);
let W=0,H=0,ms,rc,rd,main,dtx,aoT,q1,q2,bA,bB2,bC2,ldr,CW=0,CH=0;
function target(w,h,fmt){const t=gl.createTexture(),f=gl.createFramebuffer(),dep=fmt===gl.DEPTH_COMPONENT24;gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,fmt||(HDR?gl.RGBA16F:gl.RGBA8),w,h);
 const F0=dep?gl.NEAREST:gl.LINEAR;for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,F0],[gl.TEXTURE_MAG_FILTER,F0],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 if(!dep){gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0)}return{t,f,w,h}}
function resize(){
 const w=Math.max(8,innerWidth*Q.dpr|0),h=Math.max(8,innerHeight*Q.dpr|0);const fz=Math.max(Q.dpr,Math.min(devicePixelRatio||1,Q.tier>4?1.5:2)),cw=Math.max(8,innerWidth*fz|0),ch=Math.max(8,innerHeight*fz|0);if(cw!==CW||ch!==CH){CW=cv.width=cw;CH=cv.height=ch}if(w===W&&h===H)return;W=w;H=h;
 if(ms){gl.deleteFramebuffer(ms);gl.deleteRenderbuffer(rc);gl.deleteRenderbuffer(rd);AIR.a=AIR.b=null;for(const x of[main,dtx,aoT,q1,q2,bA,bB2,bC2,ldr]){gl.deleteTexture(x.t);gl.deleteFramebuffer(x.f)}}
 const cf=HDR?gl.RGBA16F:gl.RGBA8,mx=gl.getInternalformatParameter(gl.RENDERBUFFER,cf,gl.SAMPLES),md=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,gl.SAMPLES),S=Math.min(4,mx&&mx.length?mx[0]:0,md&&md.length?md[0]:0);ms=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,ms);
 rc=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rc);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,S,cf,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,rc);
 rd=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rd);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,S,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rd);
 main=target(w,h);dtx=target(w,h,gl.DEPTH_COMPONENT24);gl.bindFramebuffer(gl.FRAMEBUFFER,main.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,dtx.t,0);
 aoT=target(w>>1,h>>1,gl.RGBA8);q1=target(w>>2,h>>2);q2=target(w>>2,h>>2);bC2=target(w>>2,h>>2);bA=target(w>>3,h>>3);bB2=target(w>>3,h>>3);ldr=target(w,h,gl.RGBA8);
}

// ---------- partículas ----------
const PMAX=1600,parts=[],pbuf=new Float32Array(PMAX*9),pvao=gl.createVertexArray();gl.bindVertexArray(pvao);
{const q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)}
const pvb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,pvb);gl.bufferData(gl.ARRAY_BUFFER,pbuf.byteLength,gl.DYNAMIC_DRAW);
[[1,4,0],[2,4,16],[3,1,32]].forEach(([l,s,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,36,o);gl.vertexAttribDivisor(l,1)});gl.bindVertexArray(null);
// dust = partícula opaca (tierra, briznas, espuma) en vez de luz
function burst(x,y,z,n,o={}){const c=hex(o.c??0xffffff);for(let i=0;i<n&&parts.length<PMAX;i++){const a=rnd(6.283),e=rnd(-1,1),s=(o.sp??4)*rnd(.3,1),k=Math.sqrt(1-e*e),R0=o.r||0;
 parts.push({x:x+Math.cos(a)*k*R0,y:y+e*R0*(o.flat?0:1),z:z+Math.sin(a)*k*R0,vx:Math.cos(a)*k*s+(o.vx||0),vy:(o.flat?0:e*s)+(o.up||0)*rnd(.4,1),vz:Math.sin(a)*k*s+(o.vz||0),g:o.g||0,l:(o.life||.7)*rnd(.6,1),L:o.life||.7,s:(o.size||.18)*rnd(.6,1.2),c,rt:o.shard?rnd(.1,6):0,a:(o.a||.8)*(o.dust?-1:1),rs:o.shard?rnd(-6,6):0,gr:o.grow||0})}}
function stepParts(dt){for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.l-=dt;if(p.l<=0){parts[i]=parts[parts.length-1];parts.pop();continue}p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.01&&p.g){p.y=.01;p.vy*=-.2;p.vx*=.6;p.vz*=.6}const d=Math.exp(-1.5*dt);p.vx*=d;p.vy*=d;p.vz*=d;p.s+=p.gr*dt;if(p.rs)p.rt+=p.rs*dt||.01}}

// ---------- escena ----------
const R={cam:{e:[0,3,-8],t:[0,1,0],fov:.9,shake:0},time:0,field:[0,0],dark:0,flash:0,zoom:0,cheer:0,dof:0,foc:4,hub:0,isl:[0,0,60,0],env:null,statics:[],chars:[],props:[],fx:[],lamps:[],bend:[],gy:0,imp:0,ab:0,stop:0,fon:null};
const ENV0={L:norm([.45,.8,-.4]),sun:[1,.93,.8],sp:2.55,si:1.2,top:[.1,.33,.8],hor:[.6,.8,.97],gnd:[.4,.42,.33],amb:1.08,fd:.003,night:0,cov:.55,ex:.86,sat:1.10,tint:[1,1,1],g1:[.2,.37,.13],g2:[.26,.44,.165]};
R.env=ENV0;
const I4=ident(),zero3=new Float32Array(3),bendA=new Float32Array(16),lampP=new Float32Array(32),lampQ=new Float32Array(24);
let PL=[];
function frustum(m){PL=[];for(const[i,s]of[[0,1],[0,-1],[1,1],[1,-1]]){const p=[m[3]+s*m[i],m[7]+s*m[4+i],m[11]+s*m[8+i],m[15]+s*m[12+i]],l=Math.hypot(p[0],p[1],p[2]);PL.push(p.map(v=>v/l))}}
const seen=(b,M0)=>{const x=b[0]+(M0?M0[12]:0),y=b[1]+(M0?M0[13]:0),z=b[2]+(M0?M0[14]:0);for(const p of PL)if(p[0]*x+p[1]*y+p[2]*z+p[3]<-b[3])return false;return true};
function common(P,VP){const u=P.u,e=R.env;gl.useProgram(P.p);gl.uniformMatrix4fv(u.VP,false,VP);const f=(k,v)=>u[k]&&gl.uniform1f(u[k],v),v3=(k,v)=>u[k]&&gl.uniform3fv(u[k],v);
 f('time',R.time);f('ex',e.ex);f('olw',R.olw||0);f('olm',.0060);f('cheer',R.cheer);f('outline',0);f('flash',0);v3('cam',R.eye);v3('wob',zero3);if(u.L0){gl.uniformMatrix4fv(u.L0,false,R.LV0);gl.uniformMatrix4fv(u.L1,false,R.LV1)}
 v3('L',e.L);v3('sunc',lin(e.sun).map(v=>v*e.sp));f('fogd',e.fd);f('nub',nubK());f('moj',e.moj||0);if(u.altc)gl.uniform4fv(u.altc,ALT.u);f('dark',R.dark);f('amb',e.amb);v3('g1',e.g1);v3('g2',e.g2);v3('g3',e.g3||e.g1);if(u.fs)gl.uniform2fv(u.fs,R.field);if(u.hub)gl.uniform1i(u.hub,R.hub);if(u.suelo)gl.uniform1i(u.suelo,R.suelo||0);if(u.isl)gl.uniform4fv(u.isl,R.isl);
 if(u.nl){const n=R.lampN||0;gl.uniform1i(u.nl,n);if(n){gl.uniform4fv(u.pl,lampP);gl.uniform3fv(u.pc,lampQ)}}if(u.bend)gl.uniform4fv(u.bend,bendA)}
const LODG=()=>Q.tier>3?6:Q.tier>1?9:14;
function drawEnv(P,sh,far){const u=P.u;for(const s of R.statics){if(s.hide||!!s.red!==!!R.redes||(sh?!s.cast:R.sinMov&&s.mov))continue;if(sh&&far&&s.nofar)continue;if(s.lod){const e=R.eye,d=Math.hypot(s.cc[0]-e[0],s.cc[1]-e[1],s.cc[2]-e[2])-s.cr;if(s.lod===1?d>LODG():d<=LODG())continue}if(!seen(s.mesh.bs,s.M))continue;gl.uniform1i(u.mode,s.mesh.inst?s.mesh.mode:0);gl.uniformMatrix4fv(u.M,false,s.M||I4);if(s.two)gl.disable(gl.CULL_FACE);drawMesh(s.mesh);if(s.two)gl.enable(gl.CULL_FACE)}}
function drawHum(P,sh,li){const u=P.u;for(const c of R.chars){if(!c.hum||c.hide||(sh&&c.dist>46)||(!sh&&c.near)||(li&&(c.dist>(Q.tier>3?7:Q.tier>1?14:26)||c.noline)))continue;if(!sh&&!seen([c.x,(c.y||0)+.9,c.z,1.7]))continue;const s=c.src||c,m=sh?s.shMesh(c.dist):s.meshFor(c.dist);gl.uniformMatrix4fv(u.B,false,c.bones);gl.uniform3fv(u.wob,s.wob);
  if(li){gl.uniform1f(u.flash,c.flash||0);gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0);continue}
  if(!sh){gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,s.tex);gl.uniform3fv(u.hcol,s.uH);gl.uniform3fv(u.eyec,s.uE);gl.uniform3fv(u.kitA,s.uK);gl.uniform3fv(u.ho,s.uO);gl.uniform2f(u.gaze,s.gz[0],s.gz[1]);gl.uniform4fv(u.lk,s.uL);gl.uniform4fv(u.brw,s.uB);gl.uniform1f(u.lod,m.lod);gl.uniform1f(u.flash,c.flash||0)}
  gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0);if(m.na){gl.disable(gl.CULL_FACE);if(!sh)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.drawElements(gl.TRIANGLES,m.na,gl.UNSIGNED_SHORT,m.n*2);if(!sh)gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.enable(gl.CULL_FACE)}}}
function drawFur(P,sh){const u=P.u;for(const c of R.chars){if(!c.fur||c.hide||(sh&&c.dist>40)||(!sh&&!seen([c.x,(c.y||0)+.6,c.z,1.7])))continue;const m=c.meshFor(c.dist);gl.uniformMatrix4fv(u.B,false,c.bones);gl.uniform3fv(u.wob,c.wob);gl.bindVertexArray(m.vao);const all=m.n+m.na;
  if(sh){gl.uniform1f(u.sh,.5);gl.drawElements(gl.TRIANGLES,all,gl.UNSIGNED_SHORT,0);continue}
  const d=c.dist,ns=Math.round((d<3.2?18:d<6?12:d<12?6:0)*(Q.tier>4?.35:Q.tier>2?.6:1));gl.uniform3fv(u.cA,c.cA);gl.uniform3fv(u.cB,c.cB);gl.uniform3fv(u.cD,c.cD);gl.uniform3fv(u.cE,c.cE);gl.uniform2fv(u.eye,c.eye);gl.uniform1f(u.dens,c.k.dn*(d<6?1:.62));gl.uniform1f(u.ns,ns);gl.uniform1f(u.sh,0);gl.drawElements(gl.TRIANGLES,all,gl.UNSIGNED_SHORT,0);
  if(ns){gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);for(let i=1;i<=ns;i++){gl.uniform1f(u.sh,i/ns);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0)}gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)}}}
function drawChr(P,sh,cull){const u=P.u;gl.uniform1i(u.mode,0);if(!cull)for(const s of R.props){if(s.hide||(sh&&s.nos))continue;gl.uniformMatrix4fv(u.M,false,s.M);if(!sh){gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,white1)}drawMesh(s.mesh)}
 gl.uniform1i(u.mode,1);for(const c of R.chars){if(c.hum||c.fur||c.hide||(cull&&(c.dist>26||c.noline))||(sh&&c.dist>46)||(!sh&&c.near))continue;if(!sh&&!seen([c.x,(c.y||0)+.9,c.z,1.7]))continue;gl.uniformMatrix4fv(u.B,false,c.bones);if(u.wob)gl.uniform3fv(u.wob,c.wob||zero3);if(u.fwd&&c.w){const k=c.w[c.k?3:2];gl.uniform3f(u.fwd,k[8]/c.scale,k[9]/c.scale,k[10]/c.scale)}if(!sh){gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,c.tex||white1);gl.uniform1i(u.face,c.faceNow||0);gl.uniform1f(u.flash,c.flash||0)}drawMesh(c.mesh)}
 if(u.flash)gl.uniform1f(u.flash,0)}
const white1=gl.createTexture();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,white1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
const splatT=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,splatT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
const murC=document.createElement('canvas');murC.width=murC.height=1024;const murT=gl.createTexture();
function setMur(){gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,murT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,murC);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(ANI)gl.texParameterf(gl.TEXTURE_2D,ANI.TEXTURE_MAX_ANISOTROPY_EXT,4)}
const signC=document.createElement('canvas');signC.width=1024;signC.height=1024;const signT=gl.createTexture();
function setSigns(){gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,signT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,signC);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(ANI)gl.texParameterf(gl.TEXTURE_2D,ANI.TEXTURE_MAX_ANISOTROPY_EXT,4)}
function setSplat(d,n){gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,splatT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,d)}
const full=(P,dst,src,w,h)=>{gl.useProgram(P.p);gl.bindFramebuffer(gl.FRAMEBUFFER,dst);gl.viewport(0,0,w,h);if(src){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,src)}gl.bindVertexArray(emptyV);gl.drawArrays(gl.TRIANGLES,0,3)};
function render(focus){R.fr=(R.fr||0)+1;
 resize();const e=R.env,c=R.cam,sk=c.shake;if(R.skyFor!==e)bakeSky(e);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,mtTex);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,splatT);gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,signT);gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,murT);huellas(focus||c.t);
 for(const k of R.chars){const d=Math.hypot(k.x-c.e[0],k.z-c.e[2]);k.dist=d*(c.fov/.9);k.near=!k.noline&&d<(R.closeR||.95)&&c.e[1]<(k.y||0)+(R.nearY||2.4)}const eye=[c.e[0]+rnd(-sk,sk)*.2,c.e[1]+rnd(-sk,sk)*.2,c.e[2]+rnd(-sk,sk)*.2];R.eye=eye;
 const asp=W/H,fov=asp<1?Math.min(1.5,c.fov*1.22):c.fov,V=look(eye,c.t),nr=.15,fr=520,VP=mul(persp(fov,asp,nr,fr),V);R.VP=VP;
 const f=focus||c.t;R.lampN=0;if(R.lamps.length){const l=R.lamps.map(k=>[k,Math.hypot(k[0]-f[0],k[2]-f[2])]).sort((a,b)=>a[1]-b[1]).slice(0,8);l.forEach(([k],i)=>{lampP.set(k.slice(0,4),i*4);lampQ.set(k.slice(4,7),i*3)});R.lampN=l.length}
 bendA.fill(-999);R.bend.slice(0,4).forEach((b,i)=>bendA.set(b,i*4));
 // sombras: cercana y lejana, ancladas al téxel para que no tiemblen
 gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,2.2);
 [R.shadowR||16,R.shadowF||62].forEach((r,i)=>{if(i===1){const o=R.lej;if(o&&o.st===R.statics&&o.n===R.statics.length&&o.r===r&&o.q===Q.sm&&o.e===e&&R.fr-o.fr<2&&Math.hypot(o.x-f[0],o.z-f[2])<2.5)return;R.lej={st:R.statics,n:R.statics.length,r,q:Q.sm,e,fr:R.fr,x:f[0],z:f[2]}}const tx=2*r/Q.sm,L=look(e.L.map(v=>v*90),[0,0,0],[0,0,1]),px=L[0]*f[0]+L[4]*f[1]+L[8]*f[2],py=L[1]*f[0]+L[5]*f[1]+L[9]*f[2],pz=L[2]*f[0]+L[6]*f[1]+L[10]*f[2];L[12]=-Math.round(px/tx)*tx;L[13]=-Math.round(py/tx)*tx;L[14]=-pz-90;const M0=mul(ortho(r,1,190),L);R['LV'+i]=M0;
  gl.bindFramebuffer(gl.FRAMEBUFFER,smF[i]);gl.viewport(0,0,Q.sm,Q.sm);gl.clear(gl.DEPTH_BUFFER_BIT);frustum(M0);common(depP,M0);drawEnv(depP,true,i===1);drawChr(depP,true);common(humD,M0);drawHum(humD,true);common(furD,M0);drawFur(furD,true)});gl.disable(gl.POLYGON_OFFSET_FILL);
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,smT[0]);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,smT[1]);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,skyTex);desdeArriba(f);
 // principal
 gl.bindFramebuffer(gl.FRAMEBUFFER,ms);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);frustum(VP);
 const X=[V[0],V[4],V[8]],Y=[V[1],V[5],V[9]],Z=[V[2],V[6],V[10]],ty=Math.tan(fov/2),tx=ty*asp;
 common(chrP,VP);drawChr(chrP,false);gl.cullFace(gl.FRONT);gl.uniform1f(chrP.u.outline,.0042);drawChr(chrP,false,true);gl.uniform1f(chrP.u.outline,0);gl.cullFace(gl.BACK);common(humP,VP);drawHum(humP,false);R.olw=2*ty/H*(R.tinta||clamp(H/620,1.15,2.1));gl.cullFace(gl.FRONT);common(humO,VP);drawHum(humO,false,1);gl.cullFace(gl.BACK);common(furP,VP);drawFur(furP,false);
 gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);common(envP,VP);drawEnv(envP,false);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
 if(Q.blades&&(R.field[0]>1||R.hub>0&&R.hub!==0)&&eye[1]<14){gl.disable(gl.CULL_FACE);common(blaP,VP);gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,HG.t);const u=blaP.u,d=Math.hypot(c.t[0]-eye[0],c.t[2]-eye[2])||1,D=R.hub?15:17,k=Math.min(D*.42,Math.max(2,d*.55));gl.uniform4f(u.foc,eye[0]+(c.t[0]-eye[0])/d*k,R.gy,eye[2]+(c.t[2]-eye[2])/d*k,D);gl.uniform1i(u.n,Q.blades);gl.uniform1f(u.lej,0);gl.bindVertexArray(emptyV);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,5,Q.blades*Q.blades);if(Q.tier<2){const D2=D*2.3,k2=Math.min(D2*.42,Math.max(4,d*1.1)),n2=Math.round(Q.blades*.86);gl.uniform4f(u.foc,eye[0]+(c.t[0]-eye[0])/d*k2,R.gy,eye[2]+(c.t[2]-eye[2])/d*k2,D2);gl.uniform1i(u.n,n2);gl.uniform1f(u.lej,1);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,5,n2*n2)}gl.enable(gl.CULL_FACE)}
 gl.useProgram(skyP.p);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);let u=skyP.u;gl.uniform3fv(u.X,X);gl.uniform3fv(u.Y,Y);gl.uniform3fv(u.Z,Z);gl.uniform2f(u.tn,tx,ty);gl.uniform1f(u.dark,R.dark);gl.bindVertexArray(emptyV);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS);
 // efectos
 if(R.field[0]){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);R.redes=1;common(envP,VP);drawEnv(envP,false);R.redes=0}
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.CULL_FACE);
 if(R.fon&&R.fon.k>.01){const F=R.fon;gl.useProgram(fonP.p);u=fonP.u;gl.uniform3fv(u.a,F.c);gl.uniform2f(u.ce,F.x??.5,F.y??.5);gl.uniform1f(u.ti,R.time);gl.uniform1f(u.asp,asp);gl.uniform1f(u.rap,F.rap??1);gl.uniform1i(u.el,F.el);gl.bindVertexArray(emptyV);for(const[m,a]of F.duro?[[1,1]]:[[1,.38],[1.3,.5],[1.8,.97]]){const z=Math.min(F.z*m,fr*.9);gl.uniform1f(u.zd,(fr+nr)/(fr-nr)-2*fr*nr/((fr-nr)*z));gl.uniform1f(u.al,a*F.k);gl.drawArrays(gl.TRIANGLES,0,3)}}
 if(R.fx.length){common(fxP,VP);u=fxP.u;gl.uniform1i(u.mode,0);for(const x of R.fx){if(!x.M||x.al<=0)continue;if(x.solid)gl.depthMask(true);gl.uniformMatrix4fv(u.M,false,x.M);gl.uniform3fv(u.col,x.c);gl.uniform1f(u.al,x.al);gl.uniform1f(u.solid,x.solid||0);drawMesh(x.mesh);if(x.solid)gl.depthMask(false)}}
 if(parts.length){let k=0;for(const p of parts){pbuf.set([p.x,p.y,p.z,p.s,p.c[0],p.c[1],p.c[2],Math.min(1,p.l/p.L*1.6)*p.a,p.rt],k);k+=9}
  gl.useProgram(parP.p);gl.uniformMatrix4fv(parP.u.VP,false,VP);gl.uniform3fv(parP.u.X,X);gl.uniform3fv(parP.u.Y,Y);gl.bindBuffer(gl.ARRAY_BUFFER,pvb);gl.bufferSubData(gl.ARRAY_BUFFER,0,pbuf,0,k);gl.bindVertexArray(pvao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,parts.length)}
 gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,main.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,dtx.t);
 if(Q.ao){gl.useProgram(aoP.p);u=aoP.u;gl.uniform2f(u.tn,tx,ty);gl.uniform2f(u.px,2/W,2/H);gl.uniform1f(u.nr,nr);gl.uniform1f(u.fr,fr);full(aoP,aoT.f,null,aoT.w,aoT.h)}
 const uat=aire(X,Y,Z,tx,ty,nr,fr);
 const bl=(a,b,dx,dy)=>{gl.useProgram(blurP.p);gl.uniform2f(blurP.u.d,dx/b.w,dy/b.h);full(blurP,b.f,a.t,b.w,b.h)},dw=(a,b,br)=>{gl.useProgram(downP.p);gl.uniform2f(downP.u.d,1/a.w,1/a.h);gl.uniform1i(downP.u.br,br);full(downP,b.f,a.t,b.w,b.h)};
 const dof=Q.dof?R.dof:0;if(dof>.01){gl.useProgram(downP.p);gl.uniform1f(downP.u.foc,R.foc);gl.uniform1f(downP.u.nr,nr);gl.uniform1f(downP.u.fr,fr);dw(main,bC2,2);bl(bC2,q2,1.2,0);bl(q2,bC2,0,1.2);bl(bC2,q2,.6,0);bl(q2,bC2,0,.6)}
 dw(main,q1,1);dw(q1,bA,0);bl(bA,bB2,1,0);bl(bB2,bA,0,1);bl(bA,bB2,2.2,0);bl(bB2,bA,0,2.2);
 gl.useProgram(postP.p);u=postP.u;gl.uniform1f(u.zoom,R.zoom);gl.uniform1f(u.imp,R.imp);gl.uniform1f(u.ab,R.ab);gl.uniform3fv(u.impc,R.impc||[1,1,1]);gl.uniform1f(u.fl,R.flash);gl.uniform1f(u.dof,dof);gl.uniform1f(u.foc,R.foc);gl.uniform1f(u.ex,e.ex);gl.uniform1f(u.sat,e.sat);gl.uniform3fv(u.tint,e.tint);gl.uniform1f(u.nr,nr);gl.uniform1f(u.fr,fr);gl.uniform1f(u.uao,Q.ao);gl.uniform1f(u.uat,uat);gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,AIR.a?AIR.a.t:null);
 gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,bA.t);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,bC2.t);gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,aoT.t);full(postP,ldr.f,main.t,W,H);gl.useProgram(finP.p);gl.uniform2f(finP.u.px,1/W,1/H);gl.uniform1f(finP.u.af,Q.dpr<1.2?.85:.55);full(finP,null,ldr.t,CW,CH);
}

// ---------- sonido ----------
const Snd={on:true,ac:null,
 init(){if(this.ac)return this.ac.resume?.();try{this.ac=new(window.AudioContext||webkitAudioContext)();this.g=this.ac.createGain();this.g.gain.value=.5;this.g.connect(this.ac.destination);
  const n=this.ac.createBuffer(1,this.ac.sampleRate*2,this.ac.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.nb=n;
  // murmullo continuo: mar o grada
  const b=this.ac.createBufferSource(),l=this.ac.createBiquadFilter();this.am=this.ac.createGain();b.buffer=n;b.loop=true;l.type='bandpass';l.frequency.value=520;l.Q.value=.5;this.am.gain.value=0;b.connect(l).connect(this.am).connect(this.g);b.start();this.al=l}catch(e){this.ac=null}},
 mute(){this.on=!this.on;if(this.g)this.g.gain.value=this.on?.5:0},
 tone(f,t,d,v=.15,type='triangle',f2){if(!this.ac||!this.on)return;const o=this.ac.createOscillator(),g=this.ac.createGain(),s=this.ac.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,s);if(f2)o.frequency.exponentialRampToValueAtTime(f2,s+d);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.01);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(this.g);o.start(s);o.stop(s+d+.02)},
 noise(t,d,v,f,q=1,f2){if(!this.ac||!this.on)return;const b=this.ac.createBufferSource(),l=this.ac.createBiquadFilter(),g=this.ac.createGain(),s=this.ac.currentTime+t;b.buffer=this.nb;l.type='bandpass';l.frequency.setValueAtTime(f,s);if(f2)l.frequency.exponentialRampToValueAtTime(f2,s+d);l.Q.value=q;g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.001,s+d);b.connect(l).connect(g).connect(this.g);b.start(s,Math.random());b.stop(s+d)},
 play(k,v=1){const T=(...a)=>this.tone(...a),N=(...a)=>this.noise(...a);
  if(k==='kick'){T(150,0,.13,.4*v,'sine',50);N(0,.07,.2*v,1400)}else if(k==='bounce'){T(120,0,.09,.22*v,'sine',58);N(0,.05,.09*v,700)}else if(k==='touch'){T(170,0,.05,.09*v,'sine',90);N(0,.03,.05*v,1100)}else if(k==='post'){T(840,0,.5,.2*v,'triangle',800);T(1310,0,.35,.1*v,'sine');N(0,.05,.2*v,2600)}else if(k==='net')N(0,.28,.16*v,2600,.6,900);else if(k==='step')N(0,.04,.035*v,500,.8);
  else if(k==='tap')T(620,0,.06,.07,'square');else if(k==='talk')T(rnd(300,360),0,.03,.03,'square');else if(k==='gull'){T(1250,0,.18,.05*v,'sawtooth',900);T(1350,.22,.2,.05*v,'sawtooth',850)}else if(k==='meow')T(620,0,.35,.06*v,'sawtooth',420);else if(k==='bark'){T(330,0,.09,.12*v,'sawtooth',180);T(330,.17,.09,.12*v,'sawtooth',170)}
  else if(k==='whistle'){T(2100,0,.35,.1,'square',2200);T(2130,0,.35,.08,'square')}else if(k==='charge'){T(110,0,1,.16,'sawtooth',620);N(0,1,.12,300,2,3000)}
  else if(k==='boom'){T(110,0,.8,.5,'sine',28);N(0,.7,.45,500,.5,80)}else if(k==='win'){T(660,0,.09,.12);T(990,.08,.16,.12)}else if(k==='lose'){T(330,0,.12,.12);T(220,.1,.2,.12)}
  else if(k==='duel'){T(440,0,.08,.12,'square');T(587,.07,.12,.12,'square')}else if(k==='goal'){[523,659,784,1047].forEach((f,i)=>T(f,i*.11,.4,.14,'square'));N(0,2.4,.4,900,.4)}else if(k==='crowd')N(0,1.4,.2,800,.5)},
 mode:0,next:0,bar:0,
 tick(){if(!this.ac||!this.on)return;if(this.am){const v=this.mode===2?.05+.11*R.cheer:this.mode===1?.022+.012*Math.sin(R.time*.7):0;this.am.gain.value+=(v-this.am.gain.value)*.05;this.al.frequency.value=this.mode===2?620:330}
  if(!this.mode)return;const now=this.ac.currentTime;if(this.next<now)this.next=now+.05;if(this.next>now+.3)return;
  const m=this.mode,st=m===1?.24:.165,P=m===1?[[0,4,7,11],[9,12,16,19],[5,9,12,16],[7,11,14,17]]:[[0,3,7,12],[8,12,15,20],[3,7,10,15],[10,14,17,22]],ch=P[(this.bar>>4)%4],i=this.bar%16,base=m===1?262:220,F=s=>base*Math.pow(2,s/12),t=this.next-now;
  if(m===1){if(i%4===0)this.tone(F(ch[0]-12),t,.8,.07,'sine');if([0,3,6,8,11,14].includes(i))this.tone(F(ch[(i*3+(this.bar>>6))%4]+(i>8?12:0)),t,.45,.035)}
  else{if(i%2===0)this.tone(F(ch[0]-24+(i%8===6?12:0)),t,.16,.09,'sawtooth');if(i%4===0)this.tone(130,t,.1,.2,'sine',45);if(i%8===4)this.noise(t,.1,.07,1900);if(i%2)this.noise(t,.03,.03,7000);if([0,3,6,10,12,14].includes(i))this.tone(F(ch[(i+(this.bar>>5))%4]+12),t,.2,.035,'square')}
  this.next+=st;this.bar++}
};
