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
    static Uri uri(File f) { return Uri.parse("content://io.ecopurify.sales.shots/" + f.getName()); }

    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        String n = String.valueOf(u.getLastPathSegment());
        if (!n.matches("p\\d+\\.jpg")) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(new File(dir(getContext()), n), ParcelFileDescriptor.parseMode(mode));
    }
    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return "image/jpeg"; }
    /** Some camera apps ask for the name and size before they write. */
    @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
        String n = String.valueOf(u.getLastPathSegment());
        if (!n.matches("p\\d+\\.jpg")) return null;
        MatrixCursor c = new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
        c.addRow(new Object[]{n, new File(dir(getContext()), n).length()});
        return c;
    }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
}
