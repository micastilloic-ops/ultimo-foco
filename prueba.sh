mkdir -p r; A="adb shell"; PK=app.ultimofoco
foto(){ timeout 40 adb exec-out screencap -p > r/$1.png; }
reg(){ echo "== $1" >> r/registro.txt; timeout 20 adb logcat -d -s UltimoFoco:V AndroidRuntime:E >> r/registro.txt; adb logcat -c; }
espera(){ for i in $(seq 1 ${2:-60}); do adb logcat -d -s UltimoFoco:V | grep -q "$1" && return; sleep 2; done; echo "NO LLEGA: $1" >> r/registro.txt; }
abre(){ timeout 60 $A am start -W -n $PK/.MainActivity >/dev/null; }
cierra(){ $A am force-stop $PK; sleep 2; }
pad(){ $A input gamepad keyevent $1; sleep ${2:-5}; }
sirve(){ [ -n "$S" ] && kill $S; (cd servidor/$1 && exec python3 -m http.server 8000 >/dev/null 2>&1) & S=$!; sleep 1; }
adb install prueba.apk; $A settings put global hide_error_dialogs 1; $A settings put secure immersive_mode_confirmations confirmed; sleep 40
T='"ask":"menu title"'
adb logcat -c; abre; espera "$T"; foto 01; reg "sin red"
pad BUTTON_A; reg "mando despierta"; pad DPAD_DOWN; foto 02; reg "abajo"; pad DPAD_UP; pad BUTTON_A 15; foto 03; reg "partida nueva"
for i in 1 2 3; do pad BUTTON_A 3; done; reg "A pasa dialogos"; pad BUTTON_START 8; foto 04; reg "START"; $A input keyevent BACK; sleep 5; foto 05; reg "atras"
cierra; abre; espera '"cont":true' 30; foto 06; reg "sigue la partida"
cierra; sirve falsa; abre; espera firma; reg falsa
cierra; sirve v2; abre; espera "juego 2 (desc"; espera "$T"; foto 07; reg "v2 sola en la portada"
kill $S; S=; for i in 1 2 3 4; do cierra; abre; sleep 1; done; cierra; abre; espera "$T"; reg "cerrar deprisa cuatro veces no descarta v2"
cierra; sirve v4; abre; espera "descartada 4"; espera "listo"; espera "$T" 20; foto 08; reg "v4 rota"
$A input keyevent BACK; sleep 4; $A dumpsys activity activities | grep -m1 topResumed >> r/registro.txt; reg "atras en portada"
cierra; sirve v3; adb install -r prueba.apk; abre; espera "$T"; foto 09; reg "instalada encima"; kill $S
