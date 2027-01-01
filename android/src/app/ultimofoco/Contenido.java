package app.ultimofoco;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Base64;
import android.util.Log;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.KeyFactory;
import java.security.MessageDigest;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.json.JSONObject;

/** Qué versión del juego se enseña: la que trae la app o una descargada, firmada y más nueva. Si da error o no termina de arrancar dos veces, se descarta. */
class Contenido {
  interface Aviso { void estado(String json); }
  static final String RAIZ = "__RAIZ__", APK = "__APK__", CLAVE = "__CLAVE__";
  static final int NATIVO = __NATIVO__, MAXIMO = 64 << 20;
  final Context c;
  final SharedPreferences p;
  final File dir;
  final int base;
  volatile File activa;
  volatile int v;
  volatile boolean corre;

  Contenido(Context c) {
    this.c = c;
    p = c.getSharedPreferences("contenido", Context.MODE_PRIVATE);
    dir = new File(c.getNoBackupFilesDir(), "juego");
    int n = 1;
    try { n = Integer.parseInt(new String(todo(c.getAssets().open("web/version.txt"), 64), "UTF-8").trim()); } catch (Exception e) { Log.e(MainActivity.TAG, "versión", e); }
    base = v = n;
  }

  /** Se llama cada vez que el juego empieza a cargarse: es el momento de pasar a la versión nueva. */
  synchronized void elige() {
    int n = p.getInt("v", 0), t = p.getInt("intentos", 0);
    File f = new File(dir, String.valueOf(n));
    if (n > base && t >= 2) { Log.w(MainActivity.TAG, "versión descartada " + n); p.edit().putInt("mala", n).putInt("v", 0).putInt("intentos", 0).commit(); n = 0; }
    if (n > base && new File(f, "index.html").isFile()) { activa = f; v = n; }
    else { activa = null; v = base; }
    File[] L = dir.listFiles();
    if (L != null && !corre) for (File x : L) if (activa == null || !x.getName().equals(activa.getName())) borra(x);
    Log.i(MainActivity.TAG, "versión del juego " + v + (activa == null ? " (de la app)" : " (descargada)"));
  }
  /** La versión descargada ha dado un error grave o ha tardado demasiado antes de avisar de que ya funciona. */
  synchronized void falla() {
    if (activa == null || p.getInt("v", 0) != v) return;
    int t = p.getInt("intentos", 0) + 1;
    p.edit().putInt("intentos", t).commit();
    Log.w(MainActivity.TAG, "fallo al arrancar la versión " + v + " (" + t + ")");
  }
  void arranco() { p.edit().putInt("intentos", 0).apply(); }
  InputStream abre(String r) {
    if (r.contains("..")) return null;
    if (r.equals("index.html")) elige();
    try { return activa != null ? new FileInputStream(new File(activa, r)) : c.getAssets().open("web/" + r); } catch (IOException e) { return null; }
  }
  String info() {
    try { return new JSONObject().put("v", v).put("lista", Math.max(0, p.getInt("v", 0) > v ? p.getInt("v", 0) : 0)).put("app", NATIVO).toString(); } catch (Exception e) { return "{}"; }
  }

  void busca(boolean ya, final Aviso a) {
    if (corre || !ya && System.currentTimeMillis() - p.getLong("visto", 0) < 10 * 60000L) return;
    corre = true;
    new Thread(new Runnable() {
      @Override public void run() {
        String e;
        try { e = baja(); } catch (Exception x) { Log.w(MainActivity.TAG, "actualización: " + x); e = x instanceof SecurityException ? "firma" : "red"; }
        corre = false;
        try { a.estado(new JSONObject(info()).put("e", e).put("notas", p.getString("notas", "")).toString()); } catch (Exception x) { Log.w(MainActivity.TAG, x); }
      }
    }).start();
  }
  String baja() throws Exception {
    JSONObject j = new JSONObject(new String(pide(RAIZ + "app/version.json?t=" + System.currentTimeMillis() / 60000, 1 << 16), "UTF-8"));
    int n = j.getInt("v"), min = j.getInt("nativo");
    String sha = j.getString("sha"), notas = j.optString("notas");
    if (!firmado("ultimo-foco|" + min + "|" + n + "|" + sha + "|" + notas, j.getString("firma"))) throw new SecurityException("firma");
    p.edit().putLong("visto", System.currentTimeMillis()).apply();
    if (n <= Math.max(base, p.getInt("v", 0)) || n == p.getInt("mala", 0)) return p.getInt("v", 0) > v ? "lista" : "dia";
    if (min > NATIVO) return "apk";
    byte[] z = pide(RAIZ + "app/juego-" + n + ".zip", MAXIMO);
    if (!hex(MessageDigest.getInstance("SHA-256").digest(z)).equals(sha)) throw new SecurityException("contenido");
    File t = new File(dir, n + ".tmp"), f = new File(dir, String.valueOf(n));
    borra(t); borra(f);
    ZipInputStream zi = new ZipInputStream(new ByteArrayInputStream(z));
    for (ZipEntry x; (x = zi.getNextEntry()) != null; ) {
      if (!x.getName().matches("[A-Za-z0-9_./-]+") || x.getName().contains("..")) throw new SecurityException("nombre");
      if (x.isDirectory()) continue;
      File o = new File(t, x.getName());
      o.getParentFile().mkdirs();
      FileOutputStream w = new FileOutputStream(o);
      try { w.write(todo(zi, MAXIMO)); w.getFD().sync(); } finally { w.close(); }
    }
    if (!new File(t, "index.html").isFile() || !t.renameTo(f)) throw new IOException("guardar");
    p.edit().putInt("v", n).putInt("intentos", 0).putString("notas", notas).commit();
    Log.i(MainActivity.TAG, "versión " + n + " descargada");
    return "lista";
  }
  static boolean firmado(String m, String f) throws Exception {
    Signature s = Signature.getInstance("SHA256withRSA");
    s.initVerify(KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(Base64.decode(CLAVE, Base64.DEFAULT))));
    s.update(m.getBytes("UTF-8"));
    return s.verify(Base64.decode(f, Base64.DEFAULT));
  }
  static byte[] pide(String u, int max) throws IOException {
    HttpURLConnection h = (HttpURLConnection) new URL(u).openConnection();
    h.setConnectTimeout(15000); h.setReadTimeout(30000); h.setUseCaches(false);
    try { if (h.getResponseCode() != 200) throw new IOException("HTTP " + h.getResponseCode()); return todo(h.getInputStream(), max); } finally { h.disconnect(); }
  }
  static byte[] todo(InputStream in, int max) throws IOException {
    ByteArrayOutputStream o = new ByteArrayOutputStream();
    byte[] b = new byte[1 << 15];
    for (int n; (n = in.read(b)) > 0; ) { o.write(b, 0, n); if (o.size() > max) throw new IOException("demasiado grande"); }
    return o.toByteArray();
  }
  static String hex(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x)); return s.toString(); }
  static void borra(File f) { File[] L = f.listFiles(); if (L != null) for (File x : L) borra(x); f.delete(); }
}
