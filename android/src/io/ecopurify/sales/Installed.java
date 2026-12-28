package io.ecopurify.sales;

import android.content.*;
import android.content.pm.PackageInstaller;

/** Android's answer about a new version. Not exported, so no other app can send it. */
public class Installed extends BroadcastReceiver {
    @SuppressWarnings("deprecation") @Override public void onReceive(Context c, Intent i) {
        int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, -99);
        Pages.Told t = Pages.told; String m = "";
        if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent ask = i.getParcelableExtra(Intent.EXTRA_INTENT);
            if (ask == null) return;
            try { c.startActivity(ask.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return; } catch (RuntimeException e) { m = "Android could not open the installer."; }
        } else if (st > 0) m = st == PackageInstaller.STATUS_FAILURE_ABORTED ? "Not updated. Tap Update to try again." : "The update could not be installed. Tap Update to try again.";
        if (st != PackageInstaller.STATUS_SUCCESS && t != null) t.say("window.epApk&&epApk(" + org.json.JSONObject.quote(m) + ",true)");
    }
}
