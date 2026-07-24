// idx-internship/frontend/src/pages/ListingsPage.js

import { useEffect, useState } from "react";
import { fetchProperties } from "../api/client";
import PropertyCard from "../components/PropertyCard";
import { formatNumber } from "../utils/formatters";
import "./ListingsPage.css";

const PAGE_LIMIT = 20;

function ListingsPage() {
  const [properties, setProperties] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProperties() {
      setLoading(true);
      setError(null);

      try {
        const data = await fetchProperties(
          { limit: PAGE_LIMIT },
          { signal: controller.signal },
        );
        setProperties(data.results);
        setTotal(data.total);
      } catch (fetchError) {
        // request was cancelled by the cleanup below (e.g. component
        // unmounted) - not a real error, nothing to show
        if (fetchError.name === "AbortError") return;
        setError(fetchError.message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProperties();

    return () => controller.abort();
  }, []);

  return (
    <main className="listings-page">
      <h1 className="listings-page__title">Property Listings</h1>

      {loading && <p className="listings-page__status">Loading properties…</p>}

      {!loading && error && (
        <p className="listings-page__status listings-page__status--error">
          Unable to load properties: {error}
        </p>
      )}

      {!loading && !error && (
        <>
          <p className="listings-page__count">
            Showing {properties.length} of {formatNumber(total) ?? 0} properties
          </p>

          {properties.length === 0 ? (
            <p className="listings-page__status">No properties found.</p>
          ) : (
            <div className="listings-page__grid">
              {properties.map((property) => (
                <PropertyCard key={property.L_ListingID} property={property} />
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default ListingsPage;
