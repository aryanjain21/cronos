package com.chronos.util;

import lombok.experimental.UtilityClass;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

/**
 * Utility class for date and time operations
 * All times are handled in Indian Standard Time (IST/Asia/Kolkata - UTC+5:30)
 */
@UtilityClass
public class DateTimeUtil {

    // Indian Standard Time Zone (UTC+5:30)
    public static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    public static String format(LocalDateTime dateTime) {
        return dateTime != null ? dateTime.format(FORMATTER) : null;
    }

    public static LocalDateTime parse(String dateTimeString) {
        return dateTimeString != null ? LocalDateTime.parse(dateTimeString, FORMATTER) : null;
    }

    /**
     * Returns current time in Indian Standard Time (IST)
     * @return LocalDateTime in IST timezone
     */
    public static LocalDateTime now() {
        return LocalDateTime.now(IST);
    }

    public static LocalDateTime plusHours(LocalDateTime dateTime, long hours) {
        return dateTime.plusHours(hours);
    }

    public static LocalDateTime plusDays(LocalDateTime dateTime, long days) {
        return dateTime.plusDays(days);
    }

    public static LocalDateTime plusMinutes(LocalDateTime dateTime, long minutes) {
        return dateTime.plusMinutes(minutes);
    }

    /**
     * Convert LocalDateTime to Date using IST timezone
     * @param localDateTime the local date time in IST
     * @return java.util.Date
     */
    public static java.util.Date toDate(LocalDateTime localDateTime) {
        return java.util.Date.from(localDateTime.atZone(IST).toInstant());
    }

    /**
     * Convert Date to LocalDateTime using IST timezone
     * @param date the date to convert
     * @return LocalDateTime in IST
     */
    public static LocalDateTime fromDate(java.util.Date date) {
        return LocalDateTime.ofInstant(date.toInstant(), IST);
    }
}

