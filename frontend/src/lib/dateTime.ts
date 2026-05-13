const IST_TIME_ZONE = "Asia/Kolkata";
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function parseNaiveIstDateTime(value: string) {
  const match = value.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/,
  );

  if (!match) {
    return null;
  }

  const [, year, month, day, hour, minute, second = "0", millisecond = "0"] =
    match;
  const utcMillis = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    Number(second),
    Number(millisecond.padEnd(3, "0")),
  );

  return new Date(utcMillis - IST_OFFSET_MS);
}

export function parseBackendDateTime(
  value: string | null | undefined,
): Date | null {
  if (!value) {
    return null;
  }

  const parsed = parseNaiveIstDateTime(value);
  if (parsed) {
    return parsed;
  }

  const fallback = new Date(value);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function formatIstDateTime(
  value: string | null | undefined,
  options: Intl.DateTimeFormatOptions,
  locale = "en-US",
): string | null {
  const parsed = parseBackendDateTime(value);
  if (!parsed) {
    return null;
  }

  return new Intl.DateTimeFormat(locale, {
    timeZone: IST_TIME_ZONE,
    ...options,
  }).format(parsed);
}

export function formatIstDistanceToNow(
  value: string | null | undefined,
): Date | null {
  return parseBackendDateTime(value);
}

export function formatIstDateInputValue(value: string | null | undefined) {
  const parsed = parseBackendDateTime(value);
  if (!parsed) {
    return null;
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(parsed);

  const lookup = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return {
    date: `${lookup.year}-${lookup.month}-${lookup.day}`,
    time: `${lookup.hour}:${lookup.minute}`,
  };
}
