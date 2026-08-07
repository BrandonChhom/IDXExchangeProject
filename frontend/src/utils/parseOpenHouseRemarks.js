// idx-internship/frontend/src/utils/parseOpenHouseRemarks.js

// OpenHouseRemarks is NOT a standalone column - GET /api/properties/:id/openhouses
// does `SELECT *` on rets_openhouse, whose all_data column is a JSON string
// holding the full raw MLS payload for that open house record. OpenHouseRemarks
// is a flat, top-level key inside that JSON (confirmed against the live data),
// not nested under an array or sub-object. all_data itself can still be
// null/empty/malformed like any other MLS-sourced field, so this mirrors the
// same defensive shape as parsePhotos.js rather than trusting it blindly.
export function parseOpenHouseRemarks(rawAllData) {
  // defensive: if a future backend change ever pre-parses this into an
  // object before it reaches the client, handle that shape too
  if (rawAllData && typeof rawAllData === "object") {
    return normalizeRemarks(rawAllData.OpenHouseRemarks);
  }

  if (typeof rawAllData !== "string" || rawAllData.trim() === "") {
    return null;
  }

  try {
    const parsed = JSON.parse(rawAllData);
    return normalizeRemarks(parsed?.OpenHouseRemarks);
  } catch {
    // malformed JSON - treat as "no remarks" rather than crashing the page
    return null;
  }
}

function normalizeRemarks(value) {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}
