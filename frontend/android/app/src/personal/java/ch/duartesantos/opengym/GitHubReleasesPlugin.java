package ch.duartesantos.opengym;

import android.app.AlertDialog;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.text.InputType;
import android.util.Base64;
import android.view.View;
import android.widget.EditText;
import android.widget.FrameLayout;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * The releases of the private repository this build updates from (BuildConfig.UPDATE_REPO,
 * docs/COLOSSUS_UPDATES.md), read with the owner's GitHub token (lib/update.js).
 *
 * The page never sees the token: it is typed into a dialog of the phone's own (askToken), kept
 * encrypted with a key that never leaves the Android Keystore, and sent to api.github.com for this
 * one repository only. Its file is left out of Android's backups (res/xml/backup_rules.xml).
 */
@CapacitorPlugin(name = "GitHubReleases")
public class GitHubReleasesPlugin extends Plugin {

    static final String PREFS = "colossus_update";
    private static final String TOKEN = "token";
    private static final String KEY_ALIAS = "colossus-update-token";
    private static final String CIPHER = "AES/GCM/NoPadding";
    private static final int IV = 12;
    private static final String API = "https://api.github.com/repos/" + BuildConfig.UPDATE_REPO + "/releases/";

    /** Whether a token is kept: { set }. */
    @PluginMethod
    public void hasToken(PluginCall call) {
        call.resolve(new JSObject().put("set", token() != null));
    }

    /** Asks for the token. { set }: whether one is kept now. Saving an empty field forgets it. */
    @PluginMethod
    public void askToken(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            EditText field = new EditText(getActivity());
            field.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
            field.setHint("github_pat_…");
            if (Build.VERSION.SDK_INT >= 26) field.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
            FrameLayout box = new FrameLayout(getActivity());
            int pad = Math.round(20 * getContext().getResources().getDisplayMetrics().density);
            box.setPadding(pad, 0, pad, 0);
            box.addView(field);
            new AlertDialog.Builder(getActivity())
                    .setTitle(call.getString("title", "GitHub token"))
                    .setMessage(call.getString("message", ""))
                    .setView(box)
                    .setPositiveButton(call.getString("save", "Save"), (d, w) -> {
                        try {
                            keep(field.getText().toString().trim());
                            hasToken(call);
                        } catch (Exception e) {
                            call.reject("Could not keep the token");
                        }
                    })
                    .setNegativeButton(call.getString("cancel", "Cancel"), (d, w) -> hasToken(call))
                    .setOnCancelListener(d -> hasToken(call))
                    .show();
        });
    }

    /** GitHub's answer about the latest release: { body }. */
    @PluginMethod
    public void latest(PluginCall call) {
        run(call, () -> {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            get(API + "latest", "application/vnd.github+json", out, false);
            call.resolve(new JSObject().put("body", out.toString("UTF-8")));
        });
    }

    /** A small file of the release, such as the checksum: { text }. */
    @PluginMethod
    public void text(PluginCall call) {
        run(call, () -> {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            get(asset(call), "application/octet-stream", out, false);
            call.resolve(new JSObject().put("text", out.toString("UTF-8")));
        });
    }

    /** The APK, into the cache under the name InstallPlugin takes; "progress" events on the way. */
    @PluginMethod
    public void download(PluginCall call) {
        String name = call.getString("fileName");
        if (!UpdateFile.nameOk(name)) {
            call.reject("not an update file name");
            return;
        }
        run(call, () -> {
            File file = new File(getContext().getCacheDir(), name);
            try (OutputStream out = new FileOutputStream(file)) {
                get(asset(call), "application/octet-stream", out, true);
            } catch (Exception e) {
                file.delete();
                throw e;
            }
            call.resolve();
        });
    }

    // ---- GitHub ----

    private interface Job { void run() throws Exception; }

    /** The token is missing or GitHub does not take it for this repository. */
    private static final class Refused extends IOException {
        Refused(String why) { super(why); }
    }

    private void run(PluginCall call, Job job) {
        execute(() -> {
            try {
                job.run();
            } catch (Refused e) {
                call.reject(e.getMessage(), "token");
            } catch (Exception e) {
                call.reject(e.getMessage() == null ? "GitHub could not be reached" : e.getMessage());
            }
        });
    }

    private static String asset(PluginCall call) throws IOException {
        String url = call.getString("url", "");
        if (!UpdateFile.assetOk(url, API)) throw new IOException("not a file of this repository's releases");
        return url;
    }

    /**
     * GitHub answers a file's address with a redirect to its storage. The token goes to GitHub only:
     * storage refuses a request that carries it, and has no business seeing it.
     */
    private void get(String url, String accept, OutputStream out, boolean progress) throws IOException {
        String token = token();
        if (token == null) throw new Refused("no token");
        HttpURLConnection c = open(url);
        try {
            c.setInstanceFollowRedirects(false);
            c.setRequestProperty("Authorization", "Bearer " + token);
            c.setRequestProperty("Accept", accept);
            int status = c.getResponseCode();
            if (status >= 300 && status < 400) {
                String to = c.getHeaderField("Location");
                c.disconnect();
                if (to == null || !to.startsWith("https://")) throw new IOException("GitHub " + status);
                c = open(to);
                status = c.getResponseCode();
            } else if (status == 401 || status == 403 || status == 404) {
                throw new Refused("GitHub " + status);
            }
            if (status != 200) throw new IOException("GitHub " + status);
            long total = c.getContentLength(), got = 0, told = 0;
            byte[] buf = new byte[1 << 16];
            try (InputStream in = c.getInputStream()) {
                for (int n; (n = in.read(buf)) > 0; ) {
                    out.write(buf, 0, n);
                    got += n;
                    if (progress && (got - told > 500_000 || got == total)) {
                        told = got;
                        notifyListeners("progress", new JSObject().put("bytes", got).put("contentLength", total));
                    }
                }
            }
        } finally {
            c.disconnect();
        }
    }

    private static HttpURLConnection open(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15_000);
        c.setReadTimeout(30_000);
        c.setUseCaches(false);
        c.setRequestProperty("User-Agent", "Colossus");
        return c;
    }

    // ---- the token ----

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private void keep(String token) throws Exception {
        if (token.isEmpty()) {
            prefs().edit().remove(TOKEN).apply();
            return;
        }
        Cipher cipher = Cipher.getInstance(CIPHER);
        cipher.init(Cipher.ENCRYPT_MODE, key());
        byte[] iv = cipher.getIV(), sealed = cipher.doFinal(token.getBytes(StandardCharsets.UTF_8));
        byte[] all = Arrays.copyOf(iv, iv.length + sealed.length);
        System.arraycopy(sealed, 0, all, iv.length, sealed.length);
        prefs().edit().putString(TOKEN, Base64.encodeToString(all, Base64.NO_WRAP)).apply();
    }

    private String token() {
        String kept = prefs().getString(TOKEN, null);
        if (kept == null) return null;
        try {
            byte[] all = Base64.decode(kept, Base64.NO_WRAP);
            Cipher cipher = Cipher.getInstance(CIPHER);
            cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, all, 0, IV));
            return new String(cipher.doFinal(all, IV, all.length - IV), StandardCharsets.UTF_8);
        } catch (Exception e) {
            // The phone's key is gone (a restore, a system change): the token has to be typed again.
            prefs().edit().remove(TOKEN).apply();
            return null;
        }
    }

    private static SecretKey key() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        SecretKey have = (SecretKey) store.getKey(KEY_ALIAS, null);
        if (have != null) return have;
        KeyGenerator maker = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        maker.init(new KeyGenParameterSpec.Builder(KEY_ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build());
        return maker.generateKey();
    }
}
