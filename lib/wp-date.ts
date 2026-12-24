export const DATE_FORMATS = ["Y-m-d", "Y年n月j日", "m/d/Y", "d/m/Y", "F j, Y"] as const;
export const TIME_FORMATS = ["H:i", "g:i a", "g:i A"] as const;

type DateParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

export function wpNow(date = new Date(), timeZone = "UTC") {
  const parts = zonedParts(date, timeZone);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)} ${pad(parts.hour)}:${pad(parts.minute)}:${pad(parts.second)}`;
}

export function formatNow(format: string, timeZone: string, locale: string) {
  return formatParts(format, zonedParts(new Date(), timeZone || "UTC"), locale);
}

export function formatStoredDate(
  value: string | null | undefined,
  format: string,
  locale = "zh-CN",
) {
  if (!value) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(value.trim());
  if (!match || match[1] === "0000") return "";
  return formatParts(
    format,
    {
      year: Number(match[1]),
      month: Number(match[2]),
      day: Number(match[3]),
      hour: Number(match[4] ?? 0),
      minute: Number(match[5] ?? 0),
      second: Number(match[6] ?? 0),
    },
    locale,
  );
}

export function isTimezone(value: string) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

function zonedParts(date: Date, timeZone: string): DateParts {
  const mapped = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );
  const hour = mapped.hour === "24" ? 0 : Number(mapped.hour);
  return {
    year: Number(mapped.year),
    month: Number(mapped.month),
    day: Number(mapped.day),
    hour,
    minute: Number(mapped.minute),
    second: Number(mapped.second),
  };
}

function formatParts(format: string, parts: DateParts, locale: string) {
  const utc = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second),
  );
  const month = (width: "long" | "short") =>
    new Intl.DateTimeFormat(locale, { month: width, timeZone: "UTC" }).format(utc);
  const pad = (value: number) => String(value).padStart(2, "0");
  const hour12 = parts.hour % 12 || 12;
  let output = "";
  for (let index = 0; index < format.length; index += 1) {
    const token = format[index];
    if (token === "\\" && index + 1 < format.length) {
      output += format[(index += 1)];
      continue;
    }
    if (token === "Y") output += String(parts.year);
    else if (token === "y") output += String(parts.year).slice(-2);
    else if (token === "m") output += pad(parts.month);
    else if (token === "n") output += String(parts.month);
    else if (token === "d") output += pad(parts.day);
    else if (token === "j") output += String(parts.day);
    else if (token === "F") output += month("long");
    else if (token === "M") output += month("short");
    else if (token === "H") output += pad(parts.hour);
    else if (token === "G") output += String(parts.hour);
    else if (token === "h") output += pad(hour12);
    else if (token === "g") output += String(hour12);
    else if (token === "i") output += pad(parts.minute);
    else if (token === "s") output += pad(parts.second);
    else if (token === "a") output += parts.hour < 12 ? "am" : "pm";
    else if (token === "A") output += parts.hour < 12 ? "AM" : "PM";
    else output += token;
  }
  return output;
}
