// [PHONE APP: WHAT THE PHONE DOES FOR THE APP]
// The page calls these as window.KingJamesDevice (see app/device.js). Nothing here reads
// anything about the person or the phone, and nothing is sent anywhere by itself.
//   [SECTION: FILES]  [SECTION: SHARE AND COPY]  [SECTION: SCREEN]  [SECTION: VOICE]
package __PACKAGE__;

import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;  //@ aloud
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.widget.Toast;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONObject;

public class Device {
    private static final String PLAY = "com.android.vending";        // the name of Google Play on a phone
    private static final int LARGEST = 20000000;                     // bytes of a backup file, as in core/backup-file.js
    private final MainActivity app;
    private File file;                  // the finished file, until the person has chosen a place
    private String kind = "";
    private OutputStream writing;
    private int saveNumber;
    volatile Uri given;                 // a backup file that was tapped outside the app, until the page has asked for it
    private final Voice voice;  //@ aloud

    Device(MainActivity app) {
        this.app = app;
        voice = new Voice(app, this);  //@ aloud
    }

    void close() {
        voice.close();  //@ aloud
    }

    /** Tells the page how a job went: "done", "stopped" (by the person) or "failed" */
    void answer(int number, String how, String words) {
        String call = "window.KingJamesAnswer(" + number + ",\"" + how + "\"," + JSONObject.quote(words) + ")";
        app.runOnUiThread(() -> { if (!app.isDestroyed()) app.web.evaluateJavascript(call, null); });
    }

    void say(String words) { app.runOnUiThread(() -> Toast.makeText(app, words, Toast.LENGTH_LONG).show()); }

    // [SECTION: FILES]   a PDF or backup comes in pieces, then the person picks where it goes
    @JavascriptInterface public void fileStart(String name, String type) throws IOException {
        File folder = new File(app.getCacheDir(), "share");
        folder.mkdirs();
        File[] old = folder.listFiles();
        if (old != null) for (File f : old) f.delete();
        if (writing != null) writing.close();
        file = new File(folder, name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "-"));
        kind = type;
        writing = new FileOutputStream(file);
    }

    @JavascriptInterface public void fileAdd(String piece) throws IOException { writing.write(Base64.decode(piece, Base64.DEFAULT)); }

    private void finished() throws IOException { if (writing != null) writing.close(); writing = null; }

    @JavascriptInterface public void fileSave(int number) {
        saveNumber = number;
        try {
            finished();
            Intent where = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(kind).putExtra(Intent.EXTRA_TITLE, file.getName());
            app.runOnUiThread(() -> {
                try { app.startActivityForResult(where, MainActivity.SAVE); }
                catch (ActivityNotFoundException e) { answer(number, "failed", ""); }
            });
        } catch (IOException e) { answer(number, "failed", ""); }
    }

    /** The words of a backup file that was tapped outside the app. "" = none, "?" = it cannot be read or is far too large */
    @JavascriptInterface public String openedFile() {
        Uri place = given;
        given = null;
        if (place == null) return "";
        try (InputStream in = app.getContentResolver().openInputStream(place)) {
            ByteArrayOutputStream all = new ByteArrayOutputStream();
            byte[] some = new byte[65536];
            for (int n; (n = in.read(some)) > 0; ) { all.write(some, 0, n); if (all.size() > LARGEST) return "?"; }
            return all.size() == 0 ? "?" : all.toString("UTF-8");
        } catch (IOException | RuntimeException e) { return "?"; }
    }

    /** The person picked a place (or none) */
    void savePlace(Uri place) {
        int number = saveNumber;
        if (place == null) { answer(number, "stopped", ""); return; }
        if (file == null || !file.exists()) { answer(number, "failed", ""); return; }
        new Thread(() -> {
            try (InputStream in = new FileInputStream(file); OutputStream out = app.getContentResolver().openOutputStream(place, "wt")) {
                byte[] some = new byte[65536];
                for (int n; (n = in.read(some)) > 0; ) out.write(some, 0, n);
                answer(number, "done", "");
            } catch (IOException | RuntimeException e) { answer(number, "failed", ""); }
        }).start();
    }

    // [SECTION: SHARE AND COPY]
    private void share(Intent what, String title) {
        app.runOnUiThread(() -> app.startActivity(Intent.createChooser(what, title)));
    }

    @JavascriptInterface public void shareText(String title, String text) {
        share(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, title).putExtra(Intent.EXTRA_TEXT, text), title);
    }

    @JavascriptInterface public void fileShare(String title) throws IOException {
        finished();
        Uri u = Shared.address(app, file);
        Intent send = new Intent(Intent.ACTION_SEND).setType(kind).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        send.setClipData(ClipData.newRawUri("", u));
        share(send, title);
    }

    @JavascriptInterface public void copyText(String text) {
        app.runOnUiThread(() -> app.getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Bible verse", text)));
    }

    /** Did Google Play put the app on this phone? Then new versions may only come from there (a rule of Google) */
    @JavascriptInterface public boolean fromPlay() {
        PackageManager apps = app.getPackageManager();
        try {
            String by = Build.VERSION.SDK_INT >= 30 ? apps.getInstallSourceInfo(app.getPackageName()).getInstallingPackageName() : apps.getInstallerPackageName(app.getPackageName());
            return PLAY.equals(by);
        } catch (PackageManager.NameNotFoundException e) { return false; }
    }

    /** The place with the newest version: Google Play, or the page with the files in the phone's browser. This app itself cannot go online */
    @JavascriptInterface public void openDownloads(int number) {
        Intent page = fromPlay() ? new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + app.getPackageName())).setPackage(PLAY)
            : new Intent(Intent.ACTION_VIEW, Uri.parse("https://github.com/Killroy2nd/king-james-__ID__/releases/latest")).addCategory(Intent.CATEGORY_BROWSABLE);
        app.runOnUiThread(() -> {
            try { app.startActivity(page); answer(number, "done", ""); }
            catch (ActivityNotFoundException | SecurityException e) { answer(number, "failed", ""); }
        });
    }

    // [SECTION: SCREEN]
    @JavascriptInterface public void fullScreen(boolean on) { app.runOnUiThread(() -> app.fullScreen(on)); }
    @JavascriptInterface public boolean isDark() { return app.isDark(); }

    /** "rgb(246, 242, 232)": the phone's own bars take the color of the page */
    @JavascriptInterface public void barColor(String css) {
        Matcher m = Pattern.compile("rgba?\\((\\d+), (\\d+), (\\d+)").matcher(css);
        if (!m.find()) return;
        int color = Color.rgb(Integer.parseInt(m.group(1)), Integer.parseInt(m.group(2)), Integer.parseInt(m.group(3)));
        app.runOnUiThread(() -> app.barColor(color));
    }

//@begin aloud
    // [SECTION: VOICE]   the voice that belongs to the phone, see Voice.java
    void voicesReady() { app.runOnUiThread(() -> { if (!app.isDestroyed()) app.web.evaluateJavascript("window.KingJamesVoices && window.KingJamesVoices()", null); }); }
    @JavascriptInterface public String voices() { return voice.list(); }
    @JavascriptInterface public void speak(int number, String text, String lang, double rate, double pitch, String name) { voice.speak(number, text, lang, (float) rate, (float) pitch, name); }
    @JavascriptInterface public void stopSpeaking() { voice.stop(); }

    /** While reading, the screen stays on and other sound (music) makes room */
    @JavascriptInterface public void reading(boolean on) {
        voice.holdSound(on);
        app.runOnUiThread(() -> app.keepOn(on));
    }

    /** A call or another player needs the sound: the page pauses */
    void pauseReading() { app.runOnUiThread(() -> { if (!app.isDestroyed()) app.web.evaluateJavascript("window.KingJamesPause && window.KingJamesPause()", null); }); }

    /** The phone's own page for voices. It lies in a slightly different place on some phones */
    @JavascriptInterface public void voiceSettings() {
        app.runOnUiThread(() -> {
            voice.mayHaveChanged = true;
            for (String place : new String[] { "com.android.settings.TTS_SETTINGS", Settings.ACTION_ACCESSIBILITY_SETTINGS, Settings.ACTION_SETTINGS }) {
                try { app.startActivity(new Intent(place)); return; } catch (ActivityNotFoundException | SecurityException e) { /* try the next */ }
            }
        });
    }

    void backAgain() { voice.lookAgain(); }
//@end
//@begin audiofile
    @JavascriptInterface public boolean canMakeAudio() { return true; }
    @JavascriptInterface public void makeAudio(int number, String text) { voice.toFile(number, text); }
//@end
}
