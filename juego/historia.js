"use strict";
/* Guion. CONTIENE LA HISTORIA. Línea: [quién, texto, cara (0 normal, 2 alegría, 3 seria), gesto].
   {op:[{t,r,rel,fl}]} elección · {si:'marca',L,no} según lo decidido · fx: efectos al terminar el paso */
const CAP=[
{t:'Minuto 88',n:'Prólogo',pasos:[{k:'prologo'}]},
{t:'Ocho',n:'Capítulo 1',pasos:[
 {k:'esc',l:0,h:'dia',at:'entreno',L:[
  ['','Las Candelas, sur de Madrid. Quince años después. Martes, siete y diez de la tarde.'],
  ['nico','Siete y diez. Dijiste a menos cuarto.',0,'brazos'],
  ['alex','Dije «sobre menos cuarto».'],
  ['nico','Lo tengo apuntado, Álex.'],
  ['bruno','Déjale, que viene de repartir. ¿Ha sobrado algo?',2],
  ['alex','Medio kebab. El cliente no abrió.'],
  ['bruno','Pobre hombre. Trae, que le guardo luto.',2],
  ['dani','Yo he puesto los conos. Si están mal los cambio. Perdón.'],
  ['nico','Están bien, Dani. Lo que está mal es la cuenta. Somos ocho.',3],
  ['alex','El domingo éramos once.'],
  ['nico','Rubén se ha ido a Alemania. Marta tiene turno partido. Y el Pelos se casa.'],
  ['bruno','¿El Pelos? ¿Con quién?'],
  ['nico','Con una persona, Bruno, yo qué sé. Escuchad esto.',3],
  ['nico','«La Fundación Ícaro ha presentado una oferta por el terreno. Si el C. D. Candil no inscribe once jugadores y disputa su partido este domingo, perderá la concesión».',3],
  ['sira','O sea, que nos echan. Por carta. Ni la cara han dado.',3,'puno'],
  ['tino','Los echan a ustedes el domingo. Hoy es martes. Recojan los conos, que se va el sol.'],
  ['alex','Tino, hay un foco. Con ese vemos de sobra.'],
  ['tino','El foco no es para eso.',3],
  ['alex','¿Y para qué es?'],
  ['tino','Para que esté encendido.'],
  {op:[{t:'«Traigo a tres antes del domingo. Prometido»',r:[['alex','Traigo a tres antes del domingo. Prometido.',2],['nico','Prometido. Vale.'],['nico','Lo apunto.',2]],rel:{nico:2},fl:'promesa'},
       {t:'«No sé si llegamos. Pero voy a intentarlo»',r:[['alex','No sé si llegamos. Pero lo voy a intentar.'],['nico','Esa es la primera frase sensata que te oigo en trece años.',2]],rel:{nico:3},fl:'sincero'}]},
  ['lia','Yo ya he hecho la lista. Una que cobra por jugar, uno que no quiere jugar y uno que solo juega sentado. De nada.',2]],
  fx:{msg:['nico1','lia1'],con:40}},
 {k:'varios',l:0,h:'dia',obj:'Busca a tres jugadores: la jaula, la panadería y el parque',de:[
  {id:'vega',at:'orilla',who:'vega',L:[
   ['vega','Si vienes a mirar, son dos euros. Si vienes a jugar, cinco.',3,'brazos'],
   ['alex','¿Y si vengo a ficharte?'],
   ['vega','Entonces vienes a hacerme perder el tiempo, que es más caro.'],
   ['alex','A tres goles. Si gano, juegas el domingo con el Candil.'],
   ['vega','¿Y si gano yo?'],['alex','Te quedas mi bici.'],
   ['vega','Esa bici está fatal.',2],['vega','Saca tú.']],bat:{g:'jaula',goal:'tres',lv:1},
   win:[['vega','…'],['vega','Vale. Has tenido suerte dos veces y lo otro era fútbol.',3],['alex','¿Vienes?'],
    ['vega','Un partido. Si me aburro, me voy en el descanso.'],['vega','Y no he venido a hacer amigos. Que quede claro.',3,'brazos'],['alex','Clarísimo.',2]],fx:{join:'vega',msg:['vega1']}},
  {id:'hugo',at:'pan',who:'hugo',L:[
   ['hugo','Queda una barra. Está un poco tostada.'],['alex','No vengo a por pan.'],['hugo','Entonces no te puedo ayudar.'],
   ['alex','Me han dicho que jugabas en una academia. De las buenas.'],['hugo','Me han dicho.',3],
   {op:[{t:'Preguntarle por qué lo dejó',r:[['alex','¿Por qué lo dejaste?'],['hugo','No me dejan contarlo.',3],['alex','¿Quién no te…?'],['hugo','La barra está a uno veinte.']],rel:{hugo:-1},fl:'hugoPregunta'},
        {t:'Comprar el pan y no preguntar',r:[['alex','Ponme la barra tostada, anda.'],['hugo','Es la que más me gusta a mí.',2],['hugo','No has preguntado.'],['alex','No.'],['hugo','Todo el mundo pregunta.']],rel:{hugo:3},fl:'hugoPan'}]},
   ['hugo','Un duelo ahí detrás. Si me marcas, voy. Yo no regalo nada, ni la barra.']],bat:{solo:'hugo',lv:1},
   win:[['hugo','Bien. Has esperado a que me moviera yo.'],['hugo','Entreno a las siete. A las cuatro estoy amasando.'],['alex','¿De la tarde?'],['hugo','No.']],fx:{join:'hugo'}},
  {id:'leo',at:'parque',who:'leo',L:[
   ['leo','Blancas juegan y ganan en dos. Tres euros si lo ves, cinco si no.'],['alex','Yo solo sé mover el caballo.'],['leo','Es la única pieza que entiende el fútbol.'],
   ['leo','Te cambio la apuesta. Tres jugadas. Me dices a quién se la das. Dos aciertos y te escucho.'],['alex','¿Sin tablero?'],['leo','Lo tengo aquí dibujado. No te acerques tanto, que me tapas la luz.']],bat:{tactica:1},
   win:[['leo','Ves el hueco antes que el jugador. Eso no se enseña.'],['leo','Dos condiciones: el balón, siempre al pie. Y no entreno de noche.'],['alex','¿Por qué de noche no?'],['leo','Porque son dos condiciones, no tres.',3]],fx:{join:'leo'}}]},
 {k:'habla',l:0,h:'tarde',at:'bar',who:'reme',obj:'Reme os espera en la terraza de La Ronda',L:[
  ['','Primera cena de once. Nadie lo llama así.'],
  ['reme','Hay cocido, hay más cocido y luego hay lo que sobre del cocido.',2],
  ['tomas','Yo quiero de lo segundo.',2],
  ['bruno','¿Sabéis por qué el portero nunca paga? Porque siempre va con guantes de seda.'],
  ['sira','Eso no tiene sentido.',3],['bruno','Porque es de noche. De día es graciosísimo.',2],
  ['vega','¿Siempre es así?'],['nico','Los martes es peor.'],
  ['hugo','He traído pan.'],['tomas','Hugo, eres oficialmente mi mejor amigo.',2],
  ['leo','Me voy ya. Buenas noches.'],['candela','¡Si no se ha puesto ni el sol!',2],['leo','Por eso.'],
  ['dani','Leo, espera, que yo voy hacia allí. ¿Te importa? Si te importa voy por otro lado.'],['leo','Son doscientos doce pasos. Puedes venir.'],
  ['bruno','Y yo me piro, que mañana madrugo.'],['nico','Mañana es miércoles. ¿Tú en qué trabajas?'],['bruno','En tener sueño.',2],
  ['nico','Álex. ¿Te acuerdas de la lista?'],['alex','¿Qué lista?'],
  ['nico','La del poste. «Cosas que haremos cuando lleguemos». La uno era jugar en un campo con césped.'],
  {op:[{t:'«La dos era que los dos»',r:[['alex','La dos era que los dos. O los dos o ninguno.'],['nico','Pensaba que se te había olvidado.',2]],rel:{nico:4},fl:'poste'},
       {t:'«Teníamos ocho años, Nico»',r:[['alex','Teníamos ocho años, Nico.'],['nico','Ya. Claro.'],['nico','Era una lista muy larga.']],rel:{nico:-2},fl:'posteNo'}]},
  ['reme','El domingo quiero veros correr. Sentados ya os tengo muy vistos.',2]],
  fx:{msg:['mama1','grupo1'],nota:'Hay una marca más clara en la pared de La Ronda, donde falta una foto.'}},
 {k:'once',l:0,h:'dia',rv:0,suelo:1,obj:'¡Domingo! Al campo: el Mercado Sur os espera',pre:[
  ['rocio','¿Vosotros sois el Candil? Pensaba que erais más.',2],['nico','Somos once. Los hemos contado dos veces.'],
  ['rocio','Nosotros venimos del turno. Llevamos desde las cuatro cargando sandías. Así que perdonad si os levantamos sin querer.',2],['hugo','Yo también estoy desde las cuatro.'],['rocio','Uy. Este me cae bien.',2]],
  mid:[['nico','Nos están ganando los choques. Todos.',3],['leo','Porque chocáis. Tocadla antes. Ellos van tres segundos tarde.'],
   ['tino','El balón pesa menos que ellos.'],['alex','¿No decías que no entendías de fútbol, Tino?'],['tino','Entiendo de sandías.'],
   ['','Se enciende el foco. Es la una de la tarde. Nadie ha tocado nada.'],['alex','¿Lo… lo veis? Está encendido. Y no quema.',3],['dani','Álex. Lo estás haciendo tú.'],['','A Tino se le cae la escoba.']],teach:['alex','faro'],
  post:[['rocio','Buen partido. Si os cansáis de esto, en el mercado hace falta gente.',2],['sira','¡Que no nos echan! ¡Que no nos echan!',2,'puno'],
   ['candela','¿Y lo de Álex? ¿Vamos a hacer como que no? ¡Que se ha encendido un FOCO!',3],['vega','En las academias lo llaman energía de alto rendimiento. Cuesta un dineral. A ti te ha salido gratis y en chándal.',3],
   ['vega','El domingo que viene también vengo. Por curiosidad.'],['','Al otro lado de la valla hay un coche negro. Un hombre juega con un mechero. No lo enciende.'],
   ['','Cuando salís del vestuario, el coche ya no está. En tu taquilla hay un sobre: «Para el hijo de Mateo Lucero».']],
  fx:{con:120,nota:'Un hombre en un coche negro vio el partido con el Mercado Sur.'}},
 {k:'esc',l:0,h:'noche',at:'caseta',L:[
  ['','Once y media de la noche. En el vestuario todavía hay una tele que lee cintas.'],
  ['nico','Una cinta de vídeo. ¿Quién manda una cinta de vídeo?'],['alex','Alguien que no quiere que se copie.'],
  ['','Nieve. Un vestuario. Un hombre joven con el diez a la espalda. Tarda un segundo en mirar a cámara.'],['alex','Es mi padre.',3],
  ['nico','Tu padre entrenaba alevines, Álex. Eso es… eso es la final. La del Eclipse.',3],
  ['','«Si algún día mi hijo llega a jugar como nosotros…»'],['','«…paradlo».'],['','La imagen se corta.'],
  ['nico','…'],['nico','Igual no hemos oído bien.'],['alex','Lo hemos oído los dos.',3],
  {op:[{t:'«No se lo cuentes a nadie»',r:[['alex','No se lo cuentes a nadie.'],['nico','Vale. A nadie.'],['nico','Pero esto no lo apunto. Esto me lo tienes que recordar tú.']],rel:{nico:1},fl:'secreto'},
       {t:'«Mañana se lo decimos al equipo»',r:[['alex','Mañana se lo decimos al equipo.'],['nico','¿A Vega también? Lleva cinco días.'],['alex','Lleva cinco días. Está en el equipo.']],rel:{vega:2,lia:2},fl:'contado'}]}],fx:{nota:'La cinta: papá con el 10 de la Generación del Eclipse. «Si algún día mi hijo llega a jugar como nosotros, paradlo…»',fin:1}}]},
{t:'Cinta dañada',n:'Capítulo 2',pasos:[
 {k:'habla',l:0,h:'dia',at:'plaza',who:'lia',obj:'Lía quiere hablar contigo en la plaza',L:[
  {si:'contado',L:[['lia','He dormido tres horas y tengo catorce preguntas.',2]],no:[['lia','Nico no sabe mentir. Le he preguntado qué tal el finde y me ha dicho «ninguna cinta».',2]]},
  ['lia','Final internacional. Dos a dos, minuto ochenta y ocho. Eclipse total. Se corta la señal dos minutos y catorce segundos.'],
  ['lia','Setenta y una mil personas en el estadio y no encuentro ni a una que me cuente lo mismo.',3],
  ['alex','¿Y qué dicen?'],['lia','Que no se acuerdan bien. Todos con las mismas palabras.'],
  ['lia','Tres sitios. El que arregla teles. El bar. Y el mirador, desde donde se ve El Meridiano. Tú preguntas, yo apunto.']]},
 {k:'varios',l:0,h:'dia',obj:'Investiga: el taller de teles, La Ronda y el mirador',de:[
  {id:'tele',at:'tele',who:'evaristo',L:[
   ['evaristo','Teles de tubo, vídeos, radios. Teléfonos no, que no tienen alma.'],['alex','¿Puede arreglar esta cinta? Se corta.'],['','La coge con las dos manos, como si quemara.'],
   ['evaristo','¿De dónde la has sacado?',3],['alex','Me la dejaron.'],['evaristo','Está dañada. No tiene arreglo.'],['lia','Ni la ha puesto.'],
   ['evaristo','Señorita, cuarenta años. Hay cosas que se estropean solas. Y hay cosas que es mejor.',3],['','Os la devuelve. Le tiemblan las manos. En la pared hay un pase de prensa viejo, vuelto del revés.']],fx:{nota:'Evaristo dice que la cinta no tiene arreglo sin haberla puesto. Tiene un pase de prensa del revés.'}},
  {id:'bar',at:'bar',who:'reme',L:[
   ['alex','Reme, ¿qué foto había ahí?'],['reme','Un paisaje.'],['lia','La marca tiene forma de foto de equipo. Once arriba y abajo.'],['reme','Un paisaje con gente.',3],
   ['lia','¿Le suena el apellido Salgado?'],['','En la barra, a un hombre se le cae el vaso. Nadie se agacha a recogerlo.'],
   ['reme','En esta casa se habla de todo menos de eso. Y tú, Álex, dale un beso a tu madre.',3]],fx:{nota:'Al decir «Salgado» en La Ronda, todo el bar se calló.'}},
  {id:'alto',at:'alto',who:'leo',L:[
   ['leo','El Meridiano. Lleva quince años cerrado y siguen pagando la luz de la entrada.'],['alex','¿Cómo sabes eso?'],['leo','Me gusta saber cosas que no cambian de sitio.'],
   ['leo','El capitán se llamaba Martín Salgado. Seis años de cárcel. Agresión, dijo el juez. A la salida nadie lo vio más.',3],['alex','¿Y a quién…?'],['leo','A tu padre, Álex. Pone que a tu padre.',3],
   {op:[{t:'Callarse y mirar el estadio',r:[['','Os quedáis un rato. Leo no mira el estadio. Mira hacia donde sabe que está.'],['leo','No hace falta que digas nada. A mí me va bien así.']],rel:{leo:3}},
        {t:'«¿Y por qué nadie me lo dijo?»',r:[['alex','¿Por qué nadie me lo dijo?'],['leo','Igual te lo están diciendo todos y no estás escuchando cómo.']],rel:{leo:1}}]}],fx:{nota:'Martín Salgado, el capitán, fue a la cárcel por agredir a tu padre durante la final.'}}]},
 {k:'habla',l:0,h:'tarde',at:'barrio',who:'carmen',obj:'Tu madre sale para el turno de noche',L:[
  ['carmen','Tienes lentejas. No son una sugerencia.',2],['alex','¿Entras ahora?'],['carmen','Hasta las ocho. Hoy me toca la 214.'],['alex','Siempre te toca la 214.'],['carmen','Es que en la 214 no se queja nadie.'],
  {op:[{t:'Preguntarle por papá',r:[['alex','Mamá. ¿Papá jugó en El Meridiano?'],['carmen','…',3],['carmen','¿Quién te ha dicho eso?',3],['alex','Él.'],['','Tarda mucho en abrocharse el abrigo.'],['carmen','Pregúntamelo cuando no tenga que irme a trabajar. Por favor.']],rel:{carmen:1},fl:'mamaPregunta'},
       {t:'Dejarla ir a trabajar',r:[['alex','Nada. Que tengas buena noche.'],['carmen','Tienes la misma cara que tu padre cuando decía «nada».'],['carmen','Come algo.',2]],rel:{carmen:3},fl:'mamaCalla'}]}],fx:{msg:['chema1']}},
 {k:'once',l:0,h:'tarde',rv:1,suelo:1,obj:'Los veteranos de La Ronda os retan en El Candil',pre:[
  ['chema','Sumamos seiscientos doce años. No nos hagáis correr, que tenemos memoria.',2],['bruno','¿Y si perdéis os enfadáis?'],['chema','Si perdemos os contamos una cosa. Si ganamos, os la calláis.',3],['vega','Son señores mayores. Esto dura diez minutos.'],['leo','Van a mirar lo que hacéis en cada duelo. No lo repitáis.']],
  mid:[['vega','Me han hecho un caño. Ese señor tiene bastón.',3],['chema','El bastón es para el que se tropieza.',2],['nico','Siempre salimos igual. Lo saben antes que nosotros.'],['alex','Pues cambiamos.']],
  post:[['chema','Tu padre venía aquí. Antes de ser quien fue y después de dejar de serlo.'],['alex','¿Era bueno?'],['chema','Era el mejor. Y el otro también.'],['lia','¿Qué otro?'],['chema','El capitán. No sabías dónde acababa uno y empezaba el otro. Como hermanos.',3],
   ['alex','Pero le pegó.'],['chema','Eso salió en la tele.',3],['','Mira un momento hacia el foco. Tino está barriendo la grada. No levanta la cabeza.'],['chema','Ale. Que pagan los que ganan.',2]],fx:{con:150,nota:'Chema: papá y el capitán eran como hermanos. «Eso salió en la tele».'}},
 {k:'habla',l:0,h:'noche',at:'entreno',who:'adrian',obj:'Hay alguien jugando solo en El Candil',L:[
  ['','La una de la madrugada. Un chico juega solo bajo el foco. No falla ninguna.'],['alex','Está cerrado.'],['adrian','La valla no.'],['alex','No eres de aquí.'],['adrian','¿Se nota?'],['alex','Llevas las botas limpias.'],
  ['adrian','¿Por qué hay un solo foco?'],['alex','Porque los otros están rotos.'],['adrian','Desde mi ventana parece una estrella que no se mueve. Quería ver qué era.'],['alex','Pues es una bombilla.'],['adrian','Ya lo veo.'],['adrian','Un gol. ¿Tienes tiempo?',3]],bat:{solo:'adrian',lv:4,libre:1},
  win:[['adrian','…',3],{si:'ganaNoche',L:[['adrian','Me has pasado.',3],['alex','Suerte.'],['adrian','No. Yo sé cómo es la suerte. Eso ha sido otra cosa.']],no:[['alex','¿Quién eres?',3],['adrian','Has hecho tres cosas mal y una que no entiendo. Llevo un rato pensando en esa.']]},
   ['adrian','¿Siempre os reís tanto cuando jugáis? Os he visto por la tarde.'],['alex','Cuando perdemos, menos.'],['adrian','Nosotros no perdemos.'],['adrian','Tampoco nos reímos.'],['','Se va sin decir su nombre. Ha dejado el balón justo en el punto de penalti.']],fx:{msg:['desc1']}},
 {k:'habla',l:0,h:'noche',at:'muelle',who:'bruno',obj:'Bruno se ha dormido en la parada del autobús',L:[
  ['','Bruno duerme sentado, con un chaleco reflectante y las manos llenas de cortes.'],['alex','Bruno.'],['bruno','¡Mía!',3],['bruno','Ah. Eres tú. ¿Sabes cuál es el colmo de un portero?'],['alex','¿Qué son esas manos?'],['bruno','El colmo es que… no me acuerdo.'],
  ['amara','Es que descarga camiones conmigo. De once a cinco. Desde marzo.'],['bruno','Amara, tía.',3],['amara','Se iba a enterar. Tienes la cara como un colador.'],
  ['bruno','Mi padre se cayó del andamio en febrero. La baja no da. Mis hermanos comen como limas. Ya está. No es una película.',3],
  {op:[{t:'«¿Por qué no lo dijiste?»',r:[['alex','¿Por qué no lo dijiste?'],['bruno','Porque pondríais esa cara. Esa. La que estás poniendo.']],rel:{bruno:2}},
       {t:'«El colmo de un portero es que le metan un gol dormido»',r:[['alex','El colmo de un portero es que le metan un gol dormido.'],['bruno','Es malísimo.',2],['bruno','Es malísimo, tío. Gracias.',2]],rel:{bruno:4}}]},
  ['amara','Falta gente para el turno. Si nos ganáis en el muelle, el encargado le cambia el horario. Y yo me apunto a lo vuestro, que me aburro.',2]],bat:{g:'noche',goal:'crono',lv:4},
  win:[['amara','Hecho. Lunes, miércoles y viernes. Los domingos, libre.',2],['bruno','No se lo contéis a los demás. Es que luego no se ríen.'],['amara','Yo me río poco, así que por mí bien.']],fx:{join:'amara',rel:{bruno:2}}},
 {k:'esc',l:0,h:'dia',at:'viaje',L:[
  ['sira','¡Arranca! ¡Os dije que arrancaba! Era un cable pelado. Siempre es un cable pelado.',2,'puno'],['nico','Es un autobús de hace treinta años con un nombre pintado a mano.'],['tomas','«La Golondrina». A mí me gusta. ¿Tiene nevera?',2],
  ['nico','Ganar a dos equipos del barrio nos mete en la copa. Primera ronda: Acero Capital. En el centro.'],['candela','¿Los de los vídeos? ¿Los que juegan en las azoteas? ¡Me muero!',2],['vega','No te mueras. Corre.'],
  ['sira','Y si el bus aguanta hasta el centro, aguanta hasta donde queráis. Toledo. Cádiz. Lo que sea.',2]],fx:{fl:'bus',msg:['nico2'],viaja:8}},
 {k:'once',l:8,h:'noche',rv:2,obj:'Centro de Madrid: Acero Capital os espera en su estadio',pre:[
  ['izan','¿Vosotros sois los del foco? Mi abuela vive en Las Candelas. Dice que es lo primero que ve al levantarse.',2],['alex','Dale recuerdos.'],['izan','Se los doy después. Hoy os vamos a ahogar un rato.',2,'brazos'],['leo','Presionan los tres de arriba. Detrás no hay nadie. Un pase largo y se acabó.']],
  mid:[['nico','No puedo ni darme la vuelta.',3],['vega','Pues no te la des. Tírala arriba y ya corro yo.'],['nico','Yo no juego a tirarla.'],['vega','Ya. Se nota.',3],['nico','…'],
   {op:[{t:'Dar la razón a Vega',r:[['alex','Vega tiene razón. Hoy, larga.'],['nico','Vale. Hoy, larga.']],rel:{vega:2,nico:-1}},{t:'«Nico, tú la paras; Vega, tú sales»',r:[['alex','Nico la para, Vega sale. Hacen falta las dos cosas.'],['nico','Eso sí lo sé hacer.',2]],rel:{nico:2,vega:1}}]}],
  post:[['izan','Brutal. No corríamos así desde que nos perseguía el de seguridad.',2],['izan','Oye. El de la gabardina ha preguntado por ti. Yo no me fiaría de alguien que sonríe sin que haya chiste.',3],
   ['samuel','Samuel Varela. Director deportivo de la Fundación Ícaro. Jugué con tu padre.'],['','Tiene un mechero en la mano. Lo abre y lo cierra. No lo enciende.'],['alex','¿Usted me dejó la cinta?'],['samuel','¿Qué cinta?',2],
   ['samuel','El sábado abrimos el campus. Venid todos. Césped de verdad, comida de verdad. Nadie os va a pedir nada.'],['nico','Césped de verdad. Álex.',2],['hugo','Yo ese día trabajo.',3],['vega','¿A qué hora?',3]],fx:{con:200,msg:['desc2'],nota:'Samuel Varela jugó con papá. Nos invita al campus de Ícaro. Hugo no quiere ir.',fin:1}}]},
{t:'La casa blanca',n:'Capítulo 3',pasos:[
 {k:'esc',l:6,h:'dia',at:'plaza',L:[
  ['','Campus de la Fundación Ícaro. No hay ni un papel en el suelo. Tampoco hay papeleras.'],['tomas','Huele a hotel.'],
  ['victor','Bienvenidos. Soy Víctor Salvatierra. Mi madre fregaba el portal de un edificio como este. Hoy hay ochocientos chavales que comen, estudian y juegan aquí sin pagar un euro.'],
  ['victor','Dicen que el talento es un regalo. A mí siempre me ha parecido un reparto pésimo.',2],['bruno','Yo pedí ser alto.'],['victor','Eso también estamos mirándolo.',2],
  ['samuel','Os enseño esto. Hugo. Me alegro de verte.'],['hugo','He cambiado el turno. Por ellos.',3],
  ['adrian','…'],['alex','Eres tú. El del foco.'],['adrian','No sé de qué me hablas.',3],['victor','Adrián Montenegro. Setenta y cuatro partidos oficiales. Setenta y cuatro victorias.'],
  ['alex','Tenías las botas limpias.'],['adrian','…'],['samuel','Dad una vuelta. Sin prisa.']],fx:{msg:['grupo2']}},
 {k:'varios',l:6,h:'dia',obj:'Recorre el campus: Vega, Nico, Dani y Hugo andan por ahí',de:[
  {id:'vega',at:'tienda',who:'vega',L:[
   ['vega','No me sigas.'],['alex','Estabas hablando con Varela.'],['vega','Me ofrecen contrato. Dos años. Residencia, sueldo y fisio.',3],['vega','¿Sabes lo que vale un fisio?'],
   {op:[{t:'«Si es lo que quieres, cógelo»',r:[['alex','Si es lo que quieres, cógelo.'],['vega','…'],['vega','Eres el primero que no me dice que me quede.'],['vega','Qué rabia das.',3]],rel:{vega:5},fl:'vegaLibre'},
        {t:'«Te necesitamos»',r:[['alex','Te necesitamos.'],['vega','Ya. Y yo necesito llegar. Alguien va a tener que ceder.',3]],rel:{vega:1},fl:'vegaNec'}]},['vega','No he firmado. Todavía.']]},
  {id:'dani',at:'banco2',who:'dani',L:[
   ['dani','Me han puesto unos cables. Para medir el potencial. Perdón, no sabía que era solo para los buenos.'],['alex','¿Y qué ha salido?'],['dani','Cero. Cero coma cero. El señor ha dicho que nunca había visto un cero.',2],['dani','Me ha hecho ilusión ser el primero en algo.'],
   ['','Te acercas a mirar la pantalla. La aguja sube, da la vuelta entera y salta el cristal.'],['dani','¡Perdón! ¡Lo pago!',3],['alex','Dani, ni la has tocado.']],fx:{rel:{dani:3},nota:'El medidor de Ícaro le dio cero a Dani. Reventó cuando me acerqué yo.'}},
  {id:'nico',at:'alto',who:'nico',L:[
   ['nico','Tienen césped de verdad.'],['alex','La uno de la lista.'],['nico','Sí.'],['alex','¿Qué te pasa?'],['nico','Nada. He pasado por la sala de análisis. Estaban con nuestros nombres en la pared.'],['alex','¿Y qué ponía?'],['nico','De ti, muchísimo.',2],['alex','¿Y de ti?'],
   ['nico','No me ha dado tiempo a leerlo.'],{op:[{t:'Insistir',r:[['alex','Nico.'],['nico','Que no me ha dado tiempo, Álex.',3]],rel:{nico:1},fl:'nicoInsiste'},{t:'Pasarle el balón y pisar el césped',r:[['','Os descalzáis. Dais ochenta y tres toques sin que caiga.'],['nico','Ochenta y tres. Lo apunto.',2]],rel:{nico:4},fl:'nicoCesped'}]}]},
  {id:'hugo',at:'orilla',who:'hugo',L:[
   ['saldana','Mira quién ha vuelto. ¿Sigues amasando?',2],['hugo','…',3],['saldana','Tres años formándote. Y a la primera que se te exige, a llorar a un despacho.'],['lia','¿Qué despacho?'],['saldana','Que te lo cuente él. Ah, no. Que no puede.',2],
   ['hugo','Había un chico de quince años. Se llamaba Marcos. Yo era el mayor.',3],['hugo','Hasta ahí puedo.',3],['saldana','Seguridad. Acompañen a los visitantes.'],['alex','Nos acompañan jugando. O no nos acompañan.']],bat:{g:'seguridad',goal:'seco',lv:7},
   win:[['saldana','Disfrutad del sábado. El domingo os olvida todo el mundo.',3],['hugo','Firmé un papel. No me dejan contarlo.'],{op:[{t:'«Entonces no lo cuentes. Pero no lo cargues solo»',r:[['hugo','…'],['hugo','No sé hacerlo de otra forma.'],['hugo','Pero vale.',2]],rel:{hugo:5}},{t:'«Ese papel se puede romper»',r:[['lia','Se puede. Hay una abogada en el bar de Reme los jueves.',2],['hugo','Un jueves de estos.']],rel:{hugo:3,lia:1}}]}],fx:{rel:{hugo:1},nota:'Hugo denunció algo que pasó con un chico llamado Marcos. Firmó un papel para no contarlo.'}}]},
 {k:'habla',l:6,h:'tarde',at:'puerta2',who:'victor',obj:'Víctor Salvatierra quiere hablar contigo a solas',L:[
  ['victor','Tu campo cuesta once mil euros al año. A mí me cuesta eso la fruta.'],['alex','Entonces déjenoslo.'],['victor','Hagamos algo mejor. Jugad esta noche contra mi primer equipo. Si ganáis, os lo regalo. Ante notario.'],['alex','¿Y si perdemos?'],
  ['victor','También os lo regalo. Pero tú te quedas un curso con nosotros.',2],['alex','¿Por qué yo?'],['victor','Porque se te enciende un foco a la una de la tarde y no sabes cómo. Yo sí.',3],['victor','Piénsalo. Tu padre también tardó en contestar.'],
  ['alex','Hecho.',3],['victor','¿No lo consultas con tu equipo?'],
  {op:[{t:'Contárselo a todos antes del partido',r:[['alex','Se lo voy a contar ahora mismo.'],['victor','Honesto. Es una cualidad cara.'],['','Se lo cuentas. Nadie dice nada durante un rato.'],['nico','O sea, que te lo has jugado tú solo.',3],['alex','Sí.'],['nico','Por lo menos lo has dicho.'],['vega','Pues ganamos y ya está. Qué drama.',3]],rel:{nico:2,vega:1,leo:1},fl:'cuenta'},
       {t:'Callártelo hasta después',r:[['alex','Ya se lo diré.'],['victor','Claro. No hay que ponerles nerviosos.',2],['','Nico te ha visto salir del despacho. No pregunta. Lo apunta.']],rel:{nico:-3},fl:'oculta'}]}]},
 {k:'once',l:6,h:'noche',rv:3,obj:'El estadio de Ícaro. Setenta y cuatro victorias seguidas',pre:[
  ['adrian','El campo donde juegas. ¿Es verdad que lo cierran?'],['alex','Depende de esta noche.'],['adrian','Entonces lo siento.',3],['alex','¿Sabes qué? Creo que es verdad.'],['adrian','…'],['leo','No fallan. Y aprenden. Lo que os salga bien una vez no os saldrá dos.'],['bruno','Entonces lo mío va fenomenal, que no me sale ninguna.',2]],
  mid:[{si:'oculta',L:[['nico','«O te quedas un curso». Me lo ha dicho uno de recogepelotas, Álex. Uno de recogepelotas.',3],['alex','Os lo iba a decir.'],['nico','¿Cuándo? ¿En la mudanza?',3]],no:[['nico','Si perdemos te quedas aquí.',3],['alex','Si perdemos.'],['nico','No me has preguntado si a mí me parece bien.'],['alex','¿Te parece bien?'],['nico','No.'],['nico','Venga. A defender.',3]]},
   ['hugo','Nos falta uno en medio.'],['','El árbitro se ha acercado al banquillo. Se queda a dos pasos. Lleva toda la primera parte mirando el balón como quien mira una casa en la que ha vivido.'],
   ['gael','El cuarto árbitro puede acabar esto. Le he preguntado.'],['lia','Tú eres Gael Ibarra.',3],['gael','Era.'],['','Deja el silbato en el banquillo. Se quita la camiseta negra. Debajo lleva la vuestra.'],
   ['dani','Esa la perdí yo en marzo.'],['gael','No la perdiste. La colgaste mal.'],['gael','Llevo dos años viendo jugar. Hoy he tenido ganas.'],['bruno','No tengo ningún chiste para esto.',2]],entra:'gael',teach:['vega','caldera'],
  post:[['','Dos segundos antes del pitido, Álex levanta la mano y los once saben a dónde correr. Se va la luz de todo el campus. Del estadio, de las torres, de la autovía.'],['','Todo a oscuras. Menos vosotros.'],['','Cuando vuelve la luz, nadie grita. Hay gente en la grada llorando sin saber por qué.'],
   ['adrian','He perdido.',3],['adrian','He… perdido.'],['alex','¿Estás bien?'],['adrian','He oído a la gente. Al final. ¿Vosotros los oís siempre?'],['alex','Siempre.'],['adrian','Qué ruido.',2],
   ['nico','Mira qué césped nos has dejado, Álex.',2],['alex','¿Nico?'],['nico','Nada. Que hemos ganado.'],
   ['','En el palco, Víctor Salvatierra no se ha movido. Mira los relojes parados. Sonríe.'],['victor','Ahí está.',3],['samuel','…',3]],
  fx:{con:600,nota:'Ganamos a Ícaro. El Candil es nuestro. Se fue la luz en todo el campus.'}},
 {k:'esc',l:0,h:'noche',at:'entreno',negro:1,L:[
  ['','Hospital del Sur. Segunda planta. Tres y doce de la madrugada.'],['','Carmen cambia el suero de la 214. Le cuenta lo del partido, porque alguien tiene que contárselo a alguien.'],['carmen','…y a mi hijo se le ha quedado cara de tonto. Como a su padre.',2],['','Baja un poco la persiana. A lo lejos se ve un foco encendido.'],['','En la cama de la 214 hay una mano que lleva quince años sin moverse.'],['','Se mueve.']],fx:{msg:['desc3','grupo3'],fin:1}}]},
{t:'La carretera',n:'Ruta de España',pasos:[{k:'libre',obj:'Fin del primer arco. Recorre España en La Golondrina, ficha y busca secretos'}]}];
// mensajes del móvil
const MSG={nico1:['nico','Ocho nombres, tres huecos y cinco días. He hecho una tabla. Tiene colores.'],lia1:['lia','Vega: la jaula, abajo a la derecha del todo. Hugo: la panadería. Leo: las mesas del parque. No digas que vas de mi parte.'],
 vega1:['vega','Quién te ha dado mi número'],mama1:['carmen','He dejado croquetas. Son para compartir. Lo digo por Tomás.'],grupo1:['tomas','[Los del Candil] ¿Alguien se va a comer las croquetas de Álex?'],
 chema1:['chema','Soy Chema el del bar. Mi nieta me ha enseñado a mandar esto. Venid cuando baje el sol. Traed rodillas'],desc1:['?','Número desconocido: No le digas a nadie que he estado ahí. El foco. ¿Quién lo enciende?'],
 nico2:['nico','La Golondrina, plazas: tú y yo delante. Lo tengo apuntado.'],desc2:['?','Número oculto: Tu padre también dijo que sí.'],grupo2:['bruno','[Los del Candil] Hay un grifo que da agua con gas. REPITO. Un grifo que da agua con gas.'],
 grupo3:['dani','[Los del Candil] He ordenado las fotos de hoy por si alguien las quiere. En casi todas salgo cortado pero no pasa nada.'],desc3:['adrian','Un gol. Cuando quieras. Voy yo.'],
 ruta1:['nico','Primera ciudad fuera de Madrid. La tres de la lista era ver el mar. Ya queda menos.'],mar:['nico','La tres. Tachada.']};
// portadas de Radio Candil según lo que ha pasado
const NOTI=[[0,0,'Las Candelas','La Fundación Ícaro compra su tercer campo al sur de la vía. El Candil, el siguiente.'],[0,0,'Liga juvenil','Adrián Montenegro firma otro triplete. «He fallado dos», declara.'],[2,0,'Barrio','El Candil salva la concesión. Testigos hablan de un foco encendido a la una de la tarde.'],[2,3,'Rumor','Un portero de Cádiz jura que se apareció una luz en mitad del Estrecho y le paró un penalti.'],[3,0,'Copa','¿Quién es el diez de Las Candelas? Ícaro abre sus puertas el sábado.'],[3,2,'Galicia','Un equipo del norte entrena de noche y con velas. Nadie les ha oído hablar.'],[4,0,'Bombazo','Ícaro pierde por primera vez. Apagón en medio Madrid, sin explicación.'],[4,0,'Internacional','Iván Volkov, El Invierno, pregunta por «el equipo del foco».'],[4,0,'Leyenda','Un arqueólogo asegura haber hallado un campo de juego anterior a Roma. Once piedras. Once nombres borrados.']];
// ciudades de la ruta: saludo del capitán, reglas del lugar y despedida
const RUTAS={4:{h:['dia','tarde','noche'],in:[['dara','Aquí las espadas se hacen despacio y los goles también.',3,'brazos'],['alex','Venimos a jugar.'],['dara','Nadie ha entrado en el Alcázar por la puerta. Pero podéis llamar.',2]],out:[['dara','Habéis tirado desde lejos hasta aburrir la muralla. Mi maestro diría que es trampa.'],['dara','A mí me ha parecido precioso.',2]]},
 5:{h:['dia','tarde','dia'],in:[['olmo','Pisad por el camino. Lo blanco son flores y lo que zumba, compañeras.'],['tomas','¿Se puede comer algo de aquí?',2],['olmo','Mi legión se mueve como un enjambre. Si encontráis al que manda, avisadme, que me interesa.',2]],out:[['olmo','Por las bandas. Claro. Es por donde entra el oso.',2]]},
 6:{h:['tarde','noche','dia'],in:[['marlo','¿Oléis eso? Levante. En dos horas nadie sabrá dónde está el balón. Nosotros sí.',2],['nico','El mar. Álex. El mar.',2]],out:[['marlo','El que gana aquí, vuelve. Es una maldición o es el pescaíto, no lo tengo claro.',2]],msg:'mar'},
 7:{h:['dia','noche','tarde'],in:[['pia','¡Bienvenidos a la función! Regla uno: el balón no se tira, se presenta.',2,'mano'],['vega','Qué pereza de gente.',3],['pia','¡Ay, me encanta esta! ¿Está en venta?',2]],out:[['pia','Nos habéis cortado el baile justo cuando empezaba. Qué maleducados. ¡Otra!',2]]},
 8:{h:['dia','tarde','noche'],in:[['berta','Aquí se levanta piedra antes de desayunar. ¿Vosotros qué levantáis?',3],['bruno','Sospechas.',2],['berta','…'],['berta','Ja.',2]],out:[['berta','Me habéis cansado. Hacía años. Quedaos a cenar.',2]]},
 9:{h:['noche','noche','noche'],in:[['elia','No hagáis ruido. Todavía están pasando.'],['alex','¿Quiénes?'],['elia','Si no los ves, mejor.',3]],out:[['elia','Han venido a veros. No suelen quedarse hasta el final.'],['alex','¿Los de las velas?'],['elia','Los otros.',3],['elia','Hubo once que jugaron antes que nadie. Aquí los llamamos el Primer Once. No los busquéis.',3]]}};
// encargos: tipo bat (partidillo), busca (encontrar puntos), reparto (contrarreloj), compas (ritmo)
const ENC=[
 {id:'goyo',l:0,ch:1,t:'El halcón de la grúa',at:'alto',who:'goyo',d:'Goyo ha perdido de vista a un halcón. Mira desde tres azoteas… o desde donde se pueda.',L:[['goyo','Shhh. Hay un halcón peregrino en este barrio. Lo vi el lunes a las siete y cuatro.'],['goyo','Si me dices por dónde anda, te defiendo la banda un año entero.',2]],tipo:'busca',pts:['rincon','banco','tele'],txt:['Plumas. Muchas. Alguien ha desayunado paloma.','Una sombra cruza la fachada. Va hacia el sur.','¡Ahí! En el cartel del taller, mirándote como si le debieras dinero.'],win:[['goyo','¿En el cartel de las teles? Claro. Desde ahí ve el campo entero. Es un central.',2],['goyo','Como yo.']],fx:{join:'goyo'}},
 {id:'yago',l:0,ch:1,t:'Andén Tres',at:'banco',who:'yago',d:'Los músicos del metro solo hablan con quien aguanta el ritmo.',L:[['yago','Para, para. ¿Oyes eso? El de la obra lleva un tres por cuatro perfecto.',2],['yago','Un partido. Si nos seguís el compás, me voy con vosotros. Llevo la guitarra.']],tipo:'bat',bat:{g:'metro',goal:'tres',lv:2},win:[['yago','Habéis entrado a destiempo todo el rato. Me encanta. Eso es jazz.',2]],fx:{join:'yago'}},
 {id:'dani',l:0,ch:1,h:'noche',t:'Mil repeticiones',at:'entreno',who:'dani',d:'Dani se queda a chutar cuando os vais. Va por la cuatrocientas doce.',L:[['dani','¡Ay! Perdón. Ya me iba. Voy por la cuatrocientas doce.'],['alex','¿Cuatrocientas doce qué?'],['dani','Tiros. Hoy. Han entrado nueve.'],['alex','¿Y los otros?'],['dani','Esos son los que sirven.',2]],tipo:'compas',n:5,win:[['dani','¡Ha entrado! ¿Has visto? ¡Ha entrado sola!',2],['dani','Bueno. Quedan quinientas.']],fx:{teach:['dani','mil'],rel:{dani:5}}},
 {id:'reparto',l:0,ch:1,t:'Reparto exprés',at:'tienda',who:'tendera',rep:1,d:'Tres pedidos, un barrio y el reloj. Tu trabajo de verdad.',L:[['tendera','Tres pedidos calientes, Álex. Si llegan fríos los pagas tú.',2]],tipo:'reparto',pts:['alto','barrio','muelle'],s:75,win:[['tendera','¿Ya? Un día te va a parar la policía. Y vas andando.',2]],fx:{con:140}},
 {id:'cerro',l:0,ch:1,t:'Jubilados del Cerro',at:'rincon',who:'chema',d:'Los del centro de mayores juegan por el turno de la petanca.',L:[['chema','El que pierda recoge las bolas hasta Navidad. Sin técnicas de esas, que a Pura le da vértigo.',2]],tipo:'bat',bat:{g:'parque',goal:'seco',lv:3},win:[['chema','Hasta Navidad. Me cago en la… Toma, anda, que esto era para el ganador.',2]],fx:{item:'puls2',con:80}},
 {id:'sira',l:0,ch:2,t:'El segundo foco',at:'parque',who:'sira',d:'Sira puede arreglar otro foco si alguien le encuentra tres fusibles.',L:[['sira','Los focos de El Candil no están rotos. Les faltan los fusibles. Alguien se los llevó. Tres. ¿Quién roba fusibles?',3],['sira','Tráemelos y te enciendo otro. Por mis…',3,'puno']],tipo:'busca',pts:['caseta','orilla','tele'],txt:['Un fusible antiguo, envuelto en papel de periódico. El papel tiene fecha de hace quince años.','Otro fusible, metido en una grieta de la jaula.','El tercero estaba en la repisa del taller, como si lo hubieran dejado para ti.'],win:[['sira','¡Mira, mira, mira! ¡Dos focos! ¡Somos ricos!',2],['tino','…'],['tino','Uno bastaba.',3]],fx:{fl:'foco2',rel:{sira:4},con:100}},
 {id:'becados',l:6,ch:3,t:'Los que no salen en el folleto',at:'rincon',who:'lia',d:'Unos becados de Ícaro quieren jugar sin que nadie les apunte los datos.',L:[['lia','Esos cuatro llevan dos años aquí y nunca han jugado sin un sensor puesto. Quieren saber si les gusta el fútbol.',3]],tipo:'bat',bat:{g:'becados',goal:'gol',lv:8},win:[['lia','Se están riendo. Míralos. Uno dice que no se acordaba.'],['lia','Esto lo escribo.',3]],fx:{con:220,rel:{lia:4}}},
];
// lo que cuentan los tuyos cuando te los cruzas; cambia con la historia (fase = capítulo)
const CHARLA={
 nico:[[],['He medido la portería. Le faltan cuatro centímetros. No se lo digas a Bruno, que lo usa de excusa al revés.','La gente cree que apuntar las cosas es desconfiar. Es que no quiero que se pierda ninguna.'],['Vega me ha dicho que juego bien. Luego ha dicho «para lo que hay». Me quedo con la primera mitad.','¿Tú cuándo supiste que eras bueno? Yo sigo esperando la carta.'],['He vuelto a mirar lo de la pared de Ícaro. En mi cabeza, digo. Ya sé lo que ponía.'],['Voy bien. De verdad. ¿Has visto a qué hora salimos mañana?']],
 vega:[[],['¿Entrenáis siempre así o es que hoy es fiesta?','No me traigas agua. Sé dónde está.'],['Mi hermana mayor también iba a llegar. Ahora vende seguros. Es buenísima vendiendo seguros.'],['El contrato lo tengo en la mochila. Pesa poquísimo.'],['No lo he firmado. No me mires así. No lo he roto tampoco.']],
 hugo:[[],['La masa madre hay que darle de comer todos los días. Si un día no puedo, ¿vienes tú?','He dejado pan en el vestuario. El de la bolsa azul es de Dani. No come si no se lo pones en la mano.'],['Marcos me ha escrito. Dice que ha vuelto a jugar. Con sus primos.'],['Anoche dormí seis horas. Del tirón.'],['La abogada de los jueves dice que hay más como yo. No sé si eso es bueno.']],
 leo:[[],['Del bar al campo hay trescientos seis pasos. Si han dejado una valla, trescientos nueve.','No, las gafas no son de sol.'],['Dani habla mucho. Está bien. Así sé por dónde va.'],['Me sé este campo entero. Podría jugarlo con los ojos cerrados. Es una forma de hablar.'],['He jugado una partida de ajedrez a ciegas. He ganado. Conviene ir practicando.']],
 bruno:[[],['¿Qué le dice un poste a otro? Nada, son postes. Es que estoy cansado.','Si me ves con los ojos cerrados es que estoy visualizando.'],['Mi hermano pequeño quiere ser portero. Le he dicho que estudie.'],['He dormido ocho horas y se me ha ocurrido un chiste bueno. Me ha dado miedo.'],['Mi padre ha venido a vernos. Con muletas. Se ha metido con mi colocación.']],
 dani:[[],['Hoy es el cumple de Sira. He traído una vela. La tarta no me daba.','¿Molesto? Vale. ¿Y ahora?'],['Leo cuenta en voz baja. A veces me equivoco yo a propósito para que me corrija. Le pone de buen humor.'],['Cero coma cero. Lo he puesto de fondo de pantalla.'],['¿Te has fijado? Cuando os miro desde el banquillo, jugáis mejor. Será casualidad.']],
 tomas:[[],['El fútbol son noventa minutos. El bocata de calamares, seis. Pero qué seis.'],['He hecho una clasificación de vestuarios por olor. Vamos los primeros. No sé si es bueno.'],['La fruta de Ícaro estaba toda igual. No me fío.'],['En cada ciudad, un bocadillo. Eso sí que es una ruta.']],
 candela:[[],['¿Cuándo jugamos? ¿Y ahora? ¿Y ahora?'],['¡He llegado al centro en once minutos! ¡Corriendo! ¡Sin motivo!'],['¡Le hemos ganado al Príncipe! ¡Se lo he dicho al del estanco!'],['¡Quiero jugar en la playa! ¡Y en la nieve! ¡Y en la nieve de la playa!']],
 amara:[[],[],['El truco para levantar peso es no pensar en el peso. Pensar en la cena.'],['Un cazatalentos me ha dicho que tengo físico. Llevo un camión en la espalda, caballero.'],['Bruno ha bostezado hoy solo dos veces. Las cuento.']],
 gael:[[],[],[],[],['No me saques si no hace falta.','A mi hermano le gustaba más el viaje que el partido. Ventanilla, siempre.']],
 lia:[[],['Pregunta del día: ¿por qué Tino no sale en ninguna foto del club? Ninguna.'],['He pedido el acta de la final. Me han mandado un folio en blanco con sello.'],['Tengo una libreta entera de Ícaro. La he escondido en el horno de Hugo.'],['Hay gente que calla por miedo y gente que calla por cariño. En este barrio son los mismos.']],
};
const TINO=['El césped, desde fuera. Yo no lo piso.','De fútbol no entiendo. Entiendo de llaves.','¿Otra vez con el foco? Vete a cenar.','Esa pierna, un poco más abierta. Me han dicho. Yo no entiendo.'];
const BARK={0:[['En este barrio hay tres cosas eternas: las obras, el bar y Tino.','¿Tú eres el del diez? Mi crío te imita. Rompe cosas.'],['De la noche del apagón mejor no preguntes. Era otra época.','Han vuelto a poner carteles de Ícaro. He vuelto a quitarlos.'],['Dicen que ese foco lleva quince años sin apagarse.','La luz la paga alguien. No sabemos quién.']],
 1:[['Aquí una cuesta es un saludo.','El mazapán no se muerde. Se negocia.'],['Mi abuelo forjó la verja del estadio. Nadie la ha abierto a patadas.','De noche se oyen caballos. Será la tubería.'],['¿Venís de Madrid? Aquí las murallas no son de adorno.','Hay un túnel debajo de la plaza. Eso dicen. Y luego no dicen más.']],
 2:[['Diez días al año parece que nieva y no hace frío.','Si una abeja se posa en ti, eres de aquí.'],['Los de la Legión desfilan hasta para ir a por el pan.','Encontraron un casco romano en el área pequeña.'],['Prueba las cerezas. La primera es gratis. La segunda no existe: te comes el kilo.','El río baja cantando cuando va a haber partido.']],
 3:[['Aquí a las cuatro de la tarde no juega ni el balón.','Los naranjos no se comen, que amargan. Tú pruébala, tú pruébala.'],['Pía aprendió a andar encima de un cable.','La función empieza cuando se va el sol. O cuando quiere ella.'],['Pisa fuerte, que el albero lo agradece.','Un señor mayor viene a ver el partido y no habla con nadie. Dicen que jugó.']],
 4:[['Lloverá. No es pesimismo, es el norte.','Aquí se come primero y se discute después. O a la vez.'],['Berta levantó un coche. No había nadie debajo. Le apetecía.','El mar hoy tiene opinión.'],['Los tambores se oyen desde el puerto.','Un pintxo no es una tapa. No lo repitas.']],
 5:[['No llueve. Es orballo. Lleva así desde marzo.','Si ves velas en el camino, tú no has visto nada.'],['La torre lleva alumbrando desde los romanos. Ella tampoco se apaga.','Elia de pequeña ya hablaba con quien no estaba.'],['Haberlas, haylas. Y juegan de extremo.','Antes de que hubiera equipos, ya jugaban once. Mi bisabuela lo decía muy en serio.']],
 6:[['Por favor, no pise la línea dorada.','Desayuno a las siete, análisis a las ocho, sonrisa a las nueve.'],['Yo antes jugaba en la calle. No me acuerdo muy bien.','Aquí nadie se lesiona. Lo dice el cartel.'],['El señor Salvatierra se sabe el nombre de todos. Da un poco de miedo.','Montenegro no usa el ascensor. Dice que es perder tiempo de pierna.']],
 7:[['Con levante no se discute, que te lleva la frase.','Los Señores del Estrecho pescan de noche y golean de día.'],['Tres mil años de ciudad y sigue sin haber aparcamiento.','Una vez bajó tanto la marea que salió una portería. De piedra.'],['Quillo, ¿eso es un autobús o un recuerdo?','El que mira mucho el mar acaba jugando de medio centro.']],
 8:[['Todo el mundo va a algún sitio. Yo también, creo.','Izan saltó de una azotea a otra. Era la misma azotea, pero más abajo.'],['Aquí si te paras te adelanta tu sombra.','Un bocata de calamares y a correr.'],['El reloj de la torre va bien dos veces al día. Como mi cuñado.','¿Las Candelas? Eso es lo del foco, ¿no?']]};
