set -x
mkdir -p r; A="adb shell"; PK=app.ultimofoco
foto(){ timeout 40 adb exec-out screencap -p > r/$1.png; }
reg(){ echo "== $1" >> r/registro.txt; timeout 20 adb logcat -d -s UltimoFoco:V AndroidRuntime:E >> r/registro.txt; adb logcat -c; }
abre(){ timeout 60 $A am start -W -n $PK/.MainActivity; sleep ${1:-25}; }
cierra(){ $A am force-stop $PK; sleep 2; }
pad(){ $A input gamepad keyevent $1; sleep ${2:-4}; }
sirve(){ [ -n "$S" ] && kill $S; (cd servidor/$1 && exec python3 -m http.server 8000 >/dev/null 2>&1) & S=$!; sleep 1; }
adb install prueba.apk; $A wm size 360x640; $A wm density 160; $A settings put global hide_error_dialogs 1; $A settings put secure immersive_mode_confirmations confirmed; sleep 15
adb logcat -c; abre 40; foto 01_sin_red; reg "sin red"
pad BUTTON_A 5; pad DPAD_DOWN; foto 02_abajo; reg "mando: despertar y abajo"; pad DPAD_UP; pad BUTTON_A 25; foto 03_empieza; reg "mando: partida nueva"
$A input keyevent BACK; sleep 5; reg "atras jugando"
cierra; sirve falsa; abre; foto 04_falsa; reg "falsa"
cierra; sirve v2; abre 35; foto 05_v2; reg "v2 se aplica sola en la portada"
cierra; kill $S; S=; abre; reg "v2 sin red otra vez"
cierra; sirve v4; abre 20; reg "v4 rota"; for i in 1 2 3; do cierra; abre 12; done; foto 06_descartada; reg "v4 tres arranques"
$A input keyevent BACK; sleep 3; $A dumpsys activity activities | grep -m1 topResumed >> r/registro.txt; reg "atras en portada"
cierra; sirve v3; adb install -r prueba.apk; abre 25; foto 07_reinstalada; reg "reinstalada encima"; kill $S
