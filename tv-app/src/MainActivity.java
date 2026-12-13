package site.enteundhase.tv;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

/**
 * Huelle fuer den Fire TV Stick: zeigt das Spiel von der Live-Adresse im Vollbild.
 * Jeder Push auf main ist damit sofort auf dem Fernseher, ohne Neuinstallation.
 */
public class MainActivity extends Activity {
    private static final String SPIEL = "https://ente-und-hase.vercel.app/?tv=1";
    private static final String OFFLINE =
        "<html><body style='margin:0;height:100vh;display:flex;flex-direction:column;align-items:center;"
        + "justify-content:center;background:#1d2433;color:#f4efe3;font-family:sans-serif;font-size:5vh'>"
        + "<p>Keine Verbindung zum Spiel.</p>"
        + "<button autofocus onclick=\"location.href='" + SPIEL + "'\" style='font-size:5vh;padding:2vh 4vw;"
        + "border-radius:2vh;border:0;background:#6a994e;color:#fff'>Nochmal versuchen</button>"
        + "</body></html>";

    private WebView web;
    private long letztesZurueck = 0;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUserAgentString(s.getUserAgentString() + " EnteUndHaseTV/1");

        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    view.loadDataWithBaseURL(null, OFFLINE, "text/html", "utf-8", null);
                }
            }
        });

        setContentView(web);
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        web.requestFocus();
        web.loadUrl(SPIEL);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
            web.requestFocus();
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        int code = event.getKeyCode();

        // Zurueck: einmal = Hinweis (und Escape ans Spiel), zweimal innerhalb von 2 s = beenden
        if (code == KeyEvent.KEYCODE_BACK) {
            if (event.getAction() == KeyEvent.ACTION_UP) {
                long jetzt = System.currentTimeMillis();
                if (jetzt - letztesZurueck < 2000) {
                    finish();
                } else {
                    letztesZurueck = jetzt;
                    Toast.makeText(this, "Nochmal drücken zum Beenden", Toast.LENGTH_SHORT).show();
                    taste(KeyEvent.KEYCODE_ESCAPE);
                }
            }
            return true;
        }

        // Mitteltaste der Fernbedienung kommt im Spiel als Enter an
        if (code == KeyEvent.KEYCODE_DPAD_CENTER) {
            return super.dispatchKeyEvent(new KeyEvent(
                event.getDownTime(), event.getEventTime(), event.getAction(),
                KeyEvent.KEYCODE_ENTER, event.getRepeatCount(), event.getMetaState()));
        }
        return super.dispatchKeyEvent(event);
    }

    private void taste(int code) {
        long t = android.os.SystemClock.uptimeMillis();
        super.dispatchKeyEvent(new KeyEvent(t, t, KeyEvent.ACTION_DOWN, code, 0));
        super.dispatchKeyEvent(new KeyEvent(t, t, KeyEvent.ACTION_UP, code, 0));
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
