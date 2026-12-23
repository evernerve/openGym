package ch.duartesantos.opengym;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class UpdateFileTest {
    @Test
    public void onlyTheUpdatersOwnFileName() {
        assertTrue(UpdateFile.nameOk("opengym-update.apk"));
        assertTrue(UpdateFile.nameOk("opengym-update-360.apk"));
        assertFalse(UpdateFile.nameOk(null));
        assertFalse(UpdateFile.nameOk(""));
        assertFalse(UpdateFile.nameOk("../files/opengym-update.apk"));
        assertFalse(UpdateFile.nameOk("sub/opengym-update.apk"));
        assertFalse(UpdateFile.nameOk("opengym-update.apk/"));
        assertFalse(UpdateFile.nameOk("other.apk"));
        assertFalse(UpdateFile.nameOk("opengym-update.apk.sha256"));
        assertFalse(UpdateFile.nameOk("opengym-update-../x.apk"));
        assertFalse(UpdateFile.nameOk("opengym-update.apk\n"));
    }

    @Test
    public void aHashIsRequired() {
        assertTrue(UpdateFile.hashOk("0123456789abcdef0123456789ABCDEF0123456789abcdef0123456789abcdef"));
        assertFalse(UpdateFile.hashOk(null));
        assertFalse(UpdateFile.hashOk(""));
        assertFalse(UpdateFile.hashOk("abc"));
        assertFalse(UpdateFile.hashOk("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdeg"));
        assertFalse(UpdateFile.hashOk("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef0"));
    }

    @Test
    public void onlyTheRepositorysOwnReleaseFilesGetTheToken() {
        String api = "https://api.github.com/repos/me/app/releases/";
        assertTrue(UpdateFile.assetOk(api + "assets/123", api));
        for (String no : new String[] { null, "", api + "latest", api + "assets/", api + "assets/1/../../x", api + "assets/1?x=1",
                "https://api.github.com/repos/you/app/releases/assets/123", "https://evil.example/" + api + "assets/123" }) {
            assertFalse(UpdateFile.assetOk(no, api));
        }
    }
}
