// [PHONE APP: SHARE A FINISHED PDF OR BACKUP]
// Lets the app that the person picked read this one file, and nothing else.
package __PACKAGE__;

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

public class Shared extends ContentProvider {
    static Uri address(Context c, File f) {
        return new Uri.Builder().scheme("content").authority(c.getPackageName() + ".shared").appendPath(f.getName()).build();
    }

    private File find(Uri u) throws FileNotFoundException {
        String name = u.getLastPathSegment();
        File f = new File(new File(getContext().getCacheDir(), "share"), name == null ? "" : new File(name).getName());
        if (!f.isFile()) throw new FileNotFoundException();
        return f;
    }

    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        if (!"r".equals(mode)) throw new FileNotFoundException("only for reading");
        return ParcelFileDescriptor.open(find(u), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override public Cursor query(Uri u, String[] columns, String where, String[] args, String order) {
        MatrixCursor c = new MatrixCursor(new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE });
        try { File f = find(u); c.addRow(new Object[] { f.getName(), f.length() }); } catch (FileNotFoundException e) { /* an empty answer */ }
        return c;
    }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { String name = String.valueOf(u); return name.endsWith(".pdf") ? "application/pdf" : name.endsWith(".json") ? "application/json" : "application/octet-stream"; }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String where, String[] args) { return 0; }
    @Override public int update(Uri u, ContentValues v, String where, String[] args) { return 0; }
}
