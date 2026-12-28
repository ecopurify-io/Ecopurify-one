package io.ecopurify.sales;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.KeyguardManager;
import android.content.ClipData;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.os.Bundle;
import android.util.Base64;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import java.io.File;

/** Shows EcoPurify One from the pages kept inside the phone. See Pages for how they stay up to date. */
public class Main extends Activity {
    static final String HOME = "https://one.ecopurify.io/";
    WebView web; FrameLayout frame;
    GeolocationPermissions.Callback geo; String geoOrigin;
    ValueCallback<Uri[]> pick; File shot;
    static long gone; static boolean clean;
    static boolean open; static long left; View cover; boolean wantLock, asking;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Pages.init(this);
        web = new WebView(this);
        final WebView mine = web; web.setBackgroundColor(Color.TRANSPARENT);
        Pages.told = js -> runOnUiThread(() -> { if (web == mine) mine.evaluateJavascript(js, null); });
        ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() { @Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest r) { return Pages.get(Main.this.getApplicationContext(), r); } });
        final FrameLayout box = new FrameLayout(this);
        box.setBackgroundResource(R.drawable.start);
        box.addView(web);
        setContentView(box);
        frame = box;
        if (Build.VERSION.SDK_INT >= 30) box.setOnApplyWindowInsetsListener((v, in) -> {
            android.graphics.Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsets.CONSUMED;
        });
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.addJavascriptInterface(new Bridge(), "EcoSales");
        s.setGeolocationEnabled(true);
        web.setWebChromeClient(new WebChromeClient() {
            /** Location is only given to our own page, and only when someone taps a location button. */
            @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                if (!HOME.startsWith(origin)) { cb.invoke(origin, false, false); return; }
                if (checkSelfPermission("android.permission.ACCESS_FINE_LOCATION") == 0) { cb.invoke(origin, true, false); return; }
                geoOrigin = origin; geo = cb;
                requestPermissions(new String[]{"android.permission.ACCESS_FINE_LOCATION", "android.permission.ACCESS_COARSE_LOCATION"}, 2);
            }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (pick != null) pick.onReceiveValue(null);
                pick = cb;
                Intent gallery = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
                Intent all = Intent.createChooser(gallery, "Add a photo");
                Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                shot = Shots.fresh(Main.this);
                Uri out = Shots.uri(shot);
                cam.putExtra(MediaStore.EXTRA_OUTPUT, out).setClipData(ClipData.newRawUri("", out));
                cam.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                if (cam.resolveActivity(getPackageManager()) != null) all.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{cam});
                try { startActivityForResult(all, 3); } catch (RuntimeException e) { pick.onReceiveValue(null); pick = null; }
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return Pages.get(Main.this.getApplicationContext(), r); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return leave(r.getUrl()); }
            /** The phone may stop the page to free memory. Load it again instead of closing the app; if it stops again at once, say so. */
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                box.removeView(v); v.destroy(); web = null;
                long now = System.currentTimeMillis(); boolean again = now - gone < 60000; gone = now;
                if (again) { Toast.makeText(Main.this, "The page could not open. Update \"Android System WebView\" in Play Store, then try again.", Toast.LENGTH_LONG).show(); finish(); }
                else { clean = true; recreate(); }
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) offline(); }
        });
        if (b == null || clean || web.restoreState(b) == null) web.loadUrl(HOME);
        clean = false;
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0)
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1);
        try { Alerts.schedule(this); } catch (RuntimeException e) { android.util.Log.w("EcoSales", "alerts are off", e); } // the app must open even if alerts cannot run
    }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        if (code == 2 && geo != null) {
            geo.invoke(geoOrigin, checkSelfPermission("android.permission.ACCESS_COARSE_LOCATION") == 0 || checkSelfPermission("android.permission.ACCESS_FINE_LOCATION") == 0, false);
            geo = null;
        }
    }
    @Override protected void onActivityResult(int code, int result, Intent data) {
        if (code == 4) { answered(); if (result == RESULT_OK) { open = true; uncover(); } return; }
        if (code == 5) {
            answered();
            if (result == RESULT_OK) { Alerts.prefs(this).edit().putBoolean("lock", wantLock).apply(); open = true; say(wantLock ? "The app is now locked with your phone's lock" : "App lock is off"); }
            if (web != null) web.evaluateJavascript("window.epLockDone&&epLockDone()", null);
            return;
        }
        if (code != 3 || pick == null) return;
        Uri u = result != RESULT_OK ? null : data != null && data.getData() != null ? data.getData() : shot != null && shot.length() > 0 ? Shots.uri(shot) : null;
        pick.onReceiveValue(u == null ? null : new Uri[]{u});
        pick = null;
    }

    /** Only our own page runs inside the app. Calls, WhatsApp and other links open in their own apps. */
    boolean leave(Uri u) {
        if (u.toString().startsWith(HOME) && !String.valueOf(u.getPath()).matches(".*\\.(pdf|apk)")) return false;
        String s = String.valueOf(u.getScheme());
        if (!s.equals("tel") && !s.equals("https") && !s.equals("mailto")) return true;
        try { startActivity(new Intent(s.equals("tel") ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, u)); }
        catch (ActivityNotFoundException e) { Toast.makeText(this, "No app on this phone can open that", Toast.LENGTH_SHORT).show(); }
        return true;
    }

    void say(String m) { Toast.makeText(this, m, Toast.LENGTH_LONG).show(); }

    void saved(String name, String type, Uri u) {
        if (isFinishing()) return;
        new AlertDialog.Builder(this).setTitle(Build.VERSION.SDK_INT >= 29 ? "Saved in Downloads" : "File is ready").setMessage(name)
            .setPositiveButton("Share", (d, w) -> go(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), "Share " + name), u))
            .setNegativeButton("Open", (d, w) -> go(new Intent(Intent.ACTION_VIEW).setDataAndType(u, type).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), u))
            .setNeutralButton("Close", null).show();
    }
    void go(Intent i, Uri u) { i.setClipData(ClipData.newRawUri("", u)); i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); try { startActivity(i); } catch (RuntimeException e) { say("No app on this phone can open that"); } }

    /* ---------- app lock: the phone's own fingerprint, face or screen lock ---------- */
    long asked;
    /** The answer can arrive before or after onStart, so the time is kept to avoid asking twice. */
    void answered() { asking = false; asked = left = android.os.SystemClock.elapsedRealtime(); }
    boolean secure() { return ((KeyguardManager) getSystemService(KEYGUARD_SERVICE)).isDeviceSecure(); }
    @SuppressWarnings("deprecation") void ask(int code) {
        if (asking) return;
        Intent i = ((KeyguardManager) getSystemService(KEYGUARD_SERVICE)).createConfirmDeviceCredentialIntent("EcoPurify One", code == 4 ? "Unlock to open the app" : "Confirm it is you");
        if (i == null) { if (code == 4) { open = true; uncover(); } return; } // the screen lock was removed from the phone
        asking = true; startActivityForResult(i, code);
    }
    void uncover() { if (cover != null) { frame.removeView(cover); cover = null; } getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE); if (web != null) web.setVisibility(View.VISIBLE); }
    void cover() {
        if (cover != null) return;
        web.setVisibility(View.INVISIBLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); l.setGravity(Gravity.CENTER); l.setBackgroundColor(Color.WHITE); l.setClickable(true);
        TextView t = new TextView(this); t.setText("EcoPurify One is locked"); t.setTextSize(20); t.setTextColor(0xff2b3142); t.setPadding(0, 0, 0, 40); t.setGravity(Gravity.CENTER);
        Button b = new Button(this); b.setText("Unlock"); b.setOnClickListener(v -> ask(4));
        l.addView(t); l.addView(b, new LinearLayout.LayoutParams(-2, -2)); frame.addView(l, new FrameLayout.LayoutParams(-1, -1)); cover = l;
    }
    @Override protected void onStart() {
        super.onStart();
        if (!Alerts.prefs(this).getBoolean("lock", false)) return;
        if (open && android.os.SystemClock.elapsedRealtime() - left > 60000 && pick == null && !asking) open = false; // coming back within a minute needs no unlock
        if (!open) { cover(); if (asked == 0 || android.os.SystemClock.elapsedRealtime() - asked > 3000) ask(4); }
    }
    boolean wantUpdate;
    /** The first time, Android asks once if EcoPurify One may install its own updates. */
    void update() {
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            new AlertDialog.Builder(this).setTitle("Allow updates").setMessage("On the next screen turn on \"Allow from this source\" for EcoPurify One, then press back. You do this only once.")
                .setPositiveButton("Continue", (d, w) -> { wantUpdate = true; try { startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); } catch (RuntimeException e) { say("Open phone settings, Install unknown apps, EcoPurify One"); } })
                .setNegativeButton("Cancel", (d, w) -> { if (web != null) web.evaluateJavascript("window.epApk&&epApk('Not updated.',true)", null); }).show();
            return;
        }
        Pages.update(this);
    }
    @Override protected void onResume() {
        super.onResume();
        if (wantUpdate) { wantUpdate = false; if (Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls()) Pages.update(this); else if (web != null) web.evaluateJavascript("window.epApk&&epApk('Updates are not allowed yet. Tap Update again.',true)", null); }
    }
    @Override protected void onStop() { super.onStop(); if (!asking) left = android.os.SystemClock.elapsedRealtime(); }

    void offline() {
        web.loadDataWithBaseURL(null, "<meta name=viewport content='width=device-width'><body style='font:17px sans-serif;text-align:center;padding:35% 24px;color:#2b3142'><b>No connection</b><p>Check your internet, then try again.</p><a style='display:inline-block;background:#0049ac;color:#fff;padding:14px 28px;border-radius:12px;text-decoration:none' href='" + HOME + "'>Try again</a>", "text/html", "utf-8", null);
    }

    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); if (web != null) web.saveState(b); }
    @Override public void onBackPressed() { if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed(); }

    class Bridge {
        /** Version of this APK, of the pages, and a newer APK if there is one. */
        @JavascriptInterface public String info() { return Pages.info(Main.this); }
        @JavascriptInterface public void check() { Pages.look(Main.this, true); }
        @JavascriptInterface public void update() { runOnUiThread(() -> Main.this.update()); }
        @JavascriptInterface public void signedIn(String token, String api) {
            if (!api.startsWith("https://script.google.com/macros/s/")) return;
            Alerts.prefs(Main.this).edit().putString("token", token).putString("api", api).apply();
        }
        @JavascriptInterface public void signedOut() { Alerts.signedOut(Main.this); }
        /** The address of the dashboard's script, for people who may open Business. Empty for everyone else. */
        @JavascriptInterface public void business(String api) {
            if (!api.isEmpty() && !api.startsWith("https://script.google.com/macros/s/")) return;
            Alerts.prefs(Main.this).edit().putString("biz", api).apply();
        }
        /** Approvals already seen on screen do not need an alert. */
        @JavascriptInterface public void bizSeen(String keys) { Alerts.bizSeen(Main.this, keys); }
        /** Invoices, quotations and other files made in Business. */
        @JavascriptInterface public void save(String name, String type, String data) {
            try {
                String n = name.replaceAll("[^\\p{L}\\p{N}._ ()-]", "_"); if (n.isEmpty() || n.startsWith(".")) n = "EcoPurify file";
                String t = type.contains(";") ? type.substring(0, type.indexOf(';')) : type;
                Uri u = Shots.keep(Main.this, n, t, Base64.decode(data, Base64.DEFAULT));
                final String nn = n;
                runOnUiThread(() -> saved(nn, t, u));
            } catch (Exception e) { Log.w("EcoSales", "file not saved", e); runOnUiThread(() -> say("The file could not be saved")); }
        }
        @JavascriptInterface public String lockState() { return !secure() ? "none" : Alerts.prefs(Main.this).getBoolean("lock", false) ? "on" : "off"; }
        @JavascriptInterface public void lockSet(boolean on) { runOnUiThread(() -> { wantLock = on; ask(5); }); }
        /** Leads already seen on screen do not need an alert. */
        @JavascriptInterface public void seen(double at) { Alerts.prefs(Main.this).edit().putLong("since", (long) at).apply(); }
    }
}
