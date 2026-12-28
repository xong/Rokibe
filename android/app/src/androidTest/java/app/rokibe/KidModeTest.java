package app.rokibe;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import android.Manifest;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.SystemClock;
import android.view.InputDevice;
import android.view.MotionEvent;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.uiautomator.By;
import androidx.test.uiautomator.BySelector;
import androidx.test.uiautomator.UiDevice;
import androidx.test.uiautomator.UiObject2;
import androidx.test.uiautomator.Until;
import java.io.File;
import java.util.Arrays;
import java.util.List;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

/** Auf einem echten Android: App startet offline, Kindermodus sperrt, nur die Ecken-Geste führt heraus. */
@RunWith(AndroidJUnit4.class)
public class KidModeTest {

    private static final int TIMEOUT = 60_000;
    private final Instrumentation instrumentation = InstrumentationRegistry.getInstrumentation();
    private final Context context = instrumentation.getTargetContext();
    private final UiDevice device = UiDevice.getInstance(instrumentation);

    @Before
    public void wake() throws Exception {
        device.executeShellCommand("settings put global hide_error_dialogs 1");
        device.wakeUp();
        device.executeShellCommand("wm dismiss-keyguard");
    }

    @Test
    public void kidModeLocksUntilGesture() throws Exception {
        context.startActivity(new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK));
        waitFor(By.textContains("Willkommen bei Rokibe"));
        shot("1-willkommen");
        UiObject2 start = null;
        for (int i = 0; i < 12 && start == null; i++) {
            device.swipe(device.getDisplayWidth() / 2, device.getDisplayHeight() * 3 / 4, device.getDisplayWidth() / 2, device.getDisplayHeight() / 3, 25);
            SystemClock.sleep(700);
            start = device.findObject(By.text("Kindermodus starten"));
            if (start != null && start.getVisibleBounds().height() < 40) start = null;
        }
        assertNotNull("Startknopf fehlt", start);
        start.click();

        UiObject2 confirm = device.wait(Until.findObject(By.res("com.android.systemui", "screen_pinning_ok_button")), TIMEOUT);
        assertNotNull("Android-Abfrage zum Anheften fehlt", confirm);
        shot("2-anheften");
        confirm.click();
        waitUntil("nicht angeheftet", true);
        UiObject2 hint = device.wait(Until.findObject(By.text("Got it")), 5_000);
        if (hint != null) hint.click();
        waitFor(By.text("Spiele"));
        SystemClock.sleep(2_000);
        shot("3-start");

        // Ausbruchsversuche
        device.pressBack();
        device.pressHome();
        device.pressRecentApps();
        device.openNotification();
        SystemClock.sleep(1_500);
        shot("4-ausbruch");
        assertTrue(KidLockPlugin.isPinned(context));
        waitFor(By.text("Spiele"));

        // Eine Diagonale reicht nicht.
        hold(true);
        SystemClock.sleep(6_000);
        assertTrue(KidLockPlugin.isPinned(context));

        hold(true);
        hold(false);
        waitUntil("Geste beendet die Sperre nicht", false);
        waitFor(By.text("Elternbereich"));
        shot("5-eltern");
    }

    @Test
    public void appStaysOffline() throws Exception {
        String[] requested = context.getPackageManager().getPackageInfo(context.getPackageName(), PackageManager.GET_PERMISSIONS).requestedPermissions;
        List<String> list = Arrays.asList(requested == null ? new String[0] : requested);
        assertFalse(list.toString(), list.contains(Manifest.permission.INTERNET));
    }

    private void waitFor(BySelector selector) {
        long end = SystemClock.uptimeMillis() + TIMEOUT;
        while (SystemClock.uptimeMillis() < end) {
            UiObject2 slow = device.findObject(By.res("android:id/aerr_wait"));
            if (slow != null) slow.click();
            if (device.wait(Until.findObject(selector), 1_000) != null) return;
        }
        shot("fehler");
        throw new AssertionError("Nicht gefunden: " + selector + "\n" + screenText());
    }

    private void waitUntil(String message, boolean pinned) {
        long end = SystemClock.uptimeMillis() + 15_000;
        while (KidLockPlugin.isPinned(context) != pinned) {
            if (SystemClock.uptimeMillis() > end) throw new AssertionError(message + "\n" + screenText());
            SystemClock.sleep(200);
        }
    }

    /** Sichtbare Texte, damit ein Fehler auch ohne Bildschirmfoto verständlich ist. */
    private String screenText() {
        StringBuilder out = new StringBuilder();
        for (UiObject2 o : device.findObjects(By.text(java.util.regex.Pattern.compile("(?s).+")))) {
            out.append(o.getApplicationPackage()).append(": ").append(o.getText()).append(" ").append(o.getVisibleBounds()).append('\n');
        }
        return out.toString();
    }

    /** Zwei Finger 2,4 s in gegenüberliegende Ecken legen. */
    private void hold(boolean falling) {
        float inset = 60, w = device.getDisplayWidth(), h = device.getDisplayHeight();
        float[][] points = falling ? new float[][] {{inset, inset}, {w - inset, h - inset}} : new float[][] {{inset, h - inset}, {w - inset, inset}};
        MotionEvent.PointerProperties[] properties = new MotionEvent.PointerProperties[2];
        MotionEvent.PointerCoords[] coords = new MotionEvent.PointerCoords[2];
        for (int i = 0; i < 2; i++) {
            properties[i] = new MotionEvent.PointerProperties();
            properties[i].id = i;
            properties[i].toolType = MotionEvent.TOOL_TYPE_FINGER;
            coords[i] = new MotionEvent.PointerCoords();
            coords[i].x = points[i][0];
            coords[i].y = points[i][1];
            coords[i].pressure = coords[i].size = 1;
        }
        long down = SystemClock.uptimeMillis();
        int second = 1 << MotionEvent.ACTION_POINTER_INDEX_SHIFT;
        send(down, MotionEvent.ACTION_DOWN, 1, properties, coords);
        send(down, MotionEvent.ACTION_POINTER_DOWN | second, 2, properties, coords);
        SystemClock.sleep(2_400);
        send(down, MotionEvent.ACTION_POINTER_UP | second, 2, properties, coords);
        send(down, MotionEvent.ACTION_UP, 1, properties, coords);
    }

    private void send(long down, int action, int count, MotionEvent.PointerProperties[] p, MotionEvent.PointerCoords[] c) {
        MotionEvent event = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, count, p, c, 0, 0, 1, 1, 0, 0, InputDevice.SOURCE_TOUCHSCREEN, 0);
        instrumentation.getUiAutomation().injectInputEvent(event, true);
        event.recycle();
    }

    private void shot(String name) {
        String dir = InstrumentationRegistry.getArguments().getString("additionalTestOutputDir");
        if (dir != null) device.takeScreenshot(new File(dir, name + ".png"), 0.4f, 90);
    }
}
