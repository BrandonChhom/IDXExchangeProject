// idx-internship/frontend/src/utils/formatters.test.js

import { formatOpenHouseDate, formatOpenHouseTime } from "./formatters";

describe("formatOpenHouseDate", () => {
  test("formats the date without shifting a day due to timezone conversion", () => {
    // the API serializes OpenHouseDate as a UTC timestamp even though it's
    // really just a calendar date - this must read "June 20", not drift to
    // June 19 or 21 depending on the machine's local timezone
    expect(formatOpenHouseDate("2026-06-20T07:00:00.000Z")).toBe(
      "Saturday, June 20, 2026",
    );
  });

  test("returns null for a missing or malformed value", () => {
    expect(formatOpenHouseDate(null)).toBeNull();
    expect(formatOpenHouseDate(undefined)).toBeNull();
    expect(formatOpenHouseDate("")).toBeNull();
    expect(formatOpenHouseDate("not-a-date")).toBeNull();
  });
});

describe("formatOpenHouseTime", () => {
  test("converts 24-hour time strings to 12-hour AM/PM", () => {
    expect(formatOpenHouseTime("14:00:00")).toBe("2:00 PM");
    expect(formatOpenHouseTime("09:30:00")).toBe("9:30 AM");
  });

  test("handles midnight and noon correctly", () => {
    expect(formatOpenHouseTime("00:00:00")).toBe("12:00 AM");
    expect(formatOpenHouseTime("12:00:00")).toBe("12:00 PM");
  });

  test("returns null for a missing or malformed value", () => {
    expect(formatOpenHouseTime(null)).toBeNull();
    expect(formatOpenHouseTime(undefined)).toBeNull();
    expect(formatOpenHouseTime("not-a-time")).toBeNull();
  });
});
