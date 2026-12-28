package io.ecopurify.sales;

import android.app.*;
import android.app.job.*;
import android.content.*;
import android.os.Build;
import java.io.*;
import java.net.*;
import org.json.*;

/** Asks the sheet for new leads and jobs about every 15 minutes, which is the shortest Android allows, and shows an alert. */
public class Alerts extends JobService {
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("alerts", MODE_PRIVATE); }

    static void schedule(Context c) {
        JobScheduler js = (JobScheduler) c.getSystemService(JOB_SCHEDULER_SERVICE);
        if (js.getPendingJob(1) == null)
            js.schedule(new JobInfo.Builder(1, new ComponentName(c, Alerts.class)).setPeriodic(15 * 60000L)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build());
    }

    @Override public boolean onStartJob(final JobParameters p) {
        new Thread(() -> { try { check(); } catch (Exception e) { android.util.Log.w("EcoSales", "check failed"); } jobFinished(p, false); }).start();
        return true;
    }
    @Override public boolean onStopJob(JobParameters p) { return false; }

    /** Forgets the login but keeps the phone's app lock choice. */
    static void signedOut(Context c) { boolean lock = prefs(c).getBoolean("lock", false); prefs(c).edit().clear().putBoolean("lock", lock).apply(); }

    static synchronized void bizSeen(Context c, String keys) {
        try {
            JSONArray a = new JSONArray(keys);
            java.util.Set<String> all = new java.util.HashSet<>(prefs(c).getStringSet("bizSeen", new java.util.HashSet<>()));
            for (int i = 0; i < a.length(); i++) all.add(a.getString(i));
            prefs(c).edit().putStringSet("bizSeen", all).apply();
        } catch (JSONException e) { android.util.Log.w("EcoSales", "bad list"); }
    }

    void check() throws Exception {
        leads();
        try { approvals(); } catch (Exception e) { android.util.Log.w("EcoSales", "approvals not checked"); }
    }

    /** Payments and entries waiting for this person in Business. The first check only remembers what is there. */
    void approvals() throws Exception {
        SharedPreferences s = prefs(this);
        String token = s.getString("token", null), api = s.getString("api", null), biz = s.getString("biz", "");
        if (token == null || api == null || biz.isEmpty()) return;
        JSONObject p = post(api, new JSONObject().put("app", "sales").put("action", "biz").put("token", token));
        if (!p.optBoolean("ok")) return;
        JSONObject o = post(biz, new JSONObject().put("action", "oneAlerts").put("pass", p.getString("pass")));
        if (!o.optBoolean("ok")) return;
        JSONArray a = o.getJSONArray("items");
        java.util.Set<String> old = s.getStringSet("bizSeen", null), now = new java.util.HashSet<>();
        Notification.InboxStyle box = new Notification.InboxStyle(); String first = ""; int n = 0;
        for (int i = 0; i < a.length(); i++) {
            String k = a.getJSONObject(i).getString("k"), t = a.getJSONObject(i).getString("t");
            now.add(k);
            if (old == null || old.contains(k)) continue;
            if (n++ == 0) first = t;
            box.addLine(t);
        }
        s.edit().putStringSet("bizSeen", now).apply();
        if (n > 0) show(n == 1 ? "EcoPurify Business" : n + " new in Business", first, box);
    }

    static JSONObject post(String url, JSONObject d) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(20000); c.setReadTimeout(45000);
        c.setDoOutput(true); c.setRequestProperty("Content-Type", "text/plain;charset=utf-8");
        c.getOutputStream().write(d.toString().getBytes("UTF-8"));
        StringBuilder sb = new StringBuilder();
        BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"));
        for (String l; (l = r.readLine()) != null; ) sb.append(l);
        return new JSONObject(sb.toString());
    }

    void leads() throws Exception {
        SharedPreferences s = prefs(this);
        String token = s.getString("token", null), api = s.getString("api", null);
        long since = s.getLong("since", 0);
        if (token == null || api == null || since == 0) return;
        JSONObject o = post(api, new JSONObject().put("app", "sales").put("action", "check").put("token", token).put("since", since));
        if (!o.optBoolean("ok")) { if ("signin".equals(o.optString("error"))) signedOut(this); return; }
        JSONArray a = o.getJSONArray("leads");
        if (a.length() == 0) return;
        Notification.InboxStyle box = new Notification.InboxStyle();
        long last = since; String first = "";
        for (int i = a.length() - 1; i >= 0; i--) {
            JSONObject l = a.getJSONObject(i);
            String t = l.optString("text", l.getString("name"));
            if (first.isEmpty()) first = t;
            box.addLine(t);
            last = Math.max(last, l.getLong("at"));
        }
        show(a.length() == 1 ? "EcoPurify One" : a.length() + (a.length() == 10 ? " or more" : "") + " new updates", first, box);
        s.edit().putLong("since", last).apply();
    }

    void show(String title, String text, Notification.Style style) {
        NotificationManager m = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            m.createNotificationChannel(new NotificationChannel("leads", "New leads and jobs", NotificationManager.IMPORTANCE_HIGH));
            b = new Notification.Builder(this, "leads");
        } else b = new Notification.Builder(this).setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, Main.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        m.notify((int) (System.currentTimeMillis() / 1000), b.setSmallIcon(R.drawable.drop).setColor(0xff0049ac).setContentTitle(title).setContentText(text)
            .setStyle(style).setAutoCancel(true).setContentIntent(open).setVisibility(Notification.VISIBILITY_PRIVATE).build());
    }
}
