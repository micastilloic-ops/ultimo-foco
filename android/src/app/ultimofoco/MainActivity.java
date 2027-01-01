package app.ultimofoco;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.hardware.input.InputManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.Log;
import android.view.Choreographer;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import org.json.JSONObject;

/** Enseña el juego (va dentro de la app), le pasa el mando y busca versiones nuevas. */
public class MainActivity extends Activity implements InputManager.InputDeviceListener {
  static final String TAG = "UltimoFoco", HOST = "appassets.androidplatform.net", CASA = "https://" + HOST + "/index.html";
  WebView web;
  Contenido contenido;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    contenido = new Contenido(this);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this);
    web.setBackgroundColor(Color.rgb(0x11, 0x13, 0x1b));
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    web.addJavascriptInterface(new Puente(), "FocoNativo");
    web.setWebViewClient(new Cliente());
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onConsoleMessage(ConsoleMessage m) {
        Log.i(TAG, "js " + m.messageLevel() + " " + m.message() + " @" + m.sourceId() + ":" + m.lineNumber());
        if (!listo && m.messageLevel() == ConsoleMessage.MessageLevel.ERROR && m.message().startsWith("Uncaught")) falla();
        return true;
      }
    });
    setContentView(web);
    web.requestFocus();
    ((InputManager) getSystemService(Context.INPUT_SERVICE)).registerInputDeviceListener(this, null);
    web.loadUrl(CASA);
    contenido.busca(true, aviso);
  }

  // ---------- ¿ha arrancado? ----------
  volatile boolean listo, fallo;
  final Runnable tarde = new Runnable() { @Override public void run() { if (!listo) falla(); } };
  void vigila() { web.removeCallbacks(tarde); if (!listo) web.postDelayed(tarde, 90000); }
  /** Una vez por carga. Recargar pasa, si toca, a la versión que trae la app. */
  void falla() {
    if (fallo) return;
    fallo = true;
    contenido.falla();
    if (contenido.activa != null) web.postDelayed(new Runnable() { @Override public void run() { if (!listo) web.loadUrl(CASA); } }, 1500);
  }

  @Override protected void onResume() { super.onResume(); web.onResume(); vigila(); inmersivo(); contenido.busca(false, aviso); }
  @Override protected void onPause() { web.removeCallbacks(tarde); web.onPause(); super.onPause(); }
  @Override protected void onDestroy() {
    ((InputManager) getSystemService(Context.INPUT_SERVICE)).unregisterInputDeviceListener(this);
    web.destroy();
    super.onDestroy();
  }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) inmersivo(); }
  void inmersivo() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }

  /** El botón atrás hace lo mismo que «Volver» dentro del juego; en la portada deja la app en segundo plano. */
  @Override public void onBackPressed() {
    web.evaluateJavascript("window.focoAtras?focoAtras():'salir'", new ValueCallback<String>() {
      @Override public void onReceiveValue(String r) { if (r == null || r.contains("salir")) moveTaskToBack(true); }
    });
  }

  final Contenido.Aviso aviso = new Contenido.Aviso() {
    @Override public void estado(final String json) {
      runOnUiThread(new Runnable() { @Override public void run() { js("window.focoEstado&&focoEstado(" + json + ")"); } });
    }
  };
  void js(String c) { if (web != null) web.evaluateJavascript(c, null); }

  // ---------- archivos del juego ----------
  class Cliente extends WebViewClient {
    @Override public void onPageStarted(WebView v, String u, android.graphics.Bitmap i) { listo = fallo = false; vigila(); }
    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
      if (HOST.equals(r.getUrl().getHost())) return false;
      abre(new Intent(Intent.ACTION_VIEW, r.getUrl()));
      return true;
    }
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      if (!HOST.equals(u.getHost())) return null;
      String p = u.getPath() == null ? "" : u.getPath().replaceFirst("^/", "");
      if (p.isEmpty()) p = "index.html";
      Map<String, String> h = new HashMap<String, String>();
      h.put("Cache-Control", "no-store");
      InputStream in = contenido.abre(p);
      if (in == null) return new WebResourceResponse("text/plain", "utf-8", 404, "No existe", h, new ByteArrayInputStream(new byte[0]));
      String m = tipo(p);
      return new WebResourceResponse(m, m.startsWith("text/") ? "utf-8" : null, 200, "OK", h, in);
    }
    @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { Log.e(TAG, "el motor web se ha cerrado"); recreate(); return true; }
  }
  static String tipo(String p) {
    if (p.endsWith(".html")) return "text/html";
    if (p.endsWith(".js")) return "text/javascript";
    if (p.endsWith(".css")) return "text/css";
    if (p.endsWith(".webp")) return "image/webp";
    if (p.endsWith(".png")) return "image/png";
    if (p.endsWith(".woff2")) return "font/woff2";
    return "application/octet-stream";
  }
  boolean abre(Intent i) {
    try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return true; } catch (Exception e) { return false; }
  }

  // ---------- lo que el juego puede pedir a la app ----------
  class Puente {
    @JavascriptInterface public void listo() { listo = true; contenido.arranco(); Log.i(TAG, "listo"); }
    @JavascriptInterface public String info() { return contenido.info(); }
    @JavascriptInterface public void busca() { contenido.busca(true, aviso); }
    @JavascriptInterface public boolean pantalla() {
      return abre(new Intent("android.settings.CAST_SETTINGS")) || abre(new Intent("android.settings.WIFI_DISPLAY_SETTINGS"));
    }
    @JavascriptInterface public boolean home() {
      Intent i = getPackageManager().getLaunchIntentForPackage("com.google.android.apps.chromecast.app");
      return i != null && abre(i);
    }
    @JavascriptInterface public boolean bluetooth() { return abre(new Intent(android.provider.Settings.ACTION_BLUETOOTH_SETTINGS)); }
    @JavascriptInterface public void apk() { abre(new Intent(Intent.ACTION_VIEW, Uri.parse(Contenido.APK))); }
    @JavascriptInterface public void vibra(double f, int ms) {
      InputDevice d = mando < 0 ? null : InputDevice.getDevice(mando);
      if (d == null || ms <= 0) return;
      Vibrator v = d.getVibrator();
      if (v != null && v.hasVibrator()) v.vibrate(VibrationEffect.createOneShot(Math.min(ms, 2000), (int) Math.max(1, Math.min(255, f * 255))));
    }
  }

  // ---------- mando ----------
  final boolean[] bot = new boolean[17];
  final boolean[] toque = new boolean[17];
  final boolean[] hat = new boolean[4];
  final float[] eje = new float[4];
  float gl, gr;
  int mando = -1;
  boolean raro, pendiente;

  static int boton(int k) {
    switch (k) {
      case KeyEvent.KEYCODE_BUTTON_A: case KeyEvent.KEYCODE_DPAD_CENTER: return 0;
      case KeyEvent.KEYCODE_BUTTON_B: return 1;
      case KeyEvent.KEYCODE_BUTTON_X: return 2;
      case KeyEvent.KEYCODE_BUTTON_Y: return 3;
      case KeyEvent.KEYCODE_BUTTON_L1: return 4;
      case KeyEvent.KEYCODE_BUTTON_R1: return 5;
      case KeyEvent.KEYCODE_BUTTON_L2: return 6;
      case KeyEvent.KEYCODE_BUTTON_R2: return 7;
      case KeyEvent.KEYCODE_BUTTON_SELECT: return 8;
      case KeyEvent.KEYCODE_BUTTON_START: return 9;
      case KeyEvent.KEYCODE_BUTTON_THUMBL: return 10;
      case KeyEvent.KEYCODE_BUTTON_THUMBR: return 11;
      case KeyEvent.KEYCODE_DPAD_UP: return 12;
      case KeyEvent.KEYCODE_DPAD_DOWN: return 13;
      case KeyEvent.KEYCODE_DPAD_LEFT: return 14;
      case KeyEvent.KEYCODE_DPAD_RIGHT: return 15;
      case KeyEvent.KEYCODE_BUTTON_MODE: return 16;
    }
    return -1;
  }
  @Override public boolean dispatchKeyEvent(KeyEvent e) {
    int k = e.getKeyCode(), s = e.getSource();
    boolean pad = (s & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD || (s & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK || (s & InputDevice.SOURCE_DPAD) == InputDevice.SOURCE_DPAD;
    int i = boton(k);
    if (k >= KeyEvent.KEYCODE_BUTTON_1 && k <= KeyEvent.KEYCODE_BUTTON_16) { i = k - KeyEvent.KEYCODE_BUTTON_1; raro = true; pad = true; }
    if (i >= 0 && (pad || KeyEvent.isGamepadButton(k))) {
      cambia(e.getDeviceId());
      if (e.getAction() != KeyEvent.ACTION_MULTIPLE) { bot[i] = e.getAction() == KeyEvent.ACTION_DOWN; toque[i] |= bot[i]; }
      envia();
      return true;
    }
    return super.dispatchKeyEvent(e);
  }
  @Override public boolean dispatchGenericMotionEvent(MotionEvent e) {
    if ((e.getSource() & InputDevice.SOURCE_JOYSTICK) != InputDevice.SOURCE_JOYSTICK || e.getAction() != MotionEvent.ACTION_MOVE) return super.dispatchGenericMotionEvent(e);
    cambia(e.getDeviceId());
    eje[0] = e.getAxisValue(MotionEvent.AXIS_X); eje[1] = e.getAxisValue(MotionEvent.AXIS_Y);
    eje[2] = e.getAxisValue(MotionEvent.AXIS_Z); eje[3] = e.getAxisValue(MotionEvent.AXIS_RZ);
    gl = Math.max(e.getAxisValue(MotionEvent.AXIS_LTRIGGER), e.getAxisValue(MotionEvent.AXIS_BRAKE));
    gr = Math.max(e.getAxisValue(MotionEvent.AXIS_RTRIGGER), e.getAxisValue(MotionEvent.AXIS_GAS));
    float hx = e.getAxisValue(MotionEvent.AXIS_HAT_X), hy = e.getAxisValue(MotionEvent.AXIS_HAT_Y);
    hat[0] = hy < -.5f; hat[1] = hy > .5f; hat[2] = hx < -.5f; hat[3] = hx > .5f;
    envia();
    return true;
  }
  void cambia(int id) {
    if (id == mando) return;
    mando = id; raro = false;
    java.util.Arrays.fill(bot, false); java.util.Arrays.fill(toque, false); java.util.Arrays.fill(hat, false); java.util.Arrays.fill(eje, 0); gl = gr = 0;
  }
  /** Como mucho un envío por cuadro; los botones pulsados y soltados muy rápido mandan también el estado intermedio. */
  void envia() {
    if (pendiente) return;
    pendiente = true;
    Choreographer.getInstance().postFrameCallback(new Choreographer.FrameCallback() {
      @Override public void doFrame(long t) { pendiente = false; manda(); }
    });
  }
  void manda() {
    InputDevice d = InputDevice.getDevice(mando);
    String n = d == null ? "Mando" : d.getName() + String.format(Locale.US, " (Vendor: %04x Product: %04x)", d.getVendorId(), d.getProductId());
    StringBuilder b = new StringBuilder("window.focoMando&&focoMando(").append(JSONObject.quote(n)).append(raro ? ",''," : ",'standard',").append('[');
    for (int i = 0; i < 17; i++) {
      float v = bot[i] || toque[i] || i >= 12 && i < 16 && hat[i - 12] ? 1 : 0;
      if (!raro && i == 6) v = Math.max(v, gl);
      if (!raro && i == 7) v = Math.max(v, gr);
      b.append(i > 0 ? "," : "").append(v);
    }
    b.append("],[");
    for (int i = 0; i < 4; i++) b.append(i > 0 ? "," : "").append(eje[i]);
    js(b.append("])").toString());
    boolean otra = false;
    for (int i = 0; i < 17; i++) { otra |= toque[i] && !bot[i]; toque[i] = false; }
    if (otra) envia();
  }
  @Override public void onInputDeviceAdded(int id) { }
  @Override public void onInputDeviceChanged(int id) { }
  @Override public void onInputDeviceRemoved(int id) { if (id == mando) { mando = -1; js("window.focoMando&&focoMando(null)"); } }
}
