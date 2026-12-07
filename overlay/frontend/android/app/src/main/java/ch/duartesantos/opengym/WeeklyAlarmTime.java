package ch.duartesantos.opengym;

import java.util.Calendar;

/** Computes the next local weekly wall-clock alarm. Sunday=0, Saturday=6. */
final class WeeklyAlarmTime {
    private WeeklyAlarmTime() {}
    static long next(Calendar now, int day, String time) {
        if (day < 0 || day > 6 || time == null || !time.matches("([01][0-9]|2[0-3]):[0-5][0-9]"))
            throw new IllegalArgumentException("Invalid weekly alarm");
        Calendar next = (Calendar) now.clone();
        int delta = (day + 1 - now.get(Calendar.DAY_OF_WEEK) + 7) % 7;
        next.add(Calendar.DATE, delta);
        next.set(Calendar.HOUR_OF_DAY, Integer.parseInt(time.substring(0, 2)));
        next.set(Calendar.MINUTE, Integer.parseInt(time.substring(3, 5)));
        next.set(Calendar.SECOND, 0);
        next.set(Calendar.MILLISECOND, 0);
        if (next.getTimeInMillis() <= now.getTimeInMillis()) {
            next.add(Calendar.DATE, 7);
            // Reapply wall-clock time if a skipped DST hour normalized the first candidate.
            next.set(Calendar.HOUR_OF_DAY, Integer.parseInt(time.substring(0, 2)));
            next.set(Calendar.MINUTE, Integer.parseInt(time.substring(3, 5)));
        }
        return next.getTimeInMillis();
    }
}
