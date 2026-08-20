// idx-internship/frontend/src/components/PropertyMap.js

import "./PropertyMap.css";

// read once at module load, not per-render - this is a build-time constant,
// not something that can change while the app is running
const GOOGLE_MAPS_API_KEY = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

// treats null/undefined/""/non-numeric as invalid - each coordinate is
// checked independently so a real longitude next to a missing latitude
// doesn't slip through as "valid"
function isValidCoordinate(value) {
  if (value === null || value === undefined || value === "") return false;
  return Number.isFinite(Number(value));
}

function PropertyMap({ latitude, longitude, address }) {
  const hasRealCoordinates =
    isValidCoordinate(latitude) &&
    isValidCoordinate(longitude) &&
    // (0, 0) is "Null Island" - a handful of rows in this dataset store it
    // as a placeholder for "we don't actually know where this is", not a
    // real location off the coast of west Africa
    !(Number(latitude) === 0 && Number(longitude) === 0);

  // no iframe at all when there's nothing meaningful to point it at,
  // instead of embedding a map that just shows the ocean or an error state
  if (!hasRealCoordinates) {
    return null;
  }

  const lat = Number(latitude);
  const lng = Number(longitude);
  const embedSrc = `https://www.google.com/maps/embed/v1/place?key=${GOOGLE_MAPS_API_KEY}&q=${lat},${lng}`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    // no heading here on purpose: this renders paired side-by-side with the
    // photo gallery (which has none either), and matching top edges reads
    // as a deliberate layout, not two unrelated stacked sections
    <section className="property-map">
      <iframe
        title={address ? `Map showing ${address}` : "Property location map"}
        className="property-map__frame"
        src={embedSrc}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
      <a
        href={directionsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="property-map__directions-link"
      >
        Get Directions
      </a>
    </section>
  );
}

export default PropertyMap;
