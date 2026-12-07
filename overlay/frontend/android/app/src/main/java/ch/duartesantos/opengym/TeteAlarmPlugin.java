package ch.duartesantos.opengym;

import android.app.*;
import android.content.*;
import android.media.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Calendar;

@CapacitorPlugin(name = "TeteAlarm")
public class TeteAlarmPlugin extends Plugin {
    private static final String PREFS = "tetefit_weekly_alarms";
    private static final String PENDING = "restore_pending";
    private static final String FIRE = "tetefit.ALARM_FIRE";
    private static final String STOP = "tetefit.ALARM_STOP";
    private static final String CHANNEL = "tetefit_ringing_v1";
    private static final int NOTIFICATION = 80201;
    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }
    private static AlarmManager manager(Context c) { return c.getSystemService(AlarmManager.class); }
    private static boolean exact(Context c) { return Build.VERSION.SDK_INT < 31 || manager(c).canScheduleExactAlarms(); }
    private static boolean notifications(Context c) {
        return Build.VERSION.SDK_INT < 24 || c.getSystemService(NotificationManager.class).areNotificationsEnabled();
    }
    private static boolean canRing(Context c) { return exact(c) && notifications(c); }
    private static PendingIntent fire(Context c, int day) {
        return PendingIntent.getBroadcast(c, 81000 + day, new Intent(c, AlarmReceiver.class).setAction(FIRE).putExtra("day", day), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    private static PendingIntent show(Context c) {
        return PendingIntent.getActivity(c, 81020, new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    private static boolean valid(String t) { return t != null && t.matches("([01][0-9]|2[0-3]):[0-5][0-9]"); }
    private static void schedule(Context c, int day, String time) {
        AlarmManager am = manager(c);
        PendingIntent pi = fire(c, day);
        am.cancel(pi);
        if (!valid(time) || !canRing(c)) return;
        long next = WeeklyAlarmTime.next(Calendar.getInstance(), day, time);
        am.setAlarmClock(new AlarmManager.AlarmClockInfo(next, show(c)), pi);
    }
    private static boolean hasAlarms(Context c) {
        for (int d = 0; d < 7; d++) if (valid(prefs(c).getString(String.valueOf(d), null))) return true;
        return false;
    }
    private static void scheduleAll(Context c) {
        for (int d = 0; d < 7; d++) schedule(c, d, prefs(c).getString(String.valueOf(d), null));
    }
    static void restore(Context c) {
        try {
            scheduleAll(c);
            prefs(c).edit().putBoolean(PENDING, hasAlarms(c) && !canRing(c)).apply();
        } catch (RuntimeException e) {
            prefs(c).edit().putBoolean(PENDING, hasAlarms(c)).apply();
            android.util.Log.w("TeteAlarm", "Could not restore weekly alarms", e);
        }
    }
    // Called on foreground return, including the Android permissions screens. Do not
    // reschedule a healthy schedule every time the user switches apps.
    static void resumeIfPending(Context c) {
        if (!hasAlarms(c)) {
            if (prefs(c).getBoolean(PENDING, false)) prefs(c).edit().remove(PENDING).apply();
            return;
        }
        if (!canRing(c)) {
            prefs(c).edit().putBoolean(PENDING, true).apply();
        } else if (prefs(c).getBoolean(PENDING, false)) {
            restore(c);
        }
    }
    @PluginMethod public void replaceWeekly(PluginCall call) {
        JSObject requested = call.getObject("alarms");
        if (requested == null) { call.reject("Invalid weekly alarms"); return; }
        java.util.Iterator<String> keys = requested.keys();
        while (keys.hasNext()) {
            String key = keys.next();
            Object value = requested.opt(key);
            if (!key.matches("[0-6]") || !(value instanceof String) || !valid((String)value)) {
                call.reject("Invalid weekly alarm entry"); return;
            }
        }
        Context c = getContext();
        SharedPreferences p = prefs(c);
        String[] before = new String[7];
        boolean wasPending = p.getBoolean(PENDING, false);
        SharedPreferences.Editor edit = p.edit();
        for (int d = 0; d < 7; d++) {
            String key = String.valueOf(d);
            before[d] = p.getString(key, null);
            if (requested.has(key)) edit.putString(key, requested.optString(key)); else edit.remove(key);
        }
        boolean pending = requested.length() > 0 && !canRing(c);
        try {
            if (!edit.putBoolean(PENDING, pending).commit()) throw new IllegalStateException("Alarm storage unavailable");
            scheduleAll(c);
            JSObject result = new JSObject();
            result.put("pending", pending);
            call.resolve(result);
        } catch (RuntimeException e) {
            SharedPreferences.Editor rollback = p.edit().putBoolean(PENDING, wasPending);
            for (int d = 0; d < 7; d++) {
                String key = String.valueOf(d);
                if (before[d] == null) rollback.remove(key); else rollback.putString(key, before[d]);
            }
            rollback.commit();
            restore(c);
            call.reject("Could not restore weekly alarms", e);
        }
    }
    @PluginMethod public void status(PluginCall call) {
        Context c = getContext();
        resumeIfPending(c);
        JSObject result = new JSObject(), alarms = new JSObject();
        for (int d = 0; d < 7; d++) {
            String t = prefs(c).getString(String.valueOf(d), null);
            if (valid(t)) alarms.put(String.valueOf(d), t);
        }
        result.put("alarms", alarms); result.put("exact", exact(c)); result.put("notifications", notifications(c));
        result.put("pending", prefs(c).getBoolean(PENDING, false)); call.resolve(result);
    }
    @PluginMethod public void openNotificationPermission(PluginCall call) {
        try {
            Intent intent;
            if (Build.VERSION.SDK_INT >= 26) {
                intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                        .putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
            } else {
                intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                        Uri.parse("package:" + getContext().getPackageName()));
            }
            getActivity().startActivity(intent);
            call.resolve();
        } catch (RuntimeException e) { call.reject("Notification settings unavailable", e); }
    }
    @PluginMethod public void openPermission(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= 31 && !exact(getContext())) getActivity().startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getContext().getPackageName())));
            call.resolve();
        } catch (RuntimeException e) { call.reject("Alarm permission settings unavailable", e); }
    }
    @PluginMethod public void save(PluginCall call) {
        Integer day = call.getInt("day"); String time = call.getString("time");
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        if (day == null || day < 0 || day > 6 || (enabled && !valid(time))) { call.reject("Invalid alarm"); return; }
        Context c = getContext();
        if (enabled && !canRing(c)) { call.reject("Exact alarm permission required"); return; }
        String key = String.valueOf(day), old = prefs(c).getString(key, null);
        try {
            SharedPreferences.Editor edit = prefs(c).edit();
            if (enabled) edit.putString(key, time); else edit.remove(key);
            if (!edit.commit()) throw new IllegalStateException("Alarm storage unavailable");
            schedule(c, day, enabled ? time : null);
            resumeIfPending(c);
            call.resolve();
        } catch (RuntimeException e) {
            SharedPreferences.Editor rollback = prefs(c).edit();
            if (old == null) rollback.remove(key); else rollback.putString(key, old);
            rollback.commit();
            try { schedule(c, day, old); } catch (RuntimeException ignored) {}
            call.reject("Could not schedule alarm", e);
        }
    }
    public static class AlarmReceiver extends BroadcastReceiver {
        @Override public void onReceive(Context c, Intent intent) {
            String action = intent.getAction();
            if (!FIRE.equals(action)) {
                if (Intent.ACTION_BOOT_COMPLETED.equals(action) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
                        || Intent.ACTION_TIME_CHANGED.equals(action) || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
                        || AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED.equals(action)) restore(c);
                return;
            }
            int day = intent.getIntExtra("day", -1);
            if (day < 0 || day > 6) return;
            String time = prefs(c).getString(String.valueOf(day), null);
            if (!valid(time)) return;
            if (!canRing(c)) {
                prefs(c).edit().putBoolean(PENDING, true).apply();
                return;
            }
            try { schedule(c, day, time); } catch (RuntimeException e) {
                prefs(c).edit().putBoolean(PENDING, true).apply();
                android.util.Log.w("TeteAlarm", "Could not schedule next weekly alarm", e);
            }
            try {
                Intent ring = new Intent(c, RingService.class);
                if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(ring); else c.startService(ring);
            } catch (RuntimeException e) { android.util.Log.e("TeteAlarm", "Could not start alarm sound", e); }
        }
    }
    public static class RingService extends Service {
        private MediaPlayer player;
        private final Handler handler = new Handler(Looper.getMainLooper());
        @Override public IBinder onBind(Intent i) { return null; }
        @Override public int onStartCommand(Intent intent, int flags, int id) {
            if (intent != null && STOP.equals(intent.getAction())) { stopSelf(); return START_NOT_STICKY; }
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel channel = new NotificationChannel(CHANNEL, "Alarme de treino", NotificationManager.IMPORTANCE_HIGH);
                channel.setSound(null, null); channel.enableVibration(false); nm.createNotificationChannel(channel);
            }
            PendingIntent stop = PendingIntent.getService(this, 81021, new Intent(this, RingService.class).setAction(STOP), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Notification.Builder builder = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
            Notification notification = builder.setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle("TeteFit • Hora de treinar")
                .setContentText("Seu alarme está tocando").setCategory(Notification.CATEGORY_ALARM)
                .setVisibility(Notification.VISIBILITY_PUBLIC).setOngoing(true).setOnlyAlertOnce(true)
                .setContentIntent(show(this)).addAction(new Notification.Action.Builder((android.graphics.drawable.Icon)null, "Desligar", stop).build()).build();
            startForeground(NOTIFICATION, notification);
            if (player == null) {
                try {
                    Uri tone = RingtoneManager.getActualDefaultRingtoneUri(this, RingtoneManager.TYPE_ALARM);
                    if (tone == null) tone = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
                    player = new MediaPlayer();
                    player.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
                    player.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
                    player.setDataSource(this, tone); player.setLooping(true);
                    player.setOnPreparedListener(MediaPlayer::start);
                    player.setOnErrorListener((mp, what, extra) -> { stopSelf(); return true; });
                    player.prepareAsync();
                } catch (Exception e) { android.util.Log.e("TeteAlarm", "Could not play alarm tone", e); stopSelf(); }
            }
            handler.removeCallbacksAndMessages(null);
            handler.postDelayed(this::stopSelf, 120000);
            return START_NOT_STICKY;
        }
        @Override public void onDestroy() {
            handler.removeCallbacksAndMessages(null);
            if (player != null) { player.release(); player = null; }
            stopForeground(STOP_FOREGROUND_REMOVE);
            super.onDestroy();
        }
    }
}
