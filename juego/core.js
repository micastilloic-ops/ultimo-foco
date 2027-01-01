"use strict";
/* Bucle, esperas, efectos, entrada e interfaz básica. */
const waits=[],tweens=[];let FF=1;
// ritmo general del juego: se elige en Menú > Gráficos y cámara
const PASO={tranquilo:.84,normal:.94,rapido:1.06};let PASOM='tranquilo';try{const p=localStorage.getItem('foco-paso');if(PASO[p])PASOM=p}catch(_){}
const wait=s=>new Promise(r=>waits.push({t:s,r}));
const tween=(d,f)=>new Promise(r=>tweens.push({t:0,d,f,r}));
const ease=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,easeOut=k=>1-Math.pow(1-k,3);
function stepAsync(dt){dt*=FF;for(let i=waits.length-1;i>=0;i--){const w=waits[i];w.t-=dt;if(w.t<=0){waits.splice(i,1);w.r()}}
 for(let i=tweens.length-1;i>=0;i--){const w=tweens[i];w.t+=dt;const k=Math.min(1,w.t/w.d);w.f(k);if(k>=1){tweens.splice(i,1);w.r()}}}
// ---------- efectos con malla ----------
function TRS(x,y,z,sx=1,sy=sx,sz=sx,ry=0,rx=0,rz=0){const m=trRot(x,y,z,rx,ry,rz);for(let i=0;i<3;i++){m[i]*=sx;m[4+i]*=sy;m[8+i]*=sz}return m}
function fx(mesh,o){const x={mesh,c:hex(o.c??0xffffff),al:o.al??1,solid:o.solid||0,t:0,d:o.d||1,f:o.f,M:null};if(x.solid===1){x.prop={mesh,M:ident()};R.props.push(x.prop)}else R.fx.push(x);x.f(0,x);if(x.prop)x.prop.M=x.M;SOL.push(x);return x}
const SOL=[];
function stepFx(dt){dt*=FF;for(let i=SOL.length-1;i>=0;i--){const x=SOL[i];x.t+=dt;if(x.t>=x.d){SOL.splice(i,1);const L=x.prop?R.props:R.fx,k=L.indexOf(x.prop||x);if(k>=0)L.splice(k,1);continue}x.f(x.t/x.d,x);if(x.prop)x.prop.M=x.M}}
function clearFx(){SOL.length=0;R.fx.length=0;parts.length=0;R.dark=0;R.zoom=0;R.flash=0;R.cam.shake=0}
const inout=(k,a=.15,b=.8)=>k<a?k/a:k>b?1-(k-b)/(1-b):1;
// ---------- DOM ----------
const $=s=>document.getElementById(s);
function h(tag,cls,txt,...kids){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined&&txt!==null)e.textContent=txt;for(const k of kids)if(k)e.append(k);return e}
const vis=(id,on)=>$(id).classList.toggle('off',!on);
let BOT=null;// piloto automático para pruebas
// el mismo toque que abre un menú no puede elegir la opción que aparece debajo del dedo
let tocaE=null,tocaT=0,askT=0;addEventListener('pointerdown',e=>{tocaE=e.target;tocaT=performance.now()},true);
addEventListener('click',e=>{if(!e.isTrusted||!e.detail||!tocaE||!e.target.closest)return;const b=e.target.closest('button,#dlg');if(b&&(!b.contains(tocaE)||(b.closest('#ask')&&tocaT-askT<200))){e.stopPropagation();e.preventDefault()}},true);
function tap(e,f){e.addEventListener('click',ev=>{ev.stopPropagation();Snd.init();Snd.play('tap');f(ev)});return e}
const cc=c=>'#'+c.toString(16).padStart(6,'0');
// aviso breve
let toastT=0;function toast(t,s=2.2){const e=$('toast');e.textContent=t;e.classList.remove('off');toastT=s}
let radioT=0;function radio(t){const e=$('radio');e.textContent=t;e.classList.remove('off');radioT=3.6}
// rótulo grande
let bigT=0;function big(t,sub='',c=0xff7a4d,s=1.6){const e=$('big');e.replaceChildren(...[BIGJ[t]?h('i',null,BIGJ[t]):null,h('b',null,t),sub?h('span',null,sub):null].filter(Boolean));e.style.setProperty('--c',cc(c));e.classList.remove('off','go');void e.offsetWidth;e.classList.add('go');bigT=s}
function techName(t,el,who,j){const e=$('tech');e.replaceChildren(h('i',null,who),h('b',null,t),h('em',null,j||''));e.style.setProperty('--c',cc(ELS[el].c));e.classList.remove('off','go');void e.offsetWidth;e.classList.add('go')}
const lines=(on,c)=>{const e=$('lines');e.classList.toggle('off',!on);if(c!==undefined)e.style.setProperty('--c',cc(c))};
async function fade(on,d=.35){const e=$('fade');e.style.transitionDuration=d+'s';e.classList.toggle('on',on);await wait(d+.03)}
// iconos dibujados a mano para los menús
const ICO={seguir:'M7 4l13 8-13 8z',camiseta:'M8 3L3 6l2 5 2-1v11h10V10l2 1 2-5-5-3c-1 2-7 2-8 0z',pizarra:'M3 4h18v13H3zM8 21l2-4M16 21l-2-4M7 8l3 3M10 8l-3 3M13 12c2-4 4-4 5-3M16 8l2 1-1 2',mochila:'M6 9a6 6 0 0112 0v11H6zM9 9h6M9 14h6v4H9zM10 3h4',ayuda:'M12 21a9 9 0 110-18 9 9 0 010 18zM9 9.500a3 3 0 115 2c-1.500 1-2 1.500-2 3M12 17v.500',llave:'M8 19a4 4 0 110-8 4 4 0 010 8zM11 12l9-9M16 7l3 3M13 10l2 2',sonido:'M4 9h4l5-4v14l-5-4H4zM16 9c1.500 2 1.500 4 0 6M19 6c3 4 3 8 0 12',msj:'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',radio:'M4 9h16v11H4zM7 9l10-5M8 14.500a2 2 0 104 0 2 2 0 10-4 0M15 13h2M15 16h2',lista:'M5 4h14v17H5zM9 9h6M9 13h6M9 17h4',vinc:'M12 20C4 14 3 10 5 7c2-3 6-2 7 1 1-3 5-4 7-1 2 3 1 7-7 13z',libro:'M5 4h12a2 2 0 012 2v15H7a2 2 0 01-2-2zM5 18a2 2 0 012-1h12M9 8h6',tele:'M3 5h18v12H3zM8 21h8M12 17v4M8 11h4M10 9v4M15 10v.5M17 12v.5',ojo:'M2 12c5-8 15-8 20 0-5 8-15 8-20 0zM12 9a3 3 0 100 6 3 3 0 100-6',mudo:'M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6',faro:'M5 4h14v7H5zM12 11v10M8 21h8M8 4v7M16 4v7M10 4v7M14 4v7',cambio:'M4 8h13l-3-3M20 16H7l3 3',bandera:'M6 21V4M6 4c4-2 7 2 12 0v9c-5 2-8-2-12 0'};
function icon(k){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','gi');s.setAttribute('aria-hidden','true');const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',ICO[k]);s.append(p);return s}
// menú de opciones: devuelve el índice
let curAsk=null;
function ask(o){
 return new Promise(res=>{const m=$('ask');m.replaceChildren();m.className=o.cls||'';
  const done=i=>{if(!curAsk)return;curAsk=null;m.classList.add('off');res(i)};
  if(o.head)m.append(o.head);if(o.t)m.append(h('div','at',o.t));if(o.s)m.append(h('div','as',o.s));
  const g=h('div','ag'+(o.list?' list':'')+(o.ico?' ico':'')+(o.gen?' gen':''));o.opts.forEach((p,i)=>{if(p.sep)g.append(h('div','sep',p.sep));const b=h('button','ab'+(p.k?' '+p.k:''),null,p.ico?icon(p.ico):null,p.pic||null,h('b',null,p.t),p.s?h('small',null,p.s):null,p.r?h('em',null,p.r):null);if(p.c!==undefined)b.style.setProperty('--c',cc(p.c));if(p.off)b.disabled=true;tap(b,()=>done(i));g.append(b)});m.append(g);
  curAsk={o,done};askT=performance.now();
  if(BOT){const ok=o.opts.map((p,i)=>i).filter(i=>!o.opts[i].off);const i=BOT.ask?BOT.ask(o,ok):ok[rnd(ok.length)|0];waits.push({t:.05,r:()=>done(i)})}})}
// barra de precisión: devuelve 0..1
let curTime=null;
function timing(title,c){
 return new Promise(res=>{const m=$('tim');m.classList.remove('off');m.querySelector('span').textContent=title;m.style.setProperty('--c',cc(c));const k=m.querySelector('i');
  curTime={t:0,sp:1.15,k,done(){const p=this.pos,q=clamp(1-Math.abs(p-.5)*2.3,0,1);curTime=null;setTimeout(()=>m.classList.add('off'),160);Snd.play(q>.75?'win':'tap');res(q)}};
  if(BOT)waits.push({t:.1,r:()=>{curTime.pos=.5+rnd(-.3,.3);curTime.done()}})})}
function stepUI(dt){
 if(toastT>0&&(toastT-=dt)<=0)vis('toast',0);if(radioT>0&&(radioT-=dt)<=0)vis('radio',0);if(bigT>0&&(bigT-=dt)<=0)vis('big',0);
 if(curTime){curTime.t+=dt*curTime.sp;curTime.pos=.5-.5*Math.cos(curTime.t*Math.PI*1.15);curTime.k.style.left=curTime.pos*100+'%';if(curTime.t>5.2){curTime.pos=.1;curTime.done()}}
}
// ---------- entrada ----------
const inp={x:0,y:0,sprint:0,cam:0},keys={};let onAct=()=>{},jid=null,j0=null,cid=null,cx=0;
const stick=$('stick'),knob=stick.firstElementChild;
function padShow(on){vis('pad',on);if(!on){inp.x=inp.y=0;inp.sprint=0;inp.far=false;stick.classList.remove('on','far');jid=null;stick.style.opacity='';knob.style.transform=''}}
$('zone').addEventListener('pointerdown',e=>{if(jid!==null)return;jid=e.pointerId;j0=[e.clientX,e.clientY];stick.style.left=e.clientX+'px';stick.style.top=e.clientY+'px';stick.classList.add('on');try{$('zone').setPointerCapture(jid)}catch(_){}Snd.init()});
$('zone').addEventListener('pointermove',e=>{if(e.pointerId!==jid)return;let x=e.clientX-j0[0],y=e.clientY-j0[1];let d=Math.hypot(x,y);const m=46,mx=m*1.7;/* si el dedo se aleja, la base lo sigue: cambiar de sentido es inmediato */if(d>mx){const q=1-mx/d;j0[0]+=x*q;j0[1]+=y*q;x*=mx/d;y*=mx/d;d=mx;stick.style.left=j0[0]+'px';stick.style.top=j0[1]+'px'}inp.far=d>m*1.3;stick.classList.toggle('far',inp.far);const v=clamp((d-6)/(m-6),0,1);if(d>m){x*=m/d;y*=m/d}knob.style.transform=`translate(${x}px,${y}px)`;const l=Math.hypot(x,y)||1;inp.x=x/l*v;inp.y=-y/l*v});
for(const v of['pointerup','pointercancel'])$('zone').addEventListener(v,e=>{if(e.pointerId!==jid)return;jid=null;inp.x=inp.y=0;inp.far=false;knob.style.transform='';stick.classList.remove('on','far');stick.style.left=stick.style.top=''});
$('czone').addEventListener('pointerdown',e=>{cid=e.pointerId;cx=e.clientX});$('czone').addEventListener('pointermove',e=>{if(e.pointerId===cid){inp.cam+=(e.clientX-cx)*.008;cx=e.clientX}});for(const v of['pointerup','pointercancel'])$('czone').addEventListener(v,()=>cid=null);
document.querySelectorAll('#btns button').forEach(b=>{const a=b.dataset.a;b.addEventListener('pointerdown',e=>{e.preventDefault();Snd.init();if(a==='run'){inp.sprint=1;b.t0=performance.now()}else onAct(a);b.classList.remove('toca');void b.offsetWidth;b.classList.add('toca')});if(a==='run')b.addEventListener('pointerup',()=>{if(performance.now()-b.t0<230)onAct('dash')});for(const v of['pointerup','pointercancel','pointerleave'])b.addEventListener(v,()=>{if(a==='run')inp.sprint=0})});
addEventListener('keydown',e=>{if(e.target.tagName==='TEXTAREA')return;const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)||k==='enter'&&!curAsk)e.preventDefault();if(e.repeat)return;keys[k]=1;Snd.init();
 if(curTime&&(k===' '||k==='j'||k==='enter'))return curTime.done();if((k===' '||k==='j'||k==='enter')&&saltaTec())return;if(typeof curAim!=='undefined'&&curAim){if(k===' '||k==='j'||k==='k'||k==='enter')curAim.done();return}if(curAsk){const n=+k-1;if(n>=0&&n<curAsk.o.opts.length&&!curAsk.o.opts[n].off)curAsk.done(n);return}if(dlg&&(k===' '||k==='j'||k==='enter'))return dlgNext();
 if(k==='j'||k==='enter'||k===' ')onAct('a');if(k==='k')onAct('b');if(k==='l')onAct('c');if(k==='i'||k==='f')onAct('dash');if(k==='escape'||k==='p')onAct('pause')});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
const axis=()=>{let x=inp.x+(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),y=inp.y+(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);const n=Math.max(1,Math.hypot(x,y));return[x/n,y/n]};
$('tim').addEventListener('pointerdown',()=>curTime&&curTime.done());
// ---------- diálogos ----------
let dlg=null;
const NAME=id=>ROS[id]?(id==='adrian'&&!G.s?.gan?.includes(2)?'Desconocido':ROS[id].n):{reme:'Reme',lupe:'Lupe · Radio Candil',tino:'Tino',carmen:'Carmen',evaristo:'Evaristo',tendera:'Toñi',victor:'Víctor Salvatierra',samuel:'Samuel Varela',saldana:'Saldaña',capitan:'El Capitán',diez:'El Diez'}[id]||id;
const lum=c=>((c>>16)*.3+(c>>8&255)*.59+(c&255)*.11)/255;
const TINT=id=>{const c=id&&LOOK[id]?(LOOK[id].kit?LOOK[id].kit.a:LOOK[id].hc):0x35546b;return lum(c)>.62?shade(c,.5):c};
function sayLine(who,text,name){return new Promise(res=>{const d=$('dlg');d.classList.remove('off');d.classList.toggle('narr',!who);const n=d.querySelector('b'),p=d.querySelector('p');{const nm=who?(name||NAME(who)):'';n.replaceChildren(nm);if(ROS[who]&&NAME(who)===ROS[who].n)n.append(h('small',null,kana(ROS[who].n)))}n.style.setProperty('--c',cc(TINT(who)));p.textContent='';dlg={text,i:0,p,res,full:false};if(BOT)waits.push({t:.02,r:()=>{if(dlg){dlg.i=1e4;dlgNext();dlgNext()}}})})}
function dlgNext(){if(!dlg)return;if(dlg.i<dlg.text.length){dlg.i=dlg.text.length;dlg.p.textContent=dlg.text;return}const r=dlg.res;dlg=null;Snd.play('tap');r()}
function stepDlg(dt){if(!dlg)return;if(dlg.i<dlg.text.length){const a=dlg.i|0;dlg.i=Math.min(dlg.text.length,dlg.i+dt*46);if((dlg.i|0)!==a){dlg.p.textContent=dlg.text.slice(0,dlg.i|0);if((dlg.i|0)%3===0)Snd.play('talk')}}$('dlg').classList.toggle('ready',dlg.i>=dlg.text.length)}
$('dlg').addEventListener('click',()=>{Snd.init();dlgNext()});
const talking=()=>dlg&&dlg.i<dlg.text.length;
