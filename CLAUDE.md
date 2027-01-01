# Eleven Spain — app de Android
Se habla en español, de tú. Regla: no contar la historia (giros, identidades, final) en mensajes, commits ni notas.

## Publicar un cambio (siempre que cambie el juego)
1. Cambiar y probar el juego. Manda el artefacto de Claude «Eleven Spain» (antes «El Último Foco»): comparar con `juego/` antes de empezar.
2. Copiar el juego a `juego/` SIN la carpeta `docs` (tiene destripes y este repositorio es o será público).
3. `python3 publicar.py juego "notas cortas"` y luego commit y push a `main`. La app lo descarga al abrirse y lo pone en la portada.
4. Actualizar también el artefacto (modo patch).

`python3 publicar.py apk` solo hace falta si cambia `android/` (subir antes `NATIVO`) o de vez en cuando para que las instalaciones nuevas partan de lo último. Subir `MINIMO` únicamente si el juego necesita la app nueva: quien tenga la anterior dejará de recibir versiones hasta instalarla a mano.

## Herramientas
`apt-get install aapt zipalign apksigner dalvik-exchange`, un JDK, y `ANDROID_JAR` = `org.robolectric:android-all:14-robolectric-10818077` de Maven Central. Claves: `/mnt/project-files/claves-app` (variable `CLAVES`). No generar otras ni subirlas.

## Cómo funciona
- `android/src`: WebView con el juego dentro (`assets/web`), servido en `https://appassets.androidplatform.net`. No cambiar ese origen ni el paquete `app.ultimofoco`: se perderían las partidas.
- `Contenido.java`: comprueba firma y huella, guarda la versión y la usa al cargar la portada. Si da error al arrancar dos veces seguidas, vuelve a la de la app.
- `juego/app.js`: enlace con la app (mando, atrás, versiones, pantalla de la tele).
