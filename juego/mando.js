"use strict";
/* Mando (PlayStation, Xbox y universales) y modo tele. Lee la Gamepad API una vez por cuadro y la traduce a lo que ya entiende el juego. */
const MD={on:false,bloq:false,id:'',ps:true,prev:[],t:0,rep:0,dir:'',ask:null,foco:0,guarda:0,mem:{},vibra:true,map:null,wl:0,std:true};
try{MD.vibra=localStorage.getItem('foco-vibra')!=='no'}catch(_){}
const TELE={m:'auto',on:false};try{TELE.m=localStorage.getItem('foco-tele')||'auto'}catch(_){}
// función -> botón en la disposición estándar
const ESTD={a:0,b:1,dash:2,c:3,l1:4,run:7,run2:5,l2:6,pausa:9,extra:8,up:12,down:13,left:14,right:15};
const SIM=()=>MD.std?MD.ps?{a:'✕',b:'○',dash:'□',c:'△',run:'R2',pausa:'OPTIONS'}:{a:'A',b:'B',dash:'X',c:'Y',run:'RT',pausa:'START'}:{a:'1',b:'2',dash:'3',c:'4',run:'5',pausa:'START'};
function pads(){if(MD.bloq)return[];try{return[...(navigator.getGamepads?navigator.getGamepads():[])].filter(g=>g&&g.connected!==false)}catch(e){MD.bloq=true;return[]}}
const leeMapa=id=>{try{return JSON.parse(localStorage.getItem('foco-mando')||'{}')[id]||null}catch(_){return null}};
const guardaMapa=(id,m)=>{try{const o=JSON.parse(localStorage.getItem('foco-mando')||'{}');o[id]=m;localStorage.setItem('foco-mando',JSON.stringify(o))}catch(_){}};
const pulsa=(g,i)=>{const b=g.buttons[i];if(g.toque&&g.toque[i]){delete g.toque[i];return true}return!!b&&(b.pressed||b.value>.45)};
function leePad(g){const m=MD.map||ESTD,o={},z=v=>Math.abs(v||0)<.18?0:(v-Math.sign(v)*.18)/.82;for(const k in ESTD)o[k]=m[k]!==undefined&&pulsa(g,m[k]);if(m===ESTD)o.run=o.run||o.run2;
 o.x=z(g.axes[0]);o.y=z(g.axes[1]);o.rx=z(g.axes[2]);o.ry=z(g.axes[3]);
 if(!MD.std){const h=g.axes[9];if(h!==undefined&&h>=-1.01&&h<=1.01&&g.axes.length>9){const a=Math.round((h+1)*3.5);o.up=o.up||a===7||a===0||a===1;o.right=o.right||a>0&&a<4;o.down=o.down||a>2&&a<6;o.left=o.left||a>4&&a<8}if(g.axes.length>5&&Math.abs(g.axes[5])<.99)o.ry=z(g.axes[5])}
 if(o.left||o.right||o.up||o.down){o.x=(o.right?1:0)-(o.left?1:0);o.y=(o.down?1:0)-(o.up?1:0);const l=Math.hypot(o.x,o.y)||1;o.x/=l;o.y/=l}const l=Math.hypot(o.x,o.y);if(l>1){o.x/=l;o.y/=l}return o}
function activa(g){if(!MD.on||MD.id!==g.id){const nuevo=MD.id!==g.id;MD.on=true;MD.id=g.id;MD.std=g.mapping==='standard';MD.ps=!/xbox|xinput|045e|8bitdo|microsoft|nintendo|057e/i.test(g.id)&&(/054c|sony|dualsense|dualshock|playstation|wireless controller|ps[345]/i.test(g.id));const m=leeMapa(g.id);MD.map=m;if(!MD.std&&!m)configura(g);else if(nuevo)toast('Mando conectado',1.8);MD.prev={a:1,b:1,c:1,dash:1,pausa:1};MD.guarda=.2;if(MD.wl===0){MD.wl=1;try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(w=>{MD.wl=2;w.addEventListener('release',()=>MD.wl=0)}).catch(()=>{})}catch(_){}}}
 document.body.classList.add('mando');tamano()}
function suelta(){if(!MD.on)return;MD.on=false;MD.ask=null;document.body.classList.remove('mando');if(jid===null){inp.x=inp.y=0;inp.sprint=0}tamano();leyenda()}
// un toque con el dedo devuelve los controles táctiles
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.isTrusted)suelta()},true);
addEventListener('gamepaddisconnected',e=>{if(e.gamepad&&e.gamepad.id!==MD.id)return;const eraMando=MD.on;suelta();MD.id='';if(eraMando){toast('Mando desconectado',3);if(G.mode==='match'&&M.on)matchAct('pause')}});
// ---------- foco en los menús ----------
const VUELVE=/^(Volver|Salir|Seguir|Cerrar|Ahora no|No, volver|Quedarse|Dejar pasar|Continuar|Todavía no)/;
const botones=()=>[...$('ask').querySelectorAll('.ab')];
function enfoca(i,suave){const B=botones();if(!B.length)return;MD.foco=i;B.forEach((b,k)=>b.classList.toggle('foco',k===i));const b=B[i];if(b&&!suave)b.scrollIntoView({block:'nearest'})}
function nuevoAsk(){const o=curAsk.o;MD.ask=curAsk;MD.guarda=.14;const k=(o.t||'')+(o.cls||'')+o.opts.length,ok=i=>o.opts[i]&&!o.opts[i].off;let i=/duel|elige/.test(o.cls||'')?0:MD.mem[k]??0;if(!ok(i))i=o.opts.findIndex(x=>!x.off);enfoca(Math.max(0,i))}
function mueve(d){const B=botones(),b=B[MD.foco];if(!b)return;const r=b.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let best=-1,bs=1e9;B.forEach((e,i)=>{if(i===MD.foco||e.disabled)return;const q=e.getBoundingClientRect(),dx=q.left+q.width/2-cx,dy=q.top+q.height/2-cy,p=d==='r'?dx:d==='l'?-dx:d==='d'?dy:-dy,s=Math.abs(d==='r'||d==='l'?dy:dx);if(p<4||(d==='r'||d==='l')&&s>r.height*.8)return;const v=p+s*2.2;if(v<bs){bs=v;best=i}});
 if(best>=0){enfoca(best);Snd.play('talk');const o=curAsk.o;MD.mem[(o.t||'')+(o.cls||'')+o.opts.length]=best}else if(d==='u'||d==='d')desliza(d==='d'?90:-90)}
function desliza(v){const e=$('ask').querySelector('.help,.sheet,.pag,.cd,.res')||$('ask').querySelector('.ag');if(e)e.scrollTop+=v}
const hayVuelta=()=>!/title/.test(curAsk.o.cls||'')&&curAsk.o.opts.some(x=>!x.off&&VUELVE.test(x.t||''));
function atras1(){if(!hayVuelta())return;const o=curAsk.o.opts;for(let i=o.length-1;i>=0;i--)if(!o[i].off&&VUELVE.test(o[i].t||'')){Snd.play('tap');return curAsk.done(i)}}
const empuja=()=>dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
// ---------- cada cuadro ----------
function stepMando(dt){const L=pads();if(!L.length){if(MD.on)suelta();return}MD.guarda-=dt;
 let g=L.find(p=>p.id===MD.id)||L[0];for(const p of L)if(p.buttons.some(b=>b.pressed)){g=p;break}
 const alguno=g.buttons.some(b=>b.pressed)||!!g.toque&&Object.keys(g.toque).length>0||Math.abs(g.axes[0]||0)>.5||Math.abs(g.axes[1]||0)>.5;if(!MD.on||MD.id!==g.id){if(!alguno)return;activa(g);return}
 if(CFG){stepCfg(g);return}
 const o=leePad(g),p=MD.prev,ed=k=>o[k]&&!p[k];if(alguno)Snd.init();
 const dx=o.x,dy=o.y,d=Math.hypot(dx,dy)>.55?Math.abs(dx)>Math.abs(dy)?dx>0?'r':'l':dy>0?'d':'u':'';
 const jug=document.body.dataset.m==='match'||document.body.dataset.m==='hub';
 if(curAsk){inp.x=inp.y=0;inp.sprint=0;if(MD.ask!==curAsk)nuevoAsk();if(d!==MD.dir){MD.dir=d;MD.rep=.36;if(d)mueve(d)}else if(d&&(MD.rep-=dt)<0){MD.rep=.11;mueve(d)}if(Math.abs(o.ry)>.2)desliza(o.ry*dt*900);
  if(MD.guarda<0){if(ed('a')){const b=botones()[MD.foco];if(b&&!b.disabled)b.click()}else if(ed('b')||ed('pausa')&&curAsk.o.cls==='menu')atras1()}}
 else{MD.ask=null;MD.dir=d;if(jid===null){inp.x=dx;inp.y=-dy;inp.far=false;inp.sprint=o.run?1:0}
  if(curTime){if(ed('a')||ed('b')||ed('run'))curTime.done()}
  else if(typeof curAim!=='undefined'&&curAim){if(curAim.t>.18&&(ed('a')||ed('b')||ed('run')))curAim.done()}
  else if(dlg){if(ed('a')||ed('b'))dlgNext();else if(ed('pausa')&&!$('skip').classList.contains('off'))$('skip').click()}
  else if(VT.on&&(ed('a')||ed('b')))saltaTec();
  else if(G.mode==='hub'&&!jug&&(ed('a')||ed('b')))empuja();
  else if(jug){if(G.mode==='hub')inp.cam+=o.rx*dt*2.5;if(ed('a'))onAct('a');if(ed('b')&&G.mode==='match')onAct('b');if(ed('dash')&&G.mode==='match')onAct('dash');if(ed('c'))onAct(G.mode==='match'?'c':'movil');if(ed('l1')&&G.mode==='match')onAct('a');if(ed('pausa')||ed('extra'))onAct('pause')}}
 MD.prev=o;if((MD.t-=dt)<0){MD.t=.15;leyenda()}}
// vibración corta en los golpes
function vibra(f,ms){if(!MD.on||!MD.vibra)return;const g=pads().find(p=>p.id===MD.id),v=g&&g.vibrationActuator;if(v&&v.playEffect)try{v.playEffect('dual-rumble',{duration:ms,strongMagnitude:f,weakMagnitude:f*.7}).catch(()=>{})}catch(_){}}
{const im=impacto;impacto=function(c,s){im(c,s);vibra(.9,170)};const pl=Snd.play;Snd.play=function(k,v){if(k==='kick'&&document.body.dataset.m==='match'&&M.ball&&M.ball.lt===M.me)vibra(.3,60);else if(k==='goal')vibra(.8,420);return pl.call(this,k,v)}}
// ---------- leyenda de botones ----------
let LY='';
function leyenda(){const e=$('leyenda'),s=SIM(),m=document.body.dataset.m;let L=[];if(MD.on){if(curAsk)L=[['a','Elegir'],...(hayVuelta()?[['b','Volver']]:[])];else if(typeof curAim!=='undefined'&&curAim)L=[['Stick','Apuntar'],['a','Tirar']];else if(curTime)L=[['a','¡Ahora!']];else if(dlg)L=[['a','Seguir'],...($('skip').classList.contains('off')?[]:[['pausa','Saltar escena']])];else if(VT.on)L=innerHeight<500||VT.on!==1?[]:[['a','Acelerar']];
  else if(m==='match')L=[['a',$('bA').textContent],['b',$('bB').textContent],['dash','ARRANCADA'],['run','CORRER'],...(M.tide[0]>=100&&M.tideT[0]<=0?[['c','¡MAREA ALTA!']]:[])];else if(m==='hub')L=[...($('bA').classList.contains('dim')?[]:[['a',$('bA').textContent]]),['run','CORRER'],['c','MÓVIL'],['pausa','MENÚ']]}
 const k=JSON.stringify([L,s.a]);if(k===LY)return;LY=k;e.replaceChildren(...L.map(([b,t])=>h('span',null,null,h('i',b.length>1&&!s[b]||(s[b]||'').length>1?'l':'b-'+b,s[b]||b),h('b',null,t))));e.classList.toggle('off',!L.length);e.classList.toggle('col',!!curAsk)}
// ---------- asistente para mandos sin perfil conocido ----------
let CFG=null;const PASOS=[['a','PASE y elegir en los menús'],['b','TIRO y volver atrás'],['dash','ARRANCADA'],['c','MAREA ALTA y móvil'],['run','CORRER'],['pausa','PAUSA']];
function configura(g){CFG={g:g.id,i:-1,m:{},ult:new Set(g.buttons.map((b,i)=>b.pressed?i:-1))};pideBoton()}
function pideBoton(){const e=$('mapa');if(!CFG){e.classList.add('off');return}CFG.i++;if(CFG.i>=PASOS.length){guardaMapa(CFG.g,CFG.m);MD.map=CFG.m;CFG=null;MD.prev={a:1,b:1,c:1,dash:1,pausa:1,run:1};MD.guarda=.3;e.classList.add('off');toast('Mando configurado',2.5);return}
 e.replaceChildren(h('small',null,`Configurar mando · ${CFG.i+1} de ${PASOS.length}`),h('b',null,'Pulsa el botón para'),h('em',null,PASOS[CFG.i][1]),h('small',null,'Toca la pantalla o pulsa Escape para dejarlo'));e.classList.remove('off')}
function stepCfg(g){if(g.id!==CFG.g)return;const now=new Set();g.buttons.forEach((b,i)=>{if(b.pressed||b.value>.6)now.add(i)});for(const i of now)if(!CFG.ult.has(i)&&!Object.values(CFG.m).includes(i)){CFG.m[PASOS[CFG.i][0]]=i;CFG.ult=now;Snd.play('tap');return pideBoton()}CFG.ult=now}
const dejaCfg=()=>{if(CFG){CFG=null;MD.map=MD.map||ESTD;$('mapa').classList.add('off')}};$('mapa').addEventListener('pointerdown',dejaCfg);addEventListener('keydown',e=>{if(e.key==='Escape')dejaCfg()});
// ---------- modo tele: agranda la interfaz para leerla desde el sofá ----------
function tamano(){const on=TELE.m==='si'||TELE.m==='auto'&&MD.on&&innerHeight>=620&&innerWidth>innerHeight*1.2;TELE.on=on;document.body.classList.toggle('tele',on);document.documentElement.style.setProperty('--z',on?clamp(innerHeight/560,1,2.6).toFixed(3):1)}
addEventListener('resize',tamano);tamano();
async function teleMenu(){const X=typeof APPM==='object'?APPM:null;for(;;){const n=MD.on?MD.id.replace(/\(.*?\)/g,'').trim().slice(0,34)||'Mando conectado':MD.bloq?'Este navegador no deja usar mandos dentro de Claude':'Pulsa un botón del mando para conectarlo';
 const i=await ask({cls:'menu',list:1,t:X?'Tele, mando y app':'Tele y mando',s:n,opts:[{t:'Cómo verlo en la tele',k:'tec',c:0xf2b632},{t:'Botones del mando'},{t:'Configurar botones',s:MD.on?'Elige qué botón hace cada cosa':'Conecta antes un mando',off:!MD.on},{t:'Letra para la tele',s:{auto:'Automática: crece con mando y pantalla grande',si:'Siempre grande',no:'Normal'}[TELE.m]},{t:'Vibración',s:MD.vibra?'Sí':'No'},...(X?X.menu():[{t:'Pantalla completa',s:document.fullscreenElement?'Salir':'Hay que pulsarlo con el dedo o el ratón'}]),{t:'Volver',k:'no'}]});
 if(i===(X?9:6))return;if(X&&i>4){X.hace(i-5);continue}if(i===0)await guiaTele();if(i===1)await guiaMando();
 if(i===2){const g=pads().find(p=>p.id===MD.id);if(g){configura(g);await new Promise(r=>{const f=()=>CFG?setTimeout(f,120):r();f()})}}
 if(i===3){TELE.m={auto:'si',si:'no',no:'auto'}[TELE.m];try{localStorage.setItem('foco-tele',TELE.m)}catch(_){}tamano()}
 if(i===4){MD.vibra=!MD.vibra;try{localStorage.setItem('foco-vibra',MD.vibra?'si':'no')}catch(_){}vibra(.7,200)}
 if(i===5)try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch(_){toast('Aquí no se puede: usa la pantalla completa del navegador',3)}}}
const hoja=L=>{const e=h('div','help');for(const[a,b]of L)e.append(h('b',null,a),h('p',null,b));return ask({cls:'menu',head:e,opts:[{t:'Volver',k:'tec',c:0xff7a4d}]})};
const guiaTele=()=>hoja([['Cómo funciona','El juego se ejecuta en tu móvil u ordenador y la tele enseña su pantalla. El mando se conecta al móvil u ordenador, no al Chromecast.'],['Con un móvil Android','1. Ajustes > Bluetooth: empareja el mando.\n2. Abre Google Home, mantén pulsado tu Chromecast y elige Enviar > Enviar pantalla.\n3. Abre el juego y gira el móvil.\nMóvil y Chromecast, en la misma wifi.'],['Con un ordenador','1. Conecta el mando por USB o Bluetooth.\n2. En Chrome: menú ⋮ > Enviar, guardar y compartir > Enviar. Envía la pestaña para que el sonido salga por la tele.'],['Con cable HDMI','Es lo que menos retraso tiene. Conecta el ordenador a la tele y listo.'],['Si notas retraso','La señal sin cable llega un poco tarde a la tele. Activa el modo juego de la tele, acércate al router o usa el cable.']]);
const guiaMando=()=>{const s=SIM();return hoja([['Emparejar un mando de PlayStation','PS5: mantén pulsados Create y PS. PS4: Share y PS. Cuando la luz parpadee, búscalo en Bluetooth.'],['Mandos universales','Pon el interruptor en modo X (XInput) si lo tiene. Si los botones no coinciden, usa Configurar botones.'],['En el partido',`Joystick o cruceta: moverse. ${s.a}: pase o cambiar de jugador. ${s.b}: tiro o entrada. ${s.dash}: arrancada. ${s.run}: correr. ${s.c}: Marea Alta. ${s.pausa}: pausa.`],['Duelos y tiros',`Elige con la cruceta y ${s.a}. Al tirar, apunta con el joystick y pulsa ${s.a} cuando la lente se cierre.`],['Por la calle',`${s.a}: hablar. Joystick derecho: cámara. ${s.c}: móvil. ${s.pausa}: menú.`]])};
