package io.ecopurify.sales;

import android.content.*;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.os.ParcelFileDescriptor;
import java.io.File;
import java.io.FileNotFoundException;

/** Gives the camera one private file to write a job photo into. Older photos are deleted each time. */
public class Shots extends ContentProvider {
    static File dir(Context c) { File d = new File(c.getCacheDir(), "shots"); d.mkdirs(); return d; }
    static File fresh(Context c) {
        File[] old = dir(c).listFiles();
        if (old != null) for (File f : old) if (f.lastModified() < System.currentTimeMillis() - 600000) f.delete();
        return new File(dir(c), "p" + System.currentTimeMillis() + ".jpg");
    }
    /** Saves a file made in Business. Android 10 and newer: the phone's Downloads. Older: the app's own folder, ready to open or share. */
    static Uri keep(Context c, String name, String type, byte[] data) throws java.io.IOException {
        if (android.os.Build.VERSION.SDK_INT >= 29) {
            ContentValues v = new ContentValues();
            v.put(OpenableColumns.DISPLAY_NAME, name); v.put("mime_type", type);
            ContentResolver r = c.getContentResolver();
            Uri u = r.insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (u == null) throw new java.io.IOException("no place");
            try (java.io.OutputStream o = r.openOutputStream(u)) { o.write(data); }
            return u;
        }
        File d = new File(c.getFilesDir(), "files"); d.mkdirs();
        try (java.io.OutputStream o = new java.io.FileOutputStream(new File(d, name))) { o.write(data); }
        return new Uri.Builder().scheme("content").authority("io.ecopurify.sales.shots").appendPath("files").appendPath(name).build();
    }
    /** Only two private folders can be read: job photos and saved files. */
    static File file(Context c, Uri u) {
        String n = String.valueOf(u.getLastPathSegment());
        if (u.getPathSegments().size() == 2 && u.getPathSegments().get(0).equals("files") && !n.contains("/") && !n.startsWith(".")) return new File(new File(c.getFilesDir(), "files"), n);
        return n.matches("p\\d+\\.jpg") && u.getPathSegments().size() == 1 ? new File(dir(c), n) : null;
    }
    static Uri uri(File f) { return Uri.parse("content://io.ecopurify.sales.shots/" + f.getName()); }

    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        File f = file(getContext(), u);
        if (f == null) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(f, ParcelFileDescriptor.parseMode(mode));
    }
    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { String n = String.valueOf(u.getLastPathSegment()); return n.endsWith(".pdf") ? "application/pdf" : n.endsWith(".csv") ? "text/csv" : n.endsWith(".jpg") ? "image/jpeg" : "application/octet-stream"; }
    /** Some camera apps ask for the name and size before they write. */
    @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
        File f = file(getContext(), u);
        if (f == null) return null;
        MatrixCursor c = new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
        c.addRow(new Object[]{f.getName(), f.length()});
        return c;
    }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
}
