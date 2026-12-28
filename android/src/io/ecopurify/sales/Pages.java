package io.ecopurify.sales;

import android.app.PendingIntent;
import android.content.*;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.util.Log;
import android.webkit.*;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.*;
import org.json.*;

/**
 * The app's pages live inside the phone, so nothing is downloaded to open or change a page.
 * Small changes: the changed files are fetched quietly, checked, and used the next time the page reloads.
 * New APKs: the page shows an Update button; the APK is checked before Android installs it over this one.
 */
class Pages {
    static final String HOST = "one.ecopurify.io", HOME = "https://" + HOST + "/";
    private static final Object LOCK = new Object();
    private static volatile File dir; private static volatile String ver; private static volatile boolean busy; private static volatile long asked;
    interface Told { void say(String js); }
    static volatile Told told;

    static void init(Context c) {
        synchronized (LOCK) {
            if (ver != null) return;
            String own = "0";
            try (InputStream i = c.getAssets().open("www/version.txt")) { own = new String(all(i, 100), "UTF-8").trim(); } catch (IOException e) { Log.w("EcoSales", "no pages inside", e); }
            ver = own;
            File best = null;
            for (File f : list(root(c))) {
                String n = f.getName();
                if (n.matches("\\d{14}") && n.compareTo(ver) > 0 && new File(f, "ok").exists()) { best = f; ver = n; }
            }
            dir = best;
            for (File f : list(root(c))) if (!f.equals(best)) wipe(f); // older copies and half downloads
        }
    }
    private static File root(Context c) { File d = new File(c.getFilesDir(), "www"); d.mkdirs(); return d; }
    private static File[] list(File d) { File[] a = d.listFiles(); return a == null ? new File[0] : a; }
    private static void wipe(File f) { for (File x : list(f)) wipe(x); if (!f.delete()) Log.w("EcoSales", "not deleted"); }
    private static byte[] all(InputStream i, int max) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int n;
        while ((n = i.read(b)) > 0) { o.write(b, 0, n); if (o.size() > max) throw new IOException("too big"); }
        return o.toByteArray();
    }
    /** A plain name inside the pages folder, or null. */
    static String clean(String p) {
        if (p == null || !p.startsWith("/")) return null;
        p = p.substring(1); if (p.isEmpty() || p.endsWith("/")) p += "index.html";
        return p.matches("[A-Za-z0-9_-][A-Za-z0-9_.-]*(/[A-Za-z0-9_-][A-Za-z0-9_.-]*){0,3}") && !p.contains("..") ? p : null;
    }
    private static InputStream open(Context c, File d, String p) throws IOException { return d == null ? c.getAssets().open("www/" + p) : new FileInputStream(new File(d, p)); }

    /** Answers the page's own requests from the phone. Everything else (the sheets, PDFs, maps) goes to the internet as usual. */
    static WebResourceResponse get(Context c, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (!"GET".equals(r.getMethod()) || !"https".equals(u.getScheme()) || !HOST.equals(u.getHost())) return null;
        String p = clean(u.getPath());
        if (p == null || p.matches(".*\\.(pdf|apk)") || p.equals("files.json")) return null;
        init(c);
        if (p.endsWith("version.txt")) { look(c, false); p = "version.txt"; }
        String x = p.substring(p.lastIndexOf('.') + 1), t = x.equals("html") ? "text/html" : x.equals("js") ? "text/javascript" : x.equals("css") ? "text/css" : x.equals("png") ? "image/png" : x.equals("woff2") ? "font/woff2" : x.equals("json") || x.equals("webmanifest") ? "application/json" : "text/plain";
        try {
            InputStream i = p.equals("version.txt") ? new ByteArrayInputStream(ver.getBytes("UTF-8")) : open(c, dir, p);
            Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-cache"); h.put("X-Content-Type-Options", "nosniff");
            return new WebResourceResponse(t, t.startsWith("image") || t.startsWith("font") ? null : "utf-8", 200, "OK", h, i);
        } catch (IOException e) { return null; }
    }

    static String info(Context c) {
        init(c);
        try {
            JSONObject o = new JSONObject().put("name", name(c)).put("code", code(c)).put("pages", ver);
            JSONObject a = newer(c); if (a != null) o.put("update", new JSONObject().put("name", a.getString("name")).put("notes", a.optString("notes")));
            return o.toString();
        } catch (Exception e) { return "{}"; }
    }
    @SuppressWarnings("deprecation") static int code(Context c) { try { return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionCode; } catch (Exception e) { return Integer.MAX_VALUE; } }
    static String name(Context c) { try { return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName; } catch (Exception e) { return ""; } }
    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("pages", Context.MODE_PRIVATE); }
    static JSONObject newer(Context c) {
        try {
            JSONObject a = new JSONObject(prefs(c).getString("apk", "{}"));
            return a.optInt("code") > code(c) && Build.VERSION.SDK_INT >= a.optInt("minSdk", 24) && a.getString("sha256").matches("[0-9a-f]{64}") ? a : null;
        } catch (JSONException e) { return null; }
    }
    private static void tell(String js) { Told t = told; if (t != null) t.say(js); }

    /** Asks for the list of files at most every 5 minutes, or at once when the person taps Check. */
    static void look(Context cc, boolean now) {
        final Context c = cc.getApplicationContext();
        synchronized (LOCK) { if (busy || !now && android.os.SystemClock.elapsedRealtime() - asked < 300000 && asked != 0) return; busy = true; asked = android.os.SystemClock.elapsedRealtime(); }
        new Thread(() -> {
            String say = "";
            try {
                JSONObject m = new JSONObject(new String(fetch("files.json?t=" + System.currentTimeMillis(), 200000), "UTF-8"));
                JSONObject was = newer(c); JSONObject apk = m.optJSONObject("apk");
                if (apk != null) prefs(c).edit().putString("apk", apk.toString()).apply();
                pages(c, m);
                JSONObject is = newer(c);
                if (is != null && was == null || now) tell("window.epApk&&epApk(" + JSONObject.quote(now && is == null ? "You have the newest version" : "") + ",true)");
            } catch (Exception e) { Log.w("EcoSales", "no update check: " + e.getMessage()); if (now) tell("window.epApk&&epApk('Could not check. Look at your internet and try again.',true)"); }
            finally { busy = false; }
        }).start();
    }
    private static void pages(Context c, JSONObject m) throws Exception {
        String v = m.getString("v"); init(c);
        if (!v.matches("\\d{14}") || v.compareTo(ver) <= 0 || m.optInt("needs", 0) > code(c)) return;
        File d = new File(root(c), v); wipe(d); if (!d.mkdirs()) throw new IOException("no place");
        JSONObject fs = m.getJSONObject("files"); File had = dir;
        for (Iterator<String> it = fs.keys(); it.hasNext(); ) {
            String p = it.next(), h = fs.getString(p);
            if (!p.equals(clean("/" + p)) || !h.matches("[0-9a-f]{64}")) throw new IOException("bad list");
            byte[] b = null;
            try (InputStream i = open(c, had, p)) { b = all(i, 8000000); } catch (IOException e) { b = null; }
            if (b == null || !sha(b).equals(h)) { b = fetch(p + "?v=" + v, 8000000); if (!sha(b).equals(h)) throw new IOException("changed on the way: " + p); }
            File f = new File(d, p); File up = f.getParentFile(); if (up != null) up.mkdirs();
            try (FileOutputStream o = new FileOutputStream(f)) { o.write(b); o.getFD().sync(); }
        }
        if (!new File(d, "index.html").exists() || !new File(d, "ok").createNewFile()) throw new IOException("not complete");
        synchronized (LOCK) { dir = d; ver = v; }
        tell("window.epNew&&epNew()");
    }
    private static String sha(byte[] b) throws Exception { return hex(MessageDigest.getInstance("SHA-256").digest(b)); }
    private static String hex(byte[] d) { StringBuilder s = new StringBuilder(); for (byte x : d) s.append(String.format("%02x", x)); return s.toString(); }
    private static HttpURLConnection connect(String p) throws IOException {
        HttpURLConnection u = (HttpURLConnection) new URL(HOME + p).openConnection();
        u.setConnectTimeout(15000); u.setReadTimeout(30000); u.setUseCaches(false); u.setInstanceFollowRedirects(false);
        if (u.getResponseCode() != 200) throw new IOException("answer " + u.getResponseCode());
        return u;
    }
    private static byte[] fetch(String p, int max) throws IOException { HttpURLConnection u = connect(p); try (InputStream i = u.getInputStream()) { return all(i, max); } finally { u.disconnect(); } }

    /** Downloads the new APK, checks it, and hands it to Android. Android itself refuses it unless it is signed with EcoPurify's key. */
    static void update(final Context cc) {
        final Context c = cc.getApplicationContext(); final JSONObject a = newer(c);
        if (a == null) return;
        synchronized (LOCK) { if (busy) { tell("window.epApk&&epApk('Please wait a moment and try again.',true)"); return; } busy = true; }
        new Thread(() -> {
            File f = new File(c.getCacheDir(), "new.apk");
            try {
                HttpURLConnection u = connect("EcoPurify-One.apk?v=" + a.getInt("code")); MessageDigest d = MessageDigest.getInstance("SHA-256"); long size = u.getContentLength(), n = 0; int last = -1;
                try (InputStream i = u.getInputStream(); FileOutputStream o = new FileOutputStream(f)) {
                    byte[] b = new byte[32768]; int k;
                    while ((k = i.read(b)) > 0) { o.write(b, 0, k); d.update(b, 0, k); n += k; if (n > 60000000) throw new IOException("too big"); int pc = size > 0 ? (int) (n * 100 / size) : 0; if (pc / 10 != last) { last = pc / 10; tell("window.epApk&&epApk('Downloading " + pc + "%',false)"); } }
                } finally { u.disconnect(); }
                if (!hex(d.digest()).equals(a.getString("sha256"))) throw new IOException("the file does not match");
                PackageInstaller pi = c.getPackageManager().getPackageInstaller();
                for (PackageInstaller.SessionInfo s : pi.getMySessions()) try { pi.abandonSession(s.getSessionId()); } catch (RuntimeException e) { Log.w("EcoSales", "old session"); }
                PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                p.setAppPackageName(c.getPackageName()); if (Build.VERSION.SDK_INT >= 31) p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
                int id = pi.createSession(p);
                try (PackageInstaller.Session s = pi.openSession(id)) {
                    try (InputStream i = new FileInputStream(f); OutputStream o = s.openWrite("one", 0, f.length())) { byte[] b = new byte[32768]; int k; while ((k = i.read(b)) > 0) o.write(b, 0, k); s.fsync(o); }
                    Intent back = new Intent(c, Installed.class);
                    s.commit(PendingIntent.getBroadcast(c, 9, back, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)).getIntentSender());
                }
                tell("window.epApk&&epApk('Installing. The app closes for a moment; open it again.',true)");
            } catch (Exception e) { Log.w("EcoSales", "update stopped", e); tell("window.epApk&&epApk('The update could not be downloaded. Check your internet and try again.',true)"); }
            finally { if (!f.delete()) Log.w("EcoSales", "left over"); busy = false; }
        }).start();
    }
}
