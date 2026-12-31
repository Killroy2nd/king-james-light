// [PHONE APP: THE PAGES INSIDE THE PACKAGE]
// The app asks for its files at an address that does not exist on the internet.
// They are answered here from the package. Any other address is refused.
package __PACKAGE__;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

class Pages extends WebViewClient {
    static final String HOME = "https://king-james.invalid/";     // .invalid can never be a real address. Never change it: notes belong to this address
    private final MainActivity app;
    Pages(MainActivity app) { this.app = app; }

    private static String kind(String file) {
        String end = file.substring(file.lastIndexOf('.') + 1);
        switch (end) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "woff2": return "font/woff2";
            default: return "application/octet-stream";
        }
    }

    private static WebResourceResponse nothing() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not here", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    @Override public WebResourceResponse shouldInterceptRequest(WebView web, WebResourceRequest asked) {
        Uri u = asked.getUrl();
        String scheme = u.getScheme();
        if ("blob".equals(scheme) || "data".equals(scheme) || "content".equals(scheme)) return null;
        if (!u.toString().startsWith(HOME) || u.getPath() == null) return nothing();
        try {
            String file = u.getPath().substring(1);
            return new WebResourceResponse(kind(file), "utf-8", 200, "OK", Collections.singletonMap("Cache-Control", "no-store"), app.getAssets().open("app/" + file));
        } catch (IOException missing) {
            return nothing();
        }
    }

    // A verse by e-mail or text message goes to the phone's own app for it
    @Override public boolean shouldOverrideUrlLoading(WebView web, WebResourceRequest asked) {
        Uri u = asked.getUrl();
        if (u.toString().startsWith(HOME)) return false;
        String scheme = u.getScheme();
        if ("mailto".equals(scheme) || "sms".equals(scheme)) {
            try { app.startActivity(new Intent(Intent.ACTION_SENDTO, u)); }
            catch (ActivityNotFoundException e) { app.device.say("There is no app for this on the phone."); }
        }
        return true;
    }

    // Short of memory, the phone may stop the page. Then the window simply opens again
    @Override public boolean onRenderProcessGone(WebView web, RenderProcessGoneDetail detail) {
        app.recreate();
        return true;
    }

    /** "Open a file" in the page: the phone's own file window */
    static class Picker extends WebChromeClient {
        private final MainActivity app;
        Picker(MainActivity app) { this.app = app; }

        @Override public boolean onShowFileChooser(WebView web, ValueCallback<Uri[]> answer, FileChooserParams how) {
            if (app.opening != null) app.opening.onReceiveValue(null);
            app.opening = answer;
            Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
            try { app.startActivityForResult(pick, MainActivity.OPEN); }
            catch (ActivityNotFoundException e) { app.opening = null; return false; }
            return true;
        }
    }
}
