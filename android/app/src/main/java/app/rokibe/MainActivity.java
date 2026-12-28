package app.rokibe;

import android.annotation.SuppressLint;
import android.os.Bundle;
import android.view.KeyEvent;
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
}
