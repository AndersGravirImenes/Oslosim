package no.oslosim.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

// Zero-dependency ContentProvider exposing only cacheDir/capture.jpg to the camera intent.
public class PhotoProvider extends ContentProvider {
    private static final String PATH = "/capture.jpg";

    private File captureFile(Uri uri) throws FileNotFoundException {
        if (uri == null || !PATH.equals(uri.getPath()) || getContext() == null) {
            throw new FileNotFoundException("Not found: " + uri);
        }
        return new File(getContext().getCacheDir(), "capture.jpg");
    }

    @Override public boolean onCreate() { return true; }

    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        return ParcelFileDescriptor.open(captureFile(uri), ParcelFileDescriptor.parseMode(mode));
    }

    @Override public String getType(Uri uri) {
        return uri != null && PATH.equals(uri.getPath()) ? "image/jpeg" : null;
    }

    @Override public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
        if (uri == null || !PATH.equals(uri.getPath()) || getContext() == null) return null;
        File file = new File(getContext().getCacheDir(), "capture.jpg");
        String[] cols = projection != null && projection.length > 0 ? projection : new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE };
        Object[] row = new Object[cols.length];
        for (int i = 0; i < cols.length; i++) {
            if (OpenableColumns.DISPLAY_NAME.equals(cols[i])) row[i] = "capture.jpg";
            else if (OpenableColumns.SIZE.equals(cols[i])) row[i] = file.length();
        }
        MatrixCursor c = new MatrixCursor(cols, 1);
        c.addRow(row);
        return c;
    }

    @Override public Uri insert(Uri uri, ContentValues values) { return null; }
    @Override public int delete(Uri uri, String selection, String[] selectionArgs) { return 0; }
    @Override public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) { return 0; }
}
