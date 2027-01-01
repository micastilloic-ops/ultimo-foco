"use strict";
/* Enlace con la app de Android (window.FocoNativo). En el navegador no hace nada, salvo callar el sonido al salir de la pantalla. */
const APP=window.FocoNativo||null,APPM=APP?{}:null;
document.addEventListener('visibilitychange',()=>{const a=Snd.ac;if(!a)return;try{document.hidden?a.suspend():a.resume()}catch(_){}});
if(APP){const inf=()=>{try{return JSON.parse(APP.info())}catch(_){return{v:1,lista:0,app:1}}},I0=inf();
 // mando: la app lee los botones y aquí se presentan como un mando normal del navegador
 let PADN=null;Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>PADN?[PADN]:[]});
 window.focoMando=(id,mapping,b,a)=>{if(id===null){const g=PADN;PADN=null;if(g)dispatchEvent(Object.assign(new Event('gamepaddisconnected'),{gamepad:g}));return}
  const n=b.map((v,i)=>({value:v,pressed:v>.45}));const q=PADN&&PADN.id===id?PADN.toque:{};n.forEach((x,i)=>{if(x.pressed)q[i]=1});
  PADN={id,mapping,index:0,connected:true,axes:a,buttons:n,toque:q,vibrationActuator:{playEffect:(_,o)=>{APP.vibra(o.strongMagnitude||.5,(o.duration||100)|0);return Promise.resolve()}}}};
 // atrás de Android: volver, pausar o salir
 window.focoAtras=()=>{if(VT.on){saltaTec();return''}if(curAsk){if(hayVuelta()){atras1();return''}return/title/.test(curAsk.o.cls||'')?'salir':''}if(dlg||curTime||curAim)return'';const m=document.body.dataset.m;if(m==='match'||m==='hub'){onAct('pause');return''}return''};
 // versiones nuevas: se ponen solas en la portada; si ya estás jugando, al volver a ella o al abrir la app
 let pide=false;const enPortada=()=>G.mode==='title'&&!G.sal&&curAsk&&/title/.test(curAsk.o.cls||'')&&!/cero/.test(curAsk.o.t||'');
 window.focoEstado=o=>{const m=pide;pide=false;
  if(o.e==='lista'){if(G.mode==='title'&&!G.sal&&!curAsk){setTimeout(()=>window.focoEstado(o),400);return}// aún cargando: esperar a la portada
   if(enPortada()){toast('Versión nueva: un momento…',3);setTimeout(()=>{if(!G.sal)location.reload()},900)}else toast(`Versión ${o.lista} descargada. Se pone al volver a la portada.`,4)}
  else if(o.e==='apk')toast('Hay una app nueva: Tele, mando y app > Descargar app',5);
  else if(m)toast({dia:`Tienes la última versión (${o.v})`,firma:'La descarga no es auténtica y se ha descartado',red:'No se ha podido comprobar. Prueba más tarde'}[o.e]||'No se ha podido comprobar',3.5)};
 APPM.menu=()=>[{t:'Enviar pantalla a la tele',s:'Abre el ajuste de Android'},{t:'Abrir Google Home',s:'Otra forma de enviar la pantalla'},{t:'Emparejar mando',s:'Abre el Bluetooth'},{t:'Buscar versión nueva',s:`Tienes la ${inf().v}`}];
 APPM.hace=i=>{if(i===0&&!APP.pantalla()||i===1&&!APP.home()||i===2&&!APP.bluetooth())toast('Este aparato no lo permite',3);if(i===3){pide=true;toast('Buscando…',2);APP.busca()}};
 const ok=setInterval(()=>{if(R.time<1.5||!curAsk&&!G.sal)return;clearInterval(ok);APP.listo();{const l=inf().lista;if(l)focoEstado({e:'lista',lista:l,v:I0.v})}
  try{const a=+(localStorage.getItem('foco-version')||0);if(a&&a<I0.v)toast(`Juego actualizado a la versión ${I0.v}`,4);localStorage.setItem('foco-version',I0.v)}catch(_){}},400)}
