// idx-internship/frontend/src/components/PropertyCard.js

import { useState } from "react";
import { parsePhotos } from "../utils/parsePhotos";
import { formatPrice, formatNumber } from "../utils/formatters";
import "./PropertyCard.css";

function PropertyCard({ property }) {
  const photos = parsePhotos(property.L_Photos);
  // if the first photo URL fails to load, fall back to the placeholder
  // instead of showing a broken image icon
  const [imageFailed, setImageFailed] = useState(false);
  const photoUrl = !imageFailed && photos.length > 0 ? photos[0] : null;

  const beds = formatNumber(property.L_Keyword2);
  const baths = formatNumber(property.LM_Dec_3);
  const sqft = formatNumber(property.LM_Int2_3);
  const cityState = [property.L_City, property.L_State].filter(Boolean).join(", ");

  return (
    <article className="property-card">
      <div className="property-card__image-wrapper">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={property.L_Address || "Property"}
            className="property-card__image"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="property-card__placeholder">No photo available</div>
        )}
      </div>

      <div className="property-card__details">
        <p className="property-card__price">{formatPrice(property.L_SystemPrice)}</p>
        <p className="property-card__address">{property.L_Address || "Address unavailable"}</p>
        <p className="property-card__city-state">{cityState || "Location unavailable"}</p>
        <div className="property-card__stats">
          <span>{beds !== null ? `${beds} bd` : "Beds N/A"}</span>
          <span>{baths !== null ? `${baths} ba` : "Baths N/A"}</span>
          <span>{sqft !== null ? `${sqft} sqft` : "Sqft N/A"}</span>
        </div>
      </div>
    </article>
  );
}

export default PropertyCard;
