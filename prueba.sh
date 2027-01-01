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
adb logcat -c; cierra; sirve v2; abre; espera "juego 2 (desc"; espera "$T"; foto 07; reg "v2 sola en la portada"
kill $S; S=; for i in 1 2 3 4; do cierra; abre; sleep 1; done; cierra; abre; espera "$T"; reg "cerrar deprisa cuatro veces no descarta v2"
cierra; sirve v4; abre; espera "descartada 4" 90; espera "listo"; espera "$T" 20; foto 08; reg "v4 rota"
kill $S; S=; cierra; abre; espera "$T"; reg "tras la rota"
cierra; sirve v3; abre; espera "$T"; foto 09; reg "v4 publicada otra vez no vuelve; v3 no es mayor que la mala"; kill $S
