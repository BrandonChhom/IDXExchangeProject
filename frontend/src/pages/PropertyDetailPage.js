// idx-internship/frontend/src/pages/PropertyDetailPage.js

import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { fetchPropertyById, fetchOpenHouses } from "../api/client";
import { formatPrice, formatNumber } from "../utils/formatters";
import { parsePhotos } from "../utils/parsePhotos";
import PropertyImageGallery from "../components/PropertyImageGallery";
import PropertyMap from "../components/PropertyMap";
import OpenHouseList from "../components/OpenHouseList";
import "./PropertyDetailPage.css";

function PropertyDetailPage() {
  const { id } = useParams();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [openHouses, setOpenHouses] = useState([]);
  const [openHousesLoading, setOpenHousesLoading] = useState(true);
  const [openHousesError, setOpenHousesError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProperty() {
      setLoading(true);
      setError(null);

      try {
        const data = await fetchPropertyById(id, { signal: controller.signal });
        setProperty(data);
      } catch (fetchError) {
        // request was cancelled by the cleanup below (component unmounted,
        // or the :id param changed) - not a real error, nothing to show
        if (fetchError.name === "AbortError") return;
        setError(fetchError.message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProperty();

    return () => controller.abort();
  }, [id]);

  // separate from the property fetch above on purpose: this can fail or
  // still be loading independently of the main property info, and a failure
  // here shouldn't block the rest of the page from showing
  useEffect(() => {
    const controller = new AbortController();

    async function loadOpenHouses() {
      setOpenHousesLoading(true);
      setOpenHousesError(null);

      try {
        const data = await fetchOpenHouses(id, { signal: controller.signal });
        setOpenHouses(data);
      } catch (fetchError) {
        if (fetchError.name === "AbortError") return;
        setOpenHousesError(fetchError.message);
      } finally {
        if (!controller.signal.aborted) {
          setOpenHousesLoading(false);
        }
      }
    }

    loadOpenHouses();

    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <main className="property-detail-page">
        <p className="property-detail-page__status">Loading property…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="property-detail-page">
        <Link to="/" className="property-detail-page__back-link">
          ← Back to Listings
        </Link>
        <p className="property-detail-page__status property-detail-page__status--error">
          Unable to load this property: {error}
        </p>
      </main>
    );
  }

  const photos = parsePhotos(property.L_Photos);
  const beds = formatNumber(property.L_Keyword2);
  const baths = formatNumber(property.LM_Dec_3);
  const sqft = formatNumber(property.LM_Int2_3);
  const cityStateZip = [
    [property.L_City, property.L_State].filter(Boolean).join(", "),
    property.L_Zip,
  ]
    .filter(Boolean)
    .join(" ");

  // fields the MLS data frequently leaves null - only ones that actually
  // have a value get rendered, so the section disappears cleanly instead of
  // showing a wall of blank rows
  const otherDetails = [
    { label: "Property Condition", value: property.PropertyCondition },
    { label: "Architectural Style", value: property.ArchitecturalStyle },
    { label: "Heating", value: property.Heating },
    { label: "Cooling", value: property.Cooling },
    { label: "Days on Market", value: property.DaysOnMarket },
    {
      label: "Listing Agent",
      value: [property.LA1_UserFirstName, property.LA1_UserLastName]
        .filter(Boolean)
        .join(" "),
    },
    { label: "Listing Office", value: property.LO1_OrganizationName },
  ].filter((detail) => detail.value !== null && detail.value !== undefined && detail.value !== "");

  return (
    <main className="property-detail-page">
      <Link to="/" className="property-detail-page__back-link">
        ← Back to Listings
      </Link>

      {/* gallery + map side by side, map on the right, with the price/
          address/stats summary underneath the map. Only the map itself
          collapses via CSS (:empty) when PropertyMap has no valid
          coordinates - the summary still shows either way. */}
      <div className="property-detail-page__media">
        <div className="property-detail-page__media-gallery">
          <PropertyImageGallery photos={photos} alt={property.L_Address} />
        </div>
        <div className="property-detail-page__media-map">
          <div className="property-detail-page__media-map-frame">
            <PropertyMap
              latitude={property.LMD_MP_Latitude}
              longitude={property.LMD_MP_Longitude}
              address={property.L_Address}
            />
          </div>

          <div className="property-detail-page__header">
            <p className="property-detail-page__price">
              {formatPrice(property.L_SystemPrice)}
            </p>
            <h1 className="property-detail-page__address">
              {property.L_Address || "Address unavailable"}
            </h1>
            <p className="property-detail-page__city-state">
              {cityStateZip || "Location unavailable"}
            </p>
          </div>

          <div className="property-detail-page__stats">
            <span>{beds !== null ? `${beds} bd` : "Beds N/A"}</span>
            <span>{baths !== null ? `${baths} ba` : "Baths N/A"}</span>
            <span>{sqft !== null ? `${sqft} sqft` : "Sqft N/A"}</span>
            <span>
              {property.YearBuilt ? `Built ${property.YearBuilt}` : "Year built N/A"}
            </span>
          </div>
        </div>
      </div>

      <section className="property-detail-page__section">
        <h2>Description</h2>
        <p className="property-detail-page__description">
          {property.L_Remarks || "No description available."}
        </p>
      </section>

      {otherDetails.length > 0 && (
        <section className="property-detail-page__section">
          <h2>Property Details</h2>
          <dl className="property-detail-page__details">
            {otherDetails.map((detail) => (
              <div className="property-detail-page__detail-row" key={detail.label}>
                <dt>{detail.label}</dt>
                <dd>{detail.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="property-detail-page__section">
        <h2>Open Houses</h2>
        {openHousesLoading && (
          <p className="property-detail-page__status">Loading open houses…</p>
        )}
        {!openHousesLoading && openHousesError && (
          <p className="property-detail-page__status property-detail-page__status--error">
            Unable to load open houses: {openHousesError}
          </p>
        )}
        {!openHousesLoading && !openHousesError && (
          <OpenHouseList openHouses={openHouses} />
        )}
      </section>
    </main>
  );
}

export default PropertyDetailPage;
