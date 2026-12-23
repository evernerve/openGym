package ch.duartesantos.opengym;

import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * The give at the end of a scroll. MainActivity.stopOverscrollStretch turns Android's stretch off,
 * because the tab bar stretched along with the page. A running workout has no tab bar, so there
 * the page gets it back and its list ends the way a native one does instead of stopping dead
 * (App.jsx, lib/edge-stretch.ts: window.ColossusEdge.stretch(on)).
 */
@CapacitorPlugin(name = "EdgeStretch")
public class EdgeStretchPlugin extends Plugin {
    static int modeFor(boolean on) {
        return on ? View.OVER_SCROLL_IF_CONTENT_SCROLLS : View.OVER_SCROLL_NEVER;
    }

    static final class Bridge {
        private final WebView web;
        Bridge(WebView web) { this.web = web; }
        /** Called on the page's own thread; a view is only touched on the UI thread. */
        @JavascriptInterface
        public void stretch(boolean on) { web.post(() -> web.setOverScrollMode(modeFor(on))); }
    }

    @Override
    public void load() {
        WebView web = getBridge() != null ? getBridge().getWebView() : null;
        if (web != null) web.addJavascriptInterface(new Bridge(web), "ColossusEdge");
    }
}
