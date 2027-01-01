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
adb logcat -c; cierra; sirve v2; abre; espera "juego 2 (desc"; espera '"v":2'; foto 07; reg "v2 sola en la portada"
kill $S
