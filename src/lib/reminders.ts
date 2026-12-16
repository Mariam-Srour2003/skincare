/** Builds an iCalendar file with daily repeating reminders (works with Apple/Google/Outlook calendars). */
export function buildReminderCalendar(opts: {
  timezone: string;
  morning: string | null;
  night: string | null;
  appUrl: string;
  startDate: string; // YYYY-MM-DD
  stamp?: Date;
}) {
  const stamp = (opts.stamp ?? new Date()).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const day = opts.startDate.replace(/-/g, "");

  const event = (key: string, time: string, title: string, body: string) => {
    const [h, m] = time.split(":");
    return [
      "BEGIN:VEVENT",
      `UID:skincare-${key}-reminder@skincare-tracker`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=${opts.timezone}:${day}T${h}${m}00`,
      "DURATION:PT10M",
      "RRULE:FREQ=DAILY",
      `SUMMARY:${title}`,
      `DESCRIPTION:${body} ${opts.appUrl}/dashboard`,
      `URL:${opts.appUrl}/dashboard`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${title}`,
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
    ];
  };

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Skincare Tracker//Reminders//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Skincare reminders",
    ...(opts.morning ? event("morning", opts.morning, "☀️ Morning skincare", "Time for your morning routine.") : []),
    ...(opts.night ? event("night", opts.night, "🌙 Night skincare", "Time for your night routine.") : []),
    "END:VCALENDAR",
  ];
  return lines.join("\r\n") + "\r\n";
}
