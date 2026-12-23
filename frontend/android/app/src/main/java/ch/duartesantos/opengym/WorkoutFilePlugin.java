package ch.duartesantos.opengym;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/**
 * A workout Claude made, handed to the app as a file or as text (lib/workout-file.js,
 * docs/CLAUDE_SHARE.md): "Open with" on a file and "Share" from another app both land here. The text
 * goes to the page as the `open` event, kept until the page listens so a cold start arrives; the page
 * checks it. One that cannot be read, or is far too big for a workout, arrives as `{ failed: true }`.
 */
@CapacitorPlugin(name = "WorkoutFile")
public class WorkoutFilePlugin extends Plugin {
    static final int MAX_BYTES = 256 * 1024;
    /** On an intent already passed on: a rebuilt activity gets the one it was started with again. */
    static final String SEEN = "colossus.workoutFileSeen";

    @Override
    public void load() {
        Activity a = getActivity();
        if (a != null) take(a.getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        take(intent);
    }

    /** A share, or a file opened: links (https, opengym) belong to the other plugins. */
    static boolean isForUs(String action, String scheme) {
        if ("android.intent.action.SEND".equals(action)) return true;
        return "android.intent.action.VIEW".equals(action) && "content".equalsIgnoreCase(scheme);
    }

    /** The whole stream as UTF-8, or null when it is longer than `max` bytes. */
    static String read(InputStream in, int max) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) {
            if (out.size() + n > max) return null;
            out.write(buf, 0, n);
        }
        return new String(out.toByteArray(), StandardCharsets.UTF_8);
    }

    private void take(Intent intent) {
        if (intent == null || !isForUs(intent.getAction(), intent.getScheme())) return;
        // Brought back from the recent apps, or the activity rebuilt: that workout was opened already.
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0 || intent.getBooleanExtra(SEEN, false)) return;
        intent.putExtra(SEEN, true);
        final Uri uri = fileOf(intent);
        if (uri == null) {
            CharSequence text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
            pass(text == null || text.length() > MAX_BYTES ? null : text.toString());
            return;
        }
        // Off the main thread: the file can sit in a cloud drive.
        new Thread(() -> {
            String text = null;
            try (InputStream in = getContext().getContentResolver().openInputStream(uri)) {
                if (in != null) text = read(in, MAX_BYTES);
            } catch (IOException | RuntimeException e) {
                // Gone, or not ours to read: the page says it could not be opened.
            }
            pass(text);
        }).start();
    }

    private static Uri fileOf(Intent intent) {
        if (Intent.ACTION_VIEW.equals(intent.getAction())) return intent.getData();
        Object stream = intent.getExtras() == null ? null : intent.getExtras().get(Intent.EXTRA_STREAM);
        return stream instanceof Uri && "content".equalsIgnoreCase(((Uri) stream).getScheme()) ? (Uri) stream : null;
    }

    private void pass(String text) {
        JSObject ev = new JSObject();
        if (text == null) ev.put("failed", true);
        else ev.put("text", text);
        notifyListeners("open", ev, true);
    }
}
