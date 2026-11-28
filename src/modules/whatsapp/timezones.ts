/** IANA time zones the browser knows, with the viewer's own zone first. */
export function timezoneOptions(): string[] {
  let zones: string[] = [];
  try {
    zones = Intl.supportedValuesOf("timeZone");
  } catch {
    zones = ["UTC", "Asia/Kolkata", "Asia/Dubai", "Europe/London", "America/New_York"];
  }
  if (!zones.includes("UTC")) zones = ["UTC", ...zones];
  return zones;
}

export function browserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

/** "en, hi" -> ["en", "hi"] */
export function parseLanguages(raw: string): string[] {
  return Array.from(new Set(raw.split(/[,\s]+/).map((s) => s.trim().toLowerCase()).filter(Boolean)));
}
