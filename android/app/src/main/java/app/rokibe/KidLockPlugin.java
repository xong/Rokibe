package app.rokibe;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioManager;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Kindermodus nach dem Vorbild von Romevi: Androids App-Anheften blockiert Home, App-Wechsel und
 * Benachrichtigungsleiste. Dazu kommen eine Lautstärke-Obergrenze und gesperrte Lautstärketasten.
 */
@CapacitorPlugin(name = "KidLock")
public class KidLockPlugin extends Plugin {

    static volatile boolean volumeKeysLocked = false;

    private static final int STREAM = AudioManager.STREAM_MUSIC;
    private static final String OLD_VOLUME = "oldVolume";
    private static final String SET_VOLUME = "setVolume";

    private final Handler handler = new Handler(Looper.getMainLooper());
    private int volumeCap = 100;
    private boolean wasPinned = false;

    static boolean isPinned(Context context) {
        ActivityManager manager = context.getSystemService(ActivityManager.class);
        return manager.getLockTaskModeState() != ActivityManager.LOCK_TASK_MODE_NONE;
    }

    @Override
    public void load() {
        // Android meldet Änderungen am Anheften nur an Geräteverwaltungs-Apps, daher regelmäßig prüfen.
        handler.post(watch);
    }

    private final Runnable watch = new Runnable() {
        @Override
        public void run() {
            Activity activity = getActivity();
            if (activity != null) {
                boolean pinned = isPinned(activity);
                if (pinned != wasPinned) {
                    // Vollbild erst nach dem Anheften, sonst überlagern sich zwei Android-Hinweise.
                    showSystemBars(activity.getWindow(), !pinned);
                    if (!pinned) restoreVolume();
                    wasPinned = pinned;
                }
                // Auch Kopfhörer und Lautsprecher können lauter stellen, daher laufend begrenzen.
                if (pinned) limitVolume();
            }
            handler.postDelayed(this, 300);
        }
    };

    @Override
    protected void handleOnDestroy() {
        handler.removeCallbacks(watch);
        restoreVolume();
    }

    @PluginMethod
    public void lock(PluginCall call) {
        volumeCap = call.getInt("volumeCap", 100);
        volumeKeysLocked = Boolean.TRUE.equals(call.getBoolean("lockVolume", false));
        getActivity().runOnUiThread(() -> {
            try {
                if (!isPinned(getActivity())) getActivity().startLockTask();
                call.resolve();
            } catch (IllegalArgumentException e) {
                call.reject("Die App ist gerade nicht im Vordergrund.");
            }
        });
    }

    @PluginMethod
    public void unlock(PluginCall call) {
        volumeKeysLocked = false;
        getActivity().runOnUiThread(() -> {
            if (isPinned(getActivity())) getActivity().stopLockTask();
            restoreVolume();
            call.resolve();
        });
    }

    @PluginMethod
    public void status(PluginCall call) {
        call.resolve(new JSObject().put("locked", isPinned(getContext())));
    }

    @PluginMethod
    public void openSecuritySettings(PluginCall call) {
        getActivity().startActivity(new Intent(Settings.ACTION_SECURITY_SETTINGS));
        call.resolve();
    }

    @PluginMethod
    public void vibrate(PluginCall call) {
        Vibrator vibrator = getContext().getSystemService(Vibrator.class);
        if (vibrator != null) vibrator.vibrate(VibrationEffect.createOneShot(120, VibrationEffect.DEFAULT_AMPLITUDE));
        call.resolve();
    }

    private static void showSystemBars(Window window, boolean visible) {
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
        controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        int bars = WindowInsetsCompat.Type.systemBars();
        if (visible) controller.show(bars);
        else controller.hide(bars);
    }

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences("kidlock", Context.MODE_PRIVATE);
    }

    /** Senkt die Medienlautstärke auf die Obergrenze. Leiser stellt die App nie wieder lauter. */
    private void limitVolume() {
        AudioManager audio = getContext().getSystemService(AudioManager.class);
        if (volumeCap >= 100 || audio.isVolumeFixed()) return;
        int max = audio.getStreamMaxVolume(STREAM);
        int limit = Math.max(1, Math.round(max * volumeCap / 100f));
        int current = audio.getStreamVolume(STREAM);
        if (current <= limit) return;
        if (!prefs().contains(OLD_VOLUME)) prefs().edit().putInt(OLD_VOLUME, current).putInt(SET_VOLUME, limit).commit();
        audio.setStreamVolume(STREAM, limit, 0);
    }

    /** Stellt die alte Lautstärke wieder her, außer jemand hat sie inzwischen selbst geändert. */
    private void restoreVolume() {
        SharedPreferences prefs = prefs();
        if (!prefs.contains(OLD_VOLUME)) return;
        AudioManager audio = getContext().getSystemService(AudioManager.class);
        if (audio.getStreamVolume(STREAM) == prefs.getInt(SET_VOLUME, -1)) {
            audio.setStreamVolume(STREAM, prefs.getInt(OLD_VOLUME, 0), 0);
        }
        prefs.edit().remove(OLD_VOLUME).remove(SET_VOLUME).commit();
    }
}
