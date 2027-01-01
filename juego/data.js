"use strict";
/* Reparto, técnicas y objetos. Todo original. Los protagonistas son adultos (18-22 años). */
const HERO='alex';
const KIT={
 candil:{em:'foco',sp:'RADIO CANDIL',a:0x0f5c63,b:0xfff1cf,p:0xfff1cf,s:0x0f5c63,boot:0x2b2b33,pat:'haz',n:0xff7a4d,o:0x0a2e33},
 candilGk:{em:'foco',sp:'RADIO CANDIL',a:0xff7a4d,b:0x3a1f2b,p:0x3a1f2b,s:0xff7a4d,boot:0x2b2b33,pat:'franja',n:0xfff1cf,o:0x3a1f2b,glove:0xfff1cf},
 eclipse:{em:'sol',sp:'',a:0x9c1626,b:0xf2b632,p:0x1a2140,s:0x1a2140,boot:0x17191f,pat:'pico',n:0xf6dc92,o:0x14182e},
 eclipseGk:{em:'sol',sp:'',a:0x1a2140,b:0xf2b632,p:0x1a2140,s:0x9c1626,boot:0x17191f,pat:'franja',n:0xf6dc92,o:0x0c1020,glove:0xf6f2e6},
 arbitro:{em:'',sp:'',a:0x16181d,b:0x2c3038,p:0x16181d,s:0x16181d,boot:0x17191f,pat:'',n:0xe9e9e9,o:0x101114},
};
const LOOK={
 // núcleo del Candil
 alex:{skin:0xe9b98a,hair:'rizado',hc:0x2b2130,eye:0xd9921f,cap:1,h:1.02},
 nico:{skin:0xf0c8a0,hair:'corto',hc:0x9c4f24,eye:0x5b7f3a,mark:'pecas'},
 bruno:{skin:0xc98d62,hair:'cresta',hc:0x2f9e62,eye:0xc2410c,h:1.06,acc:'pendiente',accC:0xffc93c},
 hugo:{skin:0xf3cba5,hair:'nadador',hc:0x5a3a22,eye:0x4f7a3a,w:1.28,h:1.12},
 vega:{skin:0xf5cdb0,hair:'coleta',hc:0xb3142e,eye:0x2f7fae,fem:1,sharp:1,h:1.02},
 leo:{skin:0xe7b48c,hair:'flequillo',hc:0x27395f,eye:0x8592a6,acc:'gafas',accC:0xf2b91e,h:1.03,w:.95},
 gael:{skin:0xd9a074,hair:'melena',hc:0x3a4150,eye:0x1f9c8c,sharp:1,h:1.08,mark:'cicatriz'},
 dani:{skin:0xf1c7a3,hair:'tazon',hc:0xc7974a,eye:0x3b82f6,h:.91,mark:'tirita'},
 lia:{skin:0xe7b48c,hair:'bob',hc:0x4b2a5e,eye:0x3b82f6,acc:'cascos',accC:0xff7a4d,fem:1,h:.96},
 sira:{skin:0x8a5a3c,hair:'trenzas',hc:0x2b1c1c,eye:0xe4572e,fem:1,sharp:1,h:.97,acc:'pendiente',accC:0xffc93c},
 tomas:{skin:0xf3cba5,hair:'rapado',hc:0x7a5230,w:1.30,h:1.0,eye:0x5b7f3a},
 amara:{skin:0x7a4c34,hair:'monos',hc:0xf2e9dc,eye:0x8b5cf6,fem:1,h:1.08,w:1.06},
 candela:{skin:0xf5cdb0,hair:'coletas',hc:0xf07f2a,eye:0xb45309,fem:1,sharp:1,h:.95},
 goyo:{skin:0xf0c8a0,hair:'tazon',hc:0x8a6a3a,eye:0x6b8e23,acc:'gorra',accC:0x6b7f3f,h:1.07,w:.94},
 yago:{skin:0x6e4630,hair:'rizos',hc:0x4a3a70,eye:0x49b6ff},
 // rivales con nombre
 adrian:{skin:0xf6dcc6,hair:'liso',hc:0xeedcb0,eye:0x6fb2ee,sharp:1,h:1.09},
 rocio:{skin:0xc98d62,hair:'corto',hc:0x1f1a1a,eye:0xb45309,fem:1,w:1.16,h:1.05},
 chema:{skin:0xd9a074,hair:'nadador',hc:0x9a9a98,eye:0x475569,mark:'arrugas',w:1.2,h:.99},
 izan:{skin:0xb57a52,hair:'picos',hc:0xd8dde2,eye:0xf59e0b,sharp:1,acc:'lentes',accC:0xff8c2b},
 dara:{skin:0xd08c60,hair:'picos',hc:0xff8c2b,eye:0xb91c1c,fem:1,sharp:1,acc:'lentes',accC:0x7fe3ff},
 olmo:{skin:0xc98d62,hair:'tazon',hc:0x6b4a2b,eye:0x65a30d,h:1.07,w:.93,acc:'paja',accC:0x5a8f3c},
 marlo:{skin:0xb57a52,hair:'melena',hc:0x2f5a8a,eye:0xfacc15,sharp:1,w:1.1,h:1.08,mark:'pintura',accC:0xffffff},
 pia:{skin:0xf2c6a8,hair:'coletas',hc:0xff7ab8,eye:0x7c3aed,fem:1,mark:'pintura',accC:0xe11d48,h:.96},
 berta:{skin:0xa86b45,hair:'bob',hc:0x4a3a34,eye:0x9a6b2f,fem:1,acc:'quepis',accC:0xb3202c,w:1.22,h:1.05},
 elia:{skin:0xf0c39c,hair:'larga',hc:0x9c4420,eye:0x1f9c8c,fem:1,sharp:1,h:1.05},
 // hace quince años
 diez:{skin:0xe9b98a,hair:'rizado',hc:0x3a2a22,eye:0xd9921f,h:1.05,num:10,cap:0},
 capitan:{skin:0xb57a52,hair:'corto',hc:0x1c1a1e,eye:0x6b8a94,sharp:1,h:1.09,w:1.08,num:4,cap:1},
 // barrio
 tino:{skin:0xb57a52,hair:'corto',hc:0x8f8f8c,eye:0x6b8a94,mark:'arrugas',acc:'gorra',accC:0x36464e,h:1.06,w:1.08,long:1,kit:{a:0x3a5560,b:0xe0a83a,p:0x2a3036,s:0x2a3036}},
 carmen:{skin:0xe9b98a,hair:'mono',hc:0x2b2130,eye:0xb8792a,fem:1,long:1,h:.98,kit:{a:0xa9d4d6,b:0xffffff,p:0xa9d4d6,s:0xa9d4d6,boot:0xf4f4f2}},
 reme:{skin:0xe8bc96,hair:'mono',hc:0xdadada,eye:0x475569,mark:'arrugas',h:.93,w:1.08,long:1,skirt:.42,fem:1,kit:{a:0xb3202c,b:0xfff1cf,p:0x2a2a30,s:0x2a2a30,boot:0x22313d}},
 evaristo:{skin:0xf0cba8,hair:'nadador',hc:0xe4e4e0,eye:0x64748b,mark:'arrugas',acc:'gafas',accC:0x3a2a22,h:.96,w:.96,long:1,kit:{a:0xc9b48a,b:0x5a4a32,p:0x3b4754,s:0x3b4754,pat:''}},
 lupe:{skin:0x9a6442,hair:'bob',hc:0xe76f51,eye:0x15803d,fem:1,acc:'cascos',accC:0xfff1cf,long:1,kit:{a:0x5b3a78,b:0xfff1cf,p:0x23303d,s:0x23303d,pat:'rayas'}},
 tendera:{skin:0xe0a77c,hair:'coleta',hc:0x334155,eye:0x0f766e,fem:1,long:1,skirt:.5,kit:{a:0xd6604d,b:0xfff1cf,p:0x23303d,s:0x23303d,pat:'franja'}},
 // Ícaro
 victor:{skin:0xf0cba8,hair:'liso',hc:0xd9dbe0,eye:0x5a7f9a,mark:'arrugas',sharp:1,h:1.10,w:.98,long:1,kit:{a:0x1b2233,b:0xf4f4f2,p:0x1b2233,s:0x1b2233,boot:0x14161c}},
 samuel:{skin:0xd9a074,hair:'melena',hc:0x5a4c42,eye:0x9a6b2f,sharp:1,h:1.08,long:1,kit:{a:0x7a6a52,b:0x2a2a2e,p:0x26282e,s:0x26282e}},
 saldana:{skin:0xe0a77c,hair:'nadador',hc:0x1f1a1a,eye:0x334155,sharp:1,acc:'gorra',accC:0xf4f4f2,h:1.04,w:1.12,long:1,kit:{a:0xf4f6f7,b:0xc9a24a,p:0x2a3340,s:0x2a3340,pat:'mitad'}},
};
const ELS=[{n:'Brasa',c:0xff6a3d,b:1},{n:'Viento',c:0x4fdca6,b:2},{n:'Piedra',c:0xe6ac45,b:3},{n:'Marea',c:0x45b2ff,b:0},{n:'Eclipse',c:0xc9a0ff,b:9}];
// k: tir (tiro) reg (regate) def (defensa) par (parada); p potencia; c coste; blk puede tapar tiros; far tiro lejano
const TEC={
 faro:{n:'El Último Foco',k:'tir',el:1,p:1.58,c:24,fx:'foco',far:1,d:'Un foco de barrio se enciende donde no hay ninguno.'},
 eclipse:{n:'Eclipse Total',k:'tir',el:4,p:3.2,c:60,fx:'eclipse',far:1,d:'Se apaga el sol. Queda el balón.'},
 corona:{n:'Coronación Imperial',k:'tir',el:4,p:2.25,c:44,fx:'corona',far:1,d:'Once espadas de luz abren paso al rey.'},
 metro:{n:'Último Metro',k:'tir',el:0,p:1.62,c:26,fx:'metro',d:'Un tren sale del suelo y no para en ninguna estación.'},
 toro:{n:'Toro de Acero',k:'tir',el:2,p:1.7,c:30,fx:'toro',d:'Embiste en línea recta y se lleva todo por delante.'},
 sol:{n:'Mediodía en Sevilla',k:'tir',el:0,p:1.78,c:33,fx:'sol',far:1,d:'Nadie aguanta la mirada a ese sol.'},
 mil:{n:'Mil Repeticiones',k:'tir',el:2,p:1.42,c:18,fx:'mil',d:'Todos los tiros que falló de noche entran a la vez.'},
 caldera:{n:'Caldera Abierta',k:'tir',el:0,p:1.62,c:28,fx:'caldera',d:'El suelo hierve y el balón sale con la erupción.'},
 resaca:{n:'Resaca',k:'tir',el:3,p:1.5,c:22,fx:'ola',far:1,d:'El mar se retira y vuelve con el balón dentro.'},
 grulla:{n:'Grulla de Papel',k:'tir',el:1,p:1.52,c:22,fx:'grulla',d:'El balón se pliega en una grulla gigante.'},
 canto:{n:'Canto Rodado',k:'tir',el:2,p:1.6,c:27,fx:'roca',d:'Una roca enorme rueda hasta la red.'},
 enjambre:{n:'Enjambre Dorado',k:'tir',el:1,p:1.72,c:32,fx:'enjambre',far:1,d:'Miles de chispas empujan a la vez.'},
 aros:{n:'Triple Mortal',k:'tir',el:0,p:1.7,c:31,fx:'aros',d:'Tres aros en llamas, cada uno acelera más.'},
 yunque:{n:'Golpe de Yunque',k:'tir',el:0,p:1.66,c:30,fx:'yunque',d:'Un martillo al rojo forja el disparo.'},
 marcha:{n:'Marcha Triunfal',k:'tir',el:2,p:1.75,c:33,fx:'tambor',d:'Cada redoble hace temblar la portería.'},
 niebla:{n:'Rumbo Perdido',k:'tir',el:3,p:1.85,c:36,fx:'ola',far:1,d:'El balón desaparece en la niebla.'},
 cero:{n:'Silencio Absoluto',k:'tir',el:2,p:2.0,c:40,fx:'cubo',far:1,d:'Todo calla. Después, el impacto.'},
 siete:{n:'Siete Mareas',k:'tir',el:3,p:2.35,c:46,fx:'siete',far:1,d:'Siete ciudades empujan el mismo balón.'},
 gaviota:{n:'Doble Aleteo',k:'reg',el:1,p:1.5,c:12,fx:'grulla',d:'Un salto por encima del rival.'},
 charco:{n:'Charco Espejo',k:'reg',el:3,p:1.52,c:13,fx:'espejo',d:'El rival persigue tu reflejo.'},
 chispas:{n:'Rastro de Chispas',k:'reg',el:0,p:1.55,c:14,fx:'caldera',d:'Un acelerón que deja el césped ardiendo.'},
 cantera:{n:'Salto de Cantera',k:'reg',el:2,p:1.56,c:14,fx:'basalto',d:'Columnas de piedra te suben por encima.'},
 jaque:{n:'Salto de Caballo',k:'reg',el:2,p:1.6,c:14,fx:'jaque',d:'Dos casillas al frente y una a un lado. Jaque.'},
 cierzo:{n:'Danza del Cierzo',k:'reg',el:1,p:1.64,c:16,fx:'cierzo',d:'Desaparece entre corrientes de viento.'},
 animas:{n:'Paso al Otro Lado',k:'reg',el:3,p:1.7,c:18,fx:'animas',d:'Una procesión de luces cruza el campo. Ya no está.'},
 pausa:{n:'Silbato Mudo',k:'reg',el:4,p:1.8,c:20,fx:'pausa',d:'Un pitido que solo oye él detiene la jugada.'},
 telon:{n:'Telón Rápido',k:'reg',el:1,p:1.66,c:17,fx:'telon',d:'Baja el telón y ya no estás.'},
 calculo:{n:'Trayecto Óptimo',k:'reg',el:2,p:1.8,c:20,fx:'cubo',d:'El camino más corto, sin emoción.'},
 puerta:{n:'La Puerta No Se Abre',k:'def',el:2,p:1.62,c:15,fx:'puerta',blk:1,d:'Un arco de piedra cierra la calle entera.'},
 cable:{n:'Cable Pelado',k:'def',el:0,p:1.54,c:14,fx:'rayo',d:'No toques eso. Ya es tarde.'},
 gigantes:{n:'Gigantes',k:'def',el:1,p:1.66,c:16,fx:'molinos',blk:1,d:'No eran molinos.'},
 legion:{n:'La Última Legión',k:'def',el:2,p:1.7,c:17,fx:'legion',blk:1,d:'Un muro de escudos romanos avanza al paso.'},
 columnas:{n:'Columnas de Hércules',k:'def',el:3,p:1.72,c:18,fx:'columnas',blk:1,d:'Más allá no hay nada.'},
 ancla:{n:'Ancla a Fondo',k:'def',el:3,p:1.5,c:13,fx:'ancla',blk:1,d:'Un ancla colosal clava al rival.'},
 organo:{n:'Órgano de Basalto',k:'def',el:2,p:1.58,c:16,fx:'basalto',blk:1,d:'Tubos de roca cierran el paso.'},
 remolino:{n:'Remolino Seco',k:'def',el:1,p:1.5,c:13,fx:'remolino',d:'Un torbellino se lleva el balón.'},
 verja:{n:'Verja al Rojo',k:'def',el:0,p:1.56,c:15,fx:'verja',blk:1,d:'Barrotes incandescentes frente al rival.'},
 panal:{n:'Panal Cerrado',k:'def',el:1,p:1.62,c:16,fx:'panal',blk:1,d:'Celdas de luz que atrapan cualquier cosa.'},
 bombo:{n:'Golpe de Bombo',k:'def',el:2,p:1.68,c:18,fx:'tambor',d:'Una onda que lo tumba todo.'},
 punto:{n:'Punto Muerto',k:'def',el:2,p:1.85,c:21,fx:'cubo',blk:1,d:'El movimiento queda cancelado.'},
 persiana:{n:'Cerrado por Descanso',k:'par',el:2,p:1.48,c:18,fx:'persiana',d:'Baja la persiana del bar. Vuelva usted mañana.'},
 gato:{n:'Siete Vidas',k:'par',el:1,p:1.64,c:23,fx:'gato',d:'El gato del barrio juega con el balón. No lo devuelve.'},
 dique:{n:'Compuerta',k:'par',el:2,p:1.45,c:18,fx:'compuerta',d:'Una compuerta de hierro cierra la portería.'},
 campana:{n:'Campana de Niebla',k:'par',el:2,p:1.72,c:28,fx:'campana',d:'La campana suena y el tiro se deshace.'},
 burbuja:{n:'Burbuja Salina',k:'par',el:3,p:1.48,c:18,fx:'burbuja',d:'El balón flota, dócil, dentro de una burbuja.'},
 fuelle:{n:'Fuelle de Forja',k:'par',el:0,p:1.55,c:20,fx:'caldera',d:'Un soplo ardiente frena el disparo.'},
 red:{n:'Red del Trapecio',k:'par',el:1,p:1.6,c:22,fx:'panal',d:'Una red de luz que siempre devuelve.'},
 umbral:{n:'Umbral',k:'par',el:2,p:1.9,c:30,fx:'cubo',d:'Nada cruza esta línea.'},
};
// st: [tiro, regate, defensa, parada, velocidad, físico]. pas: habilidad pasiva. ocu: no se enseña en la ficha
const PAS={
 luz:{n:'Luz de campo',d:'Sus pases llenan más la Marea.'},vida:{n:'De toda la vida',d:'Sus pases con Álex casi nunca se cortan.'},chiste:{n:'Chiste malo',d:'Tras encajar un gol, recupera la Guardia.'},protector:{n:'Protector',d:'Quien juega cerca de él se cansa la mitad.'},hambre:{n:'Hambre',d:'Dispara más fuerte si vais perdiendo.'},lectura:{n:'Lectura',d:'Con él en el campo, las pistas de los duelos casi nunca engañan.'},ritmo:{n:'Ritmo',d:'Sus técnicas cuestan un 20 % menos.'},ampli:{n:'—',d:'Nadie sabe explicarlo.',ocu:1},calle:{n:'Calle',d:'Regatea mejor en la jaula y en la calle.'},muro:{n:'Muro',d:'Los tiros que tapa pierden más fuerza.'},motor:{n:'Motor',d:'Recupera PF el doble de rápido.'}};
const ROS={
 alex:{n:'Álex',f:'Álex Lucero',pos:'MF',el:1,num:10,ed:19,pas:'luz',st:[59,60,46,20,59,57],learn:[[1,'gaviota'],[9,'chispas'],[14,'enjambre']],bio:'Reparte comida en bici y promesas que no siempre puede cumplir.'},
 nico:{n:'Nico',f:'Nico Serrano',pos:'MF',el:3,num:6,ed:19,pas:'vida',st:[53,57,54,20,57,56],learn:[[3,'charco'],[8,'resaca']],bio:'Aprendiz de carpintero. Tu mejor amigo desde los seis años.'},
 bruno:{n:'Bruno',f:'Bruno Cabrera',pos:'GK',el:2,num:1,ed:20,gk:1,pas:'chiste',st:[30,40,52,63,48,60],learn:[[1,'persiana'],[9,'gato']],bio:'Portero. Tiene un chiste para todo y sueño atrasado.'},
 hugo:{n:'Hugo',f:'Hugo Arrieta',pos:'DF',el:2,num:4,ed:21,pas:'protector',st:[44,38,67,30,42,70],learn:[[1,'puerta'],[12,'canto']],bio:'Panadero. Dejó una academia de élite y no cuenta por qué.'},
 vega:{n:'Vega',f:'Vega Montalbán',pos:'FW',el:0,num:9,ed:19,pas:'hambre',st:[70,63,34,16,64,53],learn:[[1,'metro'],[7,'chispas'],[15,'aros']],bio:'No ha venido a hacer amigos.'},
 leo:{n:'Leo',f:'Leo Quiroga',pos:'MF',el:2,num:8,ed:20,pas:'lectura',st:[55,64,52,20,47,49],learn:[[1,'jaque'],[11,'calculo']],bio:'Juega al ajedrez por monedas y siempre pide el balón al pie.'},
 gael:{n:'Gael',f:'Gael Ibarra',pos:'MF',el:4,num:14,ed:22,pas:'ritmo',st:[74,75,55,22,66,59],learn:[[1,'pausa'],[1,'grulla'],[16,'niebla']],bio:'Fue la gran promesa. Ahora arbitra.'},
 dani:{n:'Dani',f:'Dani Pozo',pos:'FW',el:2,num:12,ed:18,pas:'ampli',pot:2,st:[40,36,34,18,50,42],learn:[[2,'mil'],[10,'gaviota']],bio:'Lleva el agua. Se queda a chutar cuando os vais.'},
 lia:{n:'Lía',f:'Lía Montes',pos:'DF',el:3,num:3,ed:19,st:[40,52,60,24,54,50],learn:[[2,'ancla'],[9,'charco']],bio:'Estudia periodismo. Si hay un hilo, tira.'},
 sira:{n:'Sira',f:'Sira Luna',pos:'DF',el:0,num:5,ed:19,st:[50,50,59,20,56,56],learn:[[2,'cable'],[8,'verja'],[12,'chispas']],bio:'Aprendiza de electricista. Se le cruzan los cables, y a veces los tuyos.'},
 tomas:{n:'Tomás',f:'Tomás Rubio',pos:'DF',el:2,num:2,ed:20,pas:'muro',st:[44,36,62,30,37,68],learn:[[4,'organo'],[11,'canto']],bio:'Muro con bocadillo.'},
 amara:{n:'Amara',f:'Amara Diop',pos:'MF',el:2,num:7,ed:20,st:[56,50,57,28,46,66],learn:[[2,'cantera'],[8,'canto'],[13,'bombo']],bio:'Carga camiones de madrugada. Lo demás le parece ligero.'},
 candela:{n:'Candela',f:'Candela Rey',pos:'FW',el:0,num:11,ed:18,st:[62,54,36,16,60,52],learn:[[5,'caldera'],[14,'yunque']],bio:'Impaciente desde que nació.'},
 goyo:{n:'Goyo',f:'Goyo Pardal',pos:'DF',el:1,num:15,ed:20,st:[42,48,57,26,58,52],learn:[[3,'remolino'],[10,'gaviota']],bio:'Mira pájaros. Ve venir todo lo demás.'},
 yago:{n:'Yago',f:'Yago Pinto',pos:'MF',el:3,num:16,ed:20,st:[50,61,48,22,52,48],learn:[[3,'charco'],[10,'resaca']],bio:'Toca en el metro. Oye música donde otros oyen ruido.'},
 adrian:{n:'Adrián',f:'Adrián Montenegro',pos:'FW',el:4,num:7,ed:20,raro:3,st:[86,82,56,24,80,70],learn:[[1,'corona'],[1,'calculo']],bio:'Nunca ha perdido un partido oficial.'},
 rocio:{n:'Rocío',f:'Rocío Tena',pos:'DF',el:2,num:20,ed:24,raro:1,pas:'motor',st:[56,44,66,26,48,74],learn:[[1,'organo'],[9,'bombo']],bio:'Mueve palés de melones como si fueran balones.'},
 chema:{n:'Chema',f:'Chema «Pulmones»',pos:'MF',el:3,num:21,ed:53,raro:1,pas:'lectura',st:[62,72,50,24,30,44],learn:[[1,'charco'],[1,'gaviota']],bio:'Cincuenta y tres años, una rodilla y media, ni un pase mal dado.'},
 izan:{n:'Izan',f:'Izan Fierro',pos:'MF',el:2,num:22,ed:20,raro:1,pas:'calle',st:[68,72,48,20,72,54],learn:[[1,'cantera'],[4,'toro']],bio:'Capitán de Acero Capital. Lleva la ciudad en los tobillos.'},
 dara:{n:'Dara',f:'Dara Ferrán',pos:'DF',el:0,num:13,ed:21,raro:1,st:[62,50,67,22,56,62],learn:[[1,'verja'],[1,'gigantes'],[6,'yunque']],bio:'Espadera de Toledo. Guardiana del Alcázar.'},
 olmo:{n:'Olmo',f:'Olmo Rius',pos:'MF',el:1,num:17,ed:22,raro:1,st:[62,68,56,26,58,56],learn:[[1,'legion'],[1,'panal'],[9,'enjambre']],bio:'Manda una legión y cría abejas. Dice que es lo mismo.'},
 marlo:{n:'Marlo',f:'Marlo Quilla',pos:'FW',el:3,num:18,ed:23,raro:1,st:[70,52,52,24,54,68],learn:[[1,'resaca'],[1,'columnas'],[15,'niebla']],bio:'Señor del Estrecho. Sabe cuándo sube la marea.'},
 pia:{n:'Pía',f:'Pía Volanti',pos:'FW',el:0,num:19,ed:20,raro:1,st:[71,70,36,20,70,50],learn:[[1,'sol'],[1,'telon'],[10,'aros']],bio:'Trapecista. Nació en una caravana y en plena feria.'},
 berta:{n:'Berta',f:'Berta Timbal',pos:'DF',el:2,num:23,ed:24,raro:1,st:[60,48,74,32,48,76],learn:[[1,'bombo'],[12,'marcha']],bio:'Titán de Hierro. Marca el paso de toda la ciudad.'},
 elia:{n:'Elia',f:'Elia Couto',pos:'MF',el:3,num:24,ed:23,raro:2,st:[75,74,58,28,68,62],learn:[[1,'animas'],[1,'niebla']],bio:'Encabeza la procesión. Nadie la ha oído llegar.'},
};
const FORMS={
 '4-4-2':{d:'Equilibrada',f:[['GK',0,-.95],['DF',-.7,-.58],['DF',-.24,-.68],['DF',.24,-.68],['DF',.7,-.58],['MF',-.72,-.18],['MF',-.24,-.28],['MF',.24,-.28],['MF',.72,-.18],['FW',-.24,.08],['FW',.24,.08]]},
 '4-3-3':{d:'Más pólvora arriba',f:[['GK',0,-.95],['DF',-.7,-.58],['DF',-.24,-.68],['DF',.24,-.68],['DF',.7,-.58],['MF',-.45,-.25],['MF',0,-.36],['MF',.45,-.25],['FW',-.6,.05],['FW',0,.12],['FW',.6,.05]]},
 '3-5-2':{d:'Dominio del centro',f:[['GK',0,-.95],['DF',-.48,-.62],['DF',0,-.7],['DF',.48,-.62],['MF',-.8,-.15],['MF',-.4,-.28],['MF',0,-.4],['MF',.4,-.28],['MF',.8,-.15],['FW',-.24,.08],['FW',.24,.08]]},
 '5-3-2':{d:'Cerrojo atrás',f:[['GK',0,-.95],['DF',-.82,-.5],['DF',-.42,-.66],['DF',0,-.74],['DF',.42,-.66],['DF',.82,-.5],['MF',-.45,-.22],['MF',0,-.32],['MF',.45,-.22],['FW',-.24,.06],['FW',.24,.06]]},
};
const F4=[['GK',0,-.95],['DF',0,-.55],['MF',-.5,-.15],['FW',.4,.05]],F3=[['GK',0,-.93],['DF',-.35,-.45],['FW',.3,.02]],F1=[['FW',0,-.2]];
const ITEMS={
 agua:{n:'Botella de agua',d:'+50 PF a todo el equipo',c:60,use:'pf',v:50},
 bocata:{n:'Bocata de calamares',d:'+30 PT a todo el equipo',c:110,use:'pt',v:30},
 caldo:{n:'Cocido de Reme',d:'Todos los PF y PT del equipo',c:320,use:'all',v:999},
 botas1:{n:'Botas de segunda mano',d:'Tiro +7',c:220,eq:[7,0,0,0,0,0]},puls1:{n:'Pulsera de hilo',d:'Regate +7',c:220,eq:[0,7,0,0,0,0]},
 esp1:{n:'Espinilleras de cartón',d:'Defensa +7',c:220,eq:[0,0,7,0,0,0]},gua1:{n:'Guantes de fregar',d:'Parada +8',c:240,eq:[0,0,0,8,0,0]},
 botas2:{n:'Botas de tacos altos',d:'Tiro +14 · Físico +4',c:560,eq:[14,0,0,0,0,4],ch:2},puls2:{n:'Cinta de correr',d:'Regate +14 · Vel. +4',c:560,eq:[0,14,0,0,4,0],ch:2},
 esp2:{n:'Espinilleras de carbono',d:'Defensa +15',c:580,eq:[0,0,15,0,0,0],ch:2},gua2:{n:'Guantes de portero de verdad',d:'Parada +16',c:620,eq:[0,0,0,16,0,0],ch:2},
 botas3:{n:'Botas del escaparate',d:'Tiro +20 · Vel. +8',c:1200,eq:[20,0,0,0,8,0],ch:3},gua3:{n:'Guantes de piel vieja',d:'Parada +24',c:1250,eq:[0,0,0,24,0,0],ch:3},
 m_ancla:{n:'Vídeo: Ancla a Fondo',d:'Enseña la técnica (Marea)',c:380,man:'ancla',ch:1},m_verja:{n:'Vídeo: Verja al Rojo',d:'Enseña la técnica (Brasa)',c:460,man:'verja',ch:1},
 m_cierzo:{n:'Vídeo: Danza del Cierzo',d:'Enseña la técnica (Viento)',c:560,man:'cierzo',ch:2},m_bombo:{n:'Vídeo: Golpe de Bombo',d:'Enseña la técnica (Piedra)',c:760,man:'bombo',ch:2},m_aros:{n:'Vídeo: Triple Mortal',d:'Enseña la técnica (Brasa)',c:900,man:'aros',ch:3},
};
// ---------- textos en japonés: nombres de técnica y transcripción de nombres propios ----------
const TECJ={faro:'最後の灯',eclipse:'皆既日食',corona:'皇帝戴冠',metro:'終電',toro:'鋼の闘牛',sol:'真昼の太陽',mil:'千回の素振り',caldera:'灼熱火口',resaca:'引き潮',grulla:'折り鶴',canto:'転石',enjambre:'黄金の群れ',aros:'三連火輪',yunque:'金床打ち',marcha:'凱旋行進',niebla:'迷い霧',cero:'絶対静寂',siete:'七つの潮',gaviota:'二段羽ばたき',charco:'水鏡',chispas:'火花走り',cantera:'石柱跳び',jaque:'桂馬跳び',cierzo:'北風の舞',animas:'彼岸渡り',pausa:'無音の笛',telon:'早変わり',calculo:'最適経路',puerta:'開かずの門',cable:'裸電線',gigantes:'風車の巨人',legion:'最後の軍団',columnas:'英雄の双柱',ancla:'大錨',organo:'玄武の壁',remolino:'つむじ風',verja:'灼熱格子',panal:'蜂の巣封じ',bombo:'大太鼓',punto:'静止点',persiana:'本日休業',gato:'七つの命',dique:'鉄の水門',campana:'霧の鐘',burbuja:'潮の泡',fuelle:'熱風ふいご',red:'光の網',umbral:'境界線'};
const BIGJ={'¡GOOOL!':'ゴール！','Descanso':'ハーフタイム','¡Gol de oro!':'ゴールデンゴール','¡Marea Alta!':'満潮！'},CAPJ=['序章','第一章','第二章','第三章','第四章','第五章','第六章','第七章'];
const kana=(()=>{const V={a:0,e:1,i:2,o:3,u:4},T={'':'アエイオウ',b:'バベビボブ',v:'バベビボブ',c:'カセシコク',k:'カケキコク',q:'カケキコク',d:['ダ','デ','ディ','ド','ドゥ'],f:['ファ','フェ','フィ','フォ','フ'],g:'ガヘヒゴグ',j:'ハヘヒホフ',l:'ラレリロル',r:'ラレリロル',m:'マメミモム',n:'ナネニノヌ',p:'パペピポプ',s:'サセシソス',z:'サセシソス',x:'サセシソス',t:['タ','テ','ティ','ト','トゥ'],y:['ヤ','イェ','イ','ヨ','ユ'],ch:['チャ','チェ','チ','チョ','チュ'],ll:['ジャ','ジェ','ジ','ジョ','ジュ'],'ñ':['ニャ','ニェ','ニ','ニョ','ニュ']},F={n:'ン',m:'ム',s:'ス',z:'ス',x:'クス',l:'ル',r:'ル',d:'ド',t:'ト',b:'ブ',v:'ブ',c:'ク',k:'ク',g:'グ',p:'プ',f:'フ',j:'フ',y:'イ',q:'ク'},M={Bruno:'ブルーノ','Álex':'アレックス','Vega':'ベガ','Hugo':'ウゴ','Gael':'ガエル'};
 return s0=>{if(M[s0])return M[s0];const s=s0.toLowerCase().replace(/ñ/g,'\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\u0001/g,'ñ').replace(/rr/g,'r').replace(/gu(?=[ei])/g,'G').replace(/qu(?=[ei])/g,'k').replace(/h(?!)/g,'');let o='',i=0;while(i<s.length){let c=s[i];if(c===' '){o+='・';i++;continue}if(c==='h'){i++;continue}if(c in V){o+=T[''][V[c]];i++;continue}let k=c,l=1;if((c==='c'&&s[i+1]==='h')||(c==='l'&&s[i+1]==='l')){k=c+s[i+1];l=2}const v=s[i+l];if(c==='G'&&v in V){o+='ガゲギゴグ'[V[v]];i+=2;continue}if(v in V&&T[k]){o+=T[k][V[v]];i+=l+1;continue}o+=(c==='m'&&/[pb]/.test(s[i+1]||''))?'ン':F[c]||'';i+=l}return M[s0]=o}})();
