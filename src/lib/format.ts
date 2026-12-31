import { z } from "zod";

/** The one place that decides how this app writes dates and numbers. */
const LOCALE = "en-US";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

const AGO_UNITS = [
  { unit: "year", ms: 365 * DAY_MS },
  { unit: "month", ms: 30 * DAY_MS },
  { unit: "week", ms: 7 * DAY_MS },
  { unit: "day", ms: DAY_MS },
  { unit: "hour", ms: HOUR_MS },
  { unit: "minute", ms: MINUTE_MS },
] as const;

const daySchema = z.iso.date();
const momentSchema = z.iso.datetime({ offset: true });

/**
 * A point in time: a `Date`, epoch milliseconds, or an ISO string with an offset. A `datetime-local`
 * input has no offset, because it means the reader's own time: pass `new Date(value)`.
 */
export type Instant = Date | number | string;

function toDate(instant: Instant): Date {
  const date = new Date(instant);
  // `Date` reads February 30 as March 2 and guesses a missing offset, so text is checked first.
  const isMoment = typeof instant !== "string" || momentSchema.safeParse(instant).success;
  if (!isMoment || Number.isNaN(date.getTime())) {
    throw new RangeError(`Not a date: "${String(instant)}".`);
  }
  return date;
}

/** Runtimes disagree on the space before AM/PM; a plain one keeps output and tests identical. */
function plainSpaces(text: string): string {
  return text.replaceAll("\u202F", " ");
}

/**
 * A calendar day such as a birthday or due date, given as `YYYY-MM-DD`: "Mar 8, 2026". It names the
 * same day in every time zone. Use `formatDateTime` for moments. Throws for a day that does not exist.
 */
export function formatDay(day: string): string {
  if (!daySchema.safeParse(day).success) throw new RangeError(`Not a date: "${day}".`);
  const format = new Intl.DateTimeFormat(LOCALE, { dateStyle: "medium", timeZone: "UTC" });
  return format.format(new Date(day));
}

/**
 * A moment with its time zone named: "Mar 8, 2026, 3:04 PM EST". Uses the reader's zone unless
 * `timeZone` (such as "Europe/Berlin") is given; always pass one on a server.
 */
export function formatDateTime(instant: Instant, timeZone?: string): string {
  const format = new Intl.DateTimeFormat(LOCALE, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone,
  });
  return plainSpaces(format.format(toDate(instant)));
}

/**
 * Time since a moment, rounded down: "just now", "5 minutes ago", "in 2 days". In a component, pass
 * `useNow()` from `@/lib/timers.ts` as `now`, so the text keeps up.
 */
export function formatTimeAgo(instant: Instant, now: Instant): string {
  const elapsedMs = toDate(now).getTime() - toDate(instant).getTime();
  const match = AGO_UNITS.find(({ ms }) => Math.abs(elapsedMs) >= ms);
  if (match === undefined) return "just now";
  return new Intl.RelativeTimeFormat(LOCALE).format(-Math.trunc(elapsedMs / match.ms), match.unit);
}

/** A number with its noun: "1 comment", "1,234 comments". */
export function formatCount(value: number, noun: string): string {
  return `${formatNumber(value)} ${noun}${value === 1 ? "" : "s"}`;
}

/**
 * A grouped number: "1,234.5". Pass `Intl` options for money (`{ style: "currency", currency: "USD" }`),
 * percentages or compact counts.
 */
export function formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(LOCALE, options).format(value);
}
