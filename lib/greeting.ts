/**
 * Time-of-day greeting for the dashboard header. Computed from the user's
 * own `User.timezone` (not the server's) — this runs server-side (RSC), so
 * `new Date().getHours()` alone would reflect wherever the server happens
 * to be deployed, not the trader's local time.
 */
export function getHourInTimezone(timezone: string): number {
  try {
    const hourStr = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "numeric",
      hour12: false,
    }).format(new Date());
    // Some locales format midnight as "24" with hour12: false — normalize.
    return parseInt(hourStr, 10) % 24;
  } catch {
    // Invalid/unrecognized timezone string — fall back to server time
    // rather than crashing the dashboard over a bad timezone value.
    return new Date().getHours();
  }
}

export function greetingForHour(hour: number): string {
  if (hour >= 5 && hour < 12) return "Good Morning";
  if (hour >= 12 && hour < 17) return "Good Afternoon";
  if (hour >= 17 && hour < 21) return "Good Evening";
  return "Good Night";
}

/** First token of a full name — "Prince Sharma" -> "Prince". Falls back to
 * "Trader" for an empty/missing name rather than showing a blank greeting. */
export function firstName(name: string | null | undefined): string {
  const trimmed = name?.trim();
  if (!trimmed) return "Trader";
  return trimmed.split(/\s+/)[0];
}
