package ch.duartesantos.opengym;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import org.junit.Test;

public class WorkoutFileTest {
    @Test
    public void takesSharesAndFilesButNoLinks() {
        assertTrue(WorkoutFilePlugin.isForUs("android.intent.action.SEND", null));
        assertTrue(WorkoutFilePlugin.isForUs("android.intent.action.VIEW", "content"));
        assertFalse(WorkoutFilePlugin.isForUs("android.intent.action.VIEW", "https"));
        assertFalse(WorkoutFilePlugin.isForUs("android.intent.action.VIEW", "opengym"));
        assertFalse(WorkoutFilePlugin.isForUs("android.intent.action.MAIN", null));
        assertFalse(WorkoutFilePlugin.isForUs(null, null));
    }

    @Test
    public void readsUtf8UpToTheLimit() throws Exception {
        byte[] text = "{\"note\":\"Größer\"}".getBytes(StandardCharsets.UTF_8);
        assertEquals("{\"note\":\"Größer\"}", WorkoutFilePlugin.read(new ByteArrayInputStream(text), text.length));
        assertNull(WorkoutFilePlugin.read(new ByteArrayInputStream(text), text.length - 1));
        assertEquals("", WorkoutFilePlugin.read(new ByteArrayInputStream(new byte[0]), 10));
    }
}
