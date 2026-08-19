// idx-internship/frontend/src/components/PropertyCard.js

import { useNavigate } from "react-router-dom";
import { parsePhotos } from "../utils/parsePhotos";
import { formatPrice, formatNumber } from "../utils/formatters";
import PropertyImageCarousel from "./PropertyImageCarousel";
import FavoriteButton from "./FavoriteButton";
import "./PropertyCard.css";

function PropertyCard({ property }) {
  const navigate = useNavigate();
  const photos = parsePhotos(property.L_Photos);

  const beds = formatNumber(property.L_Keyword2);
  const baths = formatNumber(property.LM_Dec_3);
  const sqft = formatNumber(property.LM_Int2_3);
  const cityState = [property.L_City, property.L_State].filter(Boolean).join(", ");

  function goToDetail() {
    navigate(`/property/${property.L_ListingID}`);
  }

  // the card isn't a real <a>/<button> (it holds the carousel's interactive
  // arrow buttons, which can't legally nest inside one), so keyboard access
  // has to be wired up by hand: Enter/Space are what a real link or button
  // would respond to natively
  function handleKeyDown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      goToDetail();
    }
  }

  return (
    <article
      className="property-card"
      onClick={goToDetail}
      onKeyDown={handleKeyDown}
      role="link"
      tabIndex={0}
    >
      <div className="property-card__image-wrapper">
        <FavoriteButton property={property} />
        <PropertyImageCarousel photos={photos} alt={property.L_Address} />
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
