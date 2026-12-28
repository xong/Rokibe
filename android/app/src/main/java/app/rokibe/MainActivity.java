package app.rokibe;

import android.annotation.SuppressLint;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(KidLockPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Zurück ist gesperrt, solange die App angeheftet ist.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (!KidLockPlugin.isPinned(MainActivity.this)) moveTaskToBack(true);
            }
        });
    }

    @SuppressLint("RestrictedApi") // Fehlalarm von Lint: dispatchKeyEvent ist öffentliche Android-API.
    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        int code = event.getKeyCode();
        boolean volume = code == KeyEvent.KEYCODE_VOLUME_UP || code == KeyEvent.KEYCODE_VOLUME_DOWN || code == KeyEvent.KEYCODE_VOLUME_MUTE;
        if (volume && KidLockPlugin.volumeKeysLocked && KidLockPlugin.isPinned(this)) return true;
        return super.dispatchKeyEvent(event);
    }

    /**
     * Neben Kamera-Aussparung und Systemleisten endet die Webansicht vor dem Bildschirmrand. Finger, die dort
     * liegen, zählen im Kindermodus als Berührung am Rand, sonst ginge die Ecken-Geste der Eltern ins Leere.
     */
    @Override
    public boolean dispatchTouchEvent(MotionEvent event) {
        View web = getBridge() == null ? null : getBridge().getWebView();
        if (web == null || web.getWidth() == 0 || !KidLockPlugin.isPinned(this)) return super.dispatchTouchEvent(event);
        int[] at = new int[2];
        web.getLocationInWindow(at);
        int count = event.getPointerCount();
        MotionEvent.PointerProperties[] properties = new MotionEvent.PointerProperties[count];
        MotionEvent.PointerCoords[] coords = new MotionEvent.PointerCoords[count];
        for (int i = 0; i < count; i++) {
            properties[i] = new MotionEvent.PointerProperties();
            event.getPointerProperties(i, properties[i]);
            coords[i] = new MotionEvent.PointerCoords();
            event.getPointerCoords(i, coords[i]);
            coords[i].x = clamp(coords[i].x, at[0] + 1, at[0] + web.getWidth() - 2);
            coords[i].y = clamp(coords[i].y, at[1] + 1, at[1] + web.getHeight() - 2);
        }
        MotionEvent inside = MotionEvent.obtain(
            event.getDownTime(), event.getEventTime(), event.getAction(), count, properties, coords, event.getMetaState(),
            event.getButtonState(), event.getXPrecision(), event.getYPrecision(), event.getDeviceId(), event.getEdgeFlags(),
            event.getSource(), event.getFlags());
        boolean handled = super.dispatchTouchEvent(inside);
        inside.recycle();
        return handled;
    }

    private static float clamp(float value, float min, float max) {
        return Math.max(min, Math.min(max, value));
    }
}
