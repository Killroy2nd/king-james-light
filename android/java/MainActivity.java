// [PHONE APP: THE WINDOW]
// One window with one web view that shows the app from inside the package.
// The app has no internet permission. Everything it does with the phone is in Device.java.
//   [SECTION: START]  [SECTION: BARS AND SCREEN]  [SECTION: BACK BUTTON]  [SECTION: FILES]
package __PACKAGE__;

import android.app.Activity;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;  //@ aloud
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;

public class MainActivity extends Activity {
    static final int SAVE = 1, OPEN = 2;
    WebView web;
    Device device;
    ValueCallback<Uri[]> opening;      // the page waits for a picked file
    private FrameLayout frame;
    private boolean full;

    // [SECTION: START]
    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        frame = new FrameLayout(this);
        web = new WebView(this);
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(frame);
        frame.setOnApplyWindowInsetsListener((v, insets) -> { keepClear(insets); return insets; });
        barColor(Color.parseColor("#f6f2e8"));

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);              // notes, marks and settings
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);             // to read a backup that the person picked
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(Math.min(130, s.getTextZoom()));   // follows the phone, but the buttons must still fit

        device = new Device(this);
        web.addJavascriptInterface(device, "KingJamesDevice");
        web.setWebViewClient(new Pages(this));
        web.setWebChromeClient(new Pages.Picker(this));
        if (saved == null) keepGiven(getIntent());
        web.loadUrl(Pages.HOME + "index.html");
        if (Build.VERSION.SDK_INT >= 33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::goBack);
    }

//@begin aloud
    @Override protected void onResume() { super.onResume(); device.backAgain(); }       // voices may have been added meanwhile

    void keepOn(boolean on) {
        int flag = WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON;
        if (on) getWindow().addFlags(flag); else getWindow().clearFlags(flag);
    }
//@end

    @Override protected void onDestroy() {
        device.close();
        frame.removeAllViews();
        web.destroy();
        super.onDestroy();
    }

    // [SECTION: BARS AND SCREEN]   the page keeps clear of the clock, the camera hole and the keyboard
    private void keepClear(WindowInsets insets) {
        if (Build.VERSION.SDK_INT >= 30) {
            int kinds = WindowInsets.Type.displayCutout() | WindowInsets.Type.ime() | (full ? 0 : WindowInsets.Type.systemBars());
            Insets i = insets.getInsets(kinds);
            frame.setPadding(i.left, i.top, i.right, i.bottom);
        } else {
            frame.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
        }
    }

    boolean isDark() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    void barColor(int color) {
        frame.setBackgroundColor(color);
        web.setBackgroundColor(color);
        getWindow().setStatusBarColor(color);
        getWindow().setNavigationBarColor(color);
        boolean light = Color.luminance(color) > 0.4;
        if (Build.VERSION.SDK_INT >= 30) {
            int both = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            getWindow().getInsetsController().setSystemBarsAppearance(light ? both : 0, both);
        } else if (!full) {
            frame.setSystemUiVisibility(light ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0);
        }
    }

    void fullScreen(boolean on) {
        full = on;
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            if (on) c.hide(WindowInsets.Type.systemBars()); else c.show(WindowInsets.Type.systemBars());
        } else {
            frame.setSystemUiVisibility(on ? View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION : 0);
        }
        frame.requestApplyInsets();
    }

    // [SECTION: BACK BUTTON]   first it closes what is open in the app; with nothing open it leaves
    private void goBack() {
        web.evaluateJavascript("!!(window.KingJamesBack && window.KingJamesBack())", closed -> { if (!"true".equals(closed)) finish(); });
    }

    @Override public void onBackPressed() { goBack(); }        // phones before Android 13

    // [SECTION: FILES]
    /** The person tapped a backup file and chose this app. The page asks for it (Device.openedFile) and shows what is in it; nothing else happens by itself */
    private boolean keepGiven(Intent i) {
        boolean file = i != null && Intent.ACTION_VIEW.equals(i.getAction()) && i.getData() != null && "content".equals(i.getData().getScheme()) && (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0;
        if (file) device.given = i.getData();
        return file;
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (keepGiven(i)) web.evaluateJavascript("window.KingJamesFile && window.KingJamesFile()", null);
    }

    // the phone's own file window has answered
    @Override protected void onActivityResult(int job, int result, Intent data) {
        Uri place = result == RESULT_OK && data != null ? data.getData() : null;
        if (job == SAVE) device.savePlace(place);
        if (job == OPEN && opening != null) {
            opening.onReceiveValue(place == null ? null : new Uri[] { place });
            opening = null;
        }
    }
}
