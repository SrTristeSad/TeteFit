package ch.duartesantos.opengym;

import java.util.Calendar;
import java.util.TimeZone;

public final class WeeklyAlarmTimeTest {
    private static Calendar at(String zone, int year, int month, int date, int hour, int minute) {
        Calendar c = Calendar.getInstance(TimeZone.getTimeZone(zone));
        c.clear();
        c.set(year, month - 1, date, hour, minute, 0);
        return c;
    }
    private static void expect(Calendar now, int weekday, String time, Calendar expected) {
        long actual = WeeklyAlarmTime.next(now, weekday, time);
        if (actual != expected.getTimeInMillis() || actual <= now.getTimeInMillis())
            throw new AssertionError("Expected " + expected.getTime() + "; got " + new java.util.Date(actual));
    }
    public static void main(String[] args) {
        String zone = "America/Bahia";
        expect(at(zone,2026,12,6,6,0),0,"07:00",at(zone,2026,12,6,7,0));
        expect(at(zone,2026,12,6,7,0),0,"07:00",at(zone,2026,12,13,7,0));
        expect(at(zone,2026,12,6,8,0),0,"07:00",at(zone,2026,12,13,7,0));
        expect(at(zone,2026,12,6,23,50),1,"00:00",at(zone,2026,12,7,0,0));
        expect(at(zone,2026,12,31,8,0),5,"06:30",at(zone,2027,1,1,6,30));
        expect(at("America/New_York",2026,3,7,8,0),0,"07:00",at("America/New_York",2026,3,8,7,0));
        for (String invalid : new String[]{"24:00","07:60","7:00",""}) {
            try { WeeklyAlarmTime.next(at(zone,2026,12,6,8,0),0,invalid); throw new AssertionError("Accepted invalid time"); }
            catch (IllegalArgumentException expected) {}
        }
        System.out.println("Weekly alarm scheduling tests passed.");
    }
}
