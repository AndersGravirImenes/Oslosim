// The game as an Android app: one web view, and the whole city inside the app (see build.gradle). The game itself is the same files as on oslosim.no.
package no.oslosim.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Log;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.GeolocationPermissions;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Map;

public class Game extends Activity {
    // an address Google keeps free for files inside apps. It is never looked up on the network
    private static final String HOST = "appassets.androidplatform.net", START = "https://" + HOST + "/";
    private static final int PICK_FILE = 4102, ASK_PLACE = 4103;
    private static final Map<String, String> TYPES = Map.of("html", "text/html", "js", "text/javascript", "json", "application/json", "webmanifest", "application/manifest+json",
        "webp", "image/webp", "png", "image/png", "jpg", "image/jpeg", "woff2", "font/woff2", "woff", "font/woff", "ttf", "font/ttf");
    private static Update update; // one for the whole app, also when the window is made again
    private WebView web;
    private ValueCallback<Uri[]> filePick;
    private GeolocationPermissions.Callback place; private String placeFor; // waits for the answer from the player

    @Override protected void onCreate(Bundle old) {
        super.onCreate(old);
        if (Build.VERSION.SDK_INT >= 28) { // the map goes under the camera hole; the game keeps its buttons clear of it
            WindowManager.LayoutParams p = getWindow().getAttributes(); p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES; getWindow().setAttributes(p);
        }
        if (update == null) try {
            update = new Update(new java.io.File(getFilesDir(), "game"), Update.text(getAssets().open("game/files.txt")));
            ConnectivityManager net = getSystemService(ConnectivityManager.class); Update u = update;
            new Thread(() -> { try { Log.i("OsloSim", "new version ready: " + u.fetch("https://oslosim.no/", net::isActiveNetworkMetered)); } catch (IOException | RuntimeException e) { Log.i("OsloSim", "no new version: " + e); } }).start();
        } catch (IOException e) { Log.w("OsloSim", "only the game that came with the app", e); }
        open(login(getIntent()));
    }

    private void open(String at) {
        web = new WebView(this); web.setBackgroundColor(getColor(R.color.ground));
        // the field for the player's name made phones offer payment cards; nothing in the game is for autofill, and login is in the browser
        web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setGeolocationEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(true);
        web.setWebViewClient(new Files());
        web.setWebChromeClient(new Chrome());
        setContentView(web); web.loadUrl(START + at);
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String at = login(intent); if (at.isEmpty()) return;
        // the game reads the code when it starts, and a new # alone does not start it again
        WebView was = web; open(at); was.destroy();
    }

    // the code from oslosim://login#login=…, or nothing
    private static String login(Intent intent) {
        Uri d = intent == null ? null : intent.getData(); if (d == null || !"oslosim".equals(d.getScheme()) || !"login".equals(d.getHost())) return "";
        String f = String.valueOf(d.getEncodedFragment()); return f.matches("login=([0-9a-f]{64}|no)") ? "#" + f : "";
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        if (req == PICK_FILE && filePick != null) {
            Uri[] out = res == RESULT_OK ? WebChromeClient.FileChooserParams.parseResult(res, data) : null;
            // the camera app puts the photo in our file and often answers with nothing
            if (res == RESULT_OK && (out == null || out.length == 0 || out[0] == null)) out = Shot.file(this).length() > 0 ? new Uri[] { Shot.AT } : null;
            filePick.onReceiveValue(out);
            filePick = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    private boolean may(String p) { return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }
    private boolean mayPlace() { return may(Manifest.permission.ACCESS_FINE_LOCATION) || may(Manifest.permission.ACCESS_COARSE_LOCATION); }
    private void answerPlace(boolean yes) { GeolocationPermissions.Callback cb = place; place = null; if (cb != null) cb.invoke(placeFor, yes, false); }
    @Override public void onRequestPermissionsResult(int req, String[] what, int[] got) {
        super.onRequestPermissionsResult(req, what, got); if (req == ASK_PLACE) answerPlace(mayPlace());
    }

    private final class Chrome extends WebChromeClient {
        @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
            boolean ours = origin != null && HOST.equals(Uri.parse(origin).getHost()); if (!ours || mayPlace()) { cb.invoke(origin, ours, false); return; }
            answerPlace(false); place = cb; placeFor = origin; // from Android 12 both must be asked for together
            requestPermissions(new String[] { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }, ASK_PLACE);
        }
        @Override public void onGeolocationPermissionsHidePrompt() { place = null; }
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
            if (filePick != null) filePick.onReceiveValue(null);
            filePick = cb;
            Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
            pick.addCategory(Intent.CATEGORY_OPENABLE);
            pick.setType("image/*");
            Shot.file(Game.this).delete();
            Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, Shot.AT).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            cam.setClipData(ClipData.newRawUri("", Shot.AT));
            if (params.isCaptureEnabled()) try { startActivityForResult(cam, PICK_FILE); return true; } catch (ActivityNotFoundException e) { /* no camera app: pick a photo instead */ }
            Intent chooser = Intent.createChooser(pick, "Choose photo");
            chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[] { cam });
            try { startActivityForResult(chooser, PICK_FILE); return true; }
            catch (ActivityNotFoundException e) { filePick = null; cb.onReceiveValue(null); return false; }
        }
    }

    private final class Files extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl(); if (!HOST.equals(u.getHost())) return null;
            String p = u.getPath(); if (p == null || p.isEmpty() || p.equals("/")) p = "/index.html";
            String type = TYPES.getOrDefault(p.substring(p.lastIndexOf('.') + 1), "application/octet-stream");
            try {
                String n = p.substring(1); if (update != null && !update.has(n)) throw new IOException(n); java.io.File f = update == null ? null : update.file(n);
                InputStream in = f != null ? new FileInputStream(f) : getAssets().open("game" + p);
                if (p.equals("/index.html")) in = marked(in);
                return answer(200, "OK", type, in);
            } catch (IOException e) { return answer(404, "Not Found", "text/plain", new ByteArrayInputStream(new byte[0])); }
        }

        // other sites and /login/ open in the browser; /login/ returns via oslosim://login deep link
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl(); if (HOST.equals(u.getHost()) || !r.isForMainFrame()) return false;
            String s = String.valueOf(u.getScheme());
            if (s.equals("https") || s.equals("http") || s.equals("mailto")) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* no browser on the phone */ }
            return true;
        }

        // the phone may close the page to free memory while the app is in the background
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { open(""); v.destroy(); return true; }
    }

    private static WebResourceResponse answer(int code, String why, String type, InputStream in) {
        boolean text = type.startsWith("text/") || type.endsWith("json");
        return new WebResourceResponse(type, text ? "utf-8" : null, code, why, Collections.singletonMap("Cache-Control", "no-store"), in);
    }

    // app.js reads OSLO_APP: no button for the home screen, and nothing is missing without a network; OSLO_APP_BRIDGE enables login & camera
    private static InputStream marked(InputStream in) throws IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] q = new byte[8192];
        try (InputStream i = in) { for (int n; (n = i.read(q)) > 0; ) b.write(q, 0, n); }
        String s = new String(b.toByteArray(), StandardCharsets.UTF_8).replaceFirst("<head>", "<head><script>self.OSLO_APP='android';self.OSLO_APP_BRIDGE=1;</script>");
        return new ByteArrayInputStream(s.getBytes(StandardCharsets.UTF_8));
    }

    @Override public void onWindowFocusChanged(boolean on) {
        super.onWindowFocusChanged(on); if (!on) return;
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController(); getWindow().setDecorFitsSystemWindows(false);
            if (c != null) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); c.hide(WindowInsets.Type.systemBars()); }
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    // back leaves the privacy page. In the game it puts the app away, and the city is still there on return
    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); }
    // a paused page does not hear the answer about the position, and asks again
    @Override protected void onPause() { if (place == null) web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { super.onDestroy(); ((android.view.ViewGroup) web.getParent()).removeView(web); web.destroy(); }
}
