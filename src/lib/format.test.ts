import { describe, expect, it } from "vitest";

import { formatCount, formatDateTime, formatDay, formatNumber, formatTimeAgo } from "./format.ts";

const NOW = "2026-03-08T12:00:00Z";

describe("formatDay", () => {
  it("names the day that was given, whatever the time zone of the machine", () => {
    expect(formatDay("2026-03-08")).toBe("Mar 8, 2026");
  });

  it.each(["2026-02-29", "2026-03", "tomorrow"])(
    "refuses %s instead of naming another day",
    (day) => {
      expect(() => formatDay(day)).toThrow(`Not a date: "${day}`);
    },
  );
});

describe("formatDateTime", () => {
  it.each([
    ["America/New_York", "Mar 8, 2026, 1:30 AM EST"],
    ["Europe/Berlin", "Mar 8, 2026, 7:30 AM GMT+1"],
    ["Asia/Tokyo", "Mar 8, 2026, 3:30 PM GMT+9"],
  ])("shows a moment in %s", (timeZone, expected) => {
    expect(formatDateTime("2026-03-08T06:30:00Z", timeZone)).toBe(expected);
  });

  it("follows a daylight saving change", () => {
    expect(formatDateTime("2026-03-08T07:30:00Z", "America/New_York")).toBe(
      "Mar 8, 2026, 3:30 AM EDT",
    );
  });

  it("reads a date, epoch milliseconds and an ISO string as the same moment", () => {
    const moment = new Date(NOW);
    const forms = [moment, moment.getTime(), NOW].map((form) => formatDateTime(form, "UTC"));
    expect(new Set(forms)).toEqual(new Set(["Mar 8, 2026, 12:00 PM UTC"]));
  });
});

describe("formatTimeAgo", () => {
  it.each([
    ["2026-03-08T11:59:01Z", "just now"],
    ["2026-03-08T11:59:00Z", "1 minute ago"],
    ["2026-03-08T10:00:01Z", "1 hour ago"],
    ["2026-03-06T12:00:00Z", "2 days ago"],
    ["2026-02-20T12:00:00Z", "2 weeks ago"],
    ["2025-12-01T12:00:00Z", "3 months ago"],
    ["2023-03-01T12:00:00Z", "3 years ago"],
    ["2026-03-08T12:00:30Z", "just now"],
    ["2026-03-10T12:00:00Z", "in 2 days"],
  ])("describes %s", (instant, expected) => {
    expect(formatTimeAgo(instant, NOW)).toBe(expected);
  });

  it.each(["soon", "2026-02-30T12:00:00Z", "2026-03-08T12:00:00"])(
    "refuses %s instead of guessing a moment",
    (text) => {
      expect(() => formatTimeAgo(text, NOW)).toThrow(`Not a date: "${text}"`);
    },
  );
});

describe("formatCount", () => {
  it("drops the s for one", () => {
    expect([1, 0, 1234].map((value) => formatCount(value, "point"))).toEqual([
      "1 point",
      "0 points",
      "1,234 points",
    ]);
  });
});

describe("formatNumber", () => {
  it("groups digits and accepts money and compact forms", () => {
    expect(formatNumber(1_234_567.891)).toBe("1,234,567.891");
    expect(formatNumber(1234.5, { style: "currency", currency: "USD" })).toBe("$1,234.50");
    expect(formatNumber(1234, { notation: "compact" })).toBe("1.2K");
  });
});
