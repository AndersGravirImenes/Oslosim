// Lends the camera app one file to put a photo in, and lets the web view read it. The file is in the app's own cache and is replaced by the next photo.
package no.oslosim.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

public class Shot extends ContentProvider {
    static final Uri AT = Uri.parse("content://no.oslosim.app.shot/photo.jpg");
    static File file(Context c) { return new File(c.getCacheDir(), "photo.jpg"); }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return "image/jpeg"; }
    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        if (!AT.equals(u)) throw new FileNotFoundException(); return ParcelFileDescriptor.open(file(getContext()), ParcelFileDescriptor.parseMode(mode));
    }
    // the web view asks for the name and the size
    @Override public Cursor query(Uri u, String[] want, String where, String[] args, String order) {
        String[] C = want != null ? want : new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE }; Object[] row = new Object[C.length];
        for (int i = 0; i < C.length; i++) row[i] = C[i].equals(OpenableColumns.DISPLAY_NAME) ? "photo.jpg" : C[i].equals(OpenableColumns.SIZE) ? file(getContext()).length() : null;
        MatrixCursor c = new MatrixCursor(C, 1); c.addRow(row); return c;
    }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String where, String[] args) { return 0; }
    @Override public int update(Uri u, ContentValues v, String where, String[] args) { return 0; }
}
