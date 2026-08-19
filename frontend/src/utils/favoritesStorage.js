// idx-internship/frontend/src/utils/favoritesStorage.js

// All localStorage access for favorites lives here so no component ever
// touches the browser API directly. Everything is defensive: localStorage is
// shared, user-editable, survives deploys, and can be unavailable entirely
// (Safari private mode, disabled cookies), so nothing here is allowed to
// throw into a render.

export const FAVORITES_STORAGE_KEY = "idx:favorites";

// Only the fields PropertyCard actually reads are persisted, and L_Photos is
// trimmed to a single URL. Measured against real API rows: a full card
// snapshot averages 6,715 bytes because the photo array holds ~16 CDN URLs,
// while the same snapshot with one photo averages 364 bytes - an 18x
// reduction (100 favorites: 656 KB vs 36 KB). The carousel already renders a
// single-photo property correctly, so the trade-off is that a favorited card
// shows one photo instead of the full gallery.
const CARD_FIELDS = [
  "L_ListingID",
  "L_Address",
  "L_City",
  "L_State",
  "L_SystemPrice",
  "L_Keyword2",
  "LM_Dec_3",
  "LM_Int2_3",
];

const STORED_PHOTO_COUNT = 1;

// reuse the same tolerant photo parsing the cards use, then keep only the
// first URL - re-serialized as JSON so a stored favorite has the exact same
// L_Photos shape the API returns and PropertyCard needs no special case
function trimPhotos(rawPhotos) {
  let photos = [];

  if (Array.isArray(rawPhotos)) {
    photos = rawPhotos;
  } else if (typeof rawPhotos === "string" && rawPhotos.trim() !== "") {
    try {
      const parsed = JSON.parse(rawPhotos);
      photos = Array.isArray(parsed) ? parsed : [];
    } catch {
      photos = [];
    }
  }

  const usable = photos.filter(
    (photo) => typeof photo === "string" && photo.trim() !== "",
  );

  return JSON.stringify(usable.slice(0, STORED_PHOTO_COUNT));
}

// converts an API property into the compact snapshot that gets persisted
export function toFavoriteSnapshot(property) {
  const snapshot = {};

  CARD_FIELDS.forEach((field) => {
    snapshot[field] = property?.[field] ?? null;
  });

  snapshot.L_Photos = trimPhotos(property?.L_Photos);

  return snapshot;
}

// a stored entry is only usable if it can be keyed and rendered, which means
// it needs an id - anything else is discarded rather than trusted
function isUsableFavorite(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    (typeof value.L_ListingID === "string" || typeof value.L_ListingID === "number") &&
    String(value.L_ListingID).trim() !== ""
  );
}

// reads favorites, recovering to an empty list for every failure mode:
// key absent, invalid JSON, a non-array value, or entries of the wrong shape
export function readFavorites() {
  let raw;

  try {
    raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
  } catch {
    // localStorage can throw on access alone when storage is disabled
    return [];
  }

  if (typeof raw !== "string" || raw.trim() === "") {
    return [];
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) {
    return [];
  }

  // a partially corrupted list still yields its valid entries instead of
  // discarding everything the user saved
  const usable = parsed.filter(isUsableFavorite);

  // de-duplicate by id in case an older build or a manual edit stored the
  // same listing twice - duplicate React keys would warn and render oddly
  const seen = new Set();
  return usable.filter((favorite) => {
    const id = String(favorite.L_ListingID);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

// persists favorites, ignoring quota/availability errors - failing to save is
// not a reason to break the page the user is looking at
export function writeFavorites(favorites) {
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    return true;
  } catch {
    return false;
  }
}
