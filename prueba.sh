set -x
mkdir -p r; A="adb shell"; PK=app.ultimofoco
foto(){ adb exec-out screencap -p > r/$1.png; }
abre(){ $A am start -W -n $PK/.MainActivity; sleep ${1:-45}; }
cierra(){ $A am force-stop $PK; sleep 3; }
pad(){ $A input gamepad keyevent $1; sleep ${2:-3}; }
sirve(){ [ -n "$S" ] && kill $S; (cd servidor/$1 && exec python3 -m http.server 8000 >/dev/null 2>&1) & S=$!; sleep 1; echo "== $1" >> r/registro.txt; adb logcat -d -s UltimoFoco:V AndroidRuntime:E chromium:E >> r/registro.txt; adb logcat -c; }
adb install prueba.apk; $A settings put system accelerometer_rotation 0; $A settings put system user_rotation 1; $A settings put secure immersive_mode_confirmations confirmed
$A dumpsys webviewupdate | head -5 >> r/registro.txt
adb logcat -c; abre 60; foto 1_sin_red
pad BUTTON_A 4; foto 2_mando; pad DPAD_DOWN 2; foto 3_abajo; pad DPAD_UP 2; pad BUTTON_A 40; foto 4_empieza; pad BUTTON_A 5; pad BUTTON_A 5; foto 5_dialogo
pad BUTTON_START 6; foto 6_start; $A input keyevent BACK; sleep 5; foto 7_atras
cierra; sirve falsa; abre 50; foto 8_falsa
cierra; sirve v2; abre 90; foto 9_v2
cierra; abre 50; foto 10_v2_otra_vez
cierra; sirve v4; abre 50; foto 11_v4; for i in 1 2 3 4; do cierra; abre 20; done; foto 12_descartada
cierra; sirve v3; adb install -r prueba.apk; abre 50; foto 13_reinstalada
sirve v3; $A dumpsys gfxinfo $PK | head -30 > r/gfx.txt; kill $S
