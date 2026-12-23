package ch.duartesantos.opengym;

import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Keeps the page off the network, as in openGym Offline: a WebView blocks its network loads by
 * default in an app without INTERNET, and this build has INTERNET for the updater, so it says so
 * itself. The app's own files are not affected (Capacitor answers those before the network). Plugins
 * load before the first page does.
 */
@CapacitorPlugin(name = "PageNetwork")
public class PageNetworkPlugin extends Plugin {

    @Override
    public void load() {
        getBridge().getWebView().getSettings().setBlockNetworkLoads(true);
    }
}
