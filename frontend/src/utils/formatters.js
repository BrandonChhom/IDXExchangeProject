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
