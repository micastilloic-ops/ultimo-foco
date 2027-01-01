"use strict";
/* Partidos: movimiento, duelos, tiros, porteros, Marea Alta y tiempo muerto. */
const M={on:false};
const TUNE={k:2.02,g:17,df:1.12,im:1,ch:1.03};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const statAt=(b,lv)=>b*(1+.055*(lv-1));
const beats=(a,b)=>ELS[a].b===b?1:ELS[b].b===a?-1:0;
function mkEnt(d,t,i,slot,ch){
 const lv=d.lv,st=d.st.map((v,k)=>statAt(v,lv)+(d.eq?d.eq[k]:0)),pfm=Math.round(70+st[5]*.6),ptm=Math.round(46+lv*4.2+(slot[0]==='GK'?16:0)+(d.cap?26:0));
 return{d,id:d.id,n:d.n,el:d.el,t,i,pos:slot[0],bx:slot[1],bz:slot[2],gk:slot[0]==='GK',st,lv,pfm,ptm,pf:Math.min(pfm,d.pf??pfm),pt:Math.min(ptm,d.pt??ptm),tec:d.tec,ch,x:0,z:0,vx:0,vz:0,face:t?Math.PI:0,stun:0,imm:0,cool:0,rs:rnd(6),used:d.used||{}};
}
const sgn=t=>t?-1:1;
const stat=(p,k)=>p.st[k]*(.74+.26*p.pf/p.pfm);
const boost=p=>(M.tideT[p.t]>0?1.22:1)*(p.d.hot||1)*(1+.012*(p.d.vin||0))*(near(p,'ampli',10)?1.08:1);
const costOf=(p,id)=>Math.round(TEC[id].c*(M.tideT[p.t]>0?.5:1)*(M.mute&&p.t===0?1.5:1)*(has(p,'ritmo')?.8:1));
const tecPow=(p,x)=>TEC[x.id].p*(1+.07*(x.lv||0))*(TEC[x.id].el===p.el?1.1:1);
const est=t=>t?ESTILO[M.est]||ESTILO.normal:{...ESTILO.normal,...(M.cfg.mio?{}:ORDEN[M.orden]||{})};
const has=(p,k)=>p.d.pas===k;
const near=(p,k,r)=>M.ps.some(q=>q!==p&&q.t===p.t&&q.d.pas===k&&dist(p,q)<r);
const usable=(p,k)=>M.seco?[]:p.tec.filter(x=>TEC[x.id].k===k);
const canUse=(p,x)=>p.pt>=costOf(p,x.id);
function spend(p,x){p.pt-=costOf(p,x.id);p.used[x.id]=(p.used[x.id]||0)+1}
const tide=(t,v)=>{if(M.mute&&t===0)return;if(M.tideT[t]<=0)M.tide[t]=clamp(M.tide[t]+v*(est(t).marea||1),0,100)};

// cfg: {ti, small, rival:{n,s,kit,lv..}, mine:[datos], theirs:[datos], bench:[], form, goal, half, preTalk, halfTalk, mute, chOf}
async function playMatch(cfg){
 await fade(1);hudMode('none');clearFx();
 const cort=n=>n===1?F1:n===3?F3:F4,uno=cfg.mine.length===1,F=cfg.small?cort(cfg.mine.length):FORMS[cfg.form].f,F2=cfg.small?cort(cfg.theirs.length):FORMS[cfg.rival.form||'4-4-2'].f;
 M.hw=uno?8:cfg.small?12:28;M.hl=uno?11.5:cfg.small?18:44;const mio=M.mio=cfg.mio||{n:'CD Candil',s:'CAN',kit:KIT.candil};M.jaula=!!cfg.small;M.uno=uno;M.seco=cfg.goal==='seco'||!!cfg.seco;M.est=cfg.rival.est||'normal';M.orden=(G.s&&G.s.orden)||'equilibrio';M.mem={a:[0,0],d:[0,0]};M.fase=0;M.nt=0;M.gt=0;M.contraT=[0,0];const kA=mio.kit,kB=cfg.rival.kit;R.chars=[];R.props=[];
 const w=buildStadium(cfg.ti,M.hw,M.hl,!!cfg.small,[kA.a,kA.b],[kB.a,kB.b],cfg.lit,{hora:cfg.hora,suelo:cfg.suelo??(cfg.small?2:0),tipo:cfg.small?'jaula':''});M.gw=w.goalW;M.gh=w.GH;M.nets=w.nets;
 R.shadowR=15;R.shadowF=cfg.small?48:64;
 Object.assign(M,{on:true,cfg,state:'seq',score:cfg.score||[0,0],tide:[0,0],tideT:[0,0],time:0,half:cfg.half||112,part:1,paused:false,over:false,mute:!!cfg.mute,steals:0,subs:5,ended:false,bench:cfg.bench||[],guard:[100,100],golden:false,flight:null,live:0,dead:0,trail:null,goalT:undefined,st:{sh:[0,0],du:[0,0],cin:0}});
 M.ps=[];cfg.mine.forEach((d,i)=>M.ps.push(mkEnt(d,0,i,F[i],cfg.chOf(d,0))));cfg.theirs.forEach((d,i)=>M.ps.push(mkEnt(d,1,i,F2[i],cfg.chOf(d,1))));
 for(const p of M.ps){p.ch.expr=0;p.ch.set('');p.ch.talk=0;p.ch.y=0;p.ch.hy=0;R.chars.push(p.ch)}
 const b=M.ball=new Ball();Object.assign(b,{own:null,free:0,to:null,last:0,posts:w.posts,nets:w.nets,box:w.box,ev(k,v){const far=clamp(1.25-Math.hypot(b.x-R.cam.e[0],b.z-R.cam.e[2])/45,.15,1);Snd.play(k==='board'?'post':k,v*far*(k==='board'?.5:1));if(k==='bounce'&&v>.25)burst(b.x,.05,b.z,Math.round(5*v)+2,{c:0x5d8a36,dust:1,sp:1.6,up:1.6,g:7,size:.045,life:.5,a:.9});if(k==='post'&&M.live){R.cam.shake=.35;if(!M.postSeen){M.postSeen=1;radio('¡Al palo!')}}if(k==='net')R.cheer=Math.max(R.cheer,.6)}});
 M.ballP={mesh:PROP.ball(),M:ident()};M.ring={mesh:PROP.ring(),M:ident(),nos:1};M.mk={mesh:PROP.mark(),M:ident(),hide:1,nos:1};R.props=[M.ballP,M.ring,M.mk];
 drawFaces(M.ps.map(p=>({ch:p.ch,el:p.el})));kick0(0);G.mode='match';Snd.mode=2;R.cheer=.3;syncEnts();
 let t=0;CAM=dt=>{t+=dt;const a=-.5+t*.13,r=cfg.small?17:30;R.cam.e=[Math.sin(a)*r,cfg.small?5.5:9-t*.35,-Math.cos(a)*r];R.cam.t=[0,1.5,0];R.cam.fov=.85};CAM(0);
 await fade(0);
 const el=$('versus');el.replaceChildren(h('div','va',null,h('b',null,mio.n),h('i',null,mio.sub||'Las Candelas · Madrid')),h('span',null,'VS',h('small',null,'試合開始')),h('div','vb',null,h('b',null,cfg.rival.n),h('i',null,cfg.small?TIPS[cfg.goal]:`${ESTILO[M.est].n} · Nivel ${cfg.rival.lv}`)));el.style.setProperty('--a',cc(kA.a));el.style.setProperty('--b',cc(kB.a));el.classList.remove('off');
 Snd.play('crowd');await wait(cfg.small?1.7:2.6);el.classList.add('off');
 if(cfg.preTalk)await cfg.preTalk();
 CAM=null;snapCam();hudMode('match');updHud();
 if(cfg.first)await tutorial();
 await kickoff(0);
 await new Promise(r=>M.finish=r);
 return{win:cfg.goal?M.won:M.score[0]>M.score[1],gf:M.score[0],gc:M.score[1],nota:nota()};
}
// calificación del partido: goles, duelos, variedad de técnicas y porterías a cero
function nota(){const[a,b]=M.score,d=M.st.du,q=d[0]+d[1]?d[0]/(d[0]+d[1]):.5;let v=(a>b||M.won?46:16)+clamp(a-b,-3,3)*7+q*22+Math.min(12,M.nt*3)+(b?0:9)-(M.subs<3?4:0);return v>=92?'S+':v>=82?'S':v>=70?'A':v>=58?'B':v>=42?'C':'D'}
// los grandes rivales cambian de plan durante el partido
function cambiaFase(){if(!ESTILO[M.cfg.rival.est||'normal'].fases)return;const k=M.part===1?0:M.time<M.half*.5?1:2;if(k===M.fase)return;M.fase=k;const pierde=M.score[1]<=M.score[0];M.est=k===1?(pierde?'presion':'toque'):(pierde?'desgaste':'contra');big(M.cfg.rival.n,'Cambian de sistema: '+ESTILO[M.est].n,0xc9a24a,1.5);radio(ESTILO[M.est].pista||'Atentos, han cambiado el dibujo');if(k===2){M.tide[1]=Math.max(M.tide[1],80);for(const p of M.ps)if(p.t){p.pt=p.ptm;p.pf=Math.max(p.pf,p.pfm*.6)}}}
// quien pierde un duelo se queda en el suelo unos segundos y luego tarda en volver a correr a tope
const derrota=tec=>M.uno?3:tec?5.5:4.5;
function kick0(t){const b=M.ball;for(const p of M.ps){const s=sgn(p.t);let z=p.bz*M.hl;if(p.bz>-.05)z=-1.4-Math.abs(p.bx)*3;if(M.uno)z=-3;p.x=p.bx*M.hw*.86*s;p.z=z*s;p.vx=p.vz=0;p.face=p.t?Math.PI:0;p.stun=0;p.imm=0;p.lento=0;p.cool=0;p.dash=p.dashT=0;p.ch.y=0;p.ch.set('');p.ch.expr=0}
 const k=M.ps.filter(p=>p.t===t&&!p.gk).sort((a,c)=>c.bz-a.bz)[0];k.x=0;k.z=-.55*sgn(t);b.stop();b.hot=0;Object.assign(b,{x:0,y:BR,z:0,own:k,free:0,to:null,last:t,lt:k});M.flight=null;M.live=0;M.dead=0;for(const p of M.ps)p.dr=null;
 M.me=t===0?k:M.ps.filter(p=>p.t===0&&!p.gk).sort((a,c)=>dist(a,b)-dist(c,b))[0]}
async function kickoff(t){M.state='seq';kick0(t);CAM=null;snapCam();updHud();await wait(.35);Snd.play('whistle');big(M.golden?'Gol de oro':M.part===1&&M.time===0?'¡Empieza!':'¡Sigue el juego!',M.cfg.goal&&M.time===0?TIPS[M.cfg.goal]:'',0x2f9aa0,1.1);await wait(.5);for(const p of M.ps)p.imm=1.2;M.state='play'}
async function tutorial(){const t=[['Muévete con el pulgar izquierdo. Con el balón, PASE busca al compañero marcado con la flecha.'],['Aleja más el pulgar para esprintar. Un toque corto en CORRER es una arrancada: nadie te entra mientras dura.'],['Si chocas con un rival empieza un DUELO: elige un gesto o una supertécnica.'],['Cerca de la portería pulsa TIRO, arrastra para apuntar y suelta cuando el aro esté pequeño. Si fallas, el balón puede dar en el palo… en el tejado del bar.']];
 for(const[x]of t)await sayLine('nico',x);$('dlg').classList.add('off')}

// ---------- jugadas ----------
function goalOf(t){return{x:0,z:sgn(t)*M.hl}}
function aimTarget(p){let best=null,bs=-1e9;const[ax,ay]=p.t===0&&p===M.me?axis():[0,0],has=Math.hypot(ax,ay)>.25,dx=has?-ax:Math.sin(p.face)*.4,dz=has?ay:sgn(p.t);
 for(const q of M.ps){if(q.t!==p.t||q===p||q.gk||q.stun>0)continue;const d=dist(p,q);if(d<3)continue;const c=((q.x-p.x)*dx+(q.z-p.z)*dz)/d/(Math.hypot(dx,dz)||1);
  let open=9;for(const o of M.ps)if(o.t!==p.t){open=Math.min(open,dist(o,q));const u=clamp(((o.x-p.x)*(q.x-p.x)+(o.z-p.z)*(q.z-p.z))/(d*d),0,1),e=Math.hypot(p.x+(q.x-p.x)*u-o.x,p.z+(q.z-p.z)*u-o.z);if(u>.12&&e<1.5)open=Math.min(open,e*.9)}
  const s=c*(has?17:8)+Math.min(open,6)*1.6-Math.abs(d-13)*.28-(d>32?30:0);if(s>bs){bs=s;best=q}}return best}
function pass(p,q){if(!q&&p.t===1&&rnd()<(est(1).largo||0)){const s=sgn(1);q=M.ps.filter(v=>v.t===1&&v!==p&&!v.gk&&v.stun<=0).sort((a,c)=>(c.z-a.z)*s)[0]}q=q||aimTarget(p);if(!q)return;const b=M.ball,d0=dist(p,q);
 // adelanta el pase según la carrera del compañero
 let tx=q.x,tz=q.z,sp=0,T=0,vf=8;const high=d0>22||(d0>9&&M.ps.some(o=>o.t!==p.t&&between(o,p,q)));for(let i=0;i<3;i++){const d=Math.hypot(tx-b.x,tz-b.z);vf=clamp(8+d*.26,9.5,13);sp=high?clamp(12+d*.44,15,24):rollSpeed(d,vf);T=high?d/sp:d/((sp+vf)/2);/* al hueco si corre, al pie si está parado */const l=Math.min(1,5.5/((Math.hypot(q.vx,q.vz)||1)*T))*((q.vx*(q.x-p.x)+q.vz*(q.z-p.z))<0?.3:1);tx=clamp(q.x+q.vx*T*l,-M.hw+.8,M.hw-.8);tz=clamp(q.z+q.vz*T*l,-M.hl+.8,M.hl-.8)}
 if(p.t===1&&!p.gk){// el rival también falla pases, menos cuanto más nivel tiene
  const e=clamp(.20-.006*(M.cfg.rival.lv||1),.07,.2)*(M.cfg.small?.6:1)*(rnd()+rnd()-1)*Math.hypot(tx-b.x,tz-b.z),ux=tx-b.x,uz=tz-b.z,ul=Math.hypot(ux,uz)||1;tx+=-uz/ul*e*1.6;tz+=ux/ul*e*1.6;sp*=.90}
 const dx=tx-b.x,dz=tz-b.z,n=Math.hypot(dx,dz)||1;b.own=null;b.hot=0;b.y=Math.max(b.y,BR);if(high){const ro=(p.x>=0?1:-1)*clamp(d0-8,0,18)*2.2,v=solveKick([b.x,b.y,b.z],[tx,.35,tz],T,[-dz/n*22,ro,dx/n*22]);[b.vx,b.vy,b.vz]=v;b.wx=-dz/n*22;b.wy=ro;b.wz=dx/n*22}else{b.vx=dx/n*sp;b.vz=dz/n*sp;b.vy=.5;b.rollSpin(.6)}
 Object.assign(b,{free:.16,to:q,last:p.t,lt:p,cita:[tx,tz]});p.cool=.55;p.face=Math.atan2(dx,dz);p.ch.set(high?'chut':'pase');Snd.play('kick',high?.8:.55);kickDust(b,high?6:3);tide(p.t,5*(has(p,'luz')?1.6:1)+(has(p,'vida')&&q.id===HERO||has(q,'vida')&&p.id===HERO?4:0));if(p.t===0)M.me=q}
// saque del portero: al compañero con el pasillo más limpio; con la palanca eliges hacia dónde
function destino(p,lejos){const ot=M.ps.filter(v=>v.t!==p.t&&v.stun<=0),[ax,ay]=p.t===0?axis():[0,0],l=Math.hypot(ax,ay),tope=M.cfg.small?22:32;let best=null,bs=-1e9,cl=0;
 for(const q of M.ps){if(q.t!==p.t||q===p||q.stun>0)continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<3||d>tope&&!lejos)continue;let c=9;for(const v of ot){const u=clamp(((v.x-p.x)*dx+(v.z-p.z)*dz)/(d*d),.1,1.08);c=Math.min(c,Math.hypot(p.x+dx*u-v.x,p.z+dz*u-v.z))}
  const s=lejos?d+Math.min(c,4)*2:Math.min(c,4.5)*3-Math.abs(d-9)*.18+(l>.3?(-ax*dx+ay*dz)/(d*l)*9:0);if(s>bs){bs=s;best=q;cl=c}}return[best,cl]}
function saca(p,lejos){const[q]=destino(p,lejos);M.calma=1.5;M.calmaT=p.t;pass(p,q||undefined);if(M.ball.to){M.ball.to.imm=Math.max(M.ball.to.imm,1.8)}}
const between=(o,p,q)=>{const dx=q.x-p.x,dz=q.z-p.z,l=dx*dx+dz*dz,u=((o.x-p.x)*dx+(o.z-p.z)*dz)/l;return u>.12&&u<.9&&Math.hypot(p.x+dx*u-o.x,p.z+dz*u-o.z)<1.1};
const kickDust=(b,n,c)=>burst(b.x,.05,b.z,n,{c:0x4f7a2e,dust:1,sp:2.2,up:2.4,g:8,size:.05,life:.6,a:.95});
function give(p){const b=M.ball;b.own=p;b.to=null;b.last=p.t;b.lt=p;b.hot=0;p.dr={d:clamp(Math.hypot(b.x-p.x,b.z-p.z),.3,.9),v:clamp((b.speed()-5)*.11,0,1.5)*clamp(1.25-p.st[1]*.006,.45,1.1),s:0};if(p.t===0)M.me=p;p.hold=0;if(p.gk){p.hold=1.1;p.ch.set('')}else if(b.speed()>3)Snd.play('touch',.8);b.stop()}
const pay=(p,n)=>p.pf=Math.max(0,p.pf-n*(est(p.t).cansa||1)*(near(p,'protector',9)?.5:1));

const portrait=(p,extra)=>{const e=h('div','pp'+(p.t?' r':''),null,facePic(p.ch),h('div','',null,h('b',null,p.n),h('i',null,ELS[p.el].n),h('small',null,extra||`Nv ${p.lv} · PT ${Math.round(p.pt)}`)));e.style.setProperty('--c',cc(ELS[p.el].c));return e};
function versus(a,b,an,bn){const adv=beats(a.el,b.el),m=h('span',adv>0?'up':adv<0?'dn':'',adv>0?'▲ ventaja':adv<0?'▼ desventaja':'afinidad neutra');return h('div','vs',null,portrait(a,an),m,portrait(b,bn))}
function allies(p){return M.ps.filter(q=>q!==p&&q.t===p.t&&q.el===p.el&&!q.gk&&dist(p,q)<9).length}
const teamUp=n=>n>=2?1.14:n===1?1.07:1;
function clash(a,b,la,lb,ca,cb){const e=$('clash');e.replaceChildren(h('div','ca',null,h('small',null,la),h('b',null,Math.round(a))),h('div','cb',null,h('small',null,lb),h('b',null,Math.round(b))));e.className=(a>=b?'wa':'wb');e.style.setProperty('--a',cc(ca));e.style.setProperty('--b',cc(cb));wait(1.15).then(()=>e.classList.add('off'))}
const tecOpts=(p,k,f)=>usable(p,k).filter(x=>!f||f(TEC[x.id])).map(x=>({x,t:TEC[x.id].n+(x.lv?' +'+x.lv:''),s:TEC[x.id].d,r:costOf(p,x.id)+' PT',c:ELS[TEC[x.id].el].c,k:'tec',off:!canUse(p,x)}));
const aiTec=(p,k,pr)=>{const u=usable(p,k).filter(x=>canUse(p,x));return u.length&&rnd()<pr?u[rnd(u.length)|0]:null};
const aggr=()=>.2+(est(1).tec||0)+.035*Math.min(12,M.cfg.rival.lv||1)+(M.score[1]<M.score[0]?.12:0)+(M.tideT[1]>0?.25:0);

// regate ganado: recorte (amago a un lado y salida por el otro) o autopase (balón por un lado, jugador por el otro)
async function regate(o,e,ang,sd,ga,gd,mid){const b=M.ball,F=[Math.sin(ang),Math.cos(ang)],X=[Math.cos(ang),-Math.sin(ang)],ox=o.x,oz=o.z,ex=e.x,ez=e.z;
 const pos=(p,f,l)=>{p.x=ox+F[0]*f+X[0]*l;p.z=oz+F[1]*f+X[1]*l};let c=0;const a0=Math.atan2(R.cam.e[0]-mid[0],R.cam.e[2]-mid[1]),d0=Math.hypot(R.cam.e[0]-mid[0],R.cam.e[2]-mid[1]),y0=R.cam.e[1],ty=R.cam.t[1];
 CAM=dt=>{c+=dt;const k=ease(Math.min(1,c/.9)),mx=lerp(mid[0],o.x*.7+e.x*.3,k),mz=lerp(mid[1],o.z*.7+e.z*.3,k),d=d0+.5*k;R.cam.e=[mx+Math.sin(a0)*d,y0,mz+Math.cos(a0)*d];R.cam.t=[mx,lerp(ty,W<H?1.05:1.18,ease(Math.min(1,c/.22))),mz];R.cam.fov=.8};
 o.ch.side=sd;e.ch.side=sd;if(gd)wait(.6).then(()=>{if(e.ch.act==='barrida')e.ch.at=.2});
 if(ga===0){o.ch.set('recorte');if(!gd)wait(.2).then(()=>{e.ch.set('quebrado')});let paso=0;
  await tween(1.0,k=>{const A=clamp(k/.30,0,1),B=clamp((k-.30)/.70,0,1),f=.22*ease(A)+3.9*(B*B*(3-2*B)*.35+B*.65),l=-sd*.34*Math.sin(A*Math.PI/2)*(1-sstep(0,.3,B))+sd*1.15*Math.sin(Math.min(1,B*1.25)*Math.PI*.5)*(1-.45*sstep(.55,1,B));pos(o,f,l);o.face=ang+sd*(B>0?.62*Math.sin(Math.min(1,B*1.5)*Math.PI):-.15*A);
   if(!paso&&k>.30){paso=1;Snd.play('touch');kickDust(b,12);estela(o.ch,.35)}
   const g=clamp(gd?k*1.5:0,0,1),h=sstep(.1,.35,k);e.x=ex-F[0]*g*2.4-X[0]*sd*(gd?0:.42)*h;e.z=ez-F[1]*g*2.4-X[1]*sd*(gd?0:.42)*h})}
 else{M.dribble=0;M.bf=()=>{};o.ch.set('pase');Snd.play('kick',.5);if(!gd)wait(.3).then(()=>{e.ch.side=-sd;e.ch.set('quebrado')});
  await tween(1.05,k=>{const u=Math.min(1,k*1.28),q=1-Math.pow(1-u,1.7),f=3.9*(k<.12?k*.5:.06+.94*(k-.12)/.88),l=sd*1.10*Math.sin(Math.min(1,k*1.06)*Math.PI);pos(o,f,l);o.face=ang+sd*.55*Math.cos(Math.min(1,k*1.06)*Math.PI)*(k>.12?1:0);
   const bf=.45+3.95*q,bl=-sd*.78*Math.sin(q*Math.PI),x=ox+F[0]*bf+X[0]*bl,z=oz+F[1]*bf+X[1]*bl;b.vx=(x-b.x)*60;b.vz=(z-b.z)*60;b.x=x;b.z=z;b.y=BR;b.rollSpin();b.spinRot(1/60);
   const g=clamp(gd?k*1.3:0,0,1);e.x=ex-F[0]*g*1.6;e.z=ez-F[1]*g*1.6});M.bf=null;M.dribble=1}
 b.vx=F[0]*5;b.vz=F[1]*5;o.vx=F[0]*5;o.vz=F[1]*5;o.face=ang}
async function duel(o,e){ // o lleva el balón, e intenta quitarlo
 M.state='seq';const user=o.t===0?o:e===M.me?e:null,ang=Math.atan2(e.x-o.x,e.z-o.z);o.face=ang;e.face=ang+Math.PI;o.vx=o.vz=e.vx=e.vz=0;
 const mid=[(o.x+e.x)/2,(o.z+e.z)/2];for(const p of[o,e]){const s=p===o?-1:1;p.x=mid[0]+Math.sin(ang)*.95*s;p.z=mid[1]+Math.cos(ang)*.95*s}
 let c=0,sd=rnd()<.5?1:-1;const cam=(z=0)=>dt=>{c+=dt;if(z)z=Math.min(2,z+dt*5);const a=ang+sd*(FR+.35-c*.05),d=W<H?5:3.9;R.cam.e=[mid[0]+Math.sin(a)*d,W<H?1.45:1.15,mid[1]+Math.cos(a)*d];R.cam.t=[mid[0],lerp(W<H?1.02:.50,W<H?1.05:1.18,z?z-1:0),mid[1]];R.cam.fov=.8};
 let ga=rnd(2)|0,gd=rnd(2)|0,to=null,te=null;const quick=!user,lee=est(1).lee,fia=M.ps.some(p=>p.t===0&&has(p,'lectura'))?.93:.72;if(lee&&rnd()<.72){const m=user===o?M.mem.a:M.mem.d;if(Math.abs(m[0]-m[1])>.6){const f=m[1]>m[0]?1:0;if(user===o)gd=f;else ga=1-f}}
 if(!quick){o.ch.set('listo');e.ch.set('listo');o.ch.expr=e.ch.expr=3;CAM=cam();Snd.play('duel');lines(1,0xffffff);hudMode('none');await wait(.28);lines(0)}
 const an=allies(o),en=allies(e);if(!quick){const cx=R.cam.e[0],cz=R.cam.e[2],lx=mid[0]-cx,lz=mid[1]-cz,ll=Math.hypot(lx,lz)||1;for(const p of M.ps)if(p!==o&&p!==e){const u=((p.x-cx)*lx+(p.z-cz)*lz)/ll,s=Math.abs((p.x-cx)*lz-(p.z-cz)*lx)/ll;if(u>-.5&&u<ll+.6&&s<2.4)p.ch.hide=1}}
 if(user===o){te=aiTec(e,'def',aggr());const hint=te?'¡Prepara una supertécnica!':rnd()<fia?(gd?'Parece que se va a tirar al suelo':'Se planta firme'):(gd?'Se planta firme':'Parece que se va a tirar al suelo');
  const T=tecOpts(o,'reg'),i=await ask({cls:'duel',head:versus(o,e),t:'Tienes el balón',s:`${e.n}: «${hint}»`+(an?` · Eco ${an>1?'triple':'doble'}`:''),opts:[{t:'Recorte',s:'Esquiva una barrida'},{t:'Autopase',s:'Supera a quien se planta'},...T]});if(i>1)to=T[i-2].x;else{ga=i;M.mem.a=M.mem.a.map((v,k)=>v*.7+(k===i?1:0))}}
 else if(user===e){to=aiTec(o,'reg',aggr());const hint=to?'¡Prepara una supertécnica!':rnd()<fia?(ga?'Mira el hueco a tu espalda':'Amaga con los pies'):(ga?'Amaga con los pies':'Mira el hueco a tu espalda');
  const T=tecOpts(e,'def'),i=await ask({cls:'duel def',head:versus(e,o),t:'¡Quítale el balón!',s:`${o.n}: «${hint}»`+(en?` · Eco ${en>1?'triple':'doble'}`:''),opts:[{t:'Plantarse',s:'Frena un recorte'},{t:'Barrida',s:'Corta un autopase'},...T]});if(i>1)te=T[i-2].x;else{gd=i;M.mem.d=M.mem.d.map((v,k)=>v*.7+(k===i?1:0))}}
 else{to=aiTec(o,'reg',.12);te=aiTec(e,'def',.1)}
 // recorte(0) gana a barrida(1), autopase(1) gana a plantarse(0)
 const read=to||te?0:(ga!==gd?1:-1),adv=beats(o.el,e.el);
 let A=stat(o,1)*(to?tecPow(o,to):1)*(read>0?1.2:read<0?.84:1)*(adv>0?1.15:1)*teamUp(an)*boost(o)*(has(o,'calle')&&M.cfg.small?1.12:1)*rnd(.92,1.08),D=stat(e,2)*(e.t?TUNE.df:1)*(te?tecPow(e,te):1)*(adv<0?1.15:1)*teamUp(en)*boost(e)*rnd(.92,1.08);if(o.t===1)A*=est(1).choque||1;else D*=est(1).choque||1;
 if(quick)D*=.86;if(est(1).roba&&user){user.pf=Math.max(0,user.pf-est(1).roba);user.pt=Math.max(0,user.pt-est(1).roba*.5)}const win=A>=D;M.st.du[win?0:1]+=user?1:0;pay(o,5);pay(e,5);
 if(to||te)M.nt+=user&&((user===o&&to)||(user===e&&te))?1:0;if(to){spend(o,to);if(!quick)await showTech(o,to.id,e)}if(te){spend(e,te);if(!quick)await showTech(e,te.id,o)}
 if(!quick){if(to||te)endTech();CAM=cam(1);clash(A,D,to?TEC[to.id].n:['Recorte','Autopase'][ga],te?TEC[te.id].n:['Plantarse','Barrida'][gd],ELS[o.el].c,ELS[e.el].c)}
 const ox=o.x,oz=o.z,ex=e.x,ez=e.z,sx=Math.cos(ang),sz=-Math.sin(ang),q=win?1:-1;M.dribble=1;
 o.ch.set('');o.ch.expr=win?2:3;e.ch.expr=win?3:2;if(gd&&!te)e.ch.set('barrida');else if(!te){e.ch.side=sd;e.ch.set(win?'listo':'robo')}else e.ch.set(win?'caido':'');
 if(win&&!quick&&!to&&!te){await regate(o,e,ang,sd,ga,gd,mid);{const f=derrota(false);e.ch.side=ga?-sd:sd;if(gd&&e.ch.act==='barrida')e.ch.at=.95-f;else e.ch.set(gd?'caido':'quebrado');e.stun=f;e.imm=f+1.6;e.lento=f+3;o.imm=Math.max(TUNE.im,2.4);e.vx=-Math.sin(ang)*(gd?2.6:.5);e.vz=-Math.cos(ang)*(gd?2.6:.5)}tide(o.t,13);give(o)}
 else if(win){if(to&&!quick)e.ch.set('caido');await tween(quick?.22:.6,k=>{const u=ease(k),b=Math.sin(k*Math.PI)*1.15*sd;o.v=8;o.x=ox+Math.sin(ang)*u*3.4+sx*b;o.z=oz+Math.cos(ang)*u*3.4+sz*b;if(gd&&!te){e.x=ex-Math.sin(ang)*u*1.3;e.z=ez-Math.cos(ang)*u*1.3}});{const f=derrota(!!to);e.ch.set('caido');e.stun=f;e.imm=f+1.6;e.lento=f+3;o.imm=Math.max(TUNE.im,2.4);e.vx=-Math.sin(ang)*2.6;e.vz=-Math.cos(ang)*2.6}tide(o.t,13);give(o)}
 else{await tween(quick?.22:.55,k=>{const u=ease(k);mid[0]=lerp(mid[0],(o.x+e.x)/2,.10);mid[1]=lerp(mid[1],(o.z+e.z)/2,.10);const l=te?0:sd*(gd?.62:.90)*Math.sin(Math.min(1,k*1.25)*FR);const av=te||quick?2.1:gd?2.5:3.1;e.x=ex-Math.sin(ang)*u*av+sx*l;e.z=ez-Math.cos(ang)*u*av+sz*l;if(k>.3&&!te)M.ball.own=e;if(te)o.ch.set('caido');else if(k>.35&&!quick){o.ch.side=-sd;o.ch.set('quebrado')}});if(te||quick)o.ch.set('caido');give(e);M.contraT[e.t]=5;{const f=derrota(!!te);o.stun=f;o.imm=f+1.6;o.lento=f+3;e.imm=2.2;o.vx=-Math.sin(ang)*1.8;o.vz=-Math.cos(ang)*1.8}tide(e.t,15);if(e.t===0){M.steals++;if(e===M.me||quick)radio(pick([`¡Qué robo de ${e.n}!`,`¡${e.n} se la lleva limpia!`,`¡Balón para el Candil!`]))}else radio(pick([`¡${e.n} corta y sale jugando!`,`¡Se la quita ${e.n}!`]))}
 M.dribble=0;Snd.play(q>0===(o.t===0)?'win':'lose');if(!quick)await wait(.38);
 for(const p of M.ps)p.ch.hide=0;for(const p of[o,e]){p.ch.expr=0;if(p.stun<=0)p.ch.set('')}CAM=null;hudMode('match');
 if(M.cfg.goal==='robar'&&M.steals>=2)return finish(true);M.state='play'}
const pick=a=>a[rnd(a.length)|0];

// vuelo simulado hasta un punto; al llegar conserva su velocidad
function flyTo(Q,sp,o={}){const b=M.ball,P=[b.x,b.y,b.z],T=Math.max(.1,Math.hypot(Q[0]-P[0],Q[1]-P[1],Q[2]-P[2])/sp),w=o.spin||[0,0,0];b.hot=o.hot||0;b.toca(norm(sub(Q,P)),.30);[b.vx,b.vy,b.vz]=solveKick(P,Q,T,w,b.hot);[b.wx,b.wy,b.wz]=w;M.live=0;return new Promise(r=>M.flight={t:0,T,Q,r})}
async function shoot(o,ai){
 const g=goalOf(o.t),dg=Math.hypot(o.x,o.z-g.z),opp=1-o.t,b=M.ball,s0=sgn(o.t);M.state='seq';o.vx=o.vz=0;o.face=Math.atan2(g.x-o.x,g.z-o.z);M.postSeen=0;
 let x=null,lob=0,q=.5,ax=0,ay=.4;const gk=M.ps.find(p=>p.t===opp&&p.gk)||null,rv=gk||M.ps.filter(p=>p.t===opp).sort((a,c)=>dist(a,o)-dist(c,o))[0],df=clamp(1.08-(Math.max(0,dg-12))/46,.42,1.08);hudMode('none');
 if(!ai){o.ch.set('listo');let c=0;CAM=dt=>{c+=dt;const a=o.face+Math.PI-.42,d=W<H?4.4:3.6;R.cam.e=[o.x+Math.sin(a)*d,1.9,o.z+Math.cos(a)*d];R.cam.t=[o.x+Math.sin(o.face)*5,1.25,o.z+Math.cos(o.face)*5];R.cam.fov=.9};
  const T=tecOpts(o,'tir'),i=await ask({cls:'duel',head:versus(o,rv,null,gk?`Guardia ${Math.round(M.guard[1])}%`:'Sin portero'),t:`Tiro a ${Math.round(dg)} m`,s:dg>30?'Muy lejos: solo una técnica de largo alcance tiene opciones':'',opts:[{t:'Tiro raso',s:'Potente. Pueden taparlo'},{t:'Vaselina',s:'Pasa por encima, llega floja'},...T,{t:'Seguir jugando',k:'no'}]});
  if(i===T.length+2){o.ch.set('');CAM=null;hudMode('match');M.state='play';o.imm=Math.max(o.imm,.5);return}
  if(i===1)lob=1;if(i>1)x=T[i-2].x;
  // apuntar: cámara tras el tirador, mirando a puerta
  CAM=dt=>{const a=o.face+Math.PI,d=W<H?3.9:3.4,k=1-Math.exp(-7*dt);R.cam.e=[lerp(R.cam.e[0],o.x+Math.sin(a)*d+.5,k),lerp(R.cam.e[1],2.05,k),lerp(R.cam.e[2],o.z+Math.cos(a)*d,k)];R.cam.t=[lerp(R.cam.t[0],g.x*.75+o.x*.25,k),lerp(R.cam.t[1],1.25,k),lerp(R.cam.t[2],g.z,k)];R.cam.fov=lerp(R.cam.fov,clamp(10/dg+.32,.5,.95),k)};
  const A=await aimShot(g,x?ELS[TEC[x.id].el].c:0xf2b632);ax=A.x;ay=A.y;q=A.q}
 else{const u=usable(o,'tir').filter(v=>canUse(o,v));if(u.length&&rnd()<.42+aggr())x=u[rnd(u.length)|0];q=rnd(.3,.9);ax=(rnd()<.5?-1:1)*rnd(.35,.92);ay=rnd(.1,.85)}
 M.st.sh[o.t]++;const far=x&&TEC[x.id].far?Math.sqrt(df):df,sig=(1-q)*(.5+dg*.028)*(x?.6:1)+(ai?.12:0);
 let tx=ax*(M.gw-.22)+(rnd()+rnd()-1)*sig,ty=clamp(ay*(M.gh-.3)+.16+(rnd()+rnd()-1)*sig*.7,BR+.02,9);const on=()=>Math.abs(tx)<M.gw-.07&&ty<M.gh-.07;
 let S=stat(o,0)*(x?tecPow(o,x):lob?.86:1)*far*(.86+.3*q)*(1+(ai?.12:.22)*Math.abs(ax)*(.6+.4*ay))*boost(o)*(has(o,'hambre')&&M.score[o.t]<M.score[opp]?1.14:1)*rnd(.95,1.05);if(x&&o.t===0)M.nt++;pay(o,6);tide(o.t,10);
 if(x){spend(o,x);radio(pick([`¡Atención, ${o.n} prepara algo grande!`,'¿Oís eso? ¡Es un eco!',`¡${o.n} se la juega!`]));await showTech(o,x.id,b)}
 const col=x?ELS[TEC[x.id].el].c:0xffffff,hot=x?1:0,sp0=x?36:lob?17:25+S*.03,curve=ax*(x?20:42)*s0;b.y=Math.max(b.y,BR);
 if(x)await golpe(o,x.id);else{o.ch.set('chut');CAM=null;await wait(.15)}Snd.play('kick');kickDust(b,14);R.flash=x?.7:.12;R.zoom=x?1:.35;tween(.4,k=>R.zoom=(1-k)*(x?1:.35));b.own=null;b.lt=o;b.last=o.t;M.trail=x?{c:col}:{c:0xffffff,s:1};if(x){boom(b.x,Math.max(.4,b.y),b.z,col,46,9);endTech();cometa(col,TEC[x.id].el)}
 const A0=[b.x,b.y,b.z],Z=[tx,ty,g.z],pts=[],L2=(Z[0]-A0[0])**2+(Z[2]-A0[2])**2,pr=p=>{const u=((p.x-A0[0])*(Z[0]-A0[0])+(p.z-A0[2])*(Z[2]-A0[2]))/L2;return{p,u,d:Math.hypot(A0[0]+(Z[0]-A0[0])*u-p.x,A0[2]+(Z[2]-A0[2])*u-p.z)}};
 const mates=M.ps.filter(p=>p.t===o.t&&p!==o&&!p.gk&&p.stun<=0).map(pr).filter(v=>v.u>.25&&v.u<.86&&v.d<6.5&&tecBest(v.p)).sort((a,c)=>a.u-c.u);
 if(!lob)M.ps.filter(p=>p.t===opp&&!p.gk&&p.stun<=0).map(pr).filter(v=>v.u>.08&&v.u<.92&&v.d<2.5).sort((a,c)=>a.u-c.u).slice(0,2).forEach(v=>pts.push({...v,k:'blk'}));
 if(mates.length&&!M.uno)pts.push({...mates[0],k:'ch'});pts.sort((a,c)=>a.u-c.u);
 const follow=sd=>{CAM=dt=>{const d=norm([Z[0]-b.x,0,Z[2]-b.z]),k=1-Math.exp(-9*dt*FF);R.cam.e=[lerp(R.cam.e[0],b.x-d[0]*5+d[2]*sd,k),lerp(R.cam.e[1],Math.max(1,b.y+1),k),lerp(R.cam.e[2],b.z-d[2]*5-d[0]*sd,k)];R.cam.t=[b.x+d[0]*3,b.y+.3,b.z+d[2]*3];R.cam.fov=.95}};follow(1.5);let spin=[x?0:s0*(lob?-14:34*ay),curve,0];
 for(const v of pts){const P=v.p,at=[A0[0]+(Z[0]-A0[0])*v.u,.42,A0[2]+(Z[2]-A0[2])*v.u];
  if(v.k==='ch'){const cx=tecBest(P);if(!cx)continue;let yes=rnd()<.35;if(!ai){FF=.12;const r=await ask({cls:'duel',t:`¿Encadenar con ${P.n}?`,s:`${TEC[cx.id].n} se suma al tiro`,opts:[{t:'¡Encadenar!',s:`Tiro ${Math.round(S)} → más potencia`,r:costOf(P,cx.id)+' PT',k:'tec',c:ELS[TEC[cx.id].el].c},{t:'Dejar pasar'}]});FF=1;yes=r===0}
   if(!yes)continue;await flyTo([P.x+Math.sin(P.face)*.3,.4,P.z+Math.cos(P.face)*.3],sp0,{hot,spin});P.face=Math.atan2(Z[0]-P.x,Z[2]-P.z);spend(P,cx);const same=TEC[cx.id].el===(x?TEC[x.id].el:P.el),c2=ELS[TEC[cx.id].el].c;S=S*.92+stat(P,0)*tecPow(P,cx)*(same?.56:.46)*boost(P);techName('Cadena: '+TEC[cx.id].n,TEC[cx.id].el,`${o.n} + ${P.n}`);P.ch.expr=2;P.ch.set('chut');Snd.play('kick');boom(b.x,.5,b.z,c2,54,10);R.flash=.6;M.trail={c:c2};cometa(c2,TEC[cx.id].el);impacto(c2,.10);b.lt=P;FF=.3;await wait(.12);FF=1;vis('tech',0);continue}
  let use=null;if(opp===0){const T=tecOpts(P,'def',t=>t.blk);if(T.some(z=>!z.off)){const m=[lerp(b.x,at[0],.55),.5,lerp(b.z,at[2],.55)];await flyTo(m,sp0,{hot,spin});FF=.05;const i=await ask({cls:'duel def',t:`${P.n} puede tapar el tiro`,s:`Potencia del tiro: ${Math.round(S)}`,opts:[...T,{t:'Meter el pie',s:'Le quita un poco de fuerza'}]});FF=1;if(i<T.length)use=T[i].x}}else use=aiTec(P,'def',aggr()*.8);if(use&&!TEC[use.id].blk)use=null;
  P.face=Math.atan2(b.x-P.x,b.z-P.z);const px=P.x,pz=P.z;
  if(use){spend(P,use);tween(.2,k=>{P.x=lerp(px,at[0],k);P.z=lerp(pz,at[2],k)});await showTech(P,use.id,P,{d:.85});endTech();follow(-1.6)}else{P.ch.set('barrida');tween(.25,k=>{P.x=lerp(px,at[0],k*.8);P.z=lerp(pz,at[2],k*.8)})}
  await flyTo(at,sp0,{hot,spin});const cut=stat(P,2)*(use?tecPow(P,use)*.62:M.uno?.95:.2)*(has(P,'muro')?1.4:1)*(est(P.t).tapa?1.45:1)*boost(P)*rnd(.9,1.1),Sa=S;S-=cut;pay(P,5);burst(b.x,.6,b.z,24,{c:use?ELS[TEC[use.id].el].c:0xffffff,sp:6});Snd.play('kick');R.cam.shake=.3;
  if(use||S<=0)clash(Sa,cut,'Tiro','Bloqueo',col,ELS[P.el].c);
  if(S<=8){radio(`¡${P.n} tapa el disparo!`);tide(P.t,15);M.trail=null;b.hot=0;const a=Math.atan2(at[0]-Z[0],at[2]-Z[2])+rnd(-.9,.9);b.vx=Math.sin(a)*rnd(5,9);b.vz=Math.cos(a)*rnd(5,9);b.vy=rnd(2,5);b.wx=rnd(-20,20);b.last=P.t;b.lt=P;M.live=1;await wait(.35);P.ch.set('');P.cool=.4;return endShot(o,1)}
  if(!use){Z[0]+=rnd(-.5,.5);tx=Z[0]}if(use)await wait(.3)}
 // a puerta
 if(!gk){const fk=sinGk(opp),ok=on();b.hot=0;await flyTo([tx,ty,g.z-s0*.2],sp0,{hot,spin});b.vz=s0*Math.max(12,sp0*.7);b.vx*=.6;M.live=1;await wait(.3);M.trail=null;if(ok)return goalScored(b.lt,fk);radio('¡Fuera!');await wait(.5);return endShot(o,1)}
 const kd=gk.z,front=[lerp(b.x,Z[0],.6),lob?Math.max(ty,3.1):lerp(.6,ty,.6)+.15,lerp(b.z,Z[2],.6)];await flyTo(front,sp0,{hot,spin});
 if(!on()){ // fuera: el balón sigue su vuelo real y puede dar en el palo
  gk.face=Math.atan2(b.x-gk.x,b.z-gk.z);const out0=[tx+(tx-b.x)*.05,ty,g.z+s0*.05];await flyTo([lerp(b.x,out0[0],.8),lerp(b.y,out0[1],.8),lerp(b.z,out0[2],.8)],sp0,{hot:0,spin});b.hot=0;M.live=1;let c=0;CAM=dt=>{c+=dt;R.cam.e=[lerp(R.cam.e[0],3.6,1-Math.exp(-5*dt)),2,g.z-s0*8.5];R.cam.t=[b.x*.6,clamp(b.y,.8,3),g.z];R.cam.fov=.9};await wait(.75);M.trail=null;if(goalIn())return goalScored(b.lt,gk);if(!M.postSeen)radio(pick(['¡Fuera por poco!','¡Se marcha!',`¡Uy, ${o.n}!`]));Snd.play('crowd');await wait(.35);return endShot(o,1)}
 let ku=null,kq=.5;
 if(opp===0){gk.ch.set('parada');gk.ch.expr=3;const T=tecOpts(gk,'par');FF=.04;CAM=()=>{const s=sgn(gk.t);R.cam.e=[gk.x+1.5,1.7,gk.z-s*2.9];R.cam.t=[b.x*.5+gk.x*.5,1.35,gk.z+s*6];R.cam.fov=1};
  const i=await ask({cls:'duel def',head:versus(gk,o,`Guardia ${Math.round(M.guard[0])}%`,'Tiro '+Math.round(S)),t:'¡Para el tiro!',opts:[{t:'Atajar',s:'Con las manos y con fe'},...T]});if(i>0)ku=T[i-1].x;kq=await timing('¡Ahora!',ku?ELS[TEC[ku.id].el].c:0xf2b632);FF=1}
 else{ku=aiTec(gk,'par',S>stat(gk,3)*.95?.5+aggr():.12);kq=rnd(.25,.8)}
 const ad=beats(gk.el,o.el);let K=stat(gk,3)*TUNE.k*(opp===1?(M.cfg.small?.60:.46):M.cfg.small?1:1.14)*(.58+.42*M.guard[opp]/100)*(ku?tecPow(gk,ku):1)*(.86+.3*kq)*(ad>0?1.1:ad<0?.93:1)*boost(gk)*(opp===0&&M.cfg.goal==='aguantar'?1.4:opp===0&&(M.cfg.rival.lv||9)<3?1.15:1)*(opp===1&&est(1).tapa?1.08:1)*rnd(.95,1.05);
 const zl=g.z-s0*.75,reach=[tx*.96,ty,zl],gx=gk.x,pal=!!ku&&!(S>K&&!M.cfg.guion);if(pal){reach[0]=tx*.86;reach[1]=1.22*(gk.ch.scale||1);reach[2]=zl-s0*.72}gk.face=opp===0?0:Math.PI;if(ku){spend(gk,ku);gk.x=tx*.35;await showTech(gk,ku.id,gk);endTech()}
 let c2=0;CAM=dt=>{c2+=dt;if(ku){const k=ease(Math.min(1,c2/.9));R.cam.e=[gk.x+lerp(2.5,2.0,k),lerp(.75,.95,k),gk.z-s0*lerp(4.9,3.9,k)];R.cam.t=[lerp(gk.x,b.x,.35),1.15,gk.z-s0*.3];R.cam.fov=.84;return}R.cam.e=[lerp(R.cam.e[0],tx*.3+3.2,1-Math.exp(-6*dt)),1.3,g.z-s0*5.9];R.cam.t=[tx*.5,1.15,g.z];R.cam.fov=.82};
 const goal=S>K&&!M.cfg.guion;if(!ku){gk.side=Math.sign((tx-gk.x)*(opp===0?1:-1))||1;gk.hi=clamp(ty*.42,.05,.95);gk.ch.side=gk.side;gk.ch.hi=gk.hi;gk.ch.set(Math.abs(tx-gk.x)<.7&&ty<1.7?'ataja':'estirada')}else gk.ch.set('pgolpe');
 tween(.34,k=>{gk.x=lerp(ku?tx*.35:gx,pal?tx*.86:ku?tx*.5:goal?tx-Math.sign(tx-gx)*Math.min(1.35,Math.abs(tx-gx)*.4):gk.ch.act==='ataja'?tx:tx-Math.sign(tx-gx)*Math.min(1.1*(gk.ch.scale||1),Math.abs(tx-gx)),ease(k));gk.z=lerp(kd,zl,k)});await flyTo(reach,ku?20:Math.max(sp0,24),{hot,spin});
 clash(S,K,x?TEC[x.id].n:lob?'Vaselina':'Tiro raso',ku?TEC[ku.id].n:'Parada',col,ELS[gk.el].c);if(x||ku){if(pal)M.trail=null;burst(b.x,b.y,b.z,pal?14:34,{c:pal?ELS[gk.el].c:col,sp:7,size:pal?.1:undefined});impacto(goal?col:ELS[gk.el].c,.12)}R.cam.shake=x?.4:.15;
 if(pal){const z0=gk.z;tween(.5,k=>{const u=easeOut(k)*.38;gk.z=z0+s0*u;if(!M.flight){b.x=gk.x;b.z=gk.z-s0*.72;b.y=reach[1]}});for(let i=0;i<5;i++)wait(i*.09).then(()=>{burst(b.x,b.y,b.z,10,{c:ELS[gk.el].c,shard:1,sp:6,life:.45,size:.12});burst(gk.x,.05,gk.z,5,{c:polvo(1),dust:1,sp:2,up:1.6,g:7,size:.07,life:.5,a:.9})});R.cam.shake=.5;FF=.55;await wait(.42);FF=1}else{if(!goal&&K>S*1.22){const q=[b.x,b.y,b.z];tween(.09,k=>{if(b.own)return;const m=manos(gk);b.x=lerp(q[0],m[0],k);b.y=Math.max(BR,lerp(q[1],m[1],k));b.z=lerp(q[2],m[2],k)});b.stop()}if(ku||x){FF=.3;await wait(.22);FF=1}else if(!goal)await wait(.1)}
 if(goal){if(ku){gk.ch.set('caido');tween(.4,k=>gk.z=zl+s0*k*.5)}// sigue hacia la red con su velocidad
  const v=Math.max(15,Math.min(sp0,32)),d=norm([tx-b.x,ty-b.y,g.z+s0*.3-b.z]);b.hot=0;b.vx=d[0]*v;b.vy=d[1]*v+.6;b.vz=d[2]*v;M.live=1;await wait(.3);M.trail=null;if(x)boom(b.x,b.y,b.z,col,50,7);return goalScored(b.lt===gk?o:b.lt,gk)}
 M.trail=null;M.guard[opp]=Math.max(0,M.guard[opp]-clamp(TUNE.g*S/K,5,TUNE.g)*(opp===1?1.3:1)*(ku?.8:1));tide(opp,12);tide(o.t,6);b.last=opp;b.lt=gk;b.hot=0;gk.ch.expr=2;Snd.play('crowd');
 if(K>S*1.22||ku||M.cfg.guion){radio(pick(gk.t?[`¡La atrapa ${gk.n}!`,`¡Bloca ${gk.n}! Pero se le ve cansancio.`]:[`¡${gk.n} vuela y la atrapa!`,'¡Sigue en pie la portería del Candil!','¡Cerrado por descanso!']));Snd.play('touch');b.stop();b.own=gk;await wait(.7);give(gk);gk.ch.set('');gk.ch.expr=0;return endShot(o)}
 // despeje: rechace suelto
 radio(pick([`¡${gk.n} la despeja con los puños!`,`¡Rechace en el área!`,`¡La toca ${gk.n} y sigue viva!`]));Snd.play('kick',.7);const a=rnd(-1,1);b.vx=(Math.sign(tx)||1)*rnd(3,7);b.vz=-s0*rnd(4.5,9);b.vy=rnd(2.5,5.5);b.wx=rnd(-25,25);b.wz=rnd(-25,25);M.live=1;await wait(.5);gk.stun=.55;gk.ch.expr=0;return endShot(o,1)}
// punto entre las palmas, un poco por delante de las muñecas
const manos=p=>{const c=p.ch,a=c.joint(5),b=c.joint(8),d=c.joint(4),e=c.joint(7),o=[0,1,2].map(i=>(a[i]+b[i])/2+((a[i]+b[i])-(d[i]+e[i]))*.32);return o};
// en el uno contra uno no hay portero: hace falta alguien que «encaje» el gol
const sinGk=t=>({t,ch:{set(){},act:'x',expr:0}});
const goalIn=()=>{const b=M.ball;return Math.abs(b.z)>M.hl+BR&&Math.abs(b.x)<M.gw&&b.y<M.gh&&Math.abs(b.z)<M.hl+2.6};
// punto de mira: arrastra para apuntar, suelta para tirar
let curAim=null;
function aimShot(g,c){return new Promise(res=>{const e=$('aim');e.classList.remove('off');e.style.setProperty('--c',cc(c));const A=curAim={x:rnd()<.5?-.35:.35,y:.35,t:0,s:1.27,g,pid:null,done(){if(!curAim)return;const s=this.s,q=clamp(1-(s-.32)/.95,0,1);curAim=null;e.classList.add('off');Snd.play(q>.75?'win':'tap');res({x:this.x,y:this.y,q})}};
 if(BOT)waits.push({t:.15,r:()=>{if(curAim!==A)return;A.x=(rnd()<.5?-1:1)*rnd(.3,.95);A.y=rnd(.1,.9);A.s=.32+rnd(0,.6);A.done()}})})}
function stepAim(dt){const A=curAim;if(!A)return;A.t+=dt;const[kx,ky]=[(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)].map((v,i)=>clamp(v+(i?inp.y:inp.x),-1,1));const dir=A.g.z>0?-1:1;A.x=clamp(A.x+kx*dir*dt*1.5,-1.12,1.12);A.y=clamp(A.y+ky*dt*1.4,-.02,1.15);A.s=.32+.95*(.5+.5*Math.cos(A.t*4.6));
 const p=project([A.x*(M.gw-.22),A.y*(M.gh-.3)+.16,A.g.z]),e=$('aim');if(p){e.style.transform=`translate(${p[0]}px,${p[1]}px)`;e.firstElementChild.style.transform=`scale(${A.s*1.5})`}if(A.t>6)A.done()}
{const z=$('aimz');let px=0,py=0;z.addEventListener('pointerdown',e=>{if(!curAim)return;curAim.pid=e.pointerId;px=e.clientX;py=e.clientY;try{z.setPointerCapture(e.pointerId)}catch(_){}});z.addEventListener('pointermove',e=>{const A=curAim;if(!A||A.pid!==e.pointerId)return;const dir=A.g.z>0?-1:1,k=2.6/Math.min(innerWidth,520);A.x=clamp(A.x+(e.clientX-px)*k*dir,-1.12,1.12);A.y=clamp(A.y-(e.clientY-py)*k,-.02,1.15);px=e.clientX;py=e.clientY});z.addEventListener('pointerup',e=>{if(curAim&&curAim.pid===e.pointerId)curAim.done()})}
function project(p){const m=R.VP;if(!m)return null;const w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];if(w<=0)return null;return[(( m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5)*innerWidth,(.5-(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5)*innerHeight]}
const tecBest=p=>usable(p,'tir').filter(x=>canUse(p,x)).sort((a,b)=>TEC[b.id].p-TEC[a.id].p)[0];
function endShot(o,loose){o.ch.expr=0;CAM=null;snapCam(.6);M.trail=null;M.live=0;FF=1;if(loose){M.ball.own=null;M.ball.free=.1;M.ball.to=null}hudMode('match');for(const p of M.ps)if(p.imm<.5)p.imm=.5;if(M.time>=M.half&&!M.golden&&!M.cfg.goal)M.time=M.half;M.state='play'}
async function goalScored(o,gk){
 if(M.state==='gol')return;if(M.cfg.guion){radio('¡Fuera de juego! No sube al marcador');const g=M.ps.find(p=>p.gk&&p.t===gk.t);M.ball.stop();give(g);return endShot(o)}M.state='gol';M.live=1;
 const own=o.t===gk.t,tm=1-gk.t;M.score[tm]++;tide(1-tm,22);tide(tm,8);updHud();for(const p of M.ps)if(p.t===1-tm&&has(p,'chiste'))M.guard[p.t]=Math.min(100,M.guard[p.t]+30);if(own){radio('¡Gol en propia puerta!');o=M.ps.filter(p=>p.t===tm&&!p.gk).sort((a,b)=>dist(a,M.ball)-dist(b,M.ball))[0]}Snd.play('goal');R.cheer=1;big('¡GOOOL!',`${o.n} · ${M.score[0]} - ${M.score[1]}`,o.t?0x5a6b7a:0xff7a4d,2.3);gk.ch.expr=3;if(!gk.ch.act||gk.ch.act==='estirada')gk.ch.set('caido');
 radio(o.t?pick([`Gol de ${o.n}… Toca remar.`,`${o.n} no perdona.`]):pick([`¡GOL DE ${o.n.toUpperCase()}! ¡Se ha caído el micro!`,`¡Gol del Candil! ¡Que se entere la M-30!`,`¡${o.n}, qué has hecho!`]));
 await wait(.5);o.ch.expr=2;o.ch.set('celebra');const mates=M.ps.filter(p=>p.t===o.t&&p!==o&&!p.gk).sort((a,b)=>dist(a,o)-dist(b,o)).slice(0,3);o.face=0;mates.forEach((p,i)=>{p.x=o.x+(i-1)*1.25;p.z=o.z-1.1-(i%2)*.4;p.face=0;p.vx=p.vz=0;p.ch.set('celebra');p.ch.expr=2});
 for(let i=0;i<5;i++)wait(i*.2).then(()=>burst(o.x+rnd(-3,3),4.5,o.z+rnd(-2,2),20,{c:pick([0xf2b632,0xff7a4d,0x2f9aa0,0xfff1cf]),shard:1,g:2.4,sp:3,life:1.9,size:.12}));
 CAM=camOrbit(o,.5,-.35,4.6,3.3,1,1.6,1.25,2,.85);await wait(2.2);R.cheer=.3;M.guard[gk.t]=Math.min(100,M.guard[gk.t]+38);M.live=0;for(const p of M.ps){p.ch.expr=0;p.ch.set('')}
 {const g=M.cfg.goal;if(g==='gol'||g==='uno')return finish(o.t===0);if(g==='tres'||g==='seco'){const n=g==='tres'?3:2;if(M.score[tm]>=n)return finish(tm===0)}if(g==='crono'&&M.score[0]>=2)return finish(true)}if(M.cfg.goal==='aguantar'&&o.t===1)return finish(false);if(M.golden)return finish();
 if(M.part===2&&M.time>=M.half)return endHalf();
 CAM=null;hudMode('match');await kickoff(1-o.t)}
async function endHalf(){
 if(M.over)return;M.state='seq';Snd.play('whistle');wait(.3).then(()=>Snd.play('whistle'));hudMode('none');
 if(M.part===1){big('Descanso',`${M.score[0]} - ${M.score[1]}`,0x2f9aa0,1.6);await wait(1.5);if(M.cfg.halfTalk)await M.cfg.halfTalk();for(const p of M.ps){p.pf=Math.min(p.pfm,p.pf+p.pfm*.35);p.pt=Math.min(p.ptm,p.pt+p.ptm*.22)}M.guard=M.guard.map(v=>Math.min(100,v+30));M.part=2;M.time=0;cambiaFase();return kickoff(1)}
 if(M.score[0]===M.score[1]&&!M.golden){M.golden=true;big('¡Gol de oro!','El próximo gol gana',0xf2b632,1.8);await wait(1.6);for(const p of M.ps){p.pf=Math.min(p.pfm,p.pf+20);p.pt=Math.min(p.ptm,p.pt+12)}return kickoff(rnd()<.5?0:1)}
 return finish()}
async function finish(won){if(M.over)return;M.over=true;if(M.cfg.goal&&M.goalT<=0&&won===false&&M.cfg.goal!=='crono'&&M.score[0]!==M.score[1])won=M.score[0]>M.score[1];M.state='seq';M.won=won;const w=M.cfg.goal?won:M.score[0]>M.score[1];hudMode('none');CAM=null;Snd.play('whistle');big(w?'¡Victoria!':'Derrota',M.cfg.goal?M.cfg.rival.n:`${M.score[0]} - ${M.score[1]}`,w?0xff7a4d:0x5a6b7a,2.2);
 for(const p of M.ps){p.vx=p.vz=0;if((p.t===0)===w){p.ch.set('celebra');p.ch.expr=2}else{p.ch.set('triste')}}CAM=camOrbit(M.me,.6,-.3,5,4,1.2,1.8,1.3,2.4,.85);R.cheer=w?1:.2;await wait(2.4);R.cheer=.2;
 for(const p of M.ps)if(p.t===0){p.d.pf=Math.round(p.pf);p.d.pt=Math.round(p.pt);p.d.used=p.used}M.on=false;Snd.mode=0;M.finish()}

// ---------- movimiento ----------
// inercia: la aceleración es limitada; frenar cuesta menos que arrancar
function drive(p,vx,vz,dt,k=1){const dx=vx-p.vx,dz=vz-p.vz,d=Math.hypot(dx,dz);if(d<1e-4)return;const v0=Math.hypot(p.vx,p.vz),br=vx*p.vx+vz*p.vz<v0**2*.6;{// a la carrera cuesta más cambiar de dirección: el jugador abre la curva
 const v1=Math.hypot(vx,vz);if(v0>4&&v1>2)k*=1-.42*sstep(4,8.5,v0)*clamp((1-(vx*p.vx+vz*p.vz)/(v0*v1))*1.1,0,1)}const a=(br?14:8.6)*k*(.8+p.st[4]*.0032),m=Math.min(d,(a+d*2.6)*dt);p.vx+=dx/d*m;p.vz+=dz/d*m}
function steer(p,tx,tz,sp,dt){const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz),k=d<.25?0:sp*Math.min(1,d/1.3)/d;drive(p,dx*k,dz*k,dt)}
// conducción: el pie toca, el balón se adelanta rodando, frena y vuelve a tocarlo
function carry(o,dt){const b=M.ball,v=Math.hypot(o.vx,o.vz),f=[Math.sin(o.face),Math.cos(o.face)],s=[f[1],-f[0]],D=o.dr||(o.dr={d:.45,v:0,s:0});
 if(o.gk){const k=o.ch.scale||1;if(o.ch.act==='estirada'||o.ch.act==='ataja'||o.ch.act==='pgolpe'){const m=manos(o);b.x=m[0];b.y=Math.max(BR,m[1]);b.z=m[2];b.vx=b.vy=b.vz=0;return}b.x=o.x+f[0]*.34*k;b.z=o.z+f[1]*.34*k;b.y=lerp(b.y,1.02*k,.3);b.vx=o.vx;b.vz=o.vz;b.vy=0;return}
 D.v-=(1.1+.5*v)*dt;D.d+=D.v*dt;D.e=(D.e||0)+dt;{const pie=o.ch.ph===undefined?0:frac(o.ch.ph),p0=pie>.84||pie<.06,p1=pie>.34&&pie<.56;if(D.d<.42&&D.v<=0)D.d=.42;/* toca con el pie que llega delante */if(D.d<=.43&&D.v<=0&&(v<1||p0||p1||D.e>.5)){D.e=0;D.v=v<.4?0:.4+v*.155;D.s=v<1?D.s:p0?.085:-.085;if(v>1.5)Snd.play('touch',.45)}}D.d=Math.min(D.d,1.25);
 const tx=o.x+f[0]*D.d+s[0]*D.s,tz=o.z+f[1]*D.d+s[1]*D.s,k=1-Math.exp(-(13+v)*dt),ox=b.x,oz=b.z;b.x+=(tx-b.x)*k;b.z+=(tz-b.z)*k;b.y=lerp(b.y,BR,1-Math.exp(-14*dt));if(dt>0){b.vx=(b.x-ox)/dt;b.vz=(b.z-oz)/dt;b.vy=0;b.rollSpin();b.spinRot(dt)}}
const speed=p=>(4.55+p.st[4]*.0175)*(.8+.2*p.pf/p.pfm)*(M.tideT[p.t]>0?1.1:1)*(est(p.t).vel||1)*(M.contraT[p.t]>0?est(p.t).contra||1:1);
function stepPlay(dt){
 R.closeR=4;R.nearY=6;const b=M.ball,o=b.own,hw=M.hw,hl=M.hl,k=hl/44;if(M.cfg.guion&&M.cfg.guion(dt))return;M.time+=dt;if(M.calma>0)M.calma-=dt;cambiaFase();for(const t of[0,1])M.contraT[t]-=dt;if(M.time>=M.half&&!M.golden&&!M.cfg.goal){if(!(o&&!o.gk&&Math.abs(goalOf(o.t).z-o.z)<20&&M.time<M.half+6))return void endHalf()}
 if(M.cfg.goal){M.goalT=(M.cfg.goal==='aguantar'?35:M.cfg.goal==='crono'?90:170)-M.time;if(M.goalT<=0)return void finish(M.cfg.goal==='aguantar')}
 for(const t of[0,1])if(M.tideT[t]>0){M.tideT[t]-=dt;M.tide[t]=Math.max(0,M.tideT[t]/18*100);if(M.tideT[t]<=0)M.tide[t]=0}
 if(M.tide[1]>=100&&!M.cfg.small){M.tideT[1]=18;big('¡Marea Alta!',M.cfg.rival.n,0x45b2ff,1.1);Snd.play('charge')}
 // jugador activo
 const mine=M.ps.filter(p=>p.t===0&&!p.gk);
 if(o&&o.t===0)M.me=o;else if(b.to&&b.to.t===0)M.me=b.to;else if(!M.lock||(M.lock-=dt)<=0){M.lock=0;const n=mine.reduce((a,c)=>dist(c,b)<dist(a,b)?c:a);if(dist(M.me,b)>dist(n,b)+(o?5:2.5)||M.me.stun>.3)M.me=n}
 const me=M.me,bp=o||b,chase=[0,1].map(t=>M.ps.filter(p=>p.t===t&&!p.gk&&p.stun<=0&&p!==me).sort((a,c)=>dist(a,bp)-dist(c,bp)));
 for(const p of M.ps){p.ch.con=o===p&&!p.gk;
  p.cool-=dt;p.imm-=dt;if(p.dashT>0)p.dashT-=dt;if(p.lento>0)p.lento-=dt;const s=sgn(p.t),sp=speed(p)*(p.lento>0?.6:1);{const E=est(p.t);p.pf=clamp(p.pf+dt*(.55*(has(p,'motor')?2:1)/(E.cansa||1)-(E.press>=2&&!p.gk?.55:0)),0,p.pfm)}
  if(p.stun>0){p.stun-=dt;{const f=Math.exp(-5.5*dt);p.vx*=f;p.vz*=f}if(p.stun<=0)p.ch.set('')}
  else if(p.gk){
   if(o===p){steer(p,p.x,p.z,3,dt);p.hold-=dt;if(p.hold<=0){const c=destino(p)[1];if(c>2.6||p.hold<-2.4)saca(p)}}
   else{const loose=!o&&dist(p,b)<7*k&&Math.hypot(b.vx,b.vz)<14;if(loose)steer(p,b.x,b.z,sp,dt);else steer(p,clamp(b.x*.2,-M.gw*.8,M.gw*.8),-s*(hl-1.1),4.1,dt)}}
  else if(p===me&&!(b.to===p&&!o)){const[ax,ay]=axis(),run=(inp.sprint||inp.far||keys.shift)&&p.pf>4&&Math.hypot(ax,ay)>.3,v=(sp+.5)*(run?1.34:1);if(p.dash>0){p.dash-=dt;const f=p.dd,w=sp*2.05;drive(p,f[0]*w,f[1]*w,dt,5);if((p.dg=(p.dg||0)-dt)<0){p.dg=.085;estela(p.ch,.3);burst(p.x,.05,p.z,5,{c:polvo(1),dust:1,sp:2,up:1.8,g:7,size:.06,life:.5,a:.9})}}else{if(run)pay(p,dt*6);{const u=Math.hypot(p.vx,p.vz),q=Math.hypot(ax,ay);if((p.qt=(p.qt||0)-dt)<0&&o===p&&u>3&&q>.4){const cz=(-ax*p.vx+ay*p.vz)/(u*q),sg=(-ax*p.vz-ay*p.vx)/(u*q);if(cz<.55){/* recorte en carrera: planta el pie, pisa el balón y sale */p.qt=.55;p.ch.qui=Math.sign(sg||1)*-1;const D=p.dr;if(D){D.d=.42;D.v=0;D.e=.3}burst(p.x,.05,p.z,9,{c:0x4f7a2e,dust:1,sp:2,up:2,g:8,size:.05,life:.5,a:.9});Snd.play('touch',.7);p.vx*=.55;p.vz*=.55}}}drive(p,-ax*v,ay*v,dt,2)}p.run=run||p.dash>0}
  else if(b.to===p&&!o){// quien recibe va al punto de encuentro, no a por el balón; solo lo corrige si el pase se ha desviado o ya llega
   const [ax,ay]=p===me?axis():[0,0],bv=Math.hypot(b.vx,b.vz)||1,c=b.cita||[p.x,p.z],ux=b.vx/bv,uz=b.vz/bv,al=(c[0]-b.x)*ux+(c[1]-b.z)*uz,la=Math.abs((c[0]-b.x)*uz-(c[1]-b.z)*ux);
   if(al>0&&la<2.2&&bv>4.5){const s=Math.max(0,(p.x-b.x)*ux+(p.z-b.z)*uz),near=dist(p,b)<3.5;// se coloca en la línea del pase
    steer(p,near?b.x+ux*s:c[0]-ax*1.2,near?b.z+uz*s:c[1]+ay*1.2,sp*1.1,dt)}
   else{const t=clamp(dist(p,b)/20,0,.6);steer(p,b.x+b.vx*t-ax*1.5,b.z+b.vz*t+ay*1.5,sp*1.18,dt)}}
  else if(o===p){ // rival o compañero con balón
   const gz=s*hl,dg=Math.hypot(p.x,gz-p.z);let tx=p.x*.55+Math.sin(M.time*.7+p.rs)*5*k,press=0;for(const q of M.ps)if(q.t!==p.t&&!q.gk&&dist(p,q)<5&&(q.z-p.z)*s>-1){tx+=(p.x>=q.x?1:-1)*4;press++}
   steer(p,clamp(tx,-hw+2,hw-2),gz,sp*.97,dt);p.hold=(p.hold||0)+dt;const far=usable(p,'tir').some(v=>TEC[v.id].far&&canUse(p,v));
   if(p.cool<=0&&p.hold>(M.cfg.small?1:.5)){if(dg<(M.uno?7:M.cfg.small?9:17+(est(p.t).tiro||0))||(far&&dg<27&&rnd()<dt*.5))return void shoot(p,1);if((press&&rnd()<dt*(p.pos==='DF'?1.9:1.05)*(est(p.t).toque||1))||(p.hold>4/(est(p.t).toque||1)&&rnd()<dt*.7*(est(p.t).toque||1)))pass(p)}}
  else{
   const por=o&&o.gk?o:null;if(por){// saque de portero: los rivales se retiran y los dos compañeros más retrasados se abren
    const gz=-sgn(por.t)*hl,fu=sgn(por.t),sm=M.cfg.small;
    if(p.t!==por.t){const L=sm?10.5:22,i=M.ps.indexOf(p),zz=Math.max((p.z-gz)*fu,0),q=Math.max(L+(i%3)*(sm?1.4:3),Math.min(zz,hl*1.3));steer(p,clamp(p.bx*hw*.8*s,-hw+1.5,hw-1.5),gz+fu*q,sp*(zz<L?1.15:.7),dt);}
    else{const C=M.ps.filter(v=>v.t===p.t&&!v.gk).sort((a,c)=>a.bz-c.bz),i=C.indexOf(p),n=C.length;if(i<2){const lado=i===0?-1:1;steer(p,lado*hw*(sm?.62:.52),gz+fu*(sm?6.2+i*1.6:13+i*3),sp,dt)}else{const u=(i-1)/Math.max(1,n-2);steer(p,clamp(p.bx*hw*.9*s,-hw+1.5,hw-1.5),gz+fu*(sm?17:lerp(20,hl*1.15,u)),sp*.9,dt)}}
   }else{
   const ot=o?o.t:b.last,att=ot===p.t,bz=s*bp.z,ch=chase[p.t],E=est(p.t),ci=ch.indexOf(p);
   if(!o&&!b.to&&(ch[0]===p||ch[1]===p)){steer(p,b.x+b.vx*.25,b.z+b.vz*.25,sp*1.06,dt)}
   else if(!att&&!(M.calma>0&&M.calmaT!==p.t)&&(ci===0?(p.t===1||dist(me,bp)>5.5||!o):ci>0&&ci<E.press&&dist(p,bp)<24*k)&&(o||b.to)){const v=o||b.to;steer(p,v.x+v.vx*.18+(ci?(ci===1?1.8:-1.8):0),v.z+v.vz*.18-sgn(v.t)*-.2,sp*(p.t?TUNE.ch+.004*Math.min(14,M.cfg.rival.lv):M.cfg.small?.95:1.04),dt)}
   else if(!att&&(ci===1||ci===2)&&E.press>0&&o&&!M.cfg.small){const c1=ch[1]===p;steer(p,o.x+(c1?0:(p.x>o.x?2.4:-2.4)),o.z+sgn(o.t)*(c1?4.2:7.5)*k,sp,dt)}
   else{let z=p.bz*hl+bz*.5+(att?10:-3)*k,x=p.bx*hw*.9*s+bp.x*.28;if(att&&p.pos==='FW')z+=5*k+Math.sin(M.time*.6+p.rs)*5*k;if(att)x+=Math.sin(M.time*.45+p.rs)*3*k;z+=(E.linea||0)*hl*(att?.6:1)+(att?E.atk||0:0);if(E.junto&&!att)x=lerp(x,bp.x,E.junto*.5);if(E.cerca&&att)x=lerp(x,bp.x,.25);z=clamp(z,-hl+2.5,hl-6*k)*s;
    if(!att){let mk=null,md=9*k;for(const q of M.ps)if(q.t!==p.t&&!q.gk&&q!==o){const d=Math.hypot(q.x-x,q.z-z);if(d<md){md=d;mk=q}}if(mk){x=lerp(x,mk.x,E.marca??.55);z=lerp(z,mk.z-s*2.2,E.marca??.55)}}
    steer(p,clamp(x,-hw+1.5,hw-1.5),z,sp*(Math.hypot(p.x-x,p.z-z)>6?.95:.6),dt)}}}
  p.x=clamp(p.x+p.vx*dt,-hw-.6,hw+.6);p.z=clamp(p.z+p.vz*dt,-hl-.4,hl+.4);const v=Math.hypot(p.vx,p.vz);if(v>.5){const f=Math.atan2(p.vx,p.vz);let d=((f-p.face+Math.PI*3)%(Math.PI*2))-Math.PI;p.face+=d*(1-Math.exp(-12*dt))}else if(p!==o&&p!==me){const f=Math.atan2(b.x-p.x,b.z-p.z),d=((f-p.face+Math.PI*3)%(Math.PI*2))-Math.PI;p.face+=d*(1-Math.exp(-4*dt))}
 }
 for(let i=0;i<M.ps.length;i++)for(let j=i+1;j<M.ps.length;j++){const a=M.ps[i],c=M.ps[j],d=dist(a,c);if(d>0&&d<.72){const ma=a.st[5],mc=c.st[5],u=(.72-d)/d,x=(c.x-a.x)*u,z=(c.z-a.z)*u,k=mc/(ma+mc);a.x-=x*k;a.z-=z*k;c.x+=x*(1-k);c.z+=z*(1-k);const nx=(c.x-a.x)/d,nz=(c.z-a.z)/d,vr=(c.vx-a.vx)*nx+(c.vz-a.vz)*nz;if(vr<0){if(vr<-1.4&&dt>0){sacude(a.ch,-nx,-nz,-vr*.8);sacude(c.ch,nx,nz,-vr*.8)}a.vx+=nx*vr*k*.7;a.vz+=nz*vr*k*.7;c.vx-=nx*vr*(1-k)*.7;c.vz-=nz*vr*(1-k)*.7}}}
 // nadie se planta encima del portero cuando la tiene en las manos
 if(o&&o.gk)for(const p of M.ps)if(p.t!==o.t&&p.stun<=0){const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz)||1,R0=M.cfg.small?5:7;if(d<R0){const u=Math.min(R0-d,11*dt),f=sgn(o.t),l=Math.hypot(dx/d*.5,dz/d*.5+f*.8)||1,ux=dx/d*.5/l,uz=(dz/d*.5+f*.8)/l,w=Math.min(0,p.vx*ux+p.vz*uz);p.vx-=ux*w;p.vz-=uz*w;p.x+=ux*u;p.z+=uz*u}}
 // balón
 if(M.jaula)for(const p of M.ps){p.x=clamp(p.x,-hw+.35,hw-.35);p.z=clamp(p.z,-hl+.35,hl-.35)}
 if(M.jaula&&!o){for(const[a,v,l]of[['x','vx',hw],['z','vz',hl]]){const sg=Math.sign(b[a]);if(Math.abs(b[a])>l-BR&&b[v]*sg>0&&!(a==='z'&&Math.abs(b.x)<M.gw-.05&&b.y<M.gh)){const f=Math.abs(b[v]);b[a]=sg*(l-BR);b[v]*=-.66;if(f>2)Snd.play('post',.35)}}}
 if(M.dead>0){b.step(dt);if((M.dead-=dt)<=0)out(null,b.last);return}
 if(o&&b.own!==o){b.step(dt);return}// acaba de pasarla en este cuadro: el balón ya vuela y nadie lo «conduce»
 if(o){carry(o,dt);
  // contacto = duelo
  if(!o.gk&&o.imm<=0)for(const e of M.ps){if(e.t===o.t||e.stun>0||e.imm>0||e.lento>0||dist(e,o)>(o===me&&atras(o,e)?.8:1.45))continue;if(e.gk){give(e);tide(e.t,5);e.imm=1;return}if(o.t===1&&e!==me){if(rnd()<dt*1.5)return void duel(o,e);continue}return void duel(o,e)}
  if(M.jaula){b.x=clamp(b.x,-hw+BR,hw-BR);b.z=clamp(b.z,-hl+BR,hl-BR)}else if(Math.abs(o.x)>hw+.35||(Math.abs(o.z)>hl+.2&&!o.gk)){b.own=null;return out(o,o.t)}}
 else{b.free-=dt;b.step(dt);
  if(goalIn()){const tg=b.z>0?1:0;return void goalScored(b.lt,M.ps.find(p=>p.gk&&p.t===tg)||sinGk(tg))}
  if(b.to&&(b.to.stun>0||b.speed()<2.2))b.to=null;
  choque(b);let best=null,bd=9;const bs=b.speed();for(const p of M.ps){if(p.stun>0||p.cool>0||b.y>(p.gk?2.3:1.75))continue;const d=dist(p,b),r=b.to===p?1.35:p.gk?1.45:b.to&&p.t!==b.to.t?(p.t===0&&!M.cfg.small?1.05:.72):.95;if(d<r&&(b.free<=0||p===b.to)&&d<bd){bd=d;best=p}}
  if(best){const st=best.t!==b.last;// un balón muy rápido no se controla: rebota en el cuerpo
   if(bs>19&&best!==b.to&&!best.gk){const n=norm([b.x-best.x,0,b.z-best.z]),vn=b.vx*n[0]+b.vz*n[2];if(vn<0){b.vx-=1.35*vn*n[0];b.vz-=1.35*vn*n[2]}b.vx*=.42;b.vz*=.42;b.vy=rnd(1,3.2);sacude(best.ch,-n[0],-n[2],5);best.cool=.35;b.last=best.t;b.lt=best;b.to=null;Snd.play('touch');return}
   if(b.y>1.25&&!best.gk){best.ch.set('cabeza');best.cool=.3;b.vx*=.25;b.vz*=.25;b.vy=-1.5;b.free=0;b.last=best.t;b.lt=best;b.to=best;Snd.play('touch');return}
   give(best);best.imm=Math.max(best.imm,st?.6:.35);if(st&&best.t===0&&!best.gk){tide(0,8);radio(`¡${best.n} intercepta!`);if(++M.steals>=2&&M.cfg.goal==='robar')return void finish(true)}return}
  if(!M.jaula&&(Math.abs(b.x)>hw+BR||Math.abs(b.z)>hl+BR)){M.dead=.55;b.to=null}}
}
// un cuerpo en medio también cuenta: quien está en el suelo o no llega a controlarla la desvía
function choque(b){if(b.y>1.7)return;for(const p of M.ps){if(!(p.stun>0||p.cool>0)||p===b.to||(p===b.lt&&b.free>-.5)||b.y>(p.stun>0?.55:1.7))continue;const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz),r=p.stun>0?.5:.34;if(d>=r||d<1e-3)continue;const nx=dx/d,nz=dz/d,vn=(b.vx-p.vx)*nx+(b.vz-p.vz)*nz;b.x+=nx*(r-d);b.z+=nz*(r-d);if(vn<0){b.vx-=1.38*vn*nx;b.vz-=1.38*vn*nz;b.vy+=Math.min(2.2,-vn*.16);b.wx*=.5;b.wz*=.5;if(b.to&&vn<-3)b.to=null;if(vn<-2){b.last=p.t;b.lt=p;b.free=.05;Snd.play('touch',clamp(-vn/14,.2,.8))}}}}
// el balón sale: saca el equipo contrario, sin parar el ritmo
function out(o,last){const b=M.ball,t=1-last,side0=Math.abs(b.x)>M.hw+.02&&Math.abs(b.z)<M.hl+BR;b.own=null;M.dead=0;let q;
 if(side0){q=M.ps.filter(p=>p.t===t&&!p.gk&&p.stun<=0).sort((a,c)=>dist(a,b)-dist(c,b))[0]||M.ps.find(p=>p.t===t&&!p.gk);q.x=Math.sign(b.x)*(M.hw-.3);q.z=clamp(b.z,-M.hl+2,M.hl-2);radio('Saque de banda')}
 else{const own=Math.sign(b.z)===sgn(last)?0:1;if(own){q=M.ps.filter(p=>p.t===t&&!p.gk).sort((a,c)=>dist(a,b)-dist(c,b))[0];q.x=Math.sign(b.x||1)*(M.hw-.6);q.z=Math.sign(b.z)*(M.hl-.6);radio('¡Córner!')}else{q=M.ps.find(p=>p.t===t&&p.gk);radio('Saque de puerta')}}
 q.vx=q.vz=0;q.stun=0;q.lento=0;q.ch.set('');for(const p of M.ps)if(p.t!==t&&!p.gk&&dist(p,q)<4){const a=Math.atan2(p.x-q.x,p.z-q.z);p.x=clamp(q.x+Math.sin(a)*4.2,-M.hw,M.hw);p.z=clamp(q.z+Math.cos(a)*4.2,-M.hl,M.hl)}b.x=q.x;b.z=q.z;b.y=BR;give(q);q.imm=1.3;q.face=Math.atan2(-q.x,-q.z*.3)}
// quien persigue por la espalda tiene que llegar a tocarte
const atras=(o,e)=>{const v=Math.hypot(o.vx,o.vz);return v>3.5&&((e.x-o.x)*o.vx+(e.z-o.z)*o.vz)/(v*(dist(e,o)||1))<-.2};
// arrancada: un cambio de ritmo corto hacia donde apuntes
const polvo=k=>shade(R.suelo===1?0xc6aa74:R.suelo===2?0x9fb4b4:k?0x6a9a44:0x587f33,R.env.night?.3:1);
function arranca(){const p=M.me;if(p.stun>0||p.dashT>0||p.pf<9)return;const[ax,ay]=axis(),l=Math.hypot(ax,ay);p.dd=l>.25?[-ax/l,ay/l]:[Math.sin(p.face),Math.cos(p.face)];p.dash=.32;p.dashT=2;p.dg=0;p.imm=Math.max(p.imm,.42);pay(p,6);Snd.play('duel',.5);M.fovk=1;$('bR').classList.add('dim')}
function matchAct(a){
 if(a==='pause')return pauseMenu();if(M.state!=='play'||M.paused)return;const o=M.ball.own;
 if(a==='dash')return arranca();if(o&&o.gk&&o.t===0&&(a==='a'||a==='b'))return saca(o,a==='b');if(a==='a'){if(o&&o.t===0)pass(o);else if(!o||o.t===1){const l=M.ps.filter(p=>p.t===0&&!p.gk&&p!==M.me&&p.stun<=0).sort((x,y)=>dist(x,M.ball)-dist(y,M.ball))[0];if(l){M.me=l;M.lock=1.6}}}
 if(a==='b'){if(o&&o.t===0&&!o.gk){if(M.hl-o.z>M.hl*(M.cfg.guion?1.3:1.02))toast('Demasiado lejos: cruza el centro del campo');else shoot(o,0)}else if(M.me.cool<=0){const p=M.me,t=o||M.ball,d=dist(p,t);p.cool=.8;pay(p,4);if(d<6){const u=Math.min(d,2.4)/(d||1);p.vx+=(t.x-p.x)*u*3.4;p.vz+=(t.z-p.z)*u*3.4}}}
 if(a==='c'&&M.tide[0]>=100&&M.tideT[0]<=0){M.tideT[0]=18;big('¡Marea Alta!','Más fuerza y técnicas a mitad de coste',0xff7a4d,1.3);Snd.play('charge');for(const p of M.ps)if(p.t===0)burst(p.x,.3,p.z,8,{c:0xffb35c,up:4,sp:1.5,size:.2})}}
// ---------- sincronizar mallas, cámara y marcador ----------
function snapCam(k=1){const c=camGoal();for(let i=0;i<3;i++){R.cam.e[i]=lerp(R.cam.e[i],c.e[i],k);R.cam.t[i]=lerp(R.cam.t[i],c.t[i],k)}R.cam.fov=c.fov}
// cámara de partido. anime: alta y por detrás, con el juego entero a la vista; cerca: a la espalda del jugador
let CAMM='anime';try{CAMM=localStorage.getItem('foco-cam')||'anime'}catch(_){}
function camGoal(){const m=M.me,b=M.ball,tall=W<H;if(CAMM!=='cerca'){const gx=Math.abs(m.x-b.x),gz=Math.abs(m.z-b.z),gap=clamp(gz+gx*.6,0,20),k=M.uno?.72:M.cfg.small?.84:1,x=m.x*.6+b.x*.4,z=m.z*.55+b.z*.45,lx=clamp(m.vx*.2,-1.8,1.8),lz=clamp(m.vz*.26,-1.8,2),d=((tall?9.4:7.9)+gap*.40)*k,y=((tall?7.3:4.55)+gap*.31)*k;return{e:[x*.94+lx*.4,y,z-d+lz*.4],t:[x*.97+lx,tall?.8:1.1,z+(tall?5:6.8)*k+lz],fov:(tall?.88:.80)+(m.run?.03:0)+(M.fovk||0)*.08}}const z=Math.min(m.z,b.z+1.5),gap=clamp(Math.abs(m.z-b.z)+Math.abs(m.x-b.x)*.4,0,16),d=(tall?6.9:5.9)+gap*.34,y=(tall?4.0:2.85)+gap*.28,x=m.x*.72+b.x*.28,lx=clamp(m.vx*.28,-2.4,2.4),lz=clamp(m.vz*.20,-1.6,1.4);return{e:[x*.95+lx*.35,y,z-d+Math.min(0,lz)],t:[x+lx,1,z+7.5+lz],fov:.92+(m.run?.05:0)+(M.fovk||0)*.10}}
function syncEnts(dt=0){for(const p of M.ps){const c=p.ch;c.hold=p.gk&&M.ball.own===p&&!M.flight;c.x=p.x;c.z=p.z;c.face=p.face}
 const b=M.ball;if(M.bf)M.bf(b,dt);else if(M.state!=='play'&&b.own&&!M.flight&&!M.live){if(b.own.gk||M.dribble)carry(b.own,dt);else{const o=b.own;b.x=lerp(b.x,o.x+Math.sin(o.face)*.46,.25);b.z=lerp(b.z,o.z+Math.cos(o.face)*.46,.25);b.y=lerp(b.y,BR,.3)}}
 M.ballP.M=b.matrix();const m=M.me,pl=M.state==='play';M.ring.hide=!pl;M.ring.M=TRS(m.x,.05,m.z,1,1,1,R.time*1.6);
 // el césped se dobla bajo los pies y el balón
 R.bend=[[b.x,0,b.z,.32]];M.ps.map(p=>[p,Math.hypot(p.x-R.cam.t[0],p.z-R.cam.t[2])]).sort((a,c)=>a[1]-c[1]).slice(0,3).forEach(([p])=>R.bend.push([p.x,0,p.z,.42]));
 R.pisa=pisadas(M.ps.map(p=>p.ch).filter(c=>c.dist<22),0);if(b.y<.35)R.pisa.push([b.x,b.z,.26,.9,b.vx*.05,b.vz*.05]);
 if(dt>0&&!M.paused){const mv=M.ps.filter(p=>Math.abs(p.x)>M.hw-2||p.ch.dist<4).map(p=>[p.x,p.z,p.vx,p.vz,.3,0]);for(const t of SU.telas){const o=t.ond;if(o){if(Math.abs(o[2]-R.cam.t[2])>46)continue;const s=R.time*2.1+o[3],a=Math.sin(s)*(.20+.35*R.cheer),e=Math.cos(s*.5)*.14,m=trRot(o[0],o[1],o[2],a,0,e);o[4].M=m;t.mueve(q=>{const k=q.k0??(q.k0=4.75-q.y),L=3.55-k;q.px=q.x;q.py=q.y;q.pz=q.z;q.x=m[12]+m[4]*L;q.y=m[13]+m[5]*L;q.z=m[14]+m[6]*L})}t.step(Math.min(dt,.05),o?[]:mv,o?null:b)}}
 for(const p of M.ps)if(p.ch.foot&&p.ch.sp>4.5&&p.ch.dist<16){burst(p.x,.04,p.z,p===m&&p.run?4:2,{c:polvo(0),dust:1,sp:1.3,up:1.5,g:7,size:.04,life:.5,a:.9});if(p===m)Snd.play('step')}
 const q=pl&&b.own===m&&!m.gk?aimTarget(m):null;M.mk.hide=!q;if(q)M.mk.M=TRS(q.x,2.05+Math.sin(R.time*6)*.08,q.z,.8,undefined,undefined,R.time*3)}
function stepBall(dt){const b=M.ball,f=M.flight;if(f){let r=Math.min(dt,f.T-f.t);f.t+=dt;while(r>1e-5){const h=Math.min(r,1/90);b.fly(h);r-=h}b.spinRot(dt);if(f.t>=f.T){[b.x,b.y,b.z]=f.Q;M.flight=null;f.r()}}else if(M.live)b.step(dt)}
let hudT=0;
function stepMatch(dt){
 if(M.state==='play'&&!M.paused)stepPlay(Math.min(dt,.05));else if(!M.paused)stepBall(dt);if(!M.paused)for(const n of M.nets)n.step(dt);syncEnts(dt);stepAim(dt/Math.max(FF,.001));
 if(M.trail){const b=M.ball,t=M.trail;{// estela continua: rellena el hueco entre un cuadro y el siguiente
 const q=t.q||[b.x,b.y,b.z],L=Math.hypot(b.x-q[0],b.y-q[1],b.z-q[2]),n=L>4?0:Math.min(14,L/.16|0);for(let i=1;i<=n;i++){const k=i/n;burst(lerp(q[0],b.x,k),lerp(q[1],b.y,k),lerp(q[2],b.z,k),1,{c:t.c,sp:0,g:0,life:t.s?.22:.34,size:t.s?.13:.30})}t.q=[b.x,b.y,b.z]}for(let i=0;i<(t.s?2:7);i++)burst(b.x+rnd(-.1,.1),b.y+rnd(-.1,.1),b.z+rnd(-.1,.1),1,{c:t.c,sp:t.s?.4:2.2,life:t.s?.3:.6,size:t.s?.18:.42});if(!t.s){burst(b.x,b.y,b.z,2,{c:0xffffff,shard:1,sp:4,life:.5,size:.13})}}
 for(const t of[0,1])if(M.tideT[t]>0&&M.state==='play')for(const p of M.ps)if(p.t===t&&rnd()<.25)burst(p.x,.2,p.z,1,{c:t?0x45b2ff:0xffb35c,up:3,sp:.5,life:.6,size:.17,r:.3,flat:1});
 if(CAM){R.closeR=1.3;R.nearY=0;CAM(dt)}else{const c=camGoal(),k=1-Math.exp(-5.4*dt);M.fovk=Math.max(0,(M.fovk||0)-dt*2.4);$('bR').classList.toggle('dim',M.me.dashT>0);for(let i=0;i<3;i++){R.cam.e[i]=lerp(R.cam.e[i],c.e[i],k);R.cam.t[i]=lerp(R.cam.t[i],c.t[i],k)}R.cam.fov=lerp(R.cam.fov,c.fov,k)}
 if((hudT-=dt)<=0){hudT=.12;updHud()}}
const radar=$('radar').getContext('2d');
function updHud(){
 const T=M.cfg.goal?Math.max(0,M.goalT??(M.cfg.goal==='aguantar'?35:M.cfg.goal==='crono'?90:170)):null,mn=Math.min(30,M.time/M.half*30)+(M.part===2?30:0);
 $('sc').textContent=M.cfg.goal==='robar'?`Robos ${Math.min(2,M.steals)}/2`:`${M.score[0]} - ${M.score[1]}`;$('sb').textContent=M.cfg.rival.s;$('sb').style.color=lum(M.cfg.rival.kit.a)>.6?'#11131b':'';$('sa').textContent=M.mio.s;$('sa').style.background=cc(M.mio.kit.a);$('score').classList.toggle('off',!!M.cfg.guion);$('tide').classList.toggle('off',!!M.cfg.guion);$('ck').textContent=T!==null?`${Math.ceil(T)} s`:M.golden?'ORO':`${String(mn|0).padStart(2,'0')}:${String((mn%1)*60|0).padStart(2,'0')}`;
 paintScore(M.mio.s,M.score[0],M.score[1],M.cfg.rival.s,$('ck').textContent.slice(0,2)+(T!==null||M.golden?'':"'"),M.mio.kit.a,M.cfg.rival.kit.a);const s=$('score');s.style.setProperty('--b',cc(M.cfg.rival.kit.a));$('td').style.width=M.tide[0]+'%';$('tide').classList.toggle('on',M.tideT[0]>0);
 $('bC').classList.toggle('hot',M.tide[0]>=100&&M.tideT[0]<=0);$('bC').classList.toggle('off',!!M.mute);
 const m=M.me,own=M.ball.own===m,rv=M.ball.own&&M.ball.own.t===1;$('bA').firstChild.textContent=own?'PASE':'CAMBIO';$('bB').firstChild.textContent=own?'TIRO':'ENTRADA';
 $('mn').textContent=m.n;$('me').textContent=ELS[m.el].n;$('card').style.setProperty('--c',cc(ELS[m.el].c));$('pf').style.width=m.pf/m.pfm*100+'%';$('pt').style.width=m.pt/m.ptm*100+'%';$('gd').textContent=M.uno||M.cfg.guion?'':`Guardia rival ${Math.round(M.guard[1])}%`;
 const w=radar.canvas.width,H2=radar.canvas.height;radar.clearRect(0,0,w,H2);radar.strokeStyle='#ffffff88';radar.lineWidth=2;radar.strokeRect(3,3,w-6,H2-6);radar.beginPath();radar.moveTo(3,H2/2);radar.lineTo(w-3,H2/2);radar.stroke();
 const X=x=>w/2-x/M.hw*(w/2-6),Y=z=>H2/2-z/M.hl*(H2/2-6);for(const p of M.ps){radar.fillStyle=p.t?cc(shade(M.cfg.rival.kit.a,1.35)):'#ffd9a0';radar.beginPath();radar.arc(X(p.x),Y(p.z),p===m?5:3.4,0,7);radar.fill();if(p===m){radar.strokeStyle='#fff';radar.stroke()}}radar.fillStyle='#fff';radar.beginPath();radar.arc(X(M.ball.x),Y(M.ball.z),2.8,0,7);radar.fill()}
async function pauseMenu(){
 if(!M.on||M.paused||M.state!=='play')return;M.paused=true;hudMode('none');
 for(;;){const i=await ask({cls:'menu',list:1,t:'Tiempo muerto',s:`${M.score[0]} - ${M.score[1]} · Cambios: ${M.subs}`,opts:[{t:'Seguir jugando',k:'tec',c:0xff7a4d},{t:'Formación',s:M.cfg.small?'':M.cfg.form,off:M.cfg.small||!!M.cfg.mio},{t:'Cambios',s:'Sustituir a un jugador',off:M.cfg.small||!M.subs||!M.bench.length},{t:'Órdenes al equipo',s:ORDEN[M.orden].n+(M.est!=='normal'?' · Ellos: '+ESTILO[M.est].n:''),off:M.uno||!!M.cfg.mio},{t:'Mochila',s:'Recuperar PF y PT'},{t:Snd.on?'Silenciar':'Activar sonido'},{t:'Rendirse',k:'no'}]});
  if(i===0)break;
  if(i===1){const ks=Object.keys(FORMS),j=await ask({cls:'menu',t:'Formación',opts:[...ks.map(k=>({t:k,s:FORMS[k].d})),{t:'Volver',k:'no'}]});if(j<ks.length){M.cfg.form=G.s.form=ks[j];const f=FORMS[ks[j]].f;M.ps.filter(p=>p.t===0).forEach((p,n)=>{p.pos=f[n][0];p.bx=f[n][1];p.bz=f[n][2]})}}
  if(i===2){const F=M.ps.filter(p=>p.t===0),a=await ask({cls:'menu',list:1,t:'¿Quién sale?',opts:[...F.map(p=>({t:`${p.pos} · ${p.n}`,s:`PF ${Math.round(p.pf)} · PT ${Math.round(p.pt)}`,c:ELS[p.el].c,off:p===M.ball.own})),{t:'Volver',k:'no'}]});if(a>=F.length)continue;
   const b=await ask({cls:'menu',list:1,t:`¿Quién entra por ${F[a].n}?`,opts:[...M.bench.map(d=>({t:`${ROS[d.id].pos} · ${d.n}`,s:`Nv ${d.lv} · ${ELS[d.el].n}`,c:ELS[d.el].c})),{t:'Volver',k:'no'}]});if(b>=M.bench.length)continue;
   const old=F[a],d=M.bench[b],ix=M.ps.indexOf(old),n=mkEnt(d,0,old.i,[old.pos,old.bx,old.bz],M.cfg.chOf(d,0));Object.assign(n,{x:old.x,z:old.z,face:old.face});old.d.pf=Math.round(old.pf);old.d.pt=Math.round(old.pt);old.d.used=old.used;M.bench[b]=old.d;M.ps[ix]=n;R.chars[R.chars.indexOf(old.ch)]=n.ch;n.ch.set('');drawFaces([{ch:n.ch,el:n.el}]);if(M.me===old)M.me=n;if(M.ball.to===old)M.ball.to=null;M.subs--;toast(`Entra ${n.n} por ${old.n}`)}
  if(i===3){await ordenes();M.orden=G.s.orden}
  if(i===4)await useBag(v=>{for(const p of M.ps)if(p.t===0){if(v.use!=='pt')p.pf=Math.min(p.pfm,p.pf+v.v);if(v.use!=='pf')p.pt=Math.min(p.ptm,p.pt+v.v)}});
  if(i===5)Snd.mute();
  if(i===6){const y=await ask({cls:'menu',t:'¿Rendirte?',s:'Contará como derrota. Siempre puedes volver a intentarlo.',opts:[{t:'Seguir luchando',k:'tec',c:0xff7a4d},{t:'Rendirse',k:'no'}]});if(y===1){M.paused=false;if(!M.cfg.goal&&M.score[0]>=M.score[1])M.score[1]=M.score[0]+1;return finish(false)}}}
 M.paused=false;hudMode('match')}
