// idx-internship/frontend/src/utils/parsePhotos.js

// L_Photos comes straight from the properties API and its shape is not
// reliable: it can be a JSON string, an array the backend already parsed,
// null/undefined, empty, or malformed JSON. This function normalizes all of
// those cases into a plain array of usable photo URLs and never throws.
export function parsePhotos(rawPhotos) {
  if (Array.isArray(rawPhotos)) {
    return rawPhotos.filter(isUsableUrl);
  }

  if (typeof rawPhotos !== "string" || rawPhotos.trim() === "") {
    return [];
  }

  try {
    const parsed = JSON.parse(rawPhotos);
    return Array.isArray(parsed) ? parsed.filter(isUsableUrl) : [];
  } catch {
    // malformed JSON - treat as "no photos" rather than crashing the card
    return [];
  }
}

function isUsableUrl(value) {
  return typeof value === "string" && value.trim() !== "";
}
