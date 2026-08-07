// idx-internship/frontend/src/utils/formatters.js

// shared formatters so price/count formatting isn't duplicated between
// PropertyCard and ListingsPage
const priceFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("en-US");

// returns a display-ready price string, or a fallback for missing/zero prices
export function formatPrice(price) {
  const numericPrice = Number(price);

  if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
    return "Price unavailable";
  }

  return priceFormatter.format(numericPrice);
}

// returns a comma-formatted number, or null if the value is missing/invalid
// so callers can decide their own fallback text (e.g. "Beds N/A").
// null/undefined/"" are treated as missing rather than coerced to 0, so a
// genuinely missing value doesn't get rendered as "0 bd".
export function formatNumber(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const numericValue = Number(value);

  if (!Number.isFinite(numericValue) || numericValue < 0) {
    return null;
  }

  return numberFormatter.format(numericValue);
}

// OpenHouseDate is a calendar date (no meaningful time component) but the
// API serializes it as a UTC timestamp, e.g. "2026-06-20T07:00:00.000Z".
// Parsing that with `new Date(...)` and letting the browser convert it to
// local time can shift the displayed date backward or forward a day
// depending on the viewer's timezone - reading the "YYYY-MM-DD" prefix
// directly and building a local date from those parts sidesteps that
// conversion entirely, so June 20 always displays as June 20.
export function formatOpenHouseDate(rawDate) {
  if (typeof rawDate !== "string" || rawDate.length < 10) {
    return null;
  }

  const [year, month, day] = rawDate.slice(0, 10).split("-").map(Number);

  if (!year || !month || !day) {
    return null;
  }

  const localDate = new Date(year, month - 1, day);

  return localDate.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

// OH_StartTime/OH_EndTime are plain "HH:MM:SS" strings with no date or
// timezone attached, so unlike formatOpenHouseDate there's no shifting risk
// here - this just converts 24-hour "14:00:00" into "2:00 PM"
export function formatOpenHouseTime(rawTime) {
  if (typeof rawTime !== "string") {
    return null;
  }

  const [hoursPart, minutesPart] = rawTime.split(":");
  const hours = Number(hoursPart);
  const minutes = Number(minutesPart);

  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return null;
  }

  const period = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 === 0 ? 12 : hours % 12;
  const displayMinutes = minutes.toString().padStart(2, "0");

  return `${displayHours}:${displayMinutes} ${period}`;
}
