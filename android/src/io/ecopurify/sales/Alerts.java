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

    void check() throws Exception {
        SharedPreferences s = prefs(this);
        String token = s.getString("token", null), api = s.getString("api", null);
        long since = s.getLong("since", 0);
        if (token == null || api == null || since == 0) return;
        HttpURLConnection c = (HttpURLConnection) new URL(api).openConnection();
        c.setConnectTimeout(20000); c.setReadTimeout(45000);
        c.setDoOutput(true); c.setRequestProperty("Content-Type", "text/plain;charset=utf-8");
        byte[] body = new JSONObject().put("app", "sales").put("action", "check").put("token", token).put("since", since).toString().getBytes("UTF-8");
        c.getOutputStream().write(body);
        StringBuilder sb = new StringBuilder();
        BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"));
        for (String l; (l = r.readLine()) != null; ) sb.append(l);
        JSONObject o = new JSONObject(sb.toString());
        if (!o.optBoolean("ok")) { if ("signin".equals(o.optString("error"))) s.edit().clear().apply(); return; }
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
